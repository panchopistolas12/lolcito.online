package com.lolcito.online.repository;

import com.lolcito.online.model.Evento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface EventoRepository extends JpaRepository<Evento, Long> {
    
    @Query("SELECT e FROM Evento e WHERE e.fechaFin >= :ahora ORDER BY e.fechaInicio ASC")
    List<Evento> findEventosActivosYFuturos(@Param("ahora") LocalDateTime ahora);
}
