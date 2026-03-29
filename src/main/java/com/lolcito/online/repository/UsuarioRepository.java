package com.lolcito.online.repository;

import com.lolcito.online.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmail(String email);
    Optional<Usuario> findByNombreInvocador(String nombreInvocador);
    Optional<Usuario> findByTokenVerificacion(String token);
    boolean existsByEmail(String email);
    boolean existsByNombreInvocador(String nombreInvocador);

    @Query("SELECT u FROM Usuario u ORDER BY u.puntosForo DESC")
    List<Usuario> findTopByPuntosForo();

    @Query(value = """
        SELECT * FROM usuarios ORDER BY
            CASE liga
                WHEN 'CHALLENGER'   THEN 1
                WHEN 'GRANDMASTER'  THEN 2
                WHEN 'MASTER'       THEN 3
                WHEN 'DIAMANTE'     THEN 4
                WHEN 'ESMERALDA'    THEN 5
                WHEN 'PLATINO'      THEN 6
                WHEN 'ORO'          THEN 7
                WHEN 'PLATA'        THEN 8
                WHEN 'BRONCE'       THEN 9
                WHEN 'HIERRO'       THEN 10
                ELSE 11
            END ASC
    """, nativeQuery = true)
    List<Usuario> findTopByElo();
}