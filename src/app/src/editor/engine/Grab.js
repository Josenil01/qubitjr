////////////////////////////////////////////////////////////
// Bloco PEGAR / SOLTAR (opcode 'grab', argumento 'pegar' | 'soltar')
//
// Estado de "quem está segurando o quê" na cena em execução. Regras:
//  - um ator pode segurar VÁRIOS itens (todos dentro dos 4 quadradinhos);
//  - um item já seguro por alguém não pode ser pego por outro;
//  - um ator que está segurando algo não pode ser pego (evita corrente
//    ator -> ator -> item);
//  - no máximo MAX_SLOTS (4) itens seguros ao mesmo tempo na cena - são os
//    "quadradinhos" do GrabHud.js;
//  - soltar só larga item que o PRÓPRIO ator segura - o bloco SOLTAR escolhe qual
//    (sem escolha = o último que pegou). Se o item cair em cima de um ator que
//    não é "pegável" (ex.: a lixeira), ele some ("foi depositado"); senão
//    fica visível no chão.
// Regra que bloqueia = o bloco não faz nada (sem erro pra criança).
//
// Item seguro fica escondido (shown=false, opacity 0) - assim ele também sai
// da detecção de toque (Sprite.touchingSprites ignora quem não está visível).
// Nada aqui mexe em homex/homey/homeshown: o reset de sempre (goHome) devolve
// o item pro lugar/visibilidade originais.
//
// Módulo sem DOM/ScratchJr de propósito (testável em node, ver Grab.test.js):
// quem chama (Prims.js) passa a lista de atores tocados, e quem desenha os
// quadradinhos (GrabHud.js) se registra em Grab.onChange.
////////////////////////////////////////////////////////////

const MAX_SLOTS = 4;
// Máximo de blocos PEGAR em uma cena (somando todos os atores) - casa com os
// 4 quadradinhos. No limite o PEGAR fica desabilitado na paleta
// (Palette.updateGrabLimit); o SOLTAR nunca é limitado.
const MAX_BLOCKS_PER_SCENE = 4;
const GRAB_BLOCK_TYPES = ['grab'];

let slots = [];
let listener = null;

function setVisible (spr, visible) {
    spr.shown = visible;
    if (spr.div) {
        spr.div.style.opacity = visible ? 1 : 0;
    }
}

function slotIndexOfHolder (holder) {
    for (var i = 0; i < slots.length; i++) {
        if (slots[i] && (slots[i].holder == holder)) {
            return i;
        }
    }
    return -1;
}

function slotIndexOfItem (item) {
    for (var i = 0; i < slots.length; i++) {
        if (slots[i] && (slots[i].item == item)) {
            return i;
        }
    }
    return -1;
}

function notify () {
    if (listener) {
        listener(Grab.getSlots());
    }
}

export default class Grab {
    static get MAX_SLOTS () {
        return MAX_SLOTS;
    }

    static get MAX_BLOCKS_PER_SCENE () {
        return MAX_BLOCKS_PER_SCENE;
    }

    static get BLOCK_TYPES () {
        return GRAB_BLOCK_TYPES;
    }

    static set onChange (fcn) {
        listener = fcn;
    }

    // Cópia na ordem dos quadradinhos: {holder, item} ou null (livre)
    static getSlots () {
        var res = [];
        for (var i = 0; i < MAX_SLOTS; i++) {
            res.push(slots[i] ? {holder: slots[i].holder, item: slots[i].item} : null);
        }
        return res;
    }

    static heldCount () {
        var n = 0;
        for (var i = 0; i < slots.length; i++) {
            if (slots[i]) {
                n++;
            }
        }
        return n;
    }

    // Primeiro item que o ator segura (ou null) - compatibilidade
    static heldBy (holder) {
        var i = slotIndexOfHolder(holder);
        return (i < 0) ? null : slots[i].item;
    }

    // Todos os itens que o ator segura, na ordem em que pegou
    static itemsOf (holder) {
        var res = [];
        for (var i = 0; i < slots.length; i++) {
            if (slots[i] && (slots[i].holder == holder)) {
                res.push(slots[i].item);
            }
        }
        return res;
    }

    static holderOf (item) {
        var i = slotIndexOfItem(item);
        return (i < 0) ? null : slots[i].holder;
    }

    static isHeld (item) {
        return slotIndexOfItem(item) > -1;
    }

    static isHolding (holder) {
        return slotIndexOfHolder(holder) > -1;
    }

    static canBePicked (holder, item) {
        if (!item || (item == holder)) {
            return false;
        }
        if (item.type && (item.type != 'sprite')) {
            return false;
        }
        if (!item.shown) {
            return false;
        }
        return !Grab.isHeld(item) && !Grab.isHolding(item);
    }

    // Entre os atores tocados, o mais perto do centro de quem pega; empate
    // fica com o que está por cima (último da lista = último filho da página).
    static chooseTarget (holder, candidates) {
        var best = null;
        var bestDist = Infinity;
        for (var i = 0; i < candidates.length; i++) {
            var c = candidates[i];
            if (!Grab.canBePicked(holder, c)) {
                continue;
            }
            var dx = c.xcoor - holder.xcoor;
            var dy = c.ycoor - holder.ycoor;
            var dist = dx * dx + dy * dy;
            if (dist <= bestDist) {
                best = c;
                bestDist = dist;
            }
        }
        return best;
    }

    // PEGAR: candidates = atores que o holder está tocando (ver
    // Sprite.touchingSprites). Devolve o item pego ou null se nada mudou.
    static pick (holder, candidates) {
        if (!holder || Grab.isHeld(holder)) {
            return null;
        }
        if (Grab.heldCount() >= MAX_SLOTS) {
            return null;
        }
        var item = Grab.chooseTarget(holder, candidates || []);
        if (!item) {
            return null;
        }
        var free = 0;
        while (slots[free]) {
            free++;
        }
        slots[free] = {holder: holder, item: item};
        setVisible(item, false);
        notify();
        return item;
    }

    // Onde o item reaparece: na frente do ator (lado pra onde ele olha -
    // flip = virado pra esquerda, ver Prims.Back), com a base do item na
    // altura dos pés do ator. `offset` = distância horizontal entre os
    // centros (padrão: a metade da frente do ator); `dir` = 1/-1 força o lado.
    // Quem solta (drop) afasta o item até os dois não se tocarem. Preso dentro do palco (setPos dá a volta na
    // borda, ver Sprite.wrapChar, o que jogaria o item do outro lado).
    static dropPoint (holder, item, offset, dirOverride) {
        var dir = dirOverride || (holder.flip ? -1 : 1);
        var hw = (holder.w || 0) * (holder.scale || 1) / 2;
        var hh = (holder.h || 0) * (holder.scale || 1) / 2;
        var iw = (item.w || 0) * (item.scale || 1) / 2;
        var ih = (item.h || 0) * (item.scale || 1) / 2;
        var x = holder.xcoor + dir * ((offset === undefined) ? hw * 0.5 : offset);
        var y = holder.ycoor + hh - ih;
        x = Math.max(iw, Math.min(480 - iw, x));
        y = Math.max(ih, Math.min(360 - ih, y));
        if (x < 0 || x >= 480) {
            x = holder.xcoor;
        }
        if (y < 0 || y >= 360) {
            y = holder.ycoor;
        }
        return {x: Math.round(x), y: Math.round(y)};
    }

    // SOLTAR: só item que o próprio ator segura. `chosen` (opcional) = qual
    // item soltar; sem ele solta o último que o ator pegou. overlapsAt(item)
    // devolve os atores que o item (já reposicionado e visível) está tocando,
    // sem contar o próprio holder (quem chama já tira os atores "pegáveis" da
    // lista - só ator-destino como a lixeira deposita). Devolve
    // {item, deposited} ou null se não tinha esse item.
    static drop (holder, overlapsAt, chosen, touchesHolder) {
        var i = -1;
        if (chosen) {
            i = slotIndexOfItem(chosen);
            if ((i > -1) && (slots[i].holder != holder)) {
                i = -1;
            }
        } else {
            for (var k = 0; k < slots.length; k++) {
                if (slots[k] && (slots[k].holder == holder)) {
                    i = k; // fica com o ÚLTIMO que o ator pegou
                }
            }
        }
        if (i < 0) {
            return null;
        }
        var item = slots[i].item;
        slots[i] = null;
        var place = function (pt) {
            if (item.setPos) {
                item.setPos(pt.x, pt.y);
            } else {
                item.xcoor = pt.x;
                item.ycoor = pt.y;
            }
        };
        place(Grab.dropPoint(holder, item));
        item.shown = true;
        if (touchesHolder) {
            // os dois personagens não podem se tocar: afasta o item do ator,
            // de 3 em 3 px, até a colisão (por pixel) sumir; tenta o lado da
            // frente e, se não der (borda do palco), o lado oposto. Fica uma
            // folga de 4px depois do último toque.
            var hw = (holder.w || 0) * (holder.scale || 1) / 2;
            var iw = (item.w || 0) * (item.scale || 1) / 2;
            var front = holder.flip ? -1 : 1;
            var apart = false;
            var sides = [front, -front];
            for (var s = 0; (s < sides.length) && !apart; s++) {
                for (var d = hw * 0.5; d <= (hw + iw + 24); d += 3) {
                    place(Grab.dropPoint(holder, item, d, sides[s]));
                    if (!touchesHolder(item)) {
                        place(Grab.dropPoint(holder, item, d + 4, sides[s]));
                        apart = !touchesHolder(item);
                        break;
                    }
                }
            }
        }
        var others = overlapsAt ? overlapsAt(item) : [];
        var deposited = false;
        for (var j = 0; j < others.length; j++) {
            if (others[j] && (others[j] != holder) && (others[j] != item)) {
                deposited = true;
                break;
            }
        }
        setVisible(item, !deposited);
        notify();
        return {item: item, deposited: deposited};
    }

    // Parar/trocar de cena: o que ainda estava na mão volta pro estado
    // original (restore = Sprite.goHome) e os quadradinhos esvaziam.
    static releaseAll (restore) {
        var held = [];
        for (var i = 0; i < slots.length; i++) {
            if (slots[i]) {
                held.push(slots[i].item);
            }
        }
        slots = [];
        for (var j = 0; j < held.length; j++) {
            if (restore) {
                restore(held[j]);
            }
        }
        notify();
    }

    // Bandeira verde / resetall: os quadradinhos esvaziam; a posição e a
    // visibilidade de todo ator voltam pelo goHome de Stage.resetPage.
    static clear () {
        slots = [];
        notify();
    }

    // Um ator saiu do palco (apagado): esquece o que ele segurava e o que
    // seguravam dele.
    static forget (spr) {
        for (var i = 0; i < slots.length; i++) {
            if (slots[i] && ((slots[i].holder == spr) || (slots[i].item == spr))) {
                if (slots[i].holder == spr) {
                    setVisible(slots[i].item, true);
                }
                slots[i] = null;
            }
        }
        notify();
    }
}
