package com.lolcito.online.repository;

import com.lolcito.online.model.Post;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PostRepository extends JpaRepository<Post, Long> {

    List<Post> findByTipoOrderByFechaCreacionDesc(String tipo);
    List<Post> findAllByOrderByFechaCreacionDesc();
    List<Post> findByUsuarioOrderByFechaCreacionDesc(String usuario);

    // Feed personalizado: posts de usuarios que el usuario sigue
    // Se filtra por sus IDs de usuario (nombres de invocador vienen del join)
    @Query("SELECT p FROM Post p WHERE p.usuario IN :nombres AND p.tipo != 'BUSQUEDA_DUO' ORDER BY p.fechaCreacion DESC")
    List<Post> findFeedPersonalizado(@Param("nombres") List<String> nombresInvocador);

    @Query("SELECT p FROM Post p WHERE p.tipo = 'BUSQUEDA_DUO' " +
            "AND (:region IS NULL OR p.region = :region) " +
            "AND (:elo IS NULL OR p.rango = :elo) " +
            "AND (:rol IS NULL OR p.rol = :rol) " +
            "ORDER BY p.fechaCreacion DESC")
    List<Post> buscarDuos(
            @Param("region") String region,
            @Param("elo") String elo,
            @Param("rol") String rol
    );
}