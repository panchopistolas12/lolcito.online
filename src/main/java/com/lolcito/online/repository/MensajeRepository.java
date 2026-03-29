package com.lolcito.online.repository;

import com.lolcito.online.model.Mensaje;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MensajeRepository extends JpaRepository<Mensaje, Long> {

    // Historial completo de conversación entre dos usuarios
    @Query("""
        SELECT m FROM Mensaje m
        WHERE (m.emisorId = :a AND m.receptorId = :b)
           OR (m.emisorId = :b AND m.receptorId = :a)
        ORDER BY m.fechaEnvio ASC
    """)
    List<Mensaje> findConversacion(@Param("a") Long a, @Param("b") Long b);

    // Lista de usuarios con quienes tengo conversación (último mensaje de cada uno)
    @Query("""
        SELECT DISTINCT CASE
            WHEN m.emisorId = :userId THEN m.receptorId
            ELSE m.emisorId
        END
        FROM Mensaje m
        WHERE m.emisorId = :userId OR m.receptorId = :userId
    """)
    List<Long> findContactoIds(@Param("userId") Long userId);

    // Mensajes no leídos para un usuario
    long countByReceptorIdAndLeidoFalse(Long receptorId);

    // Marcar como leídos todos los mensajes de un emisor a un receptor
    @Query("SELECT m FROM Mensaje m WHERE m.emisorId = :emisorId AND m.receptorId = :receptorId AND m.leido = false")
    List<Mensaje> findNoLeidos(@Param("emisorId") Long emisorId, @Param("receptorId") Long receptorId);
}