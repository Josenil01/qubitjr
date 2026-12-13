////////////////////////////////////////////////////////////
// Menus de ATOR dos blocos PEGAR ('grab'), SOLTAR ('drop') e COLISÃO COM
// ('ontouchwho').
//
// PEGAR - valores do argumento:
//  - id de um ator (ex.: 'Sacola plástica 1') = pegar ESSE ator: ele some do
//    palco e a miniatura vai pra um quadradinho (GrabHud.js);
//  - 'pegar' = valor da paleta / projetos antigos: pega o ator que estiver
//    tocando (comportamento original);
//  - 'soltar' = projetos antigos (antes do bloco SOLTAR próprio, 'drop').
// SOLTAR - valor = id do ator a soltar ('' / 'null' = o último que o ator pegou).
// COLISÃO COM - valor = id do ator com quem esbarrar ('' = ninguém escolhido
// ainda: o bloco não dispara).
//
// Os menus listam os outros atores da MESMA cena (não texto), na ordem
// em que foram adicionados (Page.getSprites), no máximo MAX_MENU_ACTORS.
// Limite de blocos pegar/soltar por cena: GrabLimit (engine/Grab.js).
////////////////////////////////////////////////////////////

import BlockSpecs from './BlockSpecs.js';
import {gn} from '../../utils/lib.js';

export const MAX_MENU_ACTORS = 9;

export function isActorChoice (value) {
    return (typeof value === 'string') && (value !== '') && (value !== 'pegar') &&
        (value !== 'soltar') && (value !== 'null') && (value.indexOf('Grab_') !== 0);
}

// Ator vivo com esse id (div do sprite tem id = spr.id) ou null
export function findActor (id) {
    var el = isActorChoice(id) ? gn(id) : null;
    var spr = el && el.owner;
    return (spr && (spr.type == 'sprite')) ? spr : null;
}

// Os outros atores da cena do dono do script, em ordem de inclusão, até 9.
// page.sprites (JSON) é a ordem em que entraram na cena; se a página não
// tiver a lista (teste/legado), cai na ordem do DOM.
export function actorOptions (spr) {
    var list = [];
    var page = spr && spr.div && spr.div.parentNode && spr.div.parentNode.owner;
    if (!page) {
        return list;
    }
    var ids = [];
    try {
        ids = JSON.parse(page.sprites || '[]');
    } catch (e) {
        ids = [];
    }
    if (!ids.length && page.div) {
        for (var k = 0; k < page.div.childElementCount; k++) {
            var o = page.div.childNodes[k].owner;
            if (o && o.id) {
                ids.push(o.id);
            }
        }
    }
    for (var i = 0; i < ids.length && list.length < MAX_MENU_ACTORS; i++) {
        var el = gn(ids[i]);
        var other = el && el.owner;
        if (!other || (other == spr) || (other.type != 'sprite')) {
            continue;
        }
        list.push(other.id);
    }
    return list;
}

function drawIcon (ctx, name, scale, done, dx, dy, k) {
    var icon = BlockSpecs.getImageFrom('assets/blockicons/' + name, 'svg');
    var f = k || 1;
    var draw = function () {
        ctx.drawImage(icon, 0, 0, icon.width, icon.height,
            (dx || 0) * scale, (dy || 0) * scale, icon.width * scale * f, icon.height * scale * f);
        if (done) {
            done();
        }
    };
    if (!icon.complete) {
        icon.onload = draw;
    } else {
        draw();
    }
}

// Miniatura do ator dentro de (x, y, w, h) no canvas (drawMyImage redimensiona
// o canvas que recebe, então passa por um canvas temporário)
export function drawActorThumb (ctx, spr, x, y, w, h) {
    if (!spr || !spr.drawMyImage || !spr.img || !spr.border) {
        return;
    }
    var tmp = document.createElement('canvas');
    spr.drawMyImage(tmp, Math.round(w), Math.round(h));
    if (tmp.width && tmp.height) {
        ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, h);
    }
}

// Ao abrir um projeto os blocos são desenhados ANTES dos atores terminarem de
// carregar (sem miniatura). Tenta de novo a cada 250ms (até ~15s) até o ator
// existir com imagem, e redesenha o ícone.
function actorReady (value) {
    var a = findActor(value);
    return !!(a && a.img && a.border); // drawMyImage precisa das duas
}

function redrawWhenActorReady (value, redraw) {
    if (actorReady(value)) {
        return;
    }
    var tries = 0;
    var timer = setInterval(function () {
        tries++;
        if (actorReady(value)) {
            clearInterval(timer);
            try {
                redraw();
            } catch (e) { /* ator em transição: o próximo redesenho (update) corrige */ }
        } else if (tries > 60) {
            clearInterval(timer);
        }
    }, 250);
}

// Ícone do PEGAR: sem ator escolhido = ícone fixo; ator escolhido = mão +
// miniatura do ator embaixo da mão
export function drawGrabChoice (cnv, value, scale) {
    var ctx = cnv.getContext('2d');
    ctx.clearRect(0, 0, cnv.width, cnv.height);
    if (!isActorChoice(value)) {
        drawIcon(ctx, (value == 'soltar') ? 'Grab_soltar' : 'Grab_pegar', scale);
        return;
    }
    drawIcon(ctx, 'Grab_mao', scale, function () {
        // área de baixo do ícone (76x66): x 18..58, y 25..65
        drawActorThumb(ctx, findActor(value), 18 * scale, 25 * scale, 40 * scale, 40 * scale);
    });
    redrawWhenActorReady(value, function () {
        drawGrabChoice(cnv, value, scale);
    });
}

// Ícone do SOLTAR: sem ator escolhido = ícone fixo; com ator = mão aberta +
// miniatura do ator embaixo da mão
export function drawDropChoice (cnv, value, scale) {
    var ctx = cnv.getContext('2d');
    ctx.clearRect(0, 0, cnv.width, cnv.height);
    if (!isActorChoice(value)) {
        drawIcon(ctx, 'Grab_soltar', scale);
        return;
    }
    drawIcon(ctx, 'Drop_mao', scale, function () {
        drawActorThumb(ctx, findActor(value), 18 * scale, 27 * scale, 38 * scale, 38 * scale);
    });
    redrawWhenActorReady(value, function () {
        drawDropChoice(cnv, value, scale);
    });
}

// Ícone da COLISÃO COM: sem ator = ícone de colisão; com ator = ícone de
// colisão menor à esquerda + miniatura do ator à direita
export function drawBumpChoice (cnv, value, scale) {
    var ctx = cnv.getContext('2d');
    ctx.clearRect(0, 0, cnv.width, cnv.height);
    if (!isActorChoice(value)) {
        drawIcon(ctx, 'Bump', scale);
        return;
    }
    drawIcon(ctx, 'Bump', scale, function () {
        drawActorThumb(ctx, findActor(value), 44 * scale, 12 * scale, 40 * scale, 40 * scale);
    }, 0, 8, 0.7);
    redrawWhenActorReady(value, function () {
        drawBumpChoice(cnv, value, scale);
    });
}

// Item do menu (canvas quadrado): miniatura do ator
export function drawActorMenuItem (cnv, c) {
    var ctx = cnv.getContext('2d');
    ctx.clearRect(0, 0, cnv.width, cnv.height);
    // drawMyImage já encolhe pra 70% - aproveita o quadrado inteiro
    drawActorThumb(ctx, findActor(c), 0, 0, cnv.width, cnv.height);
}

// Blocos com menu de ator
export function hasActorMenu (blocktype) {
    return (blocktype == 'grab') || (blocktype == 'drop') || (blocktype == 'ontouchwho');
}

// Atores que algum bloco PEGAR da cena escolhe no menu: são os "itens" - só
// ator que NÃO está nessa lista (ex.: a lixeira) deposita o que for solto em
// cima dele. Sem nenhum PEGAR com ator escolhido a lista é vazia (qualquer
// ator deposita, como no PEGAR antigo "o que estiver tocando").
export function pegarTargets (page) {
    var res = [];
    if (!page || !page.div) {
        return res;
    }
    for (var i = 0; i < page.div.childElementCount; i++) {
        var spr = page.div.childNodes[i].owner;
        var sc = spr && spr.id && gn(spr.id + '_scripts');
        if (!sc || !sc.owner || !sc.owner.getBlocksType) {
            continue;
        }
        var bl = sc.owner.getBlocksType(['grab']);
        for (var k = 0; k < bl.length; k++) {
            var t = findActor(bl[k].getArgValue());
            if (t && (res.indexOf(t) < 0)) {
                res.push(t);
            }
        }
    }
    return res;
}
