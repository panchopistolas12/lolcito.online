package com.lolcito.online.controller;

import com.lolcito.online.model.Insignia;
import com.lolcito.online.service.InsigniaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/insignias")
public class InsigniaController {

    @Autowired private InsigniaService insigniaService;

    @PostMapping("/crear")
    public ResponseEntity<?> crearInsignia(@RequestBody Map<String, String> datos) {
        try {
            Insignia nueva = insigniaService.crearInsignia(
                    datos.get("nombre"), 
                    datos.get("descripcion"), 
                    datos.get("iconoUrl")
            );
            return ResponseEntity.ok(nueva);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/todas")
    public ResponseEntity<?> obtenerTodas() {
        return ResponseEntity.ok(insigniaService.obtenerTodas());
    }

    @PostMapping("/otorgar")
    public ResponseEntity<?> otorgarInsignia(@RequestBody Map<String, Long> ids) {
        try {
            insigniaService.otorgarInsigniaAUsuario(ids.get("usuarioId"), ids.get("insigniaId"));
            return ResponseEntity.ok("Insignia otorgada con éxito");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
