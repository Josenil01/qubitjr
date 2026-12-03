/**
 * src/app/src/utils/userRole.js
 *
 * "Aluno" = há token de sessão e o role dele NÃO é professor/admin. Lê o
 * payload sem verificar a assinatura (só pra decidir o que mostrar na UI; o
 * backend revalida tudo). Sem token (dev local) não é tratado como aluno.
 */
import {decodeJwtPayloadUnsafe} from './jwtUnsafe.js';

export function isStudentSession () {
    const claims = decodeJwtPayloadUnsafe(window.__AUTH_TOKEN__);
    if (!claims) {
        return false;
    }
    return claims.role !== 'professor' && claims.role !== 'admin';
}
