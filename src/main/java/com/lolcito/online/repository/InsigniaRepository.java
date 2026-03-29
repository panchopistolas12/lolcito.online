package com.lolcito.online.repository;

import com.lolcito.online.model.Insignia;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface InsigniaRepository extends JpaRepository<Insignia, Long> {
    Optional<Insignia> findByNombre(String nombre);
}
