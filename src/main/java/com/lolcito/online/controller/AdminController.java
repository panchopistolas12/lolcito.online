package com.lolcito.online.controller;

import com.lolcito.online.repository.PostRepository;
import com.lolcito.online.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpSession;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PostRepository postRepository;

    /** Verificar que la request viene de un admin autenticado. */
    private ResponseEntity<?> checkAdmin(HttpSession session) {
        if (AuthController.sessionUserId(session) == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion.");
        }
        if (!AuthController.sessionEsAdmin(session)) {
            return ResponseEntity.status(403).body("Acceso denegado.");
        }
        return null; // ok
    }

    @GetMapping("/usuarios")
    public ResponseEntity<?> obtenerUsuarios(HttpSession session) {
        ResponseEntity<?> err = checkAdmin(session);
        if (err != null) return err;

        List<Map<String, Object>> lista = usuarioRepository.findAll().stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id",              u.getId());
            m.put("nombreInvocador", u.getNombreInvocador());
            m.put("email",           u.getEmail());
            m.put("region",          u.getRegion());
            m.put("liga",            u.getLiga());
            m.put("rangoForo",       u.getRangoForo());
            m.put("puntosForo",      u.getPuntosForo());
            m.put("esAdmin",         u.getEsAdmin());
            m.put("verificado",      u.getVerificado());
            if (u.getAvatar() != null && u.getAvatar().length > 0)
                m.put("avatar", Base64.getEncoder().encodeToString(u.getAvatar()));
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(lista);
    }

    @DeleteMapping("/usuarios/{id}")
    public ResponseEntity<?> banearUsuario(@PathVariable Long id, HttpSession session) {
        ResponseEntity<?> err = checkAdmin(session);
        if (err != null) return err;

        // Evitar que un admin se borre a si mismo
        if (id.equals(AuthController.sessionUserId(session))) {
            return ResponseEntity.badRequest().body("No puedes banearte a ti mismo.");
        }

        if (!usuarioRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        usuarioRepository.deleteById(id);
        return ResponseEntity.ok("Usuario eliminado.");
    }

    @DeleteMapping("/posts/{id}")
    public ResponseEntity<?> borrarPostAdmin(@PathVariable Long id, HttpSession session) {
        ResponseEntity<?> err = checkAdmin(session);
        if (err != null) return err;

        if (!postRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        postRepository.deleteById(id);
        return ResponseEntity.ok("Post eliminado por admin.");
    }
}