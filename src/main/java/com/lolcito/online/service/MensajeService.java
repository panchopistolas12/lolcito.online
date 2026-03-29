package com.lolcito.online.service;

import com.lolcito.online.model.Mensaje;
import com.lolcito.online.repository.MensajeRepository;
import com.lolcito.online.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class MensajeService {

    @Autowired private MensajeRepository mensajeRepository;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private NotificacionService notificacionService;

    public Map<String, Object> enviar(Long emisorId, Long receptorId, String texto) {
        if (texto == null || texto.isBlank()) throw new RuntimeException("El mensaje no puede estar vacío.");
        if (texto.length() > 500) throw new RuntimeException("Máximo 500 caracteres.");

        Mensaje m = new Mensaje();
        m.setEmisorId(emisorId);
        m.setReceptorId(receptorId);
        m.setTexto(texto.trim());
        mensajeRepository.save(m);

        // Notificación en tiempo real
        usuarioRepository.findById(emisorId).ifPresent(emisor ->
                notificacionService.enviar(receptorId, "MENSAJE",
                        emisor.getNombreInvocador() + " te envió un mensaje", "✉️")
        );

        return toMap(m);
    }

    public List<Map<String, Object>> obtenerConversacion(Long usuarioA, Long usuarioB) {
        // Marcar como leídos
        List<Mensaje> noLeidos = mensajeRepository.findNoLeidos(usuarioB, usuarioA);
        noLeidos.forEach(msg -> msg.setLeido(true));
        mensajeRepository.saveAll(noLeidos);

        return mensajeRepository.findConversacion(usuarioA, usuarioB)
                .stream().map(this::toMap).toList();
    }

    public List<Map<String, Object>> obtenerContactos(Long usuarioId) {
        List<Long> ids = mensajeRepository.findContactoIds(usuarioId);
        List<Map<String, Object>> contactos = new ArrayList<>();

        for (Long contactoId : ids) {
            usuarioRepository.findById(contactoId).ifPresent(u -> {
                Map<String, Object> c = new LinkedHashMap<>();
                c.put("id", u.getId());
                c.put("nombreInvocador", u.getNombreInvocador());
                c.put("liga", u.getLiga());
                c.put("rangoForo", u.getRangoForo());
                if (u.getAvatar() != null) {
                    c.put("avatar", Base64.getEncoder().encodeToString(u.getAvatar()));
                }
                // Último mensaje
                List<Mensaje> conv = mensajeRepository.findConversacion(usuarioId, contactoId);
                if (!conv.isEmpty()) {
                    Mensaje ultimo = conv.get(conv.size() - 1);
                    c.put("ultimoMensaje", ultimo.getTexto());
                    c.put("ultimaFecha", ultimo.getFechaEnvio());
                    c.put("noLeidos", mensajeRepository.findNoLeidos(contactoId, usuarioId).size());
                }
                contactos.add(c);
            });
        }

        return contactos;
    }

    public long contarNoLeidos(Long usuarioId) {
        return mensajeRepository.countByReceptorIdAndLeidoFalse(usuarioId);
    }

    private Map<String, Object> toMap(Mensaje m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("emisorId", m.getEmisorId());
        map.put("receptorId", m.getReceptorId());
        map.put("texto", m.getTexto());
        map.put("fechaEnvio", m.getFechaEnvio());
        map.put("leido", m.isLeido());
        usuarioRepository.findById(m.getEmisorId()).ifPresent(u ->
                map.put("emisorNombre", u.getNombreInvocador())
        );
        return map;
    }
}