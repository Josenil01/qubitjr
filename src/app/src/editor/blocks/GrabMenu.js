////////////////////////////////////////////////////////////
// Menu do bloco PEGAR / SOLTAR (ver engine/Grab.js).
//
// Valores do argumento:
//  - id de um ator (ex.: 'Sacola plástica 1') = pegar ESSE ator: ele some do
//    palco e a miniatura vai pra um quadradinho (GrabHud.js);
//  - 'soltar' = largar o próprio item na frente do ator;
//  - 'pegar' = valor da paleta / projetos antigos: pega o ator que estiver
//    tocando (comportamento original).
// O menu lista os outros atores da MESMA cena (não texto) + soltar.
////////////////////////////////////////////////////////////

import BlockSpecs from './BlockSpecs.js';
import {gn} from '../../utils/lib.js';

const SOLTAR_ICON = 'Grab_soltar';

export function isActorChoice (value) {
    return (typeof value === 'string') && (value !== '') && (value !== 'pegar') &&
        (value !== 'soltar') && (value.indexOf('Grab_') !== 0);
}

// Ator vivo com esse id (div do sprite tem id = spr.id) ou null
export function findActor (id) {
    var el = isActorChoice(id) ? gn(id) : null;
    var spr = el && el.owner;
    return (spr && (spr.type == 'sprite')) ? spr : null;
}

// Opções do menu pro ator dono do script: os outros atores da cena + soltar
export function grabOptions (spr) {
    var list = [];
    var page = spr && spr.div && spr.div.parentNode && spr.div.parentNode.owner;
    if (page && page.div) {
        for (var i = 0; i < page.div.childElementCount; i++) {
            var other = page.div.childNodes[i].owner;
            if (!other || (other == spr) || (other.type != 'sprite')) {
                continue;
            }
            list.push(other.id);
        }
    }
    list.push(SOLTAR_ICON);
    return list;
}

// Valor guardado no bloco a partir da opção clicada no menu
export function grabValueFromChoice (c) {
    return (c == SOLTAR_ICON) ? 'soltar' : c;
}

function drawIcon (ctx, name, scale, done) {
    var icon = BlockSpecs.getImageFrom('assets/blockicons/' + name, 'svg');
    var draw = function () {
        ctx.drawImage(icon, 0, 0, icon.width, icon.height,
            0, 0, icon.width * scale, icon.height * scale);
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
    if (!spr || !spr.drawMyImage) {
        return;
    }
    var tmp = document.createElement('canvas');
    spr.drawMyImage(tmp, Math.round(w), Math.round(h));
    if (tmp.width && tmp.height) {
        ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, h);
    }
}

// Ícone do bloco: soltar / pegar-o-que-toca = ícone fixo; ator escolhido =
// mão + miniatura do ator embaixo da mão
export function drawGrabChoice (cnv, value, scale) {
    var ctx = cnv.getContext('2d');
    ctx.clearRect(0, 0, cnv.width, cnv.height);
    if (!isActorChoice(value)) {
        drawIcon(ctx, (value == 'soltar') ? SOLTAR_ICON : 'Grab_pegar', scale);
        return;
    }
    drawIcon(ctx, 'Grab_mao', scale, function () {
        // área de baixo do ícone (76x66): x 18..58, y 25..65
        drawActorThumb(ctx, findActor(value), 18 * scale, 25 * scale, 40 * scale, 40 * scale);
    });
}

// Item do menu (canvas quadrado): ator = miniatura; soltar = ícone
export function drawGrabMenuItem (cnv, c) {
    var ctx = cnv.getContext('2d');
    if (c == SOLTAR_ICON) {
        return false; // Menu desenha o ícone do jeito de sempre
    }
    ctx.clearRect(0, 0, cnv.width, cnv.height);
    // drawMyImage já encolhe pra 70% - aproveita o quadrado inteiro
    drawActorThumb(ctx, findActor(c), 0, 0, cnv.width, cnv.height);
    return true;
}

