package com.lolcito.online.controller;

import com.lolcito.online.model.Comentario;
import com.lolcito.online.model.Post;
import com.lolcito.online.repository.PostRepository;
import com.lolcito.online.repository.UsuarioRepository;
import com.lolcito.online.service.ComentarioService;
import com.lolcito.online.service.NotificacionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/comentarios")
public class ComentarioController {

    @Autowired
    private ComentarioService comentarioService;

    @Autowired
    private NotificacionService notificacionService;

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    // Devuelve árbol de comentarios con respuestas anidadas
    @GetMapping("/{postId}")
    public List<Map<String, Object>> obtener(@PathVariable Long postId) {
        return comentarioService.obtenerArbolPorPost(postId);
    }

    @PostMapping
    public Comentario guardar(@RequestBody Comentario comentario) {
        Comentario guardado = comentarioService.guardar(comentario);
        // Notificar al autor del post
        try {
            Optional<Post> postOpt = postRepository.findById(comentario.getPostId());
            postOpt.ifPresent(post -> {
                usuarioRepository.findByNombreInvocador(post.getUsuario()).ifPresent(autor -> {
                    // No notificar si el comentador es el mismo autor
                    if (!autor.getNombreInvocador().equals(comentario.getUsuario())) {
                        String fragmento = post.getContenido().length() > 40
                                ? post.getContenido().substring(0, 40) + "..."
                                : post.getContenido();
                        notificacionService.notificarComentario(
                                autor.getId(), comentario.getUsuario(), fragmento
                        );
                    }
                });
            });
        } catch (Exception ignored) {}
        return guardado;
    }
}