/* =========================================
   LOLCITO.ONLINE — app.js v2.0
   Cambios:
   - FIX: likes GG/FF ahora persisten visualmente al refrescar
   - NEW: comentarios anidados con botón "Responder" estilo Reddit
   ========================================= */

// =========================================
// 1. ESTADO GLOBAL
// =========================================
let usuarioActual = null;

// ── UI PERSONALIZADA: reemplaza alert() y confirm() nativos ──────────────────

function toast(mensaje, tipo = 'info') {
    // tipo: 'success' | 'error' | 'warning' | 'info'
    const iconos = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const colores = {
        success: '#0ac8b9',
        error:   '#e84040',
        warning: '#c89b3c',
        info:    '#6b7e8f'
    };

    const t = document.createElement('div');
    t.className = 'lol-toast';
    t.style.cssText = `
        position:fixed; bottom:24px; left:50%; transform:translateX(-50%) translateY(20px);
        background:#0b1a27; border:1px solid ${colores[tipo]};
        color:#dde3ea; padding:12px 20px; border-radius:10px;
        font-family:'Inter',sans-serif; font-size:0.9rem;
        display:flex; align-items:center; gap:10px;
        box-shadow:0 4px 24px rgba(0,0,0,0.5);
        z-index:9999; opacity:0; transition:all 0.25s ease;
        max-width:90vw; text-align:center;
    `;
    t.innerHTML = `<span>${iconos[tipo]}</span><span>${sanitizar(mensaje)}</span>`;
    document.body.appendChild(t);

    requestAnimationFrame(() => {
        t.style.opacity = '1';
        t.style.transform = 'translateX(-50%) translateY(0)';
    });

    setTimeout(() => {
        t.style.opacity = '0';
        t.style.transform = 'translateX(-50%) translateY(20px)';
        setTimeout(() => t.remove(), 300);
    }, 3000);
}

function confirmar(mensaje, onConfirm) {
    // Modal de confirmación personalizado
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position:fixed; inset:0; background:rgba(0,0,0,0.7);
        display:flex; align-items:center; justify-content:center;
        z-index:9998; animation:fadeIn 0.15s ease;
    `;
    overlay.innerHTML = `
        <div style="
            background:#0b1a27; border:1px solid rgba(200,155,60,0.3);
            border-radius:14px; padding:28px 24px; max-width:340px; width:90%;
            text-align:center; box-shadow:0 8px 32px rgba(0,0,0,0.6);
        ">
            <p style="color:#dde3ea; font-size:0.95rem; margin-bottom:20px; line-height:1.5;">${sanitizar(mensaje)}</p>
            <div style="display:flex; gap:10px; justify-content:center;">
                <button id="confirm-cancel" style="
                    padding:8px 20px; border-radius:8px; border:1px solid rgba(255,255,255,0.15);
                    background:transparent; color:#6b7e8f; cursor:pointer; font-size:0.88rem;
                ">Cancelar</button>
                <button id="confirm-ok" style="
                    padding:8px 20px; border-radius:8px; border:none;
                    background:#e84040; color:#fff; cursor:pointer; font-size:0.88rem; font-weight:600;
                ">Confirmar</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#confirm-cancel').onclick = () => overlay.remove();
    overlay.querySelector('#confirm-ok').onclick = () => { overlay.remove(); onConfirm(); };
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
}

// SEGURIDAD: Sanitizar texto para prevenir XSS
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

// =========================================
// 2. INICIALIZACIÓN
// =========================================
document.addEventListener('DOMContentLoaded', () => {
    verificarSesion();
    cargarPosts();
    iniciarNavegacion();
    iniciarFormularios();
    iniciarModales();
    iniciarCampana();
    iniciarPreviewImagen();
});

function iniciarPreviewImagen() {
    const input   = document.getElementById('post-image');
    const wrap    = document.getElementById('img-preview-wrap');
    const preview = document.getElementById('img-preview');
    const btnRem  = document.getElementById('btn-remove-img');
    if (!input || !wrap || !preview) return;

    input.addEventListener('change', () => {
        const file = input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.src = e.target.result;
            wrap.style.display = 'block';
        };
        reader.readAsDataURL(file);
    });

    btnRem.addEventListener('click', () => {
        input.value = '';
        preview.src = '';
        wrap.style.display = 'none';
    });
}

// =========================================
// 3. NAVEGACIÓN
// =========================================
function iniciarNavegacion() {
    const navLinks = document.querySelectorAll('.nav__link');
    const sections = document.querySelectorAll('.section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();

            navLinks.forEach(n => {
                n.classList.remove('nav__link--active');
                n.removeAttribute('aria-current');
            });
            link.classList.add('nav__link--active');
            link.setAttribute('aria-current', 'page');

            sections.forEach(s => s.setAttribute('hidden', ''));

            const targetId = `section-${link.getAttribute('href').substring(1)}`;
            const target = document.getElementById(targetId);
            if (target) {
                target.removeAttribute('hidden');
                if (targetId === 'section-duo') cargarDuos();
                if (targetId === 'section-perfil') cargarRankings();
                if (targetId === 'section-eventos') cargarEventos();
            }
        });
    });
}

// =========================================
// 4. SESIÓN Y AUTENTICACIÓN
// =========================================
function verificarSesion() {
    const guardado = localStorage.getItem('usuario_lolcito');
    if (guardado) {
        usuarioActual = JSON.parse(guardado);
        actualizarUIUsuario();
        // Conectar WebSocket con el usuario ya cargado
        setTimeout(() => conectarWebSocket(usuarioActual.id), 500);
        // Iniciar chat (también maneja el sessionStorage de perfil->mensaje)
        setTimeout(() => { if (typeof iniciarChat === 'function') iniciarChat(); }, 800);
    }

    const btnLogin = document.getElementById('btn-login');
    if (btnLogin) {
        btnLogin.addEventListener('click', () => {
            if (usuarioActual) {
                confirmar('¿Deseas cerrar sesión?', cerrarSesion);
            } else {
                abrirModal('modal-auth');
            }
        });
    }

    const btnEditarPerfil = document.getElementById('btn-editar-perfil');
    if (btnEditarPerfil) {
        btnEditarPerfil.addEventListener('click', abrirEditorPerfil);
    }
}

function actualizarUIUsuario() {
    if (!usuarioActual) return;

    const btnLogin = document.getElementById('btn-login');
    if (btnLogin) {
        btnLogin.textContent = `Cerrar Sesión (${usuarioActual.nombreInvocador})`;
        btnLogin.style.background = 'transparent';
        btnLogin.style.border = '1px solid rgba(255,255,255,0.15)';
        btnLogin.style.color = '#6b7e8f';
    }

    const nombre  = document.getElementById('perfil-nombre');
    const liga    = document.getElementById('perfil-liga');
    // Rango del foro en perfil
    const rangoForoEl = document.getElementById('perfil-rango-foro');
    if (rangoForoEl && usuarioActual.rangoForo) {
        const icono = obtenerIconoRangoForo(usuarioActual.rangoForo);
        const color = obtenerColorRangoForo(usuarioActual.rangoForo);
        rangoForoEl.textContent = `${icono} ${usuarioActual.rangoForo}`;
        rangoForoEl.style.color = color;
        rangoForoEl.style.borderColor = color;
    }

    const puntosEl = document.getElementById('perfil-puntos-foro');
    if (puntosEl) {
        puntosEl.textContent = `${usuarioActual.puntosForo || 0} pts`;
    }
    const region  = document.getElementById('perfil-region');
    const avatar  = document.getElementById('perfil-avatar-img');

    if (nombre)  nombre.textContent  = usuarioActual.nombreInvocador;
    if (liga)    liga.textContent    = usuarioActual.liga || 'UNRANKED';
    if (region)  region.textContent  = `Región: ${usuarioActual.region}`;
    if (avatar)  avatar.src = usuarioActual.avatar
        ? `data:image/jpeg;base64,${usuarioActual.avatar}`
        : 'teemo.webp';

    // Cargar stats de seguidores / siguiendo
    if (usuarioActual.id) {
        fetch(`/api/follows/stats/${usuarioActual.id}`)
            .then(r => r.json())
            .then(stats => {
                const elSeg = document.getElementById('perfil-seguidores');
                const elSig = document.getElementById('perfil-siguiendo');
                if (elSeg) elSeg.textContent = stats.seguidores ?? 0;
                if (elSig) elSig.textContent = stats.siguiendo ?? 0;
            })
            .catch(() => {});
    }

}

function cerrarSesion() {
    // Invalidar la sesión en el servidor también
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('usuario_lolcito');
    location.reload();
}

// =========================================
// 5. FORMULARIOS
// =========================================
function iniciarFormularios() {
    // Login
    const formLogin = document.getElementById('form-login');
    if (formLogin) {
        formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email    = formLogin.querySelector('#login-email').value;
            const password = formLogin.querySelector('#login-password').value;
            try {
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                if (res.ok) {
                    usuarioActual = await res.json();
                    localStorage.setItem('usuario_lolcito', JSON.stringify(usuarioActual));
                    document.getElementById('modal-auth').close();
                    actualizarUIUsuario();
                    cargarPosts();
                    iniciarCampana();
                    if (typeof iniciarChat === 'function') iniciarChat();
                    conectarWebSocket(usuarioActual.id);
                    toast(`¡Bienvenido ${usuarioActual.nombreInvocador}!`, 'success');
                } else {
                    const msg = await res.text();
                    const esVerificacion = msg && msg.includes('verificar');
                    toast(msg || 'Credenciales incorrectas.', esVerificacion ? 'warning' : 'error');
                }
            } catch { toast('Error de conexión.', 'error'); }
        });
    }

   // Registro
       const formRegistro = document.getElementById('form-registro');
       if (formRegistro) {

           // ── CHAMPION PICKER ───────────────────────────
           const picker = formRegistro.querySelector('.champion-picker');
           const hiddenAvatar = document.getElementById('reg-avatar-predeterminado');
           const fileAvatar   = document.getElementById('reg-avatar');

           // Sincronizar radio → hidden input
           formRegistro.querySelectorAll('input[name="championPick"]').forEach(radio => {
               radio.addEventListener('change', () => {
                   hiddenAvatar.value = radio.value;
               });
           });

           // Si el usuario sube una foto propia → atenuar el picker
           if (fileAvatar) {
               fileAvatar.addEventListener('change', () => {
                   if (fileAvatar.files.length > 0) {
                       picker.classList.add('picker-disabled');
                       hiddenAvatar.value = ''; // foto propia tiene prioridad
                   } else {
                       picker.classList.remove('picker-disabled');
                       const checked = formRegistro.querySelector('input[name="championPick"]:checked');
                       hiddenAvatar.value = checked ? checked.value : 'teemo';
                   }
               });
           }
           formRegistro.addEventListener('submit', async (e) => {
               e.preventDefault();
               const formData = new FormData(formRegistro);
               try {
                   const res = await fetch('/api/auth/registro', { method: 'POST', body: formData });
                   if (res.ok) {
                       const usuario = await res.json();

                       // Iniciar sesión directamente
                       usuarioActual = usuario;
                       localStorage.setItem('usuario_lolcito', JSON.stringify(usuario));

                       // Cerrar modal y actualizar UI
                       document.getElementById('modal-auth').close();
                       formRegistro.reset();
                       actualizarUIUsuario();
                       conectarWebSocket(usuario.id);

                       toast('¡Bienvenido a Lolcito, ' + usuario.nombreInvocador + '! 🎉', 'success');
                   } else {
                       const msg = await res.text();
                       toast(msg || 'Error al registrar.', 'error');
                   }
               } catch { toast('Error de conexión.', 'error'); }
           });
       }

    // Editar perfil
    const formEdit = document.getElementById('form-edit-profile');
    if (formEdit) {
        formEdit.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!usuarioActual) return;
            const formData = new FormData(formEdit);
            try {
                const res = await fetch(`/api/auth/perfil/${usuarioActual.id}`, {
                    method: 'PUT',
                    body: formData
                });
                if (res.ok) {
                    const actualizado = await res.json();
                    usuarioActual = { ...usuarioActual, ...actualizado };
                    localStorage.setItem('usuario_lolcito', JSON.stringify(usuarioActual));
                    document.getElementById('modal-edit-profile').close();
                    actualizarUIUsuario();
                    toast('Perfil actualizado.', 'success');
                } else {
                    toast('Error al actualizar.', 'error');
                }
            } catch { toast('Error de conexión.', 'error'); }
        });
    }

    // Crear post (feed)
    const formPost = document.getElementById('form-create-post');
    if (formPost) {
        formPost.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!usuarioActual) {
                toast('Debes iniciar sesión para publicar.', 'warning');
                abrirModal('modal-auth');
                return;
            }
            const formData = new FormData(formPost);
            formData.append('usuario', usuarioActual.nombreInvocador);
            formData.append('rango',   usuarioActual.liga || 'UNRANKED');
            formData.append('region',  usuarioActual.region || 'LAS');
            if (!formData.get('tipo')) formData.append('tipo', 'DISCUSION');
            try {
                const res = await fetch('/api/posts', { method: 'POST', body: formData });
                if (res.ok) { formPost.reset(); cargarPosts(); }
                else toast('Error al publicar.', 'error');
            } catch { toast('Error de conexión.', 'error'); }
        });
    }

    // Crear duo
    const formDuo = document.getElementById('form-create-duo');
    if (formDuo) {
        formDuo.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!usuarioActual) {
                toast('Inicia sesión para publicar.', 'warning');
                abrirModal('modal-auth');
                return;
            }
            const formData = new FormData(formDuo);
            formData.append('usuario', usuarioActual.nombreInvocador);
            formData.append('rango',   usuarioActual.liga || 'UNRANKED');
            formData.append('tipo',    'BUSQUEDA_DUO');
            try {
                const res = await fetch('/api/posts', { method: 'POST', body: formData });
                if (res.ok) {
                    formDuo.reset();
                    cargarDuos();
                    toast('Solicitud publicada.', 'success');
                } else {
                    toast('Error al publicar solicitud.', 'error');
                }
            } catch { toast('Error de conexión.', 'error'); }
        });
    }
}

// =========================================
// 6. POSTS — CARGA Y RENDERIZADO
// =========================================
window.cargarPosts = async function (filtro = null) {
    const feed = document.getElementById('posts-feed');
    if (!feed) return;

    feed.setAttribute('aria-busy', 'true');
    feed.innerHTML = '<p class="feed__loading">Cargando publicaciones...</p>';

    try {
        let url = '/api/posts';
        const params = [];
        if (filtro && filtro !== 'TODO') params.push(`tipo=${filtro}`);
        if (usuarioActual) params.push(`usuarioId=${usuarioActual.id}`);
        if (params.length) url += '?' + params.join('&');

        const res = await fetch(url);
        if (!res.ok) throw new Error();

        const posts = await res.json();
        const feedPosts = posts.filter(p => p.tipo !== 'BUSQUEDA_DUO');

        feed.innerHTML = '';
        feed.setAttribute('aria-busy', 'false');

        if (feedPosts.length === 0) {
            feed.innerHTML = '<p class="feed__loading">No hay publicaciones aún. ¡Sé el primero!</p>';
            return;
        }

        feedPosts.forEach(post => feed.appendChild(crearTarjetaPost(post)));
        activarListeners();
        restaurarEstadoLikes(feedPosts); // pasar los posts con miVoto del servidor

    } catch {
        feed.innerHTML = '<p class="feed__loading" style="color:var(--color-danger)">Error al cargar. Intenta de nuevo.</p>';
    }
}

async function cargarDuos() {
    const grid = document.getElementById('duo-grid');
    if (!grid) return;
    grid.innerHTML = '<p class="feed__loading">Cargando solicitudes...</p>';
    try {
        const res = await fetch('/api/posts?tipo=BUSQUEDA_DUO');
        const posts = await res.json();
        grid.innerHTML = '';
        if (posts.length === 0) {
            grid.innerHTML = '<p class="feed__loading">No hay solicitudes de duo aún.</p>';
            return;
        }
        posts.forEach(post => grid.appendChild(crearTarjetaDuo(post)));
        activarListeners();
    } catch {
        grid.innerHTML = '<p class="feed__loading" style="color:var(--color-danger)">Error al cargar duos.</p>';
    }
}

window.aplicarFiltrosDuo = function () {
    const region = document.getElementById('filter-region').value;
    const elo    = document.getElementById('filter-elo').value;
    const rol    = document.getElementById('filter-role').value;

    const params = new URLSearchParams({ tipo: 'BUSQUEDA_DUO' });
    if (region) params.append('region', region);
    if (elo)    params.append('elo', elo);
    if (rol)    params.append('rol', rol);

    const grid = document.getElementById('duo-grid');
    grid.innerHTML = '<p class="feed__loading">Filtrando...</p>';

    fetch(`/api/posts?${params}`)
        .then(r => r.json())
        .then(posts => {
            grid.innerHTML = '';
            if (posts.length === 0) {
                grid.innerHTML = '<p class="feed__loading">No hay resultados con esos filtros.</p>';
                return;
            }
            posts.forEach(post => grid.appendChild(crearTarjetaDuo(post)));
            activarListeners();
        })
        .catch(() => {
            grid.innerHTML = '<p class="feed__loading" style="color:var(--color-danger)">Error al filtrar.</p>';
        });
}

// =========================================
// 7. CREAR TARJETAS
// =========================================
const ICONOS_ROL = {
    TOP: '⚔️ TOP', JUNGLE: '🌲 JG', MID: '🔥 MID',
    ADC: '🏹 ADC', SUPPORT: '🛡️ SUP'
};

const CLASE_RANGO = {
    HIERRO: 'iron', BRONCE: 'bronze', PLATA: 'silver',
    ORO: 'gold', PLATINO: 'platinum', ESMERALDA: 'emerald',
    DIAMANTE: 'diamond', MASTER: 'master',
    GRANDMASTER: 'master', CHALLENGER: 'challenger'
};

function crearTarjetaPost(post) {
    const article = document.createElement('article');
    const rangoClass = CLASE_RANGO[post.rango] || 'gold';
    article.className = `post-card post-card--${rangoClass}`;

    const avatarSrc = post.autorAvatar
        ? `data:image/jpeg;base64,${post.autorAvatar}`
        : 'teemo.webp';

    const hora = (() => {
        if (!post.fechaCreacion) return 'Reciente';
        const ahora = new Date();
        const fecha = new Date(post.fechaCreacion);
        const diff  = Math.floor((ahora - fecha) / 1000);
        if (diff < 60)    return 'ahora mismo';
        if (diff < 3600)  return `hace ${Math.floor(diff / 60)} min`;
        if (diff < 86400) return fecha.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: true });
        if (diff < 172800) return 'ayer · ' + fecha.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: true });
        return fecha.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
    })();

    const imagenHtml = post.imagenBase64
        ? `<img src="data:image/jpeg;base64,${post.imagenBase64}" class="post-content__image" alt="Imagen del post">`
        : '';

    const btnBorrar = (usuarioActual && post.usuario === usuarioActual.nombreInvocador)
        ? `<button class="btn-borrar" data-id="${post.id}" title="Borrar post" aria-label="Borrar post" style="background:none;border:none;color:var(--color-text-dim);cursor:pointer;font-size:1rem;margin-left:8px;">🗑️</button>`
        : '';

    // Botón seguir: no mostrar en posts propios ni si no hay sesión
    const esMiPost = usuarioActual && post.usuario === usuarioActual.nombreInvocador;
    const btnSeguir = (!esMiPost && usuarioActual)
        ? `<span class="autor-seguidores" data-autor-id="${post.autorId || ''}" style="font-size:0.75rem;color:var(--color-text-dim);margin-right:6px;">👥 <span class="autor-seg-num">...</span></span>
           <button class="btn-seguir" data-usuario-id="${post.autorId || ''}" data-usuario-nombre="${post.usuario}" aria-label="Seguir a ${post.usuario}">
               + Seguir
           </button>`
        : '';

    article.innerHTML = `
        <header class="post-header">
            <img src="${avatarSrc}" class="user-avatar" alt="Avatar de ${post.usuario}">
            <div class="user-info">
                <p class="user-info__name"><a href="/perfil.html?id=${post.autorId || ''}" class="user-name-link" onclick="event.stopPropagation()">${sanitizar(post.usuario)}</a> ${btnBorrar}</p>
                <p class="user-info__meta">
                    ⚔️ ${sanitizar(post.rango) || 'UNRANKED'} ·
                    ${obtenerIconoRangoForo(post.rangoForo)} ${sanitizar(post.rangoForo) || 'HIERRO'}
                    <span class="post-hora">🕐 ${hora}</span>
                </p>
            </div>
            ${!esMiPost ? `<button class="btn-report" data-id="${post.id}" aria-label="Reportar post">🚩 Reportar</button>` : ""}
        </header>

        <div class="post-content">
            <p class="post-content__text">${sanitizar(post.contenido)}</p>
            ${imagenHtml}
            <span class="post-content__tag">#${sanitizar(post.tipo)}</span>
        </div>

        <footer class="post-footer">
            <div class="post-reactions">
                <button class="reaction-btn gg" data-id="${post.id}" aria-label="GG">
                    👍 GG <span>${post.likesGG || 0}</span>
                </button>
                <button class="reaction-btn ff15" data-id="${post.id}" aria-label="FF15">
                    👎 FF15 <span>${post.likesFF || 0}</span>
                </button>
                <button class="comment-btn btn-share" data-id="${post.id}" aria-label="Compartir post">🔗 Compartir</button>
            </div>
            <div class="post-footer__right">
                ${btnSeguir}
                ${!esMiPost ? `<a href="/perfil.html?id=${post.autorId || ''}" class="btn-ver-perfil" onclick="event.stopPropagation()">👤 Perfil</a>` : ''}
                <button class="comment-btn" data-id="${post.id}">💬 Comentar</button>
            </div>
        </footer>

        <div class="comment-area" id="comment-area-${post.id}" hidden>
            <div class="comments-list" id="comments-list-${post.id}"></div>
            <div class="comment-input-row">
                <input type="text" class="comment-input" id="comment-input-${post.id}" placeholder="Escribe un comentario...">
                <button class="btn btn--primary btn-send-comment" data-id="${post.id}" style="padding:7px 14px;">Enviar</button>
            </div>
        </div>
    `;

    article.style.cursor = 'pointer';
    article.addEventListener('click', (e) => {
        if (e.target.closest('button') ||
            e.target.closest('input') ||
            e.target.closest('.comment-area')) return;
        window.open(`/post.html?id=${post.id}`, '_blank');
    });

    return article;
}
function crearTarjetaDuo(post) {
    const article = document.createElement('article');
    article.className = 'duo-card';
    article.setAttribute('role', 'listitem');

    const avatarSrc = post.autorAvatar
        ? `data:image/jpeg;base64,${post.autorAvatar}`
        : 'teemo.webp';

    const btnBorrar = (usuarioActual && post.usuario === usuarioActual.nombreInvocador)
        ? `<button class="btn-borrar" data-id="${post.id}" title="Borrar" style="background:none;border:none;color:var(--color-text-dim);cursor:pointer;">🗑️</button>`
        : '';

    article.innerHTML = `
        <div class="duo-card__header">
            <span class="duo-card__role">${ICONOS_ROL[post.rol] || '❓'}</span>
            <span class="duo-card__elo">${post.rango || 'UNRANKED'} ${btnBorrar}</span>
        </div>
        <img src="${avatarSrc}" class="duo-card__avatar" alt="Avatar de ${post.usuario}">
        <p class="duo-card__name">${sanitizar(post.usuario)}</p>
        <p class="duo-card__desc">${sanitizar(post.contenido)}</p>
        <button class="btn-discord" data-discord="${post.discordId || ''}">Copiar Discord</button>
    `;

    return article;
}

// =========================================
// 8. LISTENERS DINÁMICOS
// =========================================
function activarListeners() {
    // Discord
    document.querySelectorAll('.btn-share:not([data-ok])').forEach(btn => {
        btn.setAttribute('data-ok', '1');
        btn.addEventListener('click', () => {
            const id  = btn.getAttribute('data-id');
            const url = `${window.location.origin}/post.html?id=${id}`;

            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(url).then(() => {
                    const orig = btn.textContent;
                    btn.textContent = '✅ Copiado!';
                    setTimeout(() => btn.textContent = orig, 2000);
                });
            } else {
                const input = document.createElement('input');
                input.value = url;
                document.body.appendChild(input);
                input.select();
                document.execCommand('copy');
                document.body.removeChild(input);
                const orig = btn.textContent;
                btn.textContent = '✅ Copiado!';
                setTimeout(() => btn.textContent = orig, 2000);
            }
        });
    });

    // Reportar
    document.querySelectorAll('.btn-report:not([data-ok])').forEach(btn => {
        btn.setAttribute('data-ok', '1');
        btn.addEventListener('click', () => abrirModalReporte(btn.getAttribute('data-id')));
    });

    // Borrar
    document.querySelectorAll('.btn-borrar:not([data-ok])').forEach(btn => {
        btn.setAttribute('data-ok', '1');
        btn.addEventListener('click', () => borrarPost(btn.getAttribute('data-id')));
    });

    // Likes
    document.querySelectorAll('.reaction-btn:not([data-ok])').forEach(btn => {
        btn.setAttribute('data-ok', '1');
        btn.addEventListener('click', () => manejarLike(btn));
    });

    // Comentar (toggle)
    document.querySelectorAll('.comment-btn:not([data-ok])').forEach(btn => {
        btn.setAttribute('data-ok', '1');
        btn.addEventListener('click', () => {
            const id   = btn.getAttribute('data-id');
            const area = document.getElementById(`comment-area-${id}`);
            if (area.hasAttribute('hidden')) {
                area.removeAttribute('hidden');
                cargarComentarios(id);
            } else {
                area.setAttribute('hidden', '');
            }
        });
    });

    // Enviar comentario
    document.querySelectorAll('.btn-send-comment:not([data-ok])').forEach(btn => {
        btn.setAttribute('data-ok', '1');
        btn.addEventListener('click', () => enviarComentario(btn.getAttribute('data-id')));
    });

    // Seguir usuario
    document.querySelectorAll('.btn-seguir:not([data-ok])').forEach(btn => {
        btn.setAttribute('data-ok', '1');
        const nombre    = btn.getAttribute('data-usuario-nombre');
        const seguidoId = btn.getAttribute('data-usuario-id');

        if (usuarioActual && seguidoId) {
            fetch(`/api/follows/estado?seguidorId=${usuarioActual.id}&seguidoId=${seguidoId}`)
                .then(r => r.json())
                .then(data => {
                    aplicarEstadoSiguiendo(btn, data.siguiendo);
                    localStorage.setItem(`siguiendo_${nombre}`, data.siguiendo ? '1' : '0');
                })
                .catch(() => {
                    const siguiendo = localStorage.getItem(`siguiendo_${nombre}`) === '1';
                    if (siguiendo) aplicarEstadoSiguiendo(btn, true);
                });
        } else {
            const siguiendo = localStorage.getItem(`siguiendo_${nombre}`) === '1';
            if (siguiendo) aplicarEstadoSiguiendo(btn, true);
        }

        btn.addEventListener('click', () => toggleSeguir(btn));
    });

    // Cargar cantidad de seguidores de cada autor en los posts
    document.querySelectorAll(".autor-seguidores:not([data-ok])").forEach(el => {
        el.setAttribute("data-ok", "1");
        const autorId = el.getAttribute("data-autor-id");
        if (!autorId) return;
        fetch(`/api/follows/stats/${autorId}`)
            .then(r => r.json())
            .then(stats => {
                const numEl = el.querySelector(".autor-seg-num");
                if (numEl) numEl.textContent = `${stats.seguidores ?? 0} seguidores`;
            })
            .catch(() => {
                const numEl = el.querySelector(".autor-seg-num");
                if (numEl) numEl.textContent = "0 seguidores";
            });
    });
}

// =========================================
// 9. SISTEMA DE FOLLOWS (v2.0)
// =========================================

function aplicarEstadoSiguiendo(btn, sigue) {
    if (sigue) {
        btn.textContent = '✓ Siguiendo';
        btn.classList.add('btn-siguiendo');
    } else {
        btn.textContent = '+ Seguir';
        btn.classList.remove('btn-siguiendo');
    }
}

async function toggleSeguir(btn) {
    if (!usuarioActual) { abrirModal('modal-auth'); return; }
    if (btn.getAttribute('data-busy') === '1') return;
    btn.setAttribute('data-busy', '1');

    const nombre    = btn.getAttribute('data-usuario-nombre');
    const siguiendo = localStorage.getItem(`siguiendo_${nombre}`) === '1';

    // Necesitamos el ID del usuario a seguir — lo buscamos por nombre
    try {
        // Usamos el endpoint de stats para obtener info; si no tenemos el ID
        // lo guardamos cuando cargamos posts (lo agregamos al backend más adelante)
        // Por ahora usamos el nombre como clave
        const method   = siguiendo ? 'DELETE' : 'POST';
        let seguidoId = btn.getAttribute('data-usuario-id');

        if (!seguidoId || seguidoId === '') {
            btn.removeAttribute('data-busy');
            return;
        }

        const finalId = btn.getAttribute('data-usuario-id');

        const res = await fetch(`/api/follows/${finalId}`, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ seguidorId: usuarioActual.id })
        });

        if (res.ok) {
            const nuevo = !siguiendo;
            localStorage.setItem(`siguiendo_${nombre}`, nuevo ? '1' : '0');
            aplicarEstadoSiguiendo(btn, nuevo);

            // Actualizar todos los botones del mismo usuario en el feed
            document.querySelectorAll(`.btn-seguir[data-usuario-nombre="${nombre}"]`).forEach(b => {
                aplicarEstadoSiguiendo(b, nuevo);
                localStorage.setItem(`siguiendo_${nombre}`, nuevo ? '1' : '0');
            });
        }
    } catch { /* silencioso */ }

    btn.removeAttribute('data-busy');
}

/**
 * Carga el feed personalizado con posts de usuarios que sigo.
 */
window.cargarMiFeed = async function () {
    if (!usuarioActual) {
        const feed = document.getElementById('posts-feed');
        feed.innerHTML = '<p class="feed__loading">⚔️ Inicia sesión para ver tu feed personalizado.</p>';
        return;
    }

    const feed = document.getElementById('posts-feed');
    feed.setAttribute('aria-busy', 'true');
    feed.innerHTML = '<p class="feed__loading">Cargando tu feed...</p>';

    try {
        const res = await fetch(`/api/follows/feed/${usuarioActual.id}`);
        const posts = await res.json();

        feed.innerHTML = '';
        feed.setAttribute('aria-busy', 'false');

        if (posts.length === 0) {
            feed.innerHTML = `
                <div class="feed__empty">
                    <p>😔 Aún no sigues a nadie.</p>
                    <p style="color:var(--color-text-muted);font-size:0.85rem;margin-top:6px;">
                        Explora <strong>La Grieta</strong> y sigue a invocadores que te gusten.
                    </p>
                </div>`;
            return;
        }

        posts.forEach(post => feed.appendChild(crearTarjetaPost(post)));
        activarListeners();
        restaurarEstadoLikes();
    } catch {
        feed.innerHTML = '<p class="feed__loading" style="color:var(--color-danger)">Error al cargar tu feed.</p>';
    }
}



/**
 * FIX v2.0: Al renderizar el feed, recorre todos los botones de like
 * y restaura la clase 'active' si el usuario ya votó en ese post.
 * Esto resuelve el bug visual donde el color verde/rojo desaparecía al refrescar.
 */
function restaurarEstadoLikes(posts) {
    if (!posts) return;
    // Construir mapa postId -> miVoto desde la respuesta del servidor
    const votos = {};
    posts.forEach(p => { if (p.miVoto) votos[p.id] = p.miVoto; });

    document.querySelectorAll('.reaction-btn').forEach(btn => {
        const id   = btn.getAttribute('data-id');
        const tipo = btn.classList.contains('gg') ? 'GG' : 'FF';
        btn.classList.remove('active');
        if (votos[id] === tipo) btn.classList.add('active');
    });
}

async function manejarLike(btn) {
    if (!usuarioActual) { toast('Debes iniciar sesión para votar.', 'warning'); return; }
    if (btn.getAttribute('data-busy') === '1') return;
    btn.setAttribute('data-busy', '1');

    const id    = btn.getAttribute('data-id');
    const esGG  = btn.classList.contains('gg');
    const tipo  = esGG ? 'GG' : 'FF';
    const yaVoto = btn.classList.contains('active') ? tipo : null;

    const endpoint = !yaVoto
        ? `/api/posts/${id}/${esGG ? 'like' : 'dislike'}`
        : `/api/posts/${id}/${esGG ? 'unlike' : 'undislike'}`;

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuarioId: usuarioActual.id, quien: usuarioActual.nombreInvocador })
        });

        if (res.ok) {
            const span = btn.querySelector('span');
            let count  = parseInt(span.textContent) || 0;
            if (!yaVoto) {
                span.textContent = count + 1;
                btn.classList.add('active');
            } else {
                span.textContent = Math.max(0, count - 1);
                btn.classList.remove('active');
            }
        } else {
            const msg = await res.text();
            toast(msg || 'Error al votar.', 'warning');
        }
    } catch { toast('Error de conexión.', 'error'); }

    btn.removeAttribute('data-busy');
}

// =========================================
// 10. COMENTARIOS ANIDADOS (v2.0)
// =========================================

async function cargarComentarios(postId) {
    const lista = document.getElementById(`comments-list-${postId}`);
    lista.innerHTML = '<small style="color:var(--color-text-dim)">Cargando...</small>';
    try {
        const res = await fetch(`/api/comentarios/${postId}`);
        const comentarios = await res.json(); // ahora devuelve árbol
        lista.innerHTML = '';

        if (comentarios.length === 0) {
            lista.innerHTML = '<small style="color:var(--color-text-dim);font-style:italic;">Sin comentarios aún. ¡Sé el primero!</small>';
            return;
        }

        comentarios.forEach(c => lista.appendChild(renderComentario(c, postId)));

    } catch {
        lista.innerHTML = '<small style="color:var(--color-danger)">Error al cargar comentarios.</small>';
    }
}

/**
 * Renderiza un comentario (raíz o respuesta) con su hilo de replies.
 * El parámetro 'profundidad' controla el indentado visual.
 */
function renderComentario(c, postId, profundidad = 0) {
    const wrapper = document.createElement('div');
    wrapper.className = 'comment-item';
    wrapper.style.marginLeft = profundidad > 0 ? `${Math.min(profundidad * 20, 60)}px` : '0';
    if (profundidad > 0) wrapper.style.borderLeft = '2px solid rgba(10,200,185,0.2)';

    const avatarSrc = c.autorAvatar
        ? `data:image/jpeg;base64,${c.autorAvatar}`
        : 'teemo.webp';

    const icono = obtenerIconoRangoForo(c.rangoForo);

    wrapper.innerHTML = `
        <div class="comment-item__header">
            <img src="${avatarSrc}" class="comment-item__avatar" alt="Avatar de ${c.usuario}">
            <span class="comment-item__user">${sanitizar(c.usuario)}</span>
            <span class="comment-item__rango">${icono}</span>
        </div>
        <p class="comment-item__text">${sanitizar(c.texto)}</p>
        <button class="btn-reply" data-comment-id="${c.id}" data-post-id="${postId}">
            💬 Responder
        </button>
        <div class="reply-input-area" id="reply-area-${c.id}" hidden>
            <input type="text" class="comment-input reply-input" id="reply-input-${c.id}" placeholder="Escribe tu respuesta...">
            <button class="btn btn--primary btn-send-reply" style="padding:5px 12px;font-size:0.8rem;"
                data-comment-id="${c.id}" data-post-id="${postId}">Enviar</button>
        </div>
        <div class="replies-list" id="replies-list-${c.id}"></div>
    `;

    // Renderizar respuestas anidadas
    if (c.respuestas && c.respuestas.length > 0) {
        const repliesList = wrapper.querySelector(`#replies-list-${c.id}`);
        c.respuestas.forEach(r => repliesList.appendChild(renderComentario(r, postId, profundidad + 1)));
    }

    // Listener botón Responder
    wrapper.querySelector('.btn-reply').addEventListener('click', () => {
        const area = wrapper.querySelector(`#reply-area-${c.id}`);
        if (area.hasAttribute('hidden')) {
            area.removeAttribute('hidden');
            wrapper.querySelector(`#reply-input-${c.id}`).focus();
        } else {
            area.setAttribute('hidden', '');
        }
    });

    // Listener botón Enviar respuesta
    wrapper.querySelector('.btn-send-reply').addEventListener('click', () =>
        enviarRespuesta(c.id, postId, wrapper)
    );

    return wrapper;
}

async function enviarComentario(postId) {
    const input   = document.getElementById(`comment-input-${postId}`);
    const texto   = input.value.trim();
    if (!texto) return;

    const usuario = usuarioActual ? usuarioActual.nombreInvocador : 'AnonimoLAS';

    try {
        await fetch('/api/comentarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ postId: parseInt(postId), usuario, texto, parentId: null })
        });
        input.value = '';
        cargarComentarios(postId);
    } catch {
        toast('Error al enviar comentario.', 'error');
    }
}

async function enviarRespuesta(parentId, postId, wrapper) {
    const input  = wrapper.querySelector(`#reply-input-${parentId}`);
    const texto  = input.value.trim();
    if (!texto) return;

    const usuario = usuarioActual ? usuarioActual.nombreInvocador : 'AnonimoLAS';

    try {
        await fetch('/api/comentarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                postId:   parseInt(postId),
                usuario,
                texto,
                parentId: parentId
            })
        });
        input.value = '';
        wrapper.querySelector(`#reply-area-${parentId}`).setAttribute('hidden', '');
        // Recargar árbol completo para que aparezca la respuesta
        cargarComentarios(postId);
    } catch {
        toast('Error al enviar respuesta.', 'error');
    }
}

// =========================================
// 11. BORRAR POST
// =========================================
async function borrarPost(id) {
    if (!usuarioActual) return;
    confirmar('¿Borrar este post? No se puede deshacer.', async () => {
        try {
            // El backend verifica la sesion del servidor, no necesita usuarioId en la URL
            const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
            if (res.ok) {
                cargarPosts();
                cargarDuos();
            } else {
                const msg = await res.text();
                toast(msg || 'No puedes borrar este post.', 'error');
            }
        } catch {
            toast('Error de conexión.', 'error');
        }
    });
}

// =========================================
// 12. REPORTES
// =========================================
function abrirModalReporte(idPost) {
    document.getElementById('report-post-id').value = idPost;
    document.getElementById('report-details').value = '';
    document.getElementById('modal-report').showModal();
}

window.enviarReporteBackend = async function () {
    const idPost  = document.getElementById('report-post-id').value;
    const razon   = document.getElementById('report-reason').value;
    const motivo  = document.getElementById('report-details').value;

    if (!usuarioActual) {
        toast('Debes iniciar sesión para reportar.', 'warning');
        return;
    }

    try {
        const res = await fetch(`/api/posts/${idPost}/reportar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ razon, motivo, usuarioId: usuarioActual.id.toString() })
        });

        if (res.ok) {
            toast('Reporte enviado.', 'success');
            document.getElementById('modal-report').close();
        } else {
            toast(await res.text(), 'warning');
        }
    } catch {
        toast('Error de conexión.', 'error');
    }
}

// =========================================
// 13. SUGERENCIAS
// =========================================
window.enviarSugerencia = async function () {
    const txt    = document.getElementById('txt-sugerencia');
    const mensaje = txt.value.trim();
    if (!mensaje) { toast('Escribe algo antes de enviar.', 'warning'); return; }

    const autor = usuarioActual ? usuarioActual.nombreInvocador : 'Anónimo';

    try {
        const res = await fetch('/api/posts/sugerencia', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mensaje, autor })
        });
        if (res.ok) {
            toast('¡Gracias! Tu idea fue enviada.', 'success');
            txt.value = '';
            document.getElementById('modal-suggestion').close();
        } else {
            toast('Error al enviar.', 'error');
        }
    } catch {
        toast('Error de conexión.', 'error');
    }
}

// =========================================
// 14. MODALES Y UTILIDADES
// =========================================
function iniciarModales() {
    document.querySelectorAll('dialog').forEach(dialog => {
        dialog.addEventListener('click', (e) => {
            // No cerrar si el click fue en un tab de auth (bug Ingresar/Registrarse)
            if (e.target.closest('.auth-tab') || e.target.closest('.auth-tabs')) return;
            const rect = dialog.getBoundingClientRect();
            const fueraDelDialog =
                e.clientX < rect.left || e.clientX > rect.right ||
                e.clientY < rect.top  || e.clientY > rect.bottom;
            if (fueraDelDialog) dialog.close();
        });
    });
}

window.abrirModal = function (id) {
    document.getElementById(id)?.showModal();
}

window.mostrarFormAuth = function (tipo) {
    const fLogin   = document.getElementById('form-login');
    const fReg     = document.getElementById('form-registro');
    const tLogin   = document.getElementById('tab-login');
    const tReg     = document.getElementById('tab-registro');

    if (tipo === 'login') {
        fLogin.removeAttribute('hidden');
        fReg.setAttribute('hidden', '');
        tLogin.classList.add('auth-tab--active');
        tReg.classList.remove('auth-tab--active');
        tLogin.setAttribute('aria-selected', 'true');
        tReg.setAttribute('aria-selected', 'false');
    } else {
        fLogin.setAttribute('hidden', '');
        fReg.removeAttribute('hidden');
        tReg.classList.add('auth-tab--active');
        tLogin.classList.remove('auth-tab--active');
        tReg.setAttribute('aria-selected', 'true');
        tLogin.setAttribute('aria-selected', 'false');
    }
}

window.filtrarFeed = function (categoria, btn) {
    cargarPosts(categoria === 'TODO' ? null : categoria);
    document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.remove('filter-btn--active', 'active');
        b.setAttribute('aria-pressed', 'false');
    });
    if (btn) {
        btn.classList.add('filter-btn--active');
        btn.setAttribute('aria-pressed', 'true');
    }
}

window.activarMiFeed = function (btn) {
    cargarMiFeed();
    document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.remove('filter-btn--active');
        b.setAttribute('aria-pressed', 'false');
    });
    if (btn) {
        btn.classList.add('filter-btn--active');
        btn.setAttribute('aria-pressed', 'true');
    }
}

window.abrirEditorPerfil = function () {
    if (!usuarioActual) { abrirModal('modal-auth'); return; }
    document.getElementById('edit-invocador').value = usuarioActual.nombreInvocador;
    document.getElementById('edit-region').value    = usuarioActual.region;
    document.getElementById('edit-liga').value      = usuarioActual.liga;
    abrirModal('modal-edit-profile');
}
// =========================================
// RANGOS DEL FORO
// =========================================
function obtenerIconoRangoForo(rango) {
    const iconos = {
        'HIERRO':     '🪨',
        'BRONCE':     '🥉',
        'PLATA':      '🥈',
        'ORO':        '🥇',
        'PLATINO':    '💎',
        'ESMERALDA':  '💚',
        'DIAMANTE':   '💠',
        'MASTER':     '👑',
        'CHALLENGER': '🔥'
    };
    return iconos[rango] || '🪨';
}

function obtenerColorRangoForo(rango) {
    const colores = {
        'HIERRO':     '#6b7280',
        'BRONCE':     '#92400e',
        'PLATA':      '#9ca3af',
        'ORO':        '#c89b3c',
        'PLATINO':    '#2dd4bf',
        'ESMERALDA':  '#34d399',
        'DIAMANTE':   '#60a5fa',
        'MASTER':     '#a78bfa',
        'CHALLENGER': '#f59e0b'
    };
    return colores[rango] || '#6b7280';
}
// =========================================
// RANKINGS
// =========================================
const ELO_ICONO = {
    'CHALLENGER': '🔥', 'GRANDMASTER': '👑', 'MASTER': '💜',
    'DIAMANTE': '💎', 'ESMERALDA': '💚', 'PLATINO': '🔵',
    'ORO': '🥇', 'PLATA': '🥈', 'BRONCE': '🥉',
    'HIERRO': '🪨', 'UNRANKED': '❔'
};

async function cargarRankings() {
    try {
        const res = await fetch('/api/auth/rankings');
        if (!res.ok) return;
        const { topSeguidores, topForo } = await res.json();

        // Top Seguidores
        const listaElo = document.getElementById('ranking-elo');
        if (listaElo && topSeguidores.length > 0) {
            listaElo.innerHTML = topSeguidores.map((u, i) => {
                const avatar = u.avatar
                    ? `<img src="data:image/jpeg;base64,${u.avatar}" class="rank-avatar" alt="">`
                    : `<img src="teemo.webp" class="rank-avatar" alt="">`;
                return `<li class="ranking-item" onclick="window.location.href='/perfil.html?id=${u.id}'" title="Ver perfil de ${sanitizar(u.nombreInvocador)}">
                    <span class="rank-pos">#${i + 1}</span>
                    ${avatar}
                    <span class="rank-name">${sanitizar(u.nombreInvocador)}</span>
                    <span class="rank-badge">👥 ${u.seguidores} seg.</span>
                </li>`;
            }).join('');
        } else if (listaElo) {
            listaElo.innerHTML = '<li class="ranking-list__loading">Sin datos aún</li>';
        }

        // Top Foro
        const listaForo = document.getElementById('ranking-foro');
        if (listaForo && topForo.length > 0) {
            listaForo.innerHTML = topForo.map((u, i) => {
                const avatar = u.avatar
                    ? `<img src="data:image/jpeg;base64,${u.avatar}" class="rank-avatar" alt="">`
                    : `<img src="teemo.webp" class="rank-avatar" alt="">`;
                const icono = obtenerIconoRangoForo(u.rangoForo);
                return `<li class="ranking-item" onclick="window.location.href='/perfil.html?id=${u.id}'" title="Ver perfil de ${sanitizar(u.nombreInvocador)}">
                    <span class="rank-pos">#${i + 1}</span>
                    ${avatar}
                    <span class="rank-name">${sanitizar(u.nombreInvocador)}</span>
                    <span class="rank-badge">${icono} ${u.puntosForo} pts</span>
                </li>`;
            }).join('');
        } else if (listaForo) {
            listaForo.innerHTML = '<li class="ranking-list__loading">Sin datos aún</li>';
        }
    } catch (e) {
        console.warn('No se pudieron cargar los rankings', e);
    }
}

// =========================================
// WEBSOCKET — NOTIFICACIONES EN TIEMPO REAL
// =========================================
let stompClient = null;
let notifCount  = 0;

function conectarWebSocket(usuarioId) {
    if (!usuarioId) return;
    // STOMP 2.3.3 usa ws.readyState en vez de .connected
    if (stompClient && stompClient.ws && stompClient.ws.readyState === 1) return;
    const socket = new SockJS('/ws');
    stompClient = Stomp.over(socket);
    stompClient.debug = null; // desactivado en producción

    stompClient.connect({}, () => {
        stompClient.subscribe(`/topic/notificaciones/${usuarioId}`, (msg) => {
            try {
                const notif = JSON.parse(msg.body);
                mostrarNotificacion(notif);
            } catch (e) { /* mensaje malformado, ignorar */ }
        });
    }, () => {
        // Reintentar en 5 segundos si falla
        setTimeout(() => conectarWebSocket(usuarioId), 5000);
    });
}

function guardarNotifLocal(notif) {
    if (!usuarioActual) return;
    const key = `notifs_${usuarioActual.id}`;
    const guardadas = JSON.parse(localStorage.getItem(key) || '[]');
    guardadas.unshift(notif); // más reciente primero
    // Guardar máximo 30
    if (guardadas.length > 30) guardadas.pop();
    localStorage.setItem(key, JSON.stringify(guardadas));
}

function renderNotif(notif, lista) {
    const li = document.createElement('li');
    li.className = `notif-item notif-item--${notif.tipo?.toLowerCase() || 'info'}`;
    li.innerHTML = `
        <span class="notif-icono">${notif.icono || '🔔'}</span>
        <div class="notif-body">
            <span class="notif-msg">${sanitizar(notif.mensaje)}</span>
            <span class="notif-hora">${sanitizar(notif.hora || '')}</span>
        </div>
    `;
    lista.appendChild(li);
}

function cargarNotifsGuardadas() {
    if (!usuarioActual) return;
    const key = `notifs_${usuarioActual.id}`;
    const guardadas = JSON.parse(localStorage.getItem(key) || '[]');
    if (guardadas.length === 0) return;

    const lista = document.getElementById('notif-list');
    if (!lista) return;
    const empty = lista.querySelector('.notif-empty');
    if (empty) empty.remove();

    guardadas.forEach(n => renderNotif(n, lista));

    // Mostrar badge con no leídas
    const noLeidas = parseInt(localStorage.getItem(`notifs_noLeidas_${usuarioActual.id}`) || '0');
    if (noLeidas > 0) {
        notifCount = noLeidas;
        const badge = document.getElementById('notif-badge');
        if (badge) {
            badge.textContent = noLeidas > 9 ? '9+' : noLeidas;
            badge.style.display = 'flex';
        }
    }
}

function mostrarNotificacion(notif) {
    const lista = document.getElementById('notif-list');
    const badge = document.getElementById('notif-badge');
    if (!lista) return;

    const empty = lista.querySelector('.notif-empty');
    if (empty) empty.remove();

    const li = document.createElement('li');
    li.className = `notif-item notif-item--${notif.tipo?.toLowerCase() || 'info'}`;
    li.innerHTML = `
            <span class="notif-icono">${notif.icono || '🔔'}</span>
            <div class="notif-body">
                <span class="notif-msg">${sanitizar(notif.mensaje)}</span>
                <span class="notif-hora">${sanitizar(notif.hora || '')}</span>
            </div>
        `;
    lista.prepend(li);

    // Guardar en localStorage
    guardarNotifLocal(notif);

    // Actualizar badge y no leídas
    notifCount++;
    if (usuarioActual) {
        localStorage.setItem(`notifs_noLeidas_${usuarioActual.id}`, notifCount);
    }
    if (badge) {
        badge.textContent = notifCount > 9 ? '9+' : notifCount;
        badge.style.display = 'flex';
    }

    const btn = document.getElementById('btn-notif');
    if (btn) {
        btn.classList.add('notif-bell__btn--ping');
        setTimeout(() => btn.classList.remove('notif-bell__btn--ping'), 600);
    }

    // Toast especial para mensajes directos
    if (notif.tipo === 'MENSAJE') {
        toast(notif.mensaje, 'info');
        if (typeof actualizarBadgeMensajes === 'function') actualizarBadgeMensajes();
    }
}

// Flag para evitar registrar listeners múltiples veces
let _campanaIniciada = false;

function iniciarCampana() {
    const bell     = document.getElementById('notif-bell');
    const btnNotif = document.getElementById('btn-notif');
    const panel    = document.getElementById('notif-panel');
    const btnClear = document.getElementById('btn-notif-clear');
    const btnMsj   = document.getElementById('btn-mensajes');

    if (!bell || !btnNotif) return;

    // Mostrar/ocultar según sesión
    if (usuarioActual) {
        bell.style.display = 'flex';
        if (btnMsj) btnMsj.style.display = 'flex';
    } else {
        bell.style.display = 'none';
        if (btnMsj) btnMsj.style.display = 'none';
    }

    // Registrar listeners solo una vez
    if (_campanaIniciada) return;
    _campanaIniciada = true;

    // Toggle panel
    btnNotif.addEventListener('click', (e) => {
        e.stopPropagation();
        const visible = panel.style.display === 'block';
        panel.style.display = visible ? 'none' : 'block';

        if (!visible) {
            notifCount = 0;
            const badge = document.getElementById('notif-badge');
            if (badge) badge.style.display = 'none';
            if (usuarioActual) {
                localStorage.setItem(`notifs_noLeidas_${usuarioActual.id}`, '0');
            }
        }
    });

    // Cerrar panel al hacer click fuera
    document.addEventListener('click', (e) => {
        if (!bell.contains(e.target)) {
            panel.style.display = 'none';
        }
    });

    // Limpiar notificaciones
    if (btnClear) {
        btnClear.addEventListener('click', () => {
            const lista = document.getElementById('notif-list');
            if (lista) lista.innerHTML = '<li class="notif-empty">No tienes notificaciones</li>';
            notifCount = 0;
            const badge = document.getElementById('notif-badge');
            if (badge) badge.style.display = 'none';
            // Borrar del localStorage
            if (usuarioActual) {
                localStorage.removeItem(`notifs_${usuarioActual.id}`);
                localStorage.removeItem(`notifs_noLeidas_${usuarioActual.id}`);
            }
        });
    }
    // Cargar notificaciones guardadas al iniciar
    cargarNotifsGuardadas();
}

     // =========================================
// 15. CALENDARIO DE EVENTOS
// =========================================
window.cargarEventos = async function() {
    const grid = document.getElementById('eventos-grid');
    if (!grid) return;
    grid.innerHTML = '<p class="feed__loading">Cargando eventos...</p>';
    
    try {
        const res = await fetch('/api/eventos/activos');
        if (!res.ok) throw new Error();
        const eventos = await res.json();
        
        grid.innerHTML = '';
        if (eventos.length === 0) {
            grid.innerHTML = '<p class="feed__loading">No hay eventos próximos por ahora. ¡Mantente atento!</p>';
            return;
        }
        
        eventos.forEach(ev => {
            const card = document.createElement('article');
            card.className = 'duo-card'; // Reutilizamos estilo
            card.style.textAlign = 'left';
            
            const formatoFecha = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute:'2-digit' };
            const fechaInicio = new Date(ev.fechaInicio).toLocaleDateString('es-CL', formatoFecha);
            const fechaFin = new Date(ev.fechaFin).toLocaleDateString('es-CL', formatoFecha);
            
            const imgHtml = ev.imagenUrl 
                ? `<img src="${sanitizar(ev.imagenUrl)}" style="width:100%; height:140px; object-fit:cover; border-radius:8px; margin-bottom:12px; border:1px solid var(--color-border-gold);" alt="Evento">` 
                : '';

            card.innerHTML = `
                ${imgHtml}
                <h3 style="color:var(--color-gold); font-size:1.1rem; margin-bottom:8px;">${sanitizar(ev.titulo)}</h3>
                <p style="font-size:0.85rem; color:var(--color-text); margin-bottom:12px; line-height:1.5;">${sanitizar(ev.descripcion)}</p>
                <div style="font-size:0.75rem; color:var(--color-cyan); background:rgba(10,200,185,0.05); padding:8px; border-radius:6px; border:1px solid rgba(10,200,185,0.2);">
                    <div style="margin-bottom:4px;"><strong>🟢 Inicia:</strong> ${fechaInicio}</div>
                    <div><strong>🔴 Termina:</strong> ${fechaFin}</div>
                </div>
            `;
            grid.appendChild(card);
        });
    } catch (e) {
        grid.innerHTML = '<p class="feed__loading" style="color:var(--color-danger)">Error al cargar los eventos.</p>';
    }
}
