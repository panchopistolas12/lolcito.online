package com.lolcito.online.service;

import org.springframework.stereotype.Service;

@Service
public class RangoForoService {

    public String calcularRango(int puntos) {
        if (puntos >= 5000) return "CHALLENGER";
        if (puntos >= 2500) return "MASTER";
        if (puntos >= 1500) return "DIAMANTE";
        if (puntos >= 1000) return "ESMERALDA";
        if (puntos >= 600)  return "PLATINO";
        if (puntos >= 300)  return "ORO";
        if (puntos >= 150)  return "PLATA";
        if (puntos >= 50)   return "BRONCE";
        return "HIERRO";
    }

    public void sumarPuntos(com.lolcito.online.model.Usuario usuario, int puntos) {
        int total = (usuario.getPuntosForo() == null ? 0 : usuario.getPuntosForo()) + puntos;
        usuario.setPuntosForo(total);
        usuario.setRangoForo(calcularRango(total));
    }
}