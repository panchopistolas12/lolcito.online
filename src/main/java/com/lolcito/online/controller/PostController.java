package com.lolcito.online.controller;

import com.lolcito.online.service.PostService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/posts")
public class PostController {

    @Autowired
    private PostService postService;

    @Autowired
    private com.lolcito.online.service.EmailService emailService;

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String adminEmail;

    @GetMapping
    public List<Map<String, Object>> obtenerPosts(
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String region,
            @RequestParam(required = false) String elo,
            @RequestParam(required = false) String rol,
            @RequestParam(required = false) Long usuarioId) {
        return postService.obtenerPosts(tipo, region, elo, rol, usuarioId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> obtenerPostPorId(@PathVariable Long id) {
        Optional<Map<String, Object>> resultado = postService.obtenerPostPorId(id);
        if (resultado.isPresent()) {
            return ResponseEntity.ok(resultado.get());
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/usuario/{usuarioId}")
    public ResponseEntity<?> obtenerPostsPorUsuario(@PathVariable Long usuarioId) {
        try {
            List<Map<String, Object>> posts = postService.obtenerPostsPorUsuarioId(usuarioId);
            return ResponseEntity.ok(posts);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(e.getMessage());
        }
    }

    @PostMapping
    public ResponseEntity<?> crearPost(
            @RequestParam("usuario") String usuario,
            @RequestParam("rango") String rango,
            @RequestParam("contenido") String contenido,
            @RequestParam("tipo") String tipo,
            @RequestParam("region") String region,
            @RequestParam(value = "rol", required = false) String rol,
            @RequestParam(value = "discordId", required = false) String discordId,
            @RequestParam(value = "image", required = false) MultipartFile imagen,
            HttpSession session) {

        if (AuthController.sessionUserId(session) == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion para publicar.");
        }

        try {
            postService.crearPost(usuario, rango, contenido, tipo, region, rol, discordId, imagen);
            return ResponseEntity.ok("Post creado.");
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(e.getMessage());
        }
    }

    @PostMapping("/{id}/like")
    public ResponseEntity<?> like(@PathVariable Long id,
                                  @RequestBody(required = false) java.util.Map<String, Object> body,
                                  HttpSession session) {
        Long usuarioId = AuthController.sessionUserId(session);
        String quien = body != null ? (String) body.get("quien") : null;
        return postService.darLike(id, "GG", quien, usuarioId);
    }

    @PostMapping("/{id}/dislike")
    public ResponseEntity<?> dislike(@PathVariable Long id, HttpSession session) {
        Long usuarioId = AuthController.sessionUserId(session);
        return postService.darLike(id, "FF", null, usuarioId);
    }

    @PostMapping("/{id}/unlike")
    public ResponseEntity<?> unlike(@PathVariable Long id, HttpSession session) {
        Long usuarioId = AuthController.sessionUserId(session);
        return postService.darLike(id, "UNDO_GG", null, usuarioId);
    }

    @PostMapping("/{id}/undislike")
    public ResponseEntity<?> undislike(@PathVariable Long id, HttpSession session) {
        Long usuarioId = AuthController.sessionUserId(session);
        return postService.darLike(id, "UNDO_FF", null, usuarioId);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> borrar(@PathVariable Long id, HttpSession session) {
        Long usuarioId = AuthController.sessionUserId(session);
        if (usuarioId == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion.");
        }
        try {
            postService.borrarPorId(id, usuarioId);
            return ResponseEntity.ok("Post eliminado.");
        } catch (Exception e) {
            return ResponseEntity.status(403).body(e.getMessage());
        }
    }

    @PostMapping("/{id}/reportar")
    public ResponseEntity<?> reportar(@PathVariable Long id,
                                      @RequestBody Map<String, String> payload,
                                      HttpSession session) {
        Long usuarioId = AuthController.sessionUserId(session);
        if (usuarioId == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion para reportar.");
        }
        try {
            String resultado = postService.reportar(id, usuarioId, payload.get("razon"), payload.get("motivo"));
            try {
                SimpleMailMessage email = new SimpleMailMessage();
                email.setTo(adminEmail);
                email.setSubject("REPORTE LOLCITO: " + payload.get("razon"));
                email.setText("Reporte recibido.\nMotivo: " + payload.get("motivo"));
                mailSender.send(email);
            } catch (Exception ignored) {}
            return ResponseEntity.ok(resultado);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/sugerencia")
    public ResponseEntity<?> recibirSugerencia(@RequestBody Map<String, String> payload) {
        try {
            String autor   = payload.get("autor");
            String mensaje = payload.get("mensaje");
            new Thread(() -> emailService.enviarSugerencia(autor, mensaje)).start();
            return ResponseEntity.ok(Map.of("status", "Sugerencia recibida con exito"));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Error al procesar la sugerencia");
        }
    }
}