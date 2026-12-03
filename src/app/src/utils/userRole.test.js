import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {isStudentSession} from './userRole.js';

function jwt (payload) {
    return 'h.' + Buffer.from(JSON.stringify(payload)).toString('base64url') + '.s';
}

let win;
beforeEach(() => { win = {}; vi.stubGlobal('window', win); vi.stubGlobal('atob', (s) => Buffer.from(s, 'base64').toString('binary')); win.atob = globalThis.atob; });
afterEach(() => { vi.unstubAllGlobals(); });

describe('isStudentSession', () => {
    it('aluno: token sem role ou com role de aluno', () => {
        win.__AUTH_TOKEN__ = jwt({sub: 'a1'});
        expect(isStudentSession()).toBe(true);
        win.__AUTH_TOKEN__ = jwt({sub: 'a1', role: 'aluno'});
        expect(isStudentSession()).toBe(true);
    });
    it('professor e admin não são aluno', () => {
        win.__AUTH_TOKEN__ = jwt({sub: 'p1', role: 'professor'});
        expect(isStudentSession()).toBe(false);
        win.__AUTH_TOKEN__ = jwt({sub: 'p1', role: 'admin'});
        expect(isStudentSession()).toBe(false);
    });
    it('sem token (dev local) não é aluno', () => {
        expect(isStudentSession()).toBe(false);
    });
});
