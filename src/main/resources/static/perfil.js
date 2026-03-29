/* =========================================
   LOLCITO.ONLINE — perfil.js
   Página de perfil público de un invocador
   ========================================= */

let usuarioActual  = null;
let perfilUsuario  = null;
let yaSigue        = false;

function sanitizar(texto) {
    if (!texto) return '';
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
}

function toast(mensaje, tipo = 'info') {
    const colores = { success: '#0ac8b9', error: '#e84040', warning: '#c89b3c', info: '#6b7e8f' };
    const iconos  = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const t = document.createElement('div');
    t.style.cssText = `
        position:fixed; bottom:24px; left:50%; transform:translateX(-50%) translateY(20px);
        background:#0b1a27; border:1px solid ${colores[tipo]};
        color:#dde3ea; padding:12px 20px; border-radius:10px;
        font-size:0.9rem; display:flex; align-items:center; gap:10px;
        box-shadow:0 4px 24px rgba(0,0,0,0.5); z-index:9999;
        opacity:0; transition:all 0.25s ease; max-width:90vw;
    `;
    t.innerHTML = `<span>${iconos[tipo]}</span><span>${sanitizar(mensaje)}</span>`;
    document.body.appendChild(t);
    requestAnimationFrame(() => { t.style.opacity='1'; t.style.transform='translateX(-50%) translateY(0)'; });
    setTimeout(() => { t.style.opacity='0'; setTimeout(() => t.remove(), 300); }, 3000);
}

function obtenerIconoRangoForo(rango) {
    const iconos = {
        'HIERRO': '🪨', 'BRONCE': '🥉', 'PLATA': '🥈', 'ORO': '🥇',
        'PLATINO': '💎', 'ESMERALDA': '💚', 'DIAMANTE': '💠',
        'MASTER': '👑', 'CHALLENGER': '🔥'
    };
    return iconos[rango] || '🪨';
}

document.addEventListener('DOMContentLoaded', async () => {
    const sesion = localStorage.getItem('usuario_lolcito');
    if (sesion) usuarioActual = JSON.parse(sesion);

    const params = new URLSearchParams(window.location.search);
    const id     = params.get('id');
    const nombre = params.get('nombre');

    if (!id && !nombre) { mostrarError(); return; }

    try {
        // Cargar perfil del usuario
        const url = id ? `/api/auth/perfil-publico/${id}` : `/api/auth/perfil-publico/nombre/${encodeURIComponent(nombre)}`;
        const res = await fetch(url);
        if (!res.ok) { mostrarError(); return; }

        perfilUsuario = await res.json();
        mostrarPerfil(perfilUsuario);
        cargarPostsDelUsuario(perfilUsuario.id);

    } catch {
        mostrarError();
    }
});

function mostrarPerfil(u) {
    document.getElementById('perfil-loading').setAttribute('hidden', '');
    document.getElementById('perfil-contenido').removeAttribute('hidden');
    document.title = `${u.nombreInvocador} — Lolcito.online`;

    // Avatar
    const avatar = document.getElementById('perfil-avatar');
    avatar.src = u.avatar ? `data:image/jpeg;base64,${u.avatar}` : 'teemo.webp';

    // Info básica
    document.getElementById('perfil-nombre').textContent       = u.nombreInvocador;
    document.getElementById('perfil-nombre-posts').textContent = u.nombreInvocador;
    document.getElementById('perfil-elo').textContent          = `⚔️ LoL: ${u.liga || 'UNRANKED'}`;
    document.getElementById('perfil-region').textContent       = `🌐 ${u.region || '—'}`;

    const icono = obtenerIconoRangoForo(u.rangoForo);
    document.getElementById('perfil-rango-foro').textContent = `${icono} Foro: ${u.rangoForo || 'HIERRO'}`;
    document.getElementById('perfil-puntos').textContent     = `${u.puntosForo || 0} pts en el foro`;
   // Inventario de Insignias
    const contenedorInsignias = document.getElementById('perfil-insignias');
    contenedorInsignias.innerHTML = ''; 
    
    if (u.insignias && u.insignias.length > 0) {
        u.insignias.forEach(insignia => {
            const img = document.createElement('img');
            img.src = insignia.iconoUrl || 'shaco.webp'; // fallback si no hay icono
            img.title = insignia.nombre; // Tooltip nativo al pasar el mouse
            img.alt = insignia.nombre;
            img.style.cssText = 'width: 32px; height: 32px; border-radius: 5px; border: 1px solid #c89b3c; object-fit: cover; cursor: help;';
            contenedorInsignias.appendChild(img);
        });
    } else {
        contenedorInsignias.innerHTML = '<span style="font-size: 0.8rem; color: #6b7e8f;">No tiene insignias</span>';
    }

    // Stats de follows (esto ya lo tienes en tu código)
    document.getElementById('stat-seguidores').textContent = u.seguidores ?? 0;

    // Stats de follows
    document.getElementById('stat-seguidores').textContent = u.seguidores ?? 0;
    document.getElementById('stat-siguiendo').textContent  = u.siguiendo  ?? 0;

    // Botones de acción — solo si hay sesión y no es mi propio perfil
    if (usuarioActual && usuarioActual.id !== u.id) {
        const acciones = document.getElementById('perfil-acciones');
        acciones.removeAttribute('hidden');

        // Verificar si ya sigo a este usuario
        fetch(`/api/follows/estado?seguidorId=${usuarioActual.id}&seguidoId=${u.id}`)
            .then(r => r.json())
            .then(data => {
                yaSigue = data.siguiendo;
                actualizarBtnSeguir();
            })
            .catch(() => {});
    }
}

function actualizarBtnSeguir() {
    const btn = document.getElementById('btn-seguir-perfil');
    if (!btn) return;
    if (yaSigue) {
        btn.textContent = '✓ Siguiendo';
        btn.classList.add('siguiendo');
    } else {
        btn.textContent = '+ Seguir';
        btn.classList.remove('siguiendo');
    }
}

window.toggleSeguir = async function () {
    if (!usuarioActual || !perfilUsuario) return;
    const btn    = document.getElementById('btn-seguir-perfil');
    const method = yaSigue ? 'DELETE' : 'POST';

    btn.disabled = true;
    try {
        const res = await fetch(`/api/follows/${perfilUsuario.id}`, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ seguidorId: usuarioActual.id })
        });
        if (res.ok) {
            yaSigue = !yaSigue;
            actualizarBtnSeguir();
            // Actualizar contador de seguidores
            const el  = document.getElementById('stat-seguidores');
            const num = parseInt(el.textContent) || 0;
            el.textContent = yaSigue ? num + 1 : Math.max(0, num - 1);
            toast(yaSigue ? `Ahora sigues a ${perfilUsuario.nombreInvocador}` : 'Dejaste de seguir', 'success');
        }
    } catch {
        toast('Error de conexión.', 'error');
    }
    btn.disabled = false;
}

window.irAlChat = function () {
    if (!usuarioActual) { window.location.href = '/'; return; }
    sessionStorage.setItem('abrir_chat_con', JSON.stringify({
        id:              perfilUsuario.id,
        nombreInvocador: perfilUsuario.nombreInvocador,
        avatar:          perfilUsuario.avatar,
        liga:            perfilUsuario.liga
    }));
    window.location.href = '/';
}
async function cargarPostsDelUsuario(usuarioId) {
    const lista = document.getElementById('perfil-posts-lista');
    try {
        const res  = await fetch(`/api/posts/usuario/${usuarioId}`);
        if (!res.ok) throw new Error();
        const posts = await res.json();

        document.getElementById('stat-posts').textContent = posts.length;

        if (posts.length === 0) {
            lista.innerHTML = '<p class="perfil-posts__empty">Este invocador aún no publicó nada.</p>';
            return;
        }

        lista.innerHTML = '';
        posts.forEach(post => {
            const card = document.createElement('div');
            card.className = 'perfil-post-card';

            const hora = post.fechaCreacion
                ? new Date(post.fechaCreacion).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
                : '';

            const fecha = post.fechaCreacion
                ? new Date(post.fechaCreacion).toLocaleDateString('es', { day: '2-digit', month: 'short' })
                : '';

            const imagenHtml = post.imagenBase64
                ? `<img src="data:image/jpeg;base64,${post.imagenBase64}" class="perfil-post-card__imagen" alt="Imagen">`
                : '';

            card.innerHTML = `
                <p class="perfil-post-card__tipo">#${sanitizar(post.tipo)}</p>
                ${imagenHtml}
                <p class="perfil-post-card__texto">${sanitizar(post.contenido)}</p>
                <div class="perfil-post-card__footer">
                    <span>👍 ${post.likesGG || 0}</span>
                    <span>👎 ${post.likesFF || 0}</span>
                    <span style="margin-left:auto;">${fecha} · ${hora}</span>
                </div>
            `;

            card.addEventListener('click', () => {
                window.open(`/post.html?id=${post.id}`, '_blank');
            });

            lista.appendChild(card);
        });

    } catch {
        lista.innerHTML = '<p class="perfil-posts__empty" style="color:#e84040;">Error al cargar posts.</p>';
    }
}

function mostrarError() {
    document.getElementById('perfil-loading').setAttribute('hidden', '');
    document.getElementById('perfil-error').removeAttribute('hidden');
}
