/* =========================================
   LOLCITO.ONLINE — post.js v1.1
   ========================================= */

let postIdActual = null;
let usuarioActual = null;

function toast(mensaje, tipo = 'info') {
    const iconos = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const colores = { success: '#0ac8b9', error: '#e84040', warning: '#c89b3c', info: '#6b7e8f' };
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

function sanitizar(texto) {
    if (!texto) return '';
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}

document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    postIdActual = id;

    // Verificar sesión
    const sesion = localStorage.getItem('usuario_lolcito');
    if (sesion) usuarioActual = JSON.parse(sesion);

    if (!id) { mostrarError('No se especificó ningún post.'); return; }

    try {
        const res = await fetch(`/api/posts/${id}`);
        if (!res.ok) throw new Error();
        const post = await res.json();
        mostrarPost(post);
        cargarComentarios(id);
    } catch {
        mostrarError('Este post no existe o fue eliminado.');
    }
});

function mostrarPost(post) {
    document.getElementById('post-loading').setAttribute('hidden', '');
    document.title = `${post.usuario} en Lolcito.online`;

    document.getElementById('og-title').setAttribute('content',
        `${post.usuario}: ${post.contenido.substring(0, 60)}...`);
    document.getElementById('og-description').setAttribute('content', post.contenido);

    const avatar = document.getElementById('post-avatar');
    if (post.autorAvatar) avatar.src = `data:image/jpeg;base64,${post.autorAvatar}`;

    document.getElementById('post-usuario').textContent  = post.usuario;
    document.getElementById('post-meta').textContent     = `${post.rango || 'UNRANKED'} · ${post.tipo}`;
    document.getElementById('post-contenido').textContent = post.contenido;

    if (post.imagenBase64) {
        const img = document.getElementById('post-imagen');
        img.src = `data:image/jpeg;base64,${post.imagenBase64}`;
        img.removeAttribute('hidden');
        document.getElementById('og-image').setAttribute('content',
            `data:image/jpeg;base64,${post.imagenBase64}`);
    }

    document.getElementById('post-gg').querySelector('strong').textContent = post.likesGG || 0;
    document.getElementById('post-ff').querySelector('strong').textContent = post.likesFF || 0;

    document.getElementById('post-card').removeAttribute('hidden');

}

async function cargarComentarios(postId) {
    const section    = document.getElementById('post-comments');
    const container  = document.getElementById('comments-container');
    section.removeAttribute('hidden');

    try {
        const res = await fetch(`/api/comentarios/${postId}`);
        const comentarios = await res.json();
        container.innerHTML = '';

        if (comentarios.length === 0) {
            container.innerHTML = '<p style="color:#3d5166;font-style:italic;font-size:0.85rem;">Sin comentarios aún. ¡Sé el primero!</p>';
        } else {
            comentarios.forEach(c => {
                const div = document.createElement('div');
                div.className = 'comment-item-single';
                div.innerHTML = `
                    <p class="comment-item-single__user">${sanitizar(c.usuario)}</p>
                    <p class="comment-item-single__text">${sanitizar(c.texto)}</p>
                `;
                container.appendChild(div);
            });
        }

        // Mostrar form si hay sesión
        if (usuarioActual) {
            document.getElementById('comment-form').removeAttribute('hidden');
        } else {
            document.getElementById('comment-login').removeAttribute('hidden');
        }

    } catch {
        container.innerHTML = '<p style="color:#e84040;font-size:0.85rem;">Error al cargar comentarios.</p>';
    }
}

window.enviarComentario = async function () {
    const input  = document.getElementById('comment-input');
    const texto  = input.value.trim();
    if (!texto || !usuarioActual) return;

    try {
        await fetch('/api/comentarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                postId: parseInt(postIdActual),
                usuario: usuarioActual.nombreInvocador,
                texto
            })
        });
        input.value = '';
        cargarComentarios(postIdActual);
    } catch {
        toast('Error al enviar comentario.', 'error');
    }
}

function mostrarError(msg) {
    document.getElementById('post-loading').innerHTML = `
        <p style="color:#e84040;font-size:1.1rem;">❌ ${msg}</p>
        <a href="/" style="color:#0ac8b9;margin-top:16px;display:block;">← Volver a Lolcito.online</a>
    `;
}