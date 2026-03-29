package com.lolcito.online.controller;

import com.lolcito.online.service.MensajeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/mensajes")
public class MensajeController {

    @Autowired private MensajeService mensajeService;

    // Enviar mensaje
    @PostMapping
    public ResponseEntity<?> enviar(@RequestBody Map<String, Object> body) {
        try {
            Long emisorId   = Long.valueOf(body.get("emisorId").toString());
            Long receptorId = Long.valueOf(body.get("receptorId").toString());
            String texto    = body.get("texto").toString();
            return ResponseEntity.ok(mensajeService.enviar(emisorId, receptorId, texto));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Obtener conversación entre dos usuarios
    @GetMapping("/conversacion")
    public List<Map<String, Object>> conversacion(
            @RequestParam Long usuarioA,
            @RequestParam Long usuarioB) {
        return mensajeService.obtenerConversacion(usuarioA, usuarioB);
    }

    // Lista de contactos con quienes tengo conversación
    @GetMapping("/contactos/{usuarioId}")
    public List<Map<String, Object>> contactos(@PathVariable Long usuarioId) {
        return mensajeService.obtenerContactos(usuarioId);
    }

    // Cantidad de mensajes no leídos
    @GetMapping("/noleidos/{usuarioId}")
    public ResponseEntity<?> noLeidos(@PathVariable Long usuarioId) {
        return ResponseEntity.ok(Map.of("total", mensajeService.contarNoLeidos(usuarioId)));
    }
}