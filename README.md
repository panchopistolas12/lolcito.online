# ⚔️ Lolcito.online

La comunidad definitiva para jugadores de League of Legends en LAS y LAN.
Busca tu dúo ideal, comparte clips, sube memes y discute sobre el meta en nuestra propia Grieta del Invocador.

## 🚀 Tecnologías Utilizadas

**Backend:**
* Java
* Spring Boot (Web, Data JPA, Mail)
* Base de Datos: MySQL (Alojada en servidor Ubuntu local)

**Frontend:**
* HTML5 / CSS3
* JavaScript (Vanilla JS)
* Fetch API para consumo del backend

## 👥 El Equipo (Créditos)
* **Perro con Sal:** DevOps, Configuración del Servidor Celeron y Base de Datos.
* **Fushiguro03:** Diseño gráfico, Ilustraciones (Teemo).
* **Chita Manchitas (panchopistolas12):** Desarrollo Frontend, Backend y Arquitectura web.

## 🛠️ Cómo ejecutar el proyecto en local

Si eres parte del equipo y quieres correr el proyecto en tu computadora, sigue estos pasos:

1. **Requisitos previos:**
    - Tener instalado Java (JDK 17 o superior).
    - Tener instalado Maven.
    - IDE recomendado: IntelliJ IDEA, Eclipse o VS Code.

2. **Configurar Variables de Entorno:**
   Por seguridad, las credenciales no están en el código. Debes configurar las siguientes variables en tu sistema o en la configuración de ejecución de tu IDE:
    - `DB_URL` = La URL de la base de datos (Ej: `jdbc:mysql://IP_DEL_CELERON:3306/lolcito_db`)
    - `DB_USER` = Usuario de la base de datos
    - `DB_PASSWORD` = Contraseña de la base de datos
    - `MAIL_USER` = Correo para el envío de reportes
    - `MAIL_PASSWORD` = Contraseña de aplicación del correo

3. **Ejecutar:**
   Corre la clase principal `LolcitoOnlineClaudeVersionApplication.java` o ejecuta en la terminal:
   ```bash
   mvn spring-boot:run