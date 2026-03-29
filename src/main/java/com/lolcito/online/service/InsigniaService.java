package com.lolcito.online.service;

import com.lolcito.online.model.Insignia;
import com.lolcito.online.model.Usuario;
import com.lolcito.online.repository.InsigniaRepository;
import com.lolcito.online.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class InsigniaService {

    @Autowired private InsigniaRepository insigniaRepository;
    @Autowired private UsuarioRepository usuarioRepository;

    public Insignia crearInsignia(String nombre, String descripcion, String iconoUrl) {
        Insignia insignia = new Insignia();
        insignia.setNombre(nombre);
        insignia.setDescripcion(descripcion);
        insignia.setIconoUrl(iconoUrl);
        return insigniaRepository.save(insignia);
    }

    public List<Insignia> obtenerTodas() {
        return insigniaRepository.findAll();
    }

    @Transactional
    public void otorgarInsigniaAUsuario(Long usuarioId, Long insigniaId) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
        Insignia insignia = insigniaRepository.findById(insigniaId)
                .orElseThrow(() -> new RuntimeException("Insignia no encontrada"));

        usuario.getInsignias().add(insignia);
        usuarioRepository.save(usuario);
    }
}
