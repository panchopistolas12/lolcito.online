package com.lolcito.online.service;

import com.lolcito.online.model.Post;
import com.lolcito.online.model.Usuario;
import com.lolcito.online.repository.PostRepository;
import com.lolcito.online.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.*;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.ResponseEntity;
import java.util.Optional;


@Service

public class PostService {

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;
    @Autowired
    private RangoForoService rangoForoService;

    @Autowired
    @Lazy
    private NotificacionService notificacionService;

    public Post crearPost(String usuario, String rango, String contenido, String tipo,
                          String region, String rol, String discordId,
                          MultipartFile imagen) throws IOException {
        Post post = new Post();
        post.setUsuario(usuario);
        post.setRango(rango);
        post.setContenido(contenido);
        post.setTipo(tipo);
        post.setRegion(region);
        post.setRol(rol);
        post.setDiscordId(discordId);

        if (imagen != null && !imagen.isEmpty()) {
            post.setImagen(imagen.getBytes());
        }
        // Sumar puntos por publicar
        usuarioRepository.findByNombreInvocador(usuario).ifPresent(u -> {
            rangoForoService.sumarPuntos(u, 10);
            usuarioRepository.save(u);
        });
        return postRepository.save(post);
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public List<Map<String, Object>> obtenerPosts(String tipo, String region,
                                                  String elo, String rol, Long usuarioId) {
        List<Post> posts;

        if ("BUSQUEDA_DUO".equals(tipo)) {
            if (region != null && region.isEmpty()) region = null;
            if (elo != null && elo.isEmpty()) elo = null;
            if (rol != null && rol.isEmpty()) rol = null;
            posts = postRepository.buscarDuos(region, elo, rol);
        } else if (tipo != null && !tipo.isEmpty() && !tipo.equals("TODO")) {
            posts = postRepository.findByTipoOrderByFechaCreacionDesc(tipo);
        } else {
            posts = postRepository.findAllByOrderByFechaCreacionDesc();
        }

        List<Map<String, Object>> respuesta = new ArrayList<>();
        for (Post p : posts) {
            if (p.getReportes() != null && p.getReportes() >= 3) continue;

            Map<String, Object> map = new HashMap<>();
            map.put("id", p.getId());
            map.put("usuario", p.getUsuario());
            map.put("rango", p.getRango());
            map.put("contenido", p.getContenido());
            map.put("tipo", p.getTipo());
            map.put("likesGG", p.getLikesGG());
            map.put("likesFF", p.getLikesFF());
            map.put("rol", p.getRol());
            // discordId solo se expone en tarjetas de duo, no en feed general
            if ("BUSQUEDA_DUO".equals(p.getTipo())) {
                map.put("discordId", p.getDiscordId());
            }
            map.put("region", p.getRegion());
            map.put("fechaCreacion", p.getFechaCreacion());

            if (p.getImagen() != null && p.getImagen().length > 0) {
                map.put("imagenBase64", Base64.getEncoder().encodeToString(p.getImagen()));
            }

            Optional<Usuario> autor = usuarioRepository.findByNombreInvocador(p.getUsuario());
            autor.ifPresent(u -> {
                map.put("autorId", u.getId());
                if (u.getAvatar() != null) {
                    map.put("autorAvatar", Base64.getEncoder().encodeToString(u.getAvatar()));
                }
                map.put("rangoForo", u.getRangoForo());
                map.put("puntosForo", u.getPuntosForo());
            });

            // Estado de voto del usuario actual
            if (usuarioId != null) {
                if (p.getUsuariosGG().contains(usuarioId)) map.put("miVoto", "GG");
                else if (p.getUsuariosFF().contains(usuarioId)) map.put("miVoto", "FF");
            }

            respuesta.add(map);
        }
        return respuesta;
    }

    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> darLike(Long id, String tipo, String quien, Long usuarioId) {
        if (usuarioId == null) {
            return org.springframework.http.ResponseEntity.status(401).body("Debes iniciar sesión para votar.");
        }
        Optional<Post> optPost = postRepository.findById(id);
        if (optPost.isEmpty()) return org.springframework.http.ResponseEntity.notFound().build();
        Post p = optPost.get();

        switch (tipo) {
            case "GG" -> {
                if (p.getUsuariosGG().contains(usuarioId))
                    return org.springframework.http.ResponseEntity.badRequest().body("Ya diste GG a este post.");
                // Si tenía FF, quitarlo primero
                if (p.getUsuariosFF().remove(usuarioId))
                    p.setLikesFF(Math.max(0, p.getLikesFF() - 1));
                p.getUsuariosGG().add(usuarioId);
                p.setLikesGG(p.getLikesGG() + 1);
                usuarioRepository.findByNombreInvocador(p.getUsuario()).ifPresent(u -> {
                    rangoForoService.sumarPuntos(u, 5);
                    usuarioRepository.save(u);
                    String nombreQuien = (quien != null && !quien.isEmpty()) ? quien : "Alguien";
                    if (!nombreQuien.equals(u.getNombreInvocador())) {
                        String fragmento = p.getContenido().length() > 40
                                ? p.getContenido().substring(0, 40) + "..." : p.getContenido();
                        notificacionService.notificarLike(u.getId(), nombreQuien, fragmento);
                    }
                });
            }
            case "FF" -> {
                if (p.getUsuariosFF().contains(usuarioId))
                    return org.springframework.http.ResponseEntity.badRequest().body("Ya diste FF a este post.");
                if (p.getUsuariosGG().remove(usuarioId))
                    p.setLikesGG(Math.max(0, p.getLikesGG() - 1));
                p.getUsuariosFF().add(usuarioId);
                p.setLikesFF(p.getLikesFF() + 1);
            }
            case "UNDO_GG" -> {
                if (!p.getUsuariosGG().remove(usuarioId))
                    return org.springframework.http.ResponseEntity.badRequest().body("No habías dado GG.");
                p.setLikesGG(Math.max(0, p.getLikesGG() - 1));
            }
            case "UNDO_FF" -> {
                if (!p.getUsuariosFF().remove(usuarioId))
                    return org.springframework.http.ResponseEntity.badRequest().body("No habías dado FF.");
                p.setLikesFF(Math.max(0, p.getLikesFF() - 1));
            }
        }
        postRepository.save(p);
        return org.springframework.http.ResponseEntity.ok().build();
    }

    public String reportar(Long id, Long usuarioId, String razon, String motivo) {
        Post p = postRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Post no encontrado."));

        if (p.getUsuariosReportaron().contains(usuarioId)) {
            throw new RuntimeException("¡Ya has reportado este post!");
        }

        p.getUsuariosReportaron().add(usuarioId);
        postRepository.save(p);
        return "Reporte recibido. Total: " + p.getReportes();
    }

    public void borrar(Long id, String usuario) {
        Post p = postRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Post no encontrado."));
        if (!p.getUsuario().equals(usuario)) {
            throw new RuntimeException("No tienes permiso para borrar este post.");
        }
        postRepository.deleteById(id);
    }

    // Versión segura: valida por ID real del usuario, no por nombre
    public void borrarPorId(Long postId, Long usuarioId) {
        Post p = postRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post no encontrado."));
        Usuario autor = usuarioRepository.findByNombreInvocador(p.getUsuario())
                .orElseThrow(() -> new RuntimeException("Autor no encontrado."));
        if (!autor.getId().equals(usuarioId)) {
            throw new RuntimeException("No tienes permiso para borrar este post.");
        }
        postRepository.deleteById(postId);
    }
    public Optional<Map<String, Object>> obtenerPostPorId(Long id) {
        return postRepository.findById(id).map(post -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", post.getId());
            map.put("usuario", post.getUsuario());
            map.put("contenido", post.getContenido());
            map.put("tipo", post.getTipo());
            map.put("rango", post.getRango());
            map.put("likesGG", post.getLikesGG());
            map.put("likesFF", post.getLikesFF());
            map.put("fechaCreacion", post.getFechaCreacion());
            if (post.getImagen() != null) {
                map.put("imagenBase64", Base64.getEncoder().encodeToString(post.getImagen()));
            }
            usuarioRepository.findByNombreInvocador(post.getUsuario()).ifPresent(u -> {
                map.put("autorId", u.getId());
                if (u.getAvatar() != null) {
                    map.put("autorAvatar", Base64.getEncoder().encodeToString(u.getAvatar()));
                }
                map.put("rangoForo", u.getRangoForo());
                map.put("puntosForo", u.getPuntosForo());
            });
            return map;
        });
    }
    public List<Map<String, Object>> obtenerPostsPorUsuarioId(Long usuarioId) {
        return usuarioRepository.findById(usuarioId).map(u -> {
            List<Post> posts = postRepository.findByUsuarioOrderByFechaCreacionDesc(u.getNombreInvocador());
            List<Map<String, Object>> respuesta = new ArrayList<>();
            for (Post p : posts) {
                if (p.getReportes() != null && p.getReportes() >= 3) continue;
                Map<String, Object> map = new HashMap<>();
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
                respuesta.add(map);
            }
            return respuesta;
        }).orElse(Collections.emptyList());
    }

}