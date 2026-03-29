package com.lolcito.online.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.LinkedHashMap;

@Service
public class NotificacionService {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    private static final DateTimeFormatter FORMATO_HORA = DateTimeFormatter.ofPattern("HH:mm");

    /**
     * Envía una notificación al canal personal del usuario destino.
     * El cliente se suscribe a /topic/notificaciones/{usuarioId}
     */
    public void enviar(Long destinatarioId, String tipo, String mensaje, String icono) {
        if (destinatarioId == null) return;

        Map<String, Object> notif = new LinkedHashMap<>();
        notif.put("tipo",    tipo);
        notif.put("mensaje", mensaje);
        notif.put("icono",   icono);
        notif.put("hora",    LocalTime.now().format(FORMATO_HORA));

        String destino = "/topic/notificaciones/" + destinatarioId;
        messagingTemplate.convertAndSend(destino, (Object) notif);
    }

    // Helpers por tipo de evento
    public void notificarLike(Long autorId, String nombreQueDioLike, String fragmentoPost) {
        String msg = nombreQueDioLike + " le dio GG a tu post: \"" + fragmentoPost + "\"";
        enviar(autorId, "LIKE", msg, "👍");
    }

    public void notificarComentario(Long autorId, String nombreComentador, String fragmentoPost) {
        String msg = nombreComentador + " comentó en tu post: \"" + fragmentoPost + "\"";
        enviar(autorId, "COMENTARIO", msg, "💬");
    }

    public void notificarFollow(Long seguidoId, String nombreSeguidor) {
        String msg = nombreSeguidor + " empezó a seguirte";
        enviar(seguidoId, "FOLLOW", msg, "👥");
    }
}