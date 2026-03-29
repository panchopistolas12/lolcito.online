package com.lolcito.online.model;

import jakarta.persistence.*;

@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String password;

    // Aquí está la corrección: una sola variable con ambas reglas (unique y nullable)
    @Column(unique = true, nullable = false)
    private String nombreInvocador;

    private String region;
    private String liga;

    @Lob
    @Column(columnDefinition = "LONGBLOB")
    private byte[] avatar;

    private Boolean esAdmin = false;

    // ── VERIFICACIÓN DE EMAIL ──────────────────────
    private Boolean verificado = false;

    @Column(length = 64)
    private String tokenVerificacion;


    // ── RANGO FORO ─────────────────────────────────
    private Integer puntosForo = 0;
    private String rangoForo = "HIERRO";

    // ── GETTERS Y SETTERS ──────────────────────────
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getNombreInvocador() { return nombreInvocador; }
    public void setNombreInvocador(String n) { this.nombreInvocador = n; }

    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }

    public String getLiga() { return liga; }
    public void setLiga(String liga) { this.liga = liga; }

    public byte[] getAvatar() { return avatar; }
    public void setAvatar(byte[] avatar) { this.avatar = avatar; }

    public Boolean getEsAdmin() { return esAdmin; }
    public void setEsAdmin(Boolean esAdmin) { this.esAdmin = esAdmin; }

    public Boolean getVerificado() { return verificado; }
    public void setVerificado(Boolean verificado) { this.verificado = verificado; }

    public String getTokenVerificacion() { return tokenVerificacion; }
    public void setTokenVerificacion(String tokenVerificacion) { this.tokenVerificacion = tokenVerificacion; }

    public Integer getPuntosForo() { return puntosForo; }
    public void setPuntosForo(Integer puntosForo) { this.puntosForo = puntosForo; }

    public String getRangoForo() { return rangoForo; }
    public void setRangoForo(String rangoForo) { this.rangoForo = rangoForo; }
    // ── INVENTARIO DE INSIGNIAS ────────────────────
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "usuario_insignias",
        joinColumns = @JoinColumn(name = "usuario_id"),
        inverseJoinColumns = @JoinColumn(name = "insignia_id")
    )
    private java.util.Set<Insignia> insignias = new java.util.HashSet<>();
    public java.util.Set<Insignia> getInsignias() {
        return insignias;
    }

    public void setInsignias(java.util.Set<Insignia> insignias) {
        this.insignias = insignias;
    }
}
