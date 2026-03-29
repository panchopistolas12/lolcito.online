package com.lolcito.online.repository;

import com.lolcito.online.model.Comentario;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComentarioRepository extends JpaRepository<Comentario, Long> {
    List<Comentario> findByPostIdOrderByFechaCreacionAsc(Long postId);
    List<Comentario> findByParentIdOrderByFechaCreacionAsc(Long parentId);
}