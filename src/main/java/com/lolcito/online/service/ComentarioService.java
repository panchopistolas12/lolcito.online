package com.lolcito.online.service;

import com.lolcito.online.model.Comentario;
import com.lolcito.online.repository.ComentarioRepository;
import com.lolcito.online.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ComentarioService {

    @Autowired
    private ComentarioRepository comentarioRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private RangoForoService rangoForoService;

    /**
     * Devuelve los comentarios raíz de un post junto con sus respuestas anidadas.
     * Estructura: lista de Maps con campo "respuestas" que contiene los hijos.
     */
    public List<Map<String, Object>> obtenerArbolPorPost(Long postId) {
        List<Comentario> todos = comentarioRepository.findByPostIdOrderByFechaCreacionAsc(postId);

        // Separar raíces de respuestas
        List<Comentario> raices   = new ArrayList<>();
        Map<Long, List<Comentario>> hijosMap = new HashMap<>();

        for (Comentario c : todos) {
            if (c.getParentId() == null) {
                raices.add(c);
            } else {
                hijosMap.computeIfAbsent(c.getParentId(), k -> new ArrayList<>()).add(c);
            }
        }

        // Construir árbol
        List<Map<String, Object>> resultado = new ArrayList<>();
        for (Comentario raiz : raices) {
            resultado.add(toMap(raiz, hijosMap));
        }
        return resultado;
    }

    private Map<String, Object> toMap(Comentario c, Map<Long, List<Comentario>> hijosMap) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id",            c.getId());
        map.put("postId",        c.getPostId());
        map.put("usuario",       c.getUsuario());
        map.put("texto",         c.getTexto());
        map.put("parentId",      c.getParentId());
        map.put("fechaCreacion", c.getFechaCreacion());

        // Avatar del autor
        usuarioRepository.findByNombreInvocador(c.getUsuario()).ifPresent(u -> {
            if (u.getAvatar() != null) {
                map.put("autorAvatar", Base64.getEncoder().encodeToString(u.getAvatar()));
            }
            map.put("rangoForo", u.getRangoForo());
        });

        // Respuestas anidadas (un solo nivel de profundidad es suficiente para el estilo Reddit)
        List<Comentario> hijos = hijosMap.getOrDefault(c.getId(), Collections.emptyList());
        List<Map<String, Object>> respuestasMap = new ArrayList<>();
        for (Comentario hijo : hijos) {
            respuestasMap.add(toMap(hijo, hijosMap));
        }
        map.put("respuestas", respuestasMap);

        return map;
    }

    public Comentario guardar(Comentario comentario) {
        usuarioRepository.findByNombreInvocador(comentario.getUsuario()).ifPresent(u -> {
            rangoForoService.sumarPuntos(u, 3);
            usuarioRepository.save(u);
        });
        return comentarioRepository.save(comentario);
    }
}
