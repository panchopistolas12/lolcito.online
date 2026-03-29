package com.lolcito.online.repository;

import com.lolcito.online.model.Follow;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FollowRepository extends JpaRepository<Follow, Long> {

    // ¿Ya sigue a este usuario?
    Optional<Follow> findBySeguidorIdAndSeguidoId(Long seguidorId, Long seguidoId);

    boolean existsBySeguidorIdAndSeguidoId(Long seguidorId, Long seguidoId);

    // IDs de usuarios que sigo
    @Query("SELECT f.seguidoId FROM Follow f WHERE f.seguidorId = :seguidorId")
    List<Long> findSeguidosIds(@Param("seguidorId") Long seguidorId);

    // Cuántos seguidores tiene un usuario
    long countBySeguidoId(Long seguidoId);

    // Cuántos sigue un usuario
    long countBySeguidorId(Long seguidorId);

    // Top usuarios por cantidad de seguidores
    @Query("SELECT f.seguidoId, COUNT(f) as total FROM Follow f GROUP BY f.seguidoId ORDER BY total DESC")
    List<Object[]> findTopSeguidoIds();
}