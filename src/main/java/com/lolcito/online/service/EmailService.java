package com.lolcito.online.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Value("${app.url}")
    private String appUrl;

    public void enviarVerificacion(String destinatario, String nombreInvocador, String token) {
        try {
            MimeMessage mensaje = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mensaje, true, "UTF-8");

            helper.setFrom("noreply.lolcito@gmail.com", "Lolcito.online");
            helper.setTo(destinatario);
            helper.setSubject("⚔️ Verificá tu cuenta en Lolcito.online");

            String link = appUrl + "/api/auth/verificar?token=" + token;

            String html = """
                <!DOCTYPE html>
                <html lang="es">
                <head><meta charset="UTF-8"></head>
                <body style="margin:0;padding:0;background:#0a1628;font-family:'Segoe UI',Arial,sans-serif;">
                  <div style="max-width:520px;margin:40px auto;background:#0b1a27;border:1px solid rgba(200,155,60,0.3);border-radius:16px;overflow:hidden;">
                    
                    <!-- Header -->
                    <div style="background:linear-gradient(135deg,#0a1628 0%%,#1a2f4a 100%%);padding:32px 32px 24px;text-align:center;border-bottom:1px solid rgba(200,155,60,0.2);">
                      <img src="https://lolcito.online/shaco.png" width="48" height="48" alt="Shaco" style="border-radius:50%%;margin-bottom:12px;" onerror="this.style.display='none'">
                      <h1 style="color:#c89b3c;font-size:1.6rem;margin:0;letter-spacing:2px;">LOLCITO<span style="color:#0ac8b9">.ONLINE</span></h1>
                    </div>
                    
                    <!-- Body -->
                    <div style="padding:32px;">
                      <h2 style="color:#dde3ea;font-size:1.2rem;margin:0 0 12px;">¡Hola, <strong style="color:#0ac8b9">%s</strong>! 👋</h2>
                      <p style="color:#8fa3b1;font-size:0.95rem;line-height:1.6;margin:0 0 24px;">
                        Gracias por unirte a la comunidad. Solo falta un paso: confirmá tu correo para entrar a La Grieta.
                      </p>
                      
                      <div style="text-align:center;margin:28px 0;">
                        <a href="%s" style="
                          display:inline-block;
                          background:linear-gradient(135deg,#0ac8b9,#0a9e92);
                          color:#0a1628;
                          font-weight:700;
                          font-size:1rem;
                          padding:14px 36px;
                          border-radius:10px;
                          text-decoration:none;
                          letter-spacing:0.5px;
                        ">⚔️ Verificar mi cuenta</a>
                      </div>
                      
                      <p style="color:#4a5a6a;font-size:0.8rem;text-align:center;margin:16px 0 0;">
                        Si no creaste esta cuenta, puedes ignorar este correo.<br>
                        El link expira en <strong style="color:#c89b3c">24 horas</strong>.
                      </p>
                    </div>
                    
                    <!-- Footer -->
                    <div style="padding:16px 32px;background:rgba(0,0,0,0.2);text-align:center;border-top:1px solid rgba(255,255,255,0.05);">
                      <p style="color:#2a3a4a;font-size:0.75rem;margin:0;">Lolcito.online no está afiliado con Riot Games.</p>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(nombreInvocador, link);

            helper.setText(html, true);
            mailSender.send(mensaje);

        } catch (Exception e) {
            System.err.println("[EMAIL] Error al enviar verificación a " + destinatario + ": " + e.getMessage());
        }
    }

    public void enviarBienvenida(String destinatario, String nombreInvocador) {
        try {
            MimeMessage mensaje = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mensaje, true, "UTF-8");

            helper.setFrom("noreply.lolcito@gmail.com", "Lolcito.online");
            helper.setTo(destinatario);
            helper.setSubject("✅ ¡Cuenta verificada! Bienvenido a Lolcito.online");

            String html = """
                <!DOCTYPE html>
                <html lang="es">
                <body style="margin:0;padding:0;background:#0a1628;font-family:'Segoe UI',Arial,sans-serif;">
                  <div style="max-width:520px;margin:40px auto;background:#0b1a27;border:1px solid rgba(10,200,185,0.3);border-radius:16px;overflow:hidden;">
                    <div style="background:linear-gradient(135deg,#0a1628,#1a2f4a);padding:32px;text-align:center;border-bottom:1px solid rgba(10,200,185,0.2);">
                      <h1 style="color:#c89b3c;font-size:1.6rem;margin:0;letter-spacing:2px;">LOLCITO<span style="color:#0ac8b9">.ONLINE</span></h1>
                    </div>
                    <div style="padding:32px;text-align:center;">
                      <div style="font-size:3rem;margin-bottom:16px;">⚔️</div>
                      <h2 style="color:#0ac8b9;font-size:1.3rem;margin:0 0 12px;">¡Ya eres parte de La Grieta, <strong>%s</strong>!</h2>
                      <p style="color:#8fa3b1;font-size:0.95rem;line-height:1.6;margin:0 0 24px;">
                        Tu cuenta está verificada. Puedes publicar, buscar duo, seguir invocadores y chatear con la comunidad.
                      </p>
                      <a href="%s" style="
                        display:inline-block;background:#c89b3c;color:#0a1628;
                        font-weight:700;padding:12px 32px;border-radius:10px;
                        text-decoration:none;font-size:0.95rem;
                      ">🔥 Ir a La Grieta</a>
                    </div>
                  </div>
                </body>
                </html>
                """.formatted(nombreInvocador, appUrl);

            helper.setText(html, true);
            mailSender.send(mensaje);

        } catch (Exception e) {
            System.err.println("[EMAIL] Error al enviar bienvenida: " + e.getMessage());
        }
    }
    public void enviarSugerencia(String autor, String mensaje) {
        try {
            org.springframework.mail.SimpleMailMessage mail = new org.springframework.mail.SimpleMailMessage();

            // ¡ESTA ES LA LÍNEA NUEVA QUE FALTA!
            // Debe ser exactamente el mismo correo de tu application.properties
            mail.setFrom("lolcito.online@gmail.com");

            // El resto del código queda igual
            mail.setTo("lolcito.online@gmail.com");
            mail.setSubject("💡 Nueva sugerencia de La Grieta: " + autor);
            mail.setText("El invocador " + autor + " ha enviado la siguiente idea:\n\n" + mensaje);

            mailSender.send(mail);
        } catch (Exception e) {
            System.err.println("Error al enviar el correo de sugerencia: " + e.getMessage());
        }
    }
}