package com.lolcito.online.controller;

import com.lolcito.online.model.Usuario;
import com.lolcito.online.repository.UsuarioRepository;
import com.lolcito.online.service.FollowService;
import com.lolcito.online.service.UsuarioService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.view.RedirectView;
import jakarta.servlet.http.HttpSession;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired private UsuarioService usuarioService;
    @Autowired private FollowService followService;
    @Autowired private UsuarioRepository usuarioRepository;

    // ── HELPERS INTERNOS ─────────────────────────────────────

    private Map<String, Object> mapearUsuario(Usuario u) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id",              u.getId());
        map.put("nombreInvocador", u.getNombreInvocador());
        map.put("email",           u.getEmail());
        map.put("region",          u.getRegion());
        map.put("liga",            u.getLiga());
        map.put("rangoForo",       u.getRangoForo());
        map.put("puntosForo",      u.getPuntosForo());
        map.put("esAdmin",         u.getEsAdmin());
        map.put("verificado",      u.getVerificado());
        if (u.getAvatar() != null && u.getAvatar().length > 0) {
            map.put("avatar", Base64.getEncoder().encodeToString(u.getAvatar()));
        }
        return map;
    }

    private Map<String, Object> mapearPerfilPublico(Usuario u) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id",              u.getId());
        map.put("nombreInvocador", u.getNombreInvocador());
        map.put("region",          u.getRegion());
        map.put("liga",            u.getLiga());
        map.put("rangoForo",       u.getRangoForo());
        map.put("puntosForo",      u.getPuntosForo());
        if (u.getAvatar() != null && u.getAvatar().length > 0) {
            map.put("avatar", Base64.getEncoder().encodeToString(u.getAvatar()));
        }
        Map<String, Long> stats = followService.obtenerStats(u.getId());
        map.put("seguidores", stats.get("seguidores"));
        map.put("siguiendo",  stats.get("siguiendo"));
  // Extraemos solo los datos visuales de las insignias para el JSON
        java.util.List<Map<String, Object>> listaInsignias = new java.util.ArrayList<>();
        if (u.getInsignias() != null) {
            for (com.lolcito.online.model.Insignia ins : u.getInsignias()) {
                Map<String, Object> iMap = new LinkedHashMap<>();
                iMap.put("id", ins.getId());
                iMap.put("nombre", ins.getNombre());
                iMap.put("iconoUrl", ins.getIconoUrl());
                listaInsignias.add(iMap);
            }
        }
        map.put("insignias", listaInsignias);  
        
        return map;
    }

    /** Devuelve el ID del usuario logueado desde la sesion, o null si no hay sesion. */
    public static Long sessionUserId(HttpSession session) {
        return (Long) session.getAttribute("usuarioId");
    }

    /** Devuelve true si la sesion pertenece a un admin. */
    public static boolean sessionEsAdmin(HttpSession session) {
        return Boolean.TRUE.equals(session.getAttribute("esAdmin"));
    }

    // ── REGISTRO ─────────────────────────────────────────────

    @PostMapping("/registro")
    public ResponseEntity<?> registro(
            @RequestParam("nombreInvocador") String nombreInvocador,
            @RequestParam("email") String email,
            @RequestParam("password") String password,
            @RequestParam("region") String region,
            @RequestParam("liga") String liga,
            @RequestParam(value = "avatar", required = false) MultipartFile avatar,
            @RequestParam(value = "avatarPredeterminado", required = false) String avatarPredeterminado,
            HttpSession session) {
        try {
            Usuario u = usuarioService.registrar(nombreInvocador, email, password, region, liga, avatar, avatarPredeterminado);

            session.setAttribute("usuarioId", u.getId());
            session.setAttribute("esAdmin", Boolean.TRUE.equals(u.getEsAdmin()));
            session.setMaxInactiveInterval(60 * 60 * 24 * 7); // 7 dias

            Map<String, Object> resp = mapearUsuario(u);
            resp.remove("tokenVerificacion");
            return ResponseEntity.ok(resp);

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ── LOGIN / LOGOUT ────────────────────────────────────────

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credenciales, HttpSession session) {
        try {
            Usuario u = usuarioService.login(credenciales.get("email"), credenciales.get("password"));

            session.setAttribute("usuarioId", u.getId());
            session.setAttribute("esAdmin", Boolean.TRUE.equals(u.getEsAdmin()));
            session.setMaxInactiveInterval(60 * 60 * 24 * 7); // 7 dias

            return ResponseEntity.ok(mapearUsuario(u));
        } catch (Exception e) {
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpSession session) {
        session.invalidate();
        return ResponseEntity.ok("Sesion cerrada.");
    }

    // ── VERIFICACION DE EMAIL ─────────────────────────────────

    @GetMapping("/verificar")
    public RedirectView verificar(@RequestParam String token) {
        String resultado = usuarioService.verificarToken(token);
        return switch (resultado) {
            case "OK"            -> new RedirectView("/verificado.html?ok=1");
            case "YA_VERIFICADO" -> new RedirectView("/verificado.html?ok=2");
            default              -> new RedirectView("/verificado.html?ok=0");
        };
    }

    // ── ACTUALIZAR PERFIL ─────────────────────────────────────

    @PutMapping("/perfil/{id}")
    public ResponseEntity<?> actualizarPerfil(
            @PathVariable Long id,
            @RequestParam("nombreInvocador") String nombreInvocador,
            @RequestParam("region") String region,
            @RequestParam("liga") String liga,
            @RequestParam(value = "avatar", required = false) MultipartFile avatar,
            HttpSession session) {

        Long sesionId = sessionUserId(session);
        if (sesionId == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion.");
        }
        if (!sesionId.equals(id)) {
            return ResponseEntity.status(403).body("No tienes permiso para editar este perfil.");
        }

        try {
            Usuario u = usuarioService.actualizarPerfil(id, nombreInvocador, region, liga, avatar);
            return ResponseEntity.ok(mapearUsuario(u));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ── PERFILES PUBLICOS ─────────────────────────────────────

    @GetMapping("/perfil-publico/{id}")
    public ResponseEntity<?> perfilPublicoPorId(@PathVariable Long id) {
        return usuarioRepository.findById(id)
                .<ResponseEntity<?>>map(u -> ResponseEntity.ok(mapearPerfilPublico(u)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/perfil-publico/nombre/{nombre}")
    public ResponseEntity<?> perfilPublicoPorNombre(@PathVariable String nombre) {
        return usuarioRepository.findByNombreInvocador(nombre)
                .<ResponseEntity<?>>map(u -> ResponseEntity.ok(mapearPerfilPublico(u)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── RANKINGS ─────────────────────────────────────────────

    @GetMapping("/rankings")
    public ResponseEntity<?> rankings() {
        java.util.List<Map<String, Object>> topSeguidores = new java.util.ArrayList<>();
        for (Object[] row : followService.topPorSeguidores(5)) {
            Long usuarioId = (Long) row[0];
            Long totalSeg  = (Long) row[1];
            usuarioRepository.findById(usuarioId).ifPresent(u -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", u.getId());
                m.put("nombreInvocador", u.getNombreInvocador());
                m.put("seguidores", totalSeg);
                m.put("rangoForo", u.getRangoForo());
                m.put("region", u.getRegion());
                if (u.getAvatar() != null && u.getAvatar().length > 0)
                    m.put("avatar", Base64.getEncoder().encodeToString(u.getAvatar()));
                topSeguidores.add(m);
            });
        }

        java.util.List<Map<String, Object>> topForo = new java.util.ArrayList<>();
        for (Usuario u : usuarioService.topPorPuntosForo(5)) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("nombreInvocador", u.getNombreInvocador());
            m.put("puntosForo", u.getPuntosForo());
            m.put("rangoForo", u.getRangoForo());
            m.put("region", u.getRegion());
            if (u.getAvatar() != null && u.getAvatar().length > 0)
                m.put("avatar", Base64.getEncoder().encodeToString(u.getAvatar()));
            topForo.add(m);
        }

        return ResponseEntity.ok(Map.of("topSeguidores", topSeguidores, "topForo", topForo));
    }

    // ── LISTA Y BUSQUEDA (requieren sesion) ──────────────────

    @GetMapping("/todos")
    public ResponseEntity<?> obtenerTodos(HttpSession session) {
        if (sessionUserId(session) == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion.");
        }
        try {
            List<Map<String, Object>> lista = usuarioService.obtenerTodos();
            return ResponseEntity.ok(lista);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Error al obtener usuarios");
        }
    }

    @GetMapping("/buscar")
    public ResponseEntity<?> buscarPorNombre(@RequestParam String nombre, HttpSession session) {
        if (sessionUserId(session) == null) {
            return ResponseEntity.status(401).body("Debes iniciar sesion.");
        }
        return usuarioService.buscarPorNombre(nombre)
                .<ResponseEntity<?>>map(u -> {
                    Map<String, Object> pub = new LinkedHashMap<>();
                    pub.put("id",              u.getId());
                    pub.put("nombreInvocador", u.getNombreInvocador());
                    pub.put("region",          u.getRegion());
                    pub.put("liga",            u.getLiga());
                    pub.put("rangoForo",       u.getRangoForo());
                    pub.put("puntosForo",      u.getPuntosForo());
                    return ResponseEntity.ok(pub);
                })
                .orElse(ResponseEntity.notFound().build());
    
    }
}
