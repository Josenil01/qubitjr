////////////////////////////////////////////////////////////
// Quadradinhos (slots) do bloco PEGAR / SOLTAR - ver engine/Grab.js.
//
// Uma fileira de 4 quadradinhos no canto de cima à direita DENTRO do div do
// palco (#stage): assim ela acompanha a escala do palco no editor, na tela
// cheia e no player público sem nenhum ajuste por modo. pointer-events:none
// pra nunca atrapalhar tocar/arrastar os atores embaixo.
//
// Só aparece quando a cena atual usa o bloco (algum ator tem um 'grab' nos
// scripts) ou quando há algum item seguro. Recalculado a cada pegar/soltar,
// na bandeira verde/resetall (Grab.clear) e na troca de cena (Stage.setPage).
////////////////////////////////////////////////////////////

import Grab from '../engine/Grab.js';
import {newHTML, setProps, gn} from '../../utils/lib.js';

const SLOT_SIZE = 34;
const SLOT_GAP = 5;
const MARGIN = 6;
const THUMB = 64;

let hud = null;
let stageRef = null;

export default class GrabHud {
    static create (stage) {
        stageRef = stage;
        hud = newHTML('div', 'grabslots', stage.div);
        setProps(hud.style, {
            position: 'absolute',
            top: MARGIN + 'px',
            right: MARGIN + 'px',
            width: (SLOT_SIZE * Grab.MAX_SLOTS + SLOT_GAP * (Grab.MAX_SLOTS - 1)) + 'px',
            height: SLOT_SIZE + 'px',
            pointerEvents: 'none',
            zIndex: 20,
            display: 'none'
        });
        for (var i = 0; i < Grab.MAX_SLOTS; i++) {
            var slot = newHTML('div', 'grabslot', hud);
            setProps(slot.style, {
                position: 'absolute',
                top: '0px',
                left: (i * (SLOT_SIZE + SLOT_GAP)) + 'px',
                width: SLOT_SIZE + 'px',
                height: SLOT_SIZE + 'px',
                boxSizing: 'border-box',
                border: '2px solid #AB55A1',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.75)',
                boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.25)'
            });
            var cnv = newHTML('canvas', undefined, slot);
            setProps(cnv.style, {
                position: 'absolute',
                left: '1px',
                top: '1px',
                width: (SLOT_SIZE - 6) + 'px',
                height: (SLOT_SIZE - 6) + 'px'
            });
        }
        Grab.onChange = GrabHud.render;
        return hud;
    }

    // A cena atual tem algum bloco pegar/soltar em algum ator?
    static pageUsesGrab (page) {
        if (!page || !page.div) {
            return false;
        }
        for (var i = 0; i < page.div.childElementCount; i++) {
            var spr = page.div.childNodes[i].owner;
            if (!spr) {
                continue;
            }
            var sc = gn(spr.id + '_scripts');
            if (!sc || !sc.owner || !sc.owner.getBlocksType) {
                continue;
            }
            if (sc.owner.getBlocksType(['grab']).length > 0) {
                return true;
            }
        }
        return false;
    }

    static render (list) {
        if (!hud) {
            return;
        }
        list = list || Grab.getSlots();
        var any = false;
        for (var i = 0; i < list.length; i++) {
            var cnv = hud.childNodes[i] && hud.childNodes[i].childNodes[0];
            if (!cnv) {
                continue;
            }
            var item = list[i] && list[i].item;
            if (item && item.drawMyImage) {
                any = true;
                item.drawMyImage(cnv, THUMB, THUMB);
                // drawMyImage deixa o tamanho de css igual ao do bitmap - volta
                // pro tamanho do quadradinho (bitmap maior = miniatura nítida)
                cnv.style.width = (SLOT_SIZE - 6) + 'px';
                cnv.style.height = (SLOT_SIZE - 6) + 'px';
            } else {
                cnv.getContext('2d').clearRect(0, 0, cnv.width, cnv.height);
            }
        }
        var page = stageRef && stageRef.currentPage;
        hud.style.display = (any || GrabHud.pageUsesGrab(page)) ? 'block' : 'none';
    }
}
