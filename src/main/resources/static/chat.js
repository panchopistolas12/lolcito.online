/* ============================================
   LOLCITO.ONLINE — chat.js
   Sistema de Mensajes Directos
   ============================================ */

let chatAbierto = false;
let contactoActual = null; // { id, nombre, avatar, liga }
let pollInterval = null;

// ── INICIALIZAR ──────────────────────────────
function iniciarChat() {
    if (!usuarioActual) return;

    // Mostrar badge si hay mensajes no leídos
    actualizarBadgeMensajes();

    // Polling liviano cada 15 segundos para badge
    setInterval(actualizarBadgeMensajes, 15000);

    // Si venimos desde perfil.html con un contacto pendiente, abrir el chat directo
    const pendiente = sessionStorage.getItem('abrir_chat_con');
    if (pendiente) {
        sessionStorage.removeItem('abrir_chat_con');
        try {
            const contacto = JSON.parse(pendiente);
            setTimeout(() => {
                abrirPanelChat();
                setTimeout(() => abrirConversacion(contacto), 200);
            }, 300);
        } catch { /* silencioso */ }
    }
}

// ── ABRIR / CERRAR PANEL ─────────────────────
window.abrirPanelChat = function () {
    if (!usuarioActual) { abrirModal('modal-auth'); return; }
    document.getElementById('chat-panel').classList.add('open');
    document.getElementById('chat-overlay').classList.add('active');
    const shaco = document.getElementById('btn-suggestion');
    if (shaco) shaco.style.display = 'none';
    chatAbierto = true;
    cargarContactos();
    // Cargar lista de usuarios para búsqueda si aún no se cargó
    if (_todosUsuarios.length === 0) cargarTodosUsuarios();
}

window.cerrarPanelChat = function () {
    document.getElementById('chat-panel').classList.remove('open');
    document.getElementById('chat-overlay').classList.remove('active');
    const shaco = document.getElementById('btn-suggestion');
    if (shaco) shaco.style.display = 'flex';
    chatAbierto = false;
    detenerPolling();
}

// ── BADGE DE NO LEÍDOS ───────────────────────
async function actualizarBadgeMensajes() {
    if (!usuarioActual) return;
    try {
        const res = await fetch(`/api/mensajes/noleidos/${usuarioActual.id}`);
        const data = await res.json();
        const badge = document.getElementById('chat-badge');
        if (data.total > 0) {
            badge.textContent = data.total > 9 ? '9+' : data.total;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    } catch { /* silencioso */ }
}

// ── CARGAR CONTACTOS ─────────────────────────
async function cargarContactos() {
    mostrarVista('contactos');
    const lista = document.getElementById('chat-contacts-list');
    lista.innerHTML = '<div class="chat-empty"><span>⏳</span>Cargando...</div>';

    try {
        const res = await fetch(`/api/mensajes/contactos/${usuarioActual.id}`);
        const contactos = await res.json();
        lista.innerHTML = '';

        if (contactos.length === 0) {
            lista.innerHTML = `
                <div class="chat-empty">
                    <span>✉️</span>
                    Ninguna conversación aún.<br>
                    <small style="opacity:0.6;">Busca un invocador abajo para empezar.</small>
                </div>`;
            return;
        }

        contactos.forEach(c => {
            const div = document.createElement('div');
            div.className = 'chat-contact';
            const avatarSrc = c.avatar ? `data:image/jpeg;base64,${c.avatar}` : 'teemo.webp';
            const preview = c.ultimoMensaje
                ? (c.ultimoMensaje.length > 35 ? c.ultimoMensaje.substring(0, 35) + '...' : c.ultimoMensaje)
                : '';
            const badgeHtml = c.noLeidos > 0
                ? `<span class="chat-contact__badge">${c.noLeidos}</span>`
                : '';
            div.innerHTML = `
                <img src="${avatarSrc}" class="chat-contact__avatar" alt="">
                <div class="chat-contact__info">
                    <p class="chat-contact__name">${sanitizar(c.nombreInvocador)}</p>
                    <p class="chat-contact__preview"></p>
                </div>
                ${badgeHtml}
            `;
            // SEGURIDAD: preview del último mensaje con textContent para evitar XSS
            div.querySelector('.chat-contact__preview').textContent = preview;
            div.addEventListener('click', () => abrirConversacion(c));
            lista.appendChild(div);
        });
    } catch {
        lista.innerHTML = '<div class="chat-empty"><span>❌</span>Error al cargar.</div>';
    }
}

// ── BUSCAR NUEVO CONTACTO ────────────────────
let _todosUsuarios = [];

async function cargarTodosUsuarios() {
    try {
        const res = await fetch('/api/auth/todos');
        if (!res.ok) return;
        const lista = await res.json();
        _todosUsuarios = lista.filter(u => u.id !== usuarioActual.id);
        filtrarUsuariosChat('');
    } catch { /* silencioso */ }
}

function filtrarUsuariosChat(query) {
    const lista = document.getElementById('chat-user-list');
    if (!lista) return;
    const q = query.toLowerCase().trim();
    const filtrados = q
        ? _todosUsuarios.filter(u => u.nombreInvocador.toLowerCase().includes(q))
        : _todosUsuarios;

    lista.innerHTML = '';
    if (filtrados.length === 0) {
        lista.innerHTML = '<p style="color:#6b7e8f;font-size:0.82rem;text-align:center;padding:8px;">Sin resultados</p>';
        return;
    }
    filtrados.forEach(u => {
        const div = document.createElement('div');
        div.className = 'chat-user-result';
        const avatarSrc = u.avatar ? `data:image/jpeg;base64,${u.avatar}` : 'teemo.webp';
        div.innerHTML = `
            <img src="${avatarSrc}" class="chat-contact__avatar" style="width:32px;height:32px;" alt="${u.nombreInvocador}">
            <div style="flex:1;min-width:0;">
                <p style="font-size:0.88rem;font-weight:600;color:#dde3ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${u.nombreInvocador}</p>
                <p style="font-size:0.72rem;color:#6b7e8f;">${u.liga || 'UNRANKED'} · ${u.region || ''}</p>
            </div>
        `;
        div.addEventListener('click', () => {
            document.getElementById('chat-new-input').value = '';
            filtrarUsuariosChat('');
            abrirConversacion(u);
        });
        lista.appendChild(div);
    });
}

window.buscarContactoChat = async function () {
    const input = document.getElementById('chat-new-input');
    const nombre = input.value.trim();
    if (!nombre) return;
    try {
        const res = await fetch(`/api/auth/buscar?nombre=${encodeURIComponent(nombre)}`);
        if (!res.ok) { toast('Invocador no encontrado.', 'error'); return; }
        const u = await res.json();
        if (u.id === usuarioActual.id) { toast('No puedes enviarte mensajes a ti mismo.', 'warning'); return; }
        input.value = '';
        abrirConversacion(u);
    } catch {
        toast('Error al buscar invocador.', 'error');
    }
}

// ── ABRIR CONVERSACIÓN ───────────────────────
async function abrirConversacion(contacto) {
    contactoActual = contacto;
    _ultimoMensajeId = null;
    mostrarVista('conversacion');

    // Header de la conversación
    const avatarSrc = contacto.avatar ? `data:image/jpeg;base64,${contacto.avatar}` : 'teemo.webp';
    document.getElementById('chat-conv-avatar').src = avatarSrc;
    document.getElementById('chat-conv-nombre').textContent = contacto.nombreInvocador;
    document.getElementById('chat-conv-liga').textContent = contacto.liga || 'UNRANKED';

    // Título del panel
    document.getElementById('chat-panel-title').textContent = '✉️ Chat';
    document.getElementById('chat-back-btn').classList.add('visible');

    // Cargar mensajes
    await cargarMensajes();

    // Polling cada 3 segundos mientras está abierto
    detenerPolling();
    pollInterval = setInterval(cargarMensajes, 3000);

    // Actualizar badge
    actualizarBadgeMensajes();
}

// ── CARGAR MENSAJES ──────────────────────────
let _ultimoMensajeId = null;

async function cargarMensajes() {
    if (!contactoActual) return;
    try {
        const res = await fetch(`/api/mensajes/conversacion?usuarioA=${usuarioActual.id}&usuarioB=${contactoActual.id}`);
        const mensajes = await res.json();
        const container = document.getElementById('chat-messages-list');

        // Si no hay mensajes nuevos, no tocar el DOM → sin parpadeo
        const ultimoId = mensajes.length > 0 ? mensajes[mensajes.length - 1].id : null;
        if (ultimoId === _ultimoMensajeId && container.children.length > 0) return;
        _ultimoMensajeId = ultimoId;

        const estaAbajo = container.scrollHeight - container.scrollTop <= container.clientHeight + 40;

        container.innerHTML = '';
        mensajes.forEach(m => {
            const div = document.createElement('div');
            const esEnviado = m.emisorId === usuarioActual.id;
            div.className = `chat-msg ${esEnviado ? 'chat-msg--enviado' : 'chat-msg--recibido'}`;

            const hora = m.fechaEnvio
                ? new Date(m.fechaEnvio).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '';

            // SEGURIDAD: usar textContent para el texto del mensaje (evita XSS)
            const textoSpan = document.createElement('span');
            textoSpan.textContent = m.texto;

            const horaDiv = document.createElement('div');
            horaDiv.className = 'chat-msg__hora';
            horaDiv.textContent = hora;

            div.appendChild(textoSpan);
            div.appendChild(horaDiv);
            container.appendChild(div);
        });

        if (estaAbajo || mensajes.length <= 1) {
            container.scrollTop = container.scrollHeight;
        }
    } catch { /* silencioso */ }
}
// ── ENVIAR MENSAJE ───────────────────────────
window.enviarMensajeChat = async function () {
    if (!contactoActual || !usuarioActual) return;
    const input = document.getElementById('chat-input-msg');
    const texto = input.value.trim();
    if (!texto) return;

    input.value = '';
    input.style.height = 'auto';

    try {
        const res = await fetch('/api/mensajes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                emisorId:   usuarioActual.id,
                receptorId: contactoActual.id,
                texto
            })
        });
        if (res.ok) {
            await cargarMensajes();
        } else {
            toast('Error al enviar mensaje.', 'error');
            input.value = texto;
        }
    } catch {
        toast('Error de conexión.', 'error');
        input.value = texto;
    }
}

// ── VOLVER A CONTACTOS ───────────────────────
window.volverContactos = function () {
    contactoActual = null;
    detenerPolling();
    document.getElementById('chat-back-btn').classList.remove('visible');
    document.getElementById('chat-panel-title').textContent = '✉️ Mensajes';
    cargarContactos();
}

// ── HELPERS ──────────────────────────────────
function mostrarVista(vista) {
    document.getElementById('chat-contacts-wrap').style.display = vista === 'contactos' ? 'flex' : 'none';
    const conv = document.getElementById('chat-conversation');
    if (vista === 'conversacion') {
        conv.classList.add('visible');
    } else {
        conv.classList.remove('visible');
    }
}

function detenerPolling() {
    if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
}

// Enter para enviar
document.addEventListener('DOMContentLoaded', () => {
    // Input búsqueda en tiempo real
    const searchInput = document.getElementById('chat-new-input');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            filtrarUsuariosChat(searchInput.value);
        });
        // Al hacer foco, asegurarse de que la lista esté cargada
        searchInput.addEventListener('focus', () => {
            if (_todosUsuarios.length === 0) cargarTodosUsuarios();
        });
    }

    const input = document.getElementById('chat-input-msg');
    if (input) {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                enviarMensajeChat();
            }
        });
        // Auto-resize
        input.addEventListener('input', () => {
            input.style.height = 'auto';
            input.style.height = Math.min(input.scrollHeight, 100) + 'px';
        });
    }

    // Cerrar con overlay
    document.getElementById('chat-overlay')?.addEventListener('click', cerrarPanelChat);
});