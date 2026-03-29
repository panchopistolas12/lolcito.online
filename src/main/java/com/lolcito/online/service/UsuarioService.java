package com.lolcito.online.service;

import com.lolcito.online.model.Usuario;
import com.lolcito.online.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class UsuarioService {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private EmailService emailService;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    // Campeones permitidos como avatar predeterminado
    private static final java.util.Set<String> AVATARES_VALIDOS = java.util.Set.of(
            "teemo", "tristana", "veigar", "heimerdinger", "rumble"
    );

    public Usuario registrar(String nombreInvocador, String email, String password,
                             String region, String liga, MultipartFile avatar,
                             String avatarPredeterminado) throws IOException {
        if (usuarioRepository.existsByEmail(email)) {
            throw new RuntimeException("El email ya está registrado.");
        }
        if (usuarioRepository.existsByNombreInvocador(nombreInvocador)) {
            throw new RuntimeException("Ese nombre de invocador ya está en uso.");
        }

        Usuario usuario = new Usuario();
        usuario.setNombreInvocador(nombreInvocador);
        usuario.setEmail(email);
        usuario.setPassword(passwordEncoder.encode(password));
        usuario.setRegion(region);
        usuario.setLiga(liga);
        usuario.setVerificado(true); // En producción cambiar a false y activar email

        // Generar token único de verificación
        String token = UUID.randomUUID().toString().replace("-", "");
        usuario.setTokenVerificacion(token);

        if (avatar != null && !avatar.isEmpty()) {
            // Foto propia subida por el usuario
            usuario.setAvatar(avatar.getBytes());
        } else if (avatarPredeterminado != null && AVATARES_VALIDOS.contains(avatarPredeterminado)) {
            // Cargar el webp del campeón elegido desde los recursos estáticos
            try {
                org.springframework.core.io.ClassPathResource res =
                        new org.springframework.core.io.ClassPathResource("static/" + avatarPredeterminado + ".webp");
                usuario.setAvatar(res.getInputStream().readAllBytes());
            } catch (Exception e) {
                // Si no encuentra el archivo, queda sin avatar (se muestra teemo.webp en el frontend)
                System.err.println("[AVATAR] No se encontró el archivo: " + avatarPredeterminado + ".webp");
            }
        }

        Usuario guardado = usuarioRepository.save(usuario);

        // Email desactivado en desarrollo local
        // new Thread(() -> emailService.enviarVerificacion(email, nombreInvocador, token)).start();

        return guardado;
    }

    public Usuario login(String email, String password) {
        Usuario usuario = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Credenciales incorrectas."));

        if (!passwordEncoder.matches(password, usuario.getPassword())) {
            throw new RuntimeException("Credenciales incorrectas.");
        }

        // En producción descomentar esto:
        // if (!Boolean.TRUE.equals(usuario.getVerificado())) {
        //     throw new RuntimeException("Debés verificar tu correo antes de ingresar.");
        // }

        return usuario;
    }

    public String verificarToken(String token) {
        Optional<Usuario> opt = usuarioRepository.findByTokenVerificacion(token);
        if (opt.isEmpty()) {
            return "INVALIDO";
        }
        Usuario usuario = opt.get();
        if (Boolean.TRUE.equals(usuario.getVerificado())) {
            return "YA_VERIFICADO";
        }
        usuario.setVerificado(true);
        usuario.setTokenVerificacion(null); // limpiar token usado
        usuarioRepository.save(usuario);

        // Enviar email de bienvenida
        new Thread(() -> emailService.enviarBienvenida(
                usuario.getEmail(), usuario.getNombreInvocador()
        )).start();

        return "OK";
    }

    public Usuario actualizarPerfil(Long id, String nombreInvocador, String region,
                                    String liga, MultipartFile avatar) throws IOException {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado."));

        // Validar nombre duplicado solo si cambió
        if (!usuario.getNombreInvocador().equals(nombreInvocador) &&
                usuarioRepository.existsByNombreInvocador(nombreInvocador)) {
            throw new RuntimeException("Ese nombre de invocador ya está en uso.");
        }

        usuario.setNombreInvocador(nombreInvocador);
        usuario.setRegion(region);
        usuario.setLiga(liga);

        if (avatar != null && !avatar.isEmpty()) {
            usuario.setAvatar(avatar.getBytes());
        }
        return usuarioRepository.save(usuario);
    }

    public Optional<Usuario> buscarPorNombre(String nombreInvocador) {
        return usuarioRepository.findByNombreInvocador(nombreInvocador);
    }

    public List<Map<String, Object>> obtenerTodos() {
        return usuarioRepository.findAll().stream()
                .filter(u -> Boolean.TRUE.equals(u.getVerificado()))
                .map(u -> {
                    Map<String, Object> map = new LinkedHashMap<>();
                    map.put("id", u.getId());
                    map.put("nombreInvocador", u.getNombreInvocador());
                    map.put("liga", u.getLiga());
                    map.put("region", u.getRegion());
                    if (u.getAvatar() != null) {
                        map.put("avatar", Base64.getEncoder().encodeToString(u.getAvatar()));
                    }
                    return map;
                }).toList();
    }

    public List<Usuario> topPorElo(int limit) {
        return usuarioRepository.findTopByElo().stream().limit(limit).toList();
    }

    public List<Usuario> topPorPuntosForo(int limit) {
        return usuarioRepository.findTopByPuntosForo().stream().limit(limit).toList();
    }
}