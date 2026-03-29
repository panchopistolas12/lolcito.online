package com.lolcito.online.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "insignias")
public class Insignia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String nombre; // Ej: "Primera Sangre", "Veterano"

    private String descripcion;
    
    private String iconoUrl; // Ruta de la imagen o icono de la insignia
}
