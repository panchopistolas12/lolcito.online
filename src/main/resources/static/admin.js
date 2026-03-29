/* =========================================
   LOLCITO.ONLINE — admin.js v1.1
   ========================================= */

let adminActual  = null;
let todosUsuarios = []; // Cache para el buscador

function toast(mensaje, tipo = 'info') {
    const colores = { success: '#0ac8b9', error: '#e84040', warning: '#c89b3c', info: '#6b7e8f' };
    const iconos  = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const t = document.createElement('div');
    t.style.cssText = `position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(20px);
        background:#0b1a27;border:1px solid ${colores[tipo]};color:#dde3ea;padding:12px 20px;
        border-radius:10px;font-size:0.9rem;display:flex;align-items:center;gap:10px;
        box-shadow:0 4px 24px rgba(0,0,0,0.5);z-index:9999;opacity:0;transition:all 0.25s ease;max-width:90vw;`;
    t.innerHTML = `<span>${iconos[tipo]}</span><span>${mensaje}</span>`;
    document.body.appendChild(t);
    requestAnimationFrame(() => { t.style.opacity='1'; t.style.transform='translateX(-50%) translateY(0)'; });
    setTimeout(() => { t.style.opacity='0'; setTimeout(() => t.remove(), 300); }, 3000);
}

function confirmarAdmin(mensaje, onConfirm) {
    const overlay = document.createElement('div');
    overlay.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:9998;`;
    overlay.innerHTML = `<div style="background:#0b1a27;border:1px solid rgba(200,155,60,0.3);border-radius:14px;padding:28px 24px;max-width:340px;width:90%;text-align:center;">
        <p style="color:#dde3ea;font-size:0.95rem;margin-bottom:20px;">${mensaje}</p>
        <div style="display:flex;gap:10px;justify-content:center;">
            <button id="ca-cancel" style="padding:8px 20px;border-radius:8px;border:1px solid rgba(255,255,255,0.15);background:transparent;color:#6b7e8f;cursor:pointer;">Cancelar</button>
            <button id="ca-ok" style="padding:8px 20px;border-radius:8px;border:none;background:#e84040;color:#fff;cursor:pointer;font-weight:600;">Confirmar</button>
        </div></div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#ca-cancel').onclick = () => overlay.remove();
    overlay.querySelector('#ca-ok').onclick = () => { overlay.remove(); onConfirm(); };
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
}

// =========================================
// INICIALIZACIÓN
// =========================================
document.addEventListener('DOMContentLoaded', () => {
    const sesion = localStorage.getItem('admin_lolcito');
    if (sesion) {
        adminActual = JSON.parse(sesion);
        mostrarPanel();
    }
    iniciarLoginAdmin();
    iniciarNavAdmin();
    document.getElementById('btn-admin-logout').addEventListener('click', () => {
        localStorage.removeItem('admin_lolcito');
        location.reload();
    });
});

// =========================================
// LOGIN
// =========================================
function iniciarLoginAdmin() {
    const form = document.getElementById('form-admin-login');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email    = document.getElementById('admin-email').value;
        const password = document.getElementById('admin-password').value;
        const error    = document.getElementById('login-error');
        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            if (res.ok) {
                const usuario = await res.json();
                if (!usuario.esAdmin) {
                    error.removeAttribute('hidden');
                    error.textContent = 'No tienes permisos de administrador.';
                    return;
                }
                adminActual = usuario;
                localStorage.setItem('admin_lolcito', JSON.stringify(usuario));
                mostrarPanel();
            } else {
                error.removeAttribute('hidden');
                error.textContent = 'Credenciales incorrectas.';
            }
        } catch {
            error.removeAttribute('hidden');
            error.textContent = 'Error de conexión.';
        }
    });
}

function mostrarPanel() {
    document.getElementById('admin-login').setAttribute('hidden', '');
    document.getElementById('admin-panel').removeAttribute('hidden');
    cargarPostsAdmin();
    cargarStatsAdmin();
}

// =========================================
// NAVEGACIÓN
// =========================================
function iniciarNavAdmin() {
    document.querySelectorAll('.admin-nav__btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.admin-nav__btn').forEach(b => b.classList.remove('admin-nav__btn--active'));
            btn.classList.add('admin-nav__btn--active');
            document.querySelectorAll('.admin-section').forEach(s => s.setAttribute('hidden', ''));
            const target = document.getElementById(`admin-section-${btn.getAttribute('data-section')}`);
            if (target) {
                target.removeAttribute('hidden');
                if (btn.getAttribute('data-section') === 'usuarios') cargarUsuariosAdmin();
                if (btn.getAttribute('data-section') === 'stats')    cargarStatsAdmin();
            }
        });
    });
}

// =========================================
// POSTS
// =========================================
window.cargarPostsAdmin = async function () {
    const container = document.getElementById('admin-posts-container');
    container.innerHTML = '<p class="admin-loading">Cargando posts...</p>';
    const tipo = document.getElementById('admin-filter-tipo')?.value;
    let url = '/api/posts';
    if (tipo) url += `?tipo=${tipo}`;
    try {
        const posts = await fetch(url).then(r => r.json());
        if (posts.length === 0) {
            container.innerHTML = '<p class="admin-loading">No hay posts.</p>';
            return;
        }
        const tabla = crearTabla(['ID', 'Usuario', 'Tipo', 'Rango', 'Contenido', 'Reportes', 'Fecha', 'Acciones'], 'posts-tbody');
        container.innerHTML = '';
        container.appendChild(tabla);
        const tbody = document.getElementById('posts-tbody');
        posts.forEach(post => {
            const fecha = post.fechaCreacion ? new Date(post.fechaCreacion).toLocaleDateString('es-CL') : '—';
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="color:var(--color-text-dim)">#${post.id}</td>
                <td style="color:var(--color-gold);font-weight:600">${post.usuario}</td>
                <td><span class="badge badge--tipo">${post.tipo}</span></td>
                <td><span class="badge badge--rango">${post.rango || '—'}</span></td>
                <td><p class="admin-table__content" title="${post.contenido}">${post.contenido}</p></td>
                <td><span class="badge ${(post.reportes||0) >= 3 ? 'badge--warning' : 'badge--user'}">${post.reportes||0}/3</span></td>
                <td style="color:var(--color-text-muted);font-size:0.8rem">${fecha}</td>
                <td>
                    <div class="table-actions">
                        <button class="btn btn--danger btn--sm btn-admin-borrar-post"
                            data-id="${post.id}"
                            data-usuario="${post.usuario}">🗑️ Borrar</button>
                    </div>
                </td>
            `;
            // Listener seguro usando data attributes (evita inyeccion JS con nombres raros)
            tr.querySelector('.btn-admin-borrar-post').addEventListener('click', function() {
                borrarPostAdmin(parseInt(this.dataset.id), this.dataset.usuario);
            });
            tbody.appendChild(tr);
        });
    } catch {
        container.innerHTML = '<p class="admin-loading" style="color:var(--color-danger)">Error al cargar.</p>';
    }
}

window.borrarPostAdmin = async function (id, usuario) {
    confirmarAdmin(`¿Borrar post #${id} de ${usuario}?`, async () => {
        try {
            const res = await fetch(`/api/admin/posts/${id}`, { method: 'DELETE' });
            if (res.ok) { toast('Post eliminado.', 'success'); cargarPostsAdmin(); cargarStatsAdmin(); }
            else toast('Error al eliminar.', 'error');
        } catch { toast('Error de conexión.', 'error'); }
    });
}

// =========================================
// USUARIOS + BUSCADOR + FOTOS
// =========================================
async function cargarUsuariosAdmin() {
    const container = document.getElementById('admin-usuarios-container');
    container.innerHTML = '<p class="admin-loading">Cargando usuarios...</p>';
    try {
        todosUsuarios = await fetch('/api/admin/usuarios').then(r => r.json());
        renderizarUsuarios(todosUsuarios);
    } catch {
        container.innerHTML = '<p class="admin-loading" style="color:var(--color-danger)">Error al cargar usuarios.</p>';
    }
}

function renderizarUsuarios(usuarios) {
    const container = document.getElementById('admin-usuarios-container');
    if (usuarios.length === 0) {
        container.innerHTML = '<p class="admin-loading">No se encontraron usuarios.</p>';
        return;
    }
    const tabla = crearTabla(['', 'ID', 'Invocador', 'Email', 'Región', 'Liga', 'Rol', 'Acciones'], 'usuarios-tbody');
    container.innerHTML = '';
    container.appendChild(tabla);
    const tbody = document.getElementById('usuarios-tbody');
    usuarios.forEach(u => {
        const avatarSrc = u.avatar
            ? `data:image/jpeg;base64,${u.avatar}`
            : 'teemo.webp';
        const tr = document.createElement('tr');
        tr.setAttribute('data-nombre', u.nombreInvocador.toLowerCase());
        tr.innerHTML = `
            <td><img src="${avatarSrc}" class="table-avatar" alt="Avatar de ${u.nombreInvocador}"></td>
            <td style="color:var(--color-text-dim)">#${u.id}</td>
            <td style="color:var(--color-gold);font-weight:600">${u.nombreInvocador}</td>
            <td style="color:var(--color-text-muted);font-size:0.82rem">${u.email}</td>
            <td>${u.region || '—'}</td>
            <td><span class="badge badge--rango">${u.liga || 'UNRANKED'}</span></td>
            <td><span class="badge ${u.esAdmin ? 'badge--admin' : 'badge--user'}">${u.esAdmin ? 'ADMIN' : 'USER'}</span></td>
            <td>
                <div class="table-actions">
                    <button class="btn--danger btn--sm btn-admin-banear"
                        data-id="${u.id}"
                        data-nombre="${u.nombreInvocador}">🚫 Banear</button>
                </div>
            </td>
        `;
        // Listener seguro usando data attributes (evita inyeccion JS con nombres del tipo O'Brian)
        tr.querySelector('.btn-admin-banear').addEventListener('click', function() {
            banearUsuario(parseInt(this.dataset.id), this.dataset.nombre);
        });
        tbody.appendChild(tr);
    });
}

// Buscador en tiempo real
window.filtrarUsuarios = function (query) {
    const texto = query.toLowerCase().trim();
    if (!texto) {
        renderizarUsuarios(todosUsuarios);
        return;
    }
    const filtrados = todosUsuarios.filter(u =>
        u.nombreInvocador.toLowerCase().includes(texto) ||
        u.email.toLowerCase().includes(texto)
    );
    renderizarUsuarios(filtrados);
}

window.banearUsuario = async function (id, nombre) {
    confirmarAdmin(`¿Banear a ${nombre}? Esto eliminará su cuenta permanentemente.`, async () => {
        try {
            const res = await fetch(`/api/admin/usuarios/${id}`, { method: 'DELETE' });
            if (res.ok) { toast(`${nombre} ha sido baneado.`, 'success'); cargarUsuariosAdmin(); cargarStatsAdmin(); }
            else toast('Error al banear.', 'error');
        } catch { toast('Error de conexión.', 'error'); }
    });
}

// =========================================
// STATS
// =========================================
async function cargarStatsAdmin() {
    try {
        const [posts, usuarios] = await Promise.all([
            fetch('/api/posts').then(r => r.json()),
            fetch('/api/admin/usuarios').then(r => r.json())
        ]);
        document.getElementById('stat-posts').textContent      = posts.filter(p => p.tipo !== 'BUSQUEDA_DUO').length;
        document.getElementById('stat-usuarios').textContent   = usuarios.length;
        document.getElementById('stat-duos').textContent       = posts.filter(p => p.tipo === 'BUSQUEDA_DUO').length;
        document.getElementById('stat-reportados').textContent = posts.filter(p => (p.reportes||0) >= 1).length;
    } catch { console.error('Error stats.'); }
}

// =========================================
// UTILIDADES
// =========================================
function crearTabla(headers, tbodyId) {
    const tabla = document.createElement('table');
    tabla.className = 'admin-table';
    tabla.innerHTML = `
        <thead>
            <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
        </thead>
        <tbody id="${tbodyId}"></tbody>
    `;
    return tabla;
}