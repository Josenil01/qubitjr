/**
 * authExchange.js - script CLÁSSICO (não módulo), carregado antes do bundle.
 *
 * Troca o token curto da HelloYotta (1 h) por uma sessão do QubitJr
 * (POST /api/auth/session) ANTES de o app subir. Síncrono de propósito: o
 * app lê window.__AUTH_TOKEN__ de forma síncrona em dezenas de lugares e
 * dispara ~8 requests em paralelo ao abrir; esperar a troca de forma
 * assíncrona abriria uma corrida (e uma verificação remota por request).
 *
 * Efeito: a URL passa a levar o token de sessão (replaceState), então
 * WebInterface._initAuthFromUrl já o enxerga. Qualquer falha é silenciosa e
 * o app segue com o token original (comportamento anterior à troca).
 */
(function () {
    try {
        var qs = new URLSearchParams(location.search);
        var key = qs.has('idToken') ? 'idToken' : (qs.has('token') ? 'token' : null);
        if (!key) return;
        var tok = qs.get(key);
        if (!tok) return;
        var parts = tok.split('.');
        if (parts.length < 2) return;
        var b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        var claims = JSON.parse(atob(b64 + '==='.slice((b64.length + 3) % 4)));
        // Já é sessão nossa e ainda longe de vencer: nada a trocar.
        if (claims.iss === 'qubitjr-session' && claims.exp * 1000 - Date.now() > 60000) return;

        var isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
        var base = window.API_URL || (isLocal ? 'http://localhost:5000/api' : location.origin + '/api');
        var xhr = new XMLHttpRequest();
        xhr.open('POST', base + '/auth/session', false);
        xhr.setRequestHeader('Authorization', 'Bearer ' + tok);
        xhr.send();
        if (xhr.status !== 200) return;
        var session = JSON.parse(xhr.responseText).token;
        if (!session) return;
        qs.set(key, session);
        history.replaceState(null, '', location.pathname + '?' + qs.toString() + location.hash);
    } catch (_) { /* segue com o token original */ }
})();
