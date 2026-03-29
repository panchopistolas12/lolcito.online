package com.lolcito.online.controller;

import com.lolcito.online.model.Evento;
import com.lolcito.online.repository.EventoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/eventos")
public class EventoController {

    @Autowired private EventoRepository eventoRepository;

    @GetMapping("/activos")
    public ResponseEntity<List<Evento>> obtenerEventosActivos() {
        return ResponseEntity.ok(eventoRepository.findEventosActivosYFuturos(LocalDateTime.now()));
    }

    @PostMapping("/crear")
    public ResponseEntity<Evento> crearEvento(@RequestBody Evento evento) {
        return ResponseEntity.ok(eventoRepository.save(evento));
    }
}
