package com.lolcito.online.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "posts")
public class Post {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String usuario;

    private String rango;
    private String region;

    @Column(length = 500, nullable = false)
    private String contenido;

    @Column(nullable = false)
    private String tipo;

    private String rol;
    private String discordId;

    private Integer likesGG = 0;
    private Integer likesFF = 0;

    @Lob
    @Column(columnDefinition = "LONGBLOB")
    private byte[] imagen;

    private LocalDateTime fechaCreacion;

    @ElementCollection
    @CollectionTable(name = "post_reportes", joinColumns = @JoinColumn(name = "post_id"))
    @Column(name = "usuario_id")
    private Set<Long> usuariosReportaron = new HashSet<>();

    @ElementCollection
    @CollectionTable(name = "post_likes_gg", joinColumns = @JoinColumn(name = "post_id"))
    @Column(name = "usuario_id")
    private Set<Long> usuariosGG = new HashSet<>();

    @ElementCollection
    @CollectionTable(name = "post_likes_ff", joinColumns = @JoinColumn(name = "post_id"))
    @Column(name = "usuario_id")
    private Set<Long> usuariosFF = new HashSet<>();

    @PrePersist
    public void prePersist() {
        this.fechaCreacion = LocalDateTime.now();
        if (this.likesGG == null) this.likesGG = 0;
        if (this.likesFF == null) this.likesFF = 0;
    }

    public Integer getReportes() { return usuariosReportaron.size(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getUsuario() { return usuario; }
    public void setUsuario(String usuario) { this.usuario = usuario; }
    public String getRango() { return rango; }
    public void setRango(String rango) { this.rango = rango; }
    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }
    public String getContenido() { return contenido; }
    public void setContenido(String contenido) { this.contenido = contenido; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public String getRol() { return rol; }
    public void setRol(String rol) { this.rol = rol; }
    public String getDiscordId() { return discordId; }
    public void setDiscordId(String discordId) { this.discordId = discordId; }
    public Integer getLikesGG() { return likesGG; }
    public void setLikesGG(Integer likesGG) { this.likesGG = likesGG; }
    public Integer getLikesFF() { return likesFF; }
    public void setLikesFF(Integer likesFF) { this.likesFF = likesFF; }
    public byte[] getImagen() { return imagen; }
    public void setImagen(byte[] imagen) { this.imagen = imagen; }
    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
    public void setFechaCreacion(LocalDateTime f) { this.fechaCreacion = f; }
    public Set<Long> getUsuariosReportaron() { return usuariosReportaron; }
    public void setUsuariosReportaron(Set<Long> u) { this.usuariosReportaron = u; }
    public Set<Long> getUsuariosGG() { return usuariosGG; }
    public void setUsuariosGG(Set<Long> u) { this.usuariosGG = u; }
    public Set<Long> getUsuariosFF() { return usuariosFF; }
    public void setUsuariosFF(Set<Long> u) { this.usuariosFF = u; }
}