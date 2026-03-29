package com.lolcito.online.controller;

import com.lolcito.online.service.FollowService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/follows")
public class FollowController {

    @Autowired
    private FollowService followService;

    // Seguir a un usuario
    @PostMapping("/{seguidoId}")
    public ResponseEntity<?> seguir(
            @PathVariable Long seguidoId,
            @RequestBody Map<String, Long> body,
            HttpSession session) {

        Long sesionId = AuthController.sessionUserId(session);
        if (sesionId == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion para seguir.");
        }
        // El seguidorId SIEMPRE viene de la sesion, no del body (evita suplantacion)
        try {
            boolean nuevo = followService.seguir(sesionId, seguidoId);
            return ResponseEntity.ok(Map.of("siguiendo", true, "nuevo", nuevo));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Dejar de seguir
    @DeleteMapping("/{seguidoId}")
    public ResponseEntity<?> dejarDeSeguir(
            @PathVariable Long seguidoId,
            @RequestBody(required = false) Map<String, Long> body,
            HttpSession session) {

        Long sesionId = AuthController.sessionUserId(session);
        if (sesionId == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion.");
        }
        // Igual: usamos el ID de la sesion, no el del body
        followService.dejarDeSeguir(sesionId, seguidoId);
        return ResponseEntity.ok(Map.of("siguiendo", false));
    }

    // Verificar si ya sigo a alguien
    @GetMapping("/estado")
    public ResponseEntity<?> estado(
            @RequestParam Long seguidorId,
            @RequestParam Long seguidoId) {
        boolean sigue = followService.yaSigue(seguidorId, seguidoId);
        return ResponseEntity.ok(Map.of("siguiendo", sigue));
    }

    // Stats de un usuario (seguidores / siguiendo)
    @GetMapping("/stats/{usuarioId}")
    public ResponseEntity<?> stats(@PathVariable Long usuarioId) {
        return ResponseEntity.ok(followService.obtenerStats(usuarioId));
    }

    // Feed personalizado (posts de quienes sigo)
    @GetMapping("/feed/{usuarioId}")
    public List<Map<String, Object>> feedPersonalizado(@PathVariable Long usuarioId) {
        return followService.obtenerFeedPersonalizado(usuarioId);
    }
}