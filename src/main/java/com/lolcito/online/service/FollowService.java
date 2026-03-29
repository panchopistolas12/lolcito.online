package com.lolcito.online.service;

import com.lolcito.online.model.Follow;
import com.lolcito.online.model.Post;
import com.lolcito.online.repository.FollowRepository;
import com.lolcito.online.repository.PostRepository;
import com.lolcito.online.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;
import org.springframework.context.annotation.Lazy;

@Service
public class FollowService {

    @Autowired
    private FollowRepository followRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PostRepository postRepository;

    @Autowired
    @Lazy
    private NotificacionService notificacionService;

    /**
     * Seguir a un usuario. Devuelve true si se siguió, false si ya lo seguía.
     */
    public boolean seguir(Long seguidorId, Long seguidoId) {
        if (seguidorId.equals(seguidoId)) throw new RuntimeException("No puedes seguirte a ti mismo.");
        if (followRepository.existsBySeguidorIdAndSeguidoId(seguidorId, seguidoId)) return false;

        Follow f = new Follow();
        f.setSeguidorId(seguidorId);
        f.setSeguidoId(seguidoId);
        followRepository.save(f);

        // Notificar al usuario seguido
        try {
            usuarioRepository.findById(seguidorId).ifPresent(seguidor -> {
                notificacionService.notificarFollow(seguidoId, seguidor.getNombreInvocador());
            });
        } catch (Exception ignored) {}

        return true;
    }

    /**
     * Dejar de seguir. Devuelve true si se eliminó el follow.
     */
    public boolean dejarDeSeguir(Long seguidorId, Long seguidoId) {
        Optional<Follow> follow = followRepository.findBySeguidorIdAndSeguidoId(seguidorId, seguidoId);
        follow.ifPresent(followRepository::delete);
        return follow.isPresent();
    }

    /**
     * ¿El usuario A ya sigue al usuario B?
     */
    public boolean yaSigue(Long seguidorId, Long seguidoId) {
        return followRepository.existsBySeguidorIdAndSeguidoId(seguidorId, seguidoId);
    }

    public List<Object[]> topPorSeguidores(int limit) {
        return followRepository.findTopSeguidoIds().stream().limit(limit).toList();
    }

    /**
     * Stats de follows de un usuario: cuántos seguidores tiene y a cuántos sigue.
     */
    public Map<String, Long> obtenerStats(Long usuarioId) {
        Map<String, Long> stats = new HashMap<>();
        stats.put("seguidores", followRepository.countBySeguidoId(usuarioId));
        stats.put("siguiendo",  followRepository.countBySeguidorId(usuarioId));
        return stats;
    }

    /**
     * Feed personalizado: posts de todos los usuarios que sigo.
     * Si no sigo a nadie, devuelve lista vacía.
     */
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public List<Map<String, Object>> obtenerFeedPersonalizado(Long usuarioId) {
        List<Long> seguidosIds = followRepository.findSeguidosIds(usuarioId);
        if (seguidosIds.isEmpty()) return Collections.emptyList();

        // Convertir IDs a nombres de invocador
        List<String> nombres = new ArrayList<>();
        for (Long id : seguidosIds) {
            usuarioRepository.findById(id).ifPresent(u -> nombres.add(u.getNombreInvocador()));
        }
        if (nombres.isEmpty()) return Collections.emptyList();

        List<Post> posts = postRepository.findFeedPersonalizado(nombres);
        return mapearPosts(posts);
    }

    private List<Map<String, Object>> mapearPosts(List<Post> posts) {
        List<Map<String, Object>> respuesta = new ArrayList<>();
        for (Post p : posts) {
            if (p.getReportes() != null && p.getReportes() >= 3) continue;

            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id",            p.getId());
            map.put("usuario",       p.getUsuario());
            map.put("rango",         p.getRango());
            map.put("contenido",     p.getContenido());
            map.put("tipo",          p.getTipo());
            map.put("likesGG",       p.getLikesGG());
            map.put("likesFF",       p.getLikesFF());
            map.put("region",        p.getRegion());
            map.put("fechaCreacion", p.getFechaCreacion());

            if (p.getImagen() != null && p.getImagen().length > 0) {
                map.put("imagenBase64", Base64.getEncoder().encodeToString(p.getImagen()));
            }

            usuarioRepository.findByNombreInvocador(p.getUsuario()).ifPresent(u -> {
                map.put("autorId", u.getId());  // ← LÍNEA NUEVA
                if (u.getAvatar() != null) {
                    map.put("autorAvatar", Base64.getEncoder().encodeToString(u.getAvatar()));
                }
                map.put("rangoForo",  u.getRangoForo());
                map.put("puntosForo", u.getPuntosForo());
            });

            respuesta.add(map);
        }
        return respuesta;
    }
}