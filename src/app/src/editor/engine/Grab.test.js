import {describe, it, expect, beforeEach, vi} from 'vitest';
import Grab from './Grab.js';

vi.mock('../ScratchJr.js', () => ({default: {}}));
vi.mock('../../utils/ScratchAudio.js', () => ({default: {}}));
vi.mock('../ui/Grid.js', () => ({default: {size: 24}}));
// gn(id) -> div do ator com esse id (bloco com ator escolhido no menu)
const domById = {};
vi.mock('../../utils/lib.js', () => ({gn: (id) => domById[id] || null}));
vi.mock('../blocks/BlockSpecs.js', () => ({default: {}}));
import Prims from './Prims.js';
import {actorOptions, MAX_MENU_ACTORS} from '../blocks/GrabMenu.js';

// Ator falso: o mínimo que Grab.js/Prims.Grab usam de um Sprite
function actor (name, x, y, extra) {
    var spr = {
        name: name,
        type: 'sprite',
        shown: true,
        xcoor: x,
        ycoor: y,
        w: 40,
        h: 40,
        scale: 1,
        flip: false,
        div: {style: {opacity: 1}},
        setPos (dx, dy) {
            this.xcoor = dx;
            this.ycoor = dy;
        },
        touching: [],
        touchingSprites (exclude) {
            return this.touching.filter((o) => o.shown && !(exclude || []).includes(o));
        }
    };
    return Object.assign(spr, extra || {});
}

describe('Grab (bloco pegar/soltar)', () => {
    beforeEach(() => {
        Grab.onChange = null;
        Grab.clear();
    });

    it('pega o ator tocado e esconde ele num quadradinho', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        expect(Grab.pick(boy, [bag])).toBe(bag);
        expect(bag.shown).toBe(false);
        expect(bag.div.style.opacity).toBe(0);
        expect(Grab.heldBy(boy)).toBe(bag);
        expect(Grab.holderOf(bag)).toBe(boy);
        expect(Grab.getSlots()[0]).toEqual({holder: boy, item: bag});
        expect(Grab.getSlots().slice(1)).toEqual([null, null, null]);
    });

    it('não faz nada se não estiver tocando ninguém', () => {
        const boy = actor('menino', 100, 200);
        expect(Grab.pick(boy, [])).toBe(null);
        expect(Grab.heldCount()).toBe(0);
    });

    it('um ator pode segurar vários itens, até os 4 quadradinhos', () => {
        const boy = actor('menino', 100, 200);
        const items = [1, 2, 3, 4, 5].map((n) => actor('item' + n, 120, 200));
        expect(Grab.pick(boy, [items[0]])).toBe(items[0]);
        expect(Grab.pick(boy, [items[1]])).toBe(items[1]);
        expect(Grab.pick(boy, [items[2]])).toBe(items[2]);
        expect(Grab.pick(boy, [items[3]])).toBe(items[3]);
        expect(Grab.pick(boy, [items[4]])).toBe(null); // quadradinhos cheios
        expect(Grab.heldCount()).toBe(4);
        expect(Grab.itemsOf(boy)).toEqual(items.slice(0, 4));
    });

    it('soltar escolhe qual item; sem escolha solta o último que pegou', () => {
        const boy = actor('menino', 100, 200);
        const a = actor('a', 120, 200);
        const b = actor('b', 120, 200);
        Grab.pick(boy, [a]);
        Grab.pick(boy, [b]);
        const r1 = Grab.drop(boy, () => [], a);
        expect(r1.item).toBe(a);
        expect(a.shown).toBe(true);
        expect(b.shown).toBe(false);
        const r2 = Grab.drop(boy, () => []);
        expect(r2.item).toBe(b);
        expect(Grab.drop(boy, () => [])).toBe(null);
    });

    it('só solta item que o próprio ator segura', () => {
        const boy = actor('menino', 100, 200);
        const girl = actor('menina', 300, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        expect(Grab.drop(girl, () => [], bag)).toBe(null);
        expect(bag.shown).toBe(false);
        expect(Grab.holderOf(bag)).toBe(boy);
    });

    it('item já seguro por alguém não pode ser pego por outro', () => {
        const boy = actor('menino', 100, 200);
        const girl = actor('menina', 140, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        // mesmo que a lista ainda trouxesse a sacola (ex.: tocada antes de sumir)
        bag.shown = true;
        expect(Grab.pick(girl, [bag])).toBe(null);
        expect(Grab.holderOf(bag)).toBe(boy);
    });

    it('quem está segurando algo não pode ser pego, nem pega a si mesmo', () => {
        const boy = actor('menino', 100, 200);
        const girl = actor('menina', 140, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        expect(Grab.pick(girl, [boy])).toBe(null);
        expect(Grab.pick(girl, [girl])).toBe(null);
    });

    it('não pega caixa de texto nem ator escondido', () => {
        const boy = actor('menino', 100, 200);
        const text = actor('texto', 110, 200, {type: 'text'});
        const hidden = actor('fantasma', 110, 200, {shown: false});
        expect(Grab.pick(boy, [text, hidden])).toBe(null);
    });

    it('tocando vários, pega o mais perto; empate fica com o de cima', () => {
        const boy = actor('menino', 100, 200);
        const far = actor('longe', 150, 200);
        const near = actor('perto', 110, 200);
        expect(Grab.chooseTarget(boy, [far, near])).toBe(near);
        const a = actor('a', 120, 200);
        const b = actor('b', 80, 200); // mesma distância, mais tarde na página = por cima
        expect(Grab.chooseTarget(boy, [a, b])).toBe(b);
    });

    it('no máximo 4 itens seguros na cena (4 quadradinhos)', () => {
        const holders = [1, 2, 3, 4, 5].map((i) => actor('ator' + i, i * 60, 100));
        const items = [1, 2, 3, 4, 5].map((i) => actor('item' + i, i * 60 + 10, 100));
        for (let i = 0; i < 4; i++) {
            expect(Grab.pick(holders[i], [items[i]])).toBe(items[i]);
        }
        expect(Grab.heldCount()).toBe(4);
        expect(Grab.pick(holders[4], [items[4]])).toBe(null);
        expect(items[4].shown).toBe(true);
        expect(Grab.getSlots().map((s) => s.item)).toEqual(items.slice(0, 4));
    });

    it('soltar só larga o PRÓPRIO item', () => {
        const boy = actor('menino', 100, 200);
        const girl = actor('menina', 300, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        expect(Grab.drop(girl, () => [])).toBe(null);
        expect(Grab.heldBy(boy)).toBe(bag);
        expect(bag.shown).toBe(false);
    });

    it('soltar sem estar segurando nada não faz nada', () => {
        const boy = actor('menino', 100, 200);
        expect(Grab.drop(boy, () => [])).toBe(null);
    });

    it('item solto longe de todos reaparece na frente do ator e libera o quadradinho', () => {
        const boy = actor('menino', 100, 200, {w: 60, h: 80});
        const bag = actor('sacola', 120, 200, {w: 20, h: 20});
        Grab.pick(boy, [bag]);
        const res = Grab.drop(boy, () => []);
        expect(res).toEqual({item: bag, deposited: false});
        expect(bag.shown).toBe(true);
        expect(bag.div.style.opacity).toBe(1);
        // na frente (direita, ator não virado) e com a base nos pés do ator
        expect(bag.xcoor).toBe(100 + 15); // encostado: centro na metade da frente do ator
        expect(bag.ycoor).toBe(200 + 40 - 10);
        expect(Grab.heldCount()).toBe(0);
        expect(Grab.getSlots()).toEqual([null, null, null, null]);
    });

    it('ator virado (flip) solta do lado esquerdo; ponto fica dentro do palco', () => {
        const boy = actor('menino', 100, 200, {flip: true, w: 60, h: 80});
        const bag = actor('sacola', 0, 0, {w: 20, h: 20});
        expect(Grab.dropPoint(boy, bag).x).toBe(100 - 15);
        const edge = actor('borda', 470, 350, {w: 60, h: 80});
        const pt = Grab.dropPoint(edge, bag);
        expect(pt.x).toBeLessThanOrEqual(480 - 10);
        expect(pt.y).toBeLessThanOrEqual(360 - 10);
    });

    it('solto em cima de outro ator (lixeira) some = depositado', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        const bin = actor('lixeira', 140, 220);
        Grab.pick(boy, [bag]);
        let checkedWhileVisible = null;
        const res = Grab.drop(boy, (item) => {
            checkedWhileVisible = item.shown;
            return [bin];
        });
        expect(checkedWhileVisible).toBe(true); // a checagem de toque precisa do item visível
        expect(res).toEqual({item: bag, deposited: true});
        expect(bag.shown).toBe(false);
        expect(bag.div.style.opacity).toBe(0);
        expect(Grab.heldCount()).toBe(0);
    });

    it('encostar só em quem soltou não conta como depósito', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        expect(Grab.drop(boy, () => [boy]).deposited).toBe(false);
        expect(bag.shown).toBe(true);
    });

    it('4 atores: cada um pega um item e só deposita o próprio', () => {
        const holders = [0, 1, 2, 3].map((i) => actor('ator' + i, i * 100, 100));
        const items = [0, 1, 2, 3].map((i) => actor('item' + i, i * 100 + 10, 100));
        holders.forEach((h, i) => Grab.pick(h, [items[i]]));
        expect(Grab.drop(holders[2], () => []).item).toBe(items[2]);
        expect(Grab.heldBy(holders[0])).toBe(items[0]);
        expect(Grab.heldBy(holders[2])).toBe(null);
        expect(Grab.getSlots()[2]).toBe(null);
        // o quadradinho liberado é reaproveitado
        const extra = actor('extra', 210, 100);
        expect(Grab.pick(holders[2], [extra])).toBe(extra);
        expect(Grab.getSlots()[2].item).toBe(extra);
    });

    it('bandeira verde/resetall (clear) esvazia todos os quadradinhos', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        Grab.clear();
        expect(Grab.heldCount()).toBe(0);
        expect(Grab.isHeld(bag)).toBe(false);
        expect(Grab.isHolding(boy)).toBe(false);
    });

    it('parar/trocar de cena (releaseAll) devolve o item seguro ao estado original', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        const restored = [];
        Grab.releaseAll((item) => {
            // quando o restore roda o item já não conta como seguro (goHome
            // mantém escondido só o que ainda está seguro)
            expect(Grab.isHeld(item)).toBe(false);
            restored.push(item);
        });
        expect(restored).toEqual([bag]);
        expect(Grab.heldCount()).toBe(0);
    });

    it('ator apagado é esquecido; o item que ele segurava volta a aparecer', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        Grab.forget(boy);
        expect(Grab.heldCount()).toBe(0);
        expect(bag.shown).toBe(true);
    });

    it('avisa o HUD a cada mudança', () => {
        const calls = [];
        Grab.onChange = (slots) => calls.push(slots.filter(Boolean).length);
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        Grab.drop(boy, () => []);
        Grab.clear();
        expect(calls).toEqual([1, 0, 0]);
    });
});

describe('Prims.Grab (bloco no script)', () => {
    beforeEach(() => {
        Grab.onChange = null;
        Grab.clear();
        Prims.init();
    });

    function strip (spr, value) {
        const next = {blocktype: 'next'};
        return {spr: spr, thisblock: {blocktype: 'grab', getArgValue: () => value, next: next}, waitTimer: 0};
    }

    it('está registrado na tabela de primitivas', () => {
        expect(Prims.table.grab).toBe(Prims.Grab);
    });

    it('pegar usa os atores tocados e segue pro próximo bloco', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        boy.touching = [bag];
        const s = strip(boy, 'pegar');
        const next = s.thisblock.next;
        Prims.Grab(s);
        expect(Grab.heldBy(boy)).toBe(bag);
        expect(s.thisblock).toBe(next);
    });

    it('soltar deposita quando o item cai em cima de outro ator (sem contar quem soltou)', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        const bin = actor('lixeira', 140, 200);
        boy.touching = [bag];
        Prims.Grab(strip(boy, 'pegar'));
        bag.touching = [boy, bin];
        Prims.Grab(strip(boy, 'soltar'));
        expect(Grab.heldCount()).toBe(0);
        expect(bag.shown).toBe(false);
    });

    it('soltar longe de todos deixa o item visível no chão', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        boy.touching = [bag];
        Prims.Grab(strip(boy, 'pegar'));
        bag.touching = [boy];
        Prims.Grab(strip(boy, 'soltar'));
        expect(bag.shown).toBe(true);
    });

    it('item seguro não reaparece com o bloco aparecer', () => {
        const boy = actor('menino', 100, 200);
        const bag = actor('sacola', 120, 200);
        Grab.pick(boy, [bag]);
        const s = {spr: bag, thisblock: {blocktype: 'show', next: null}, count: -1, firstBlock: {aStart: true}};
        Prims.Show(s);
        expect(bag.shown).toBe(false);
        expect(bag.div.style.opacity).toBe(0);
    });
});

describe('Bloco pegar com ator escolhido no menu', () => {
    var page;
    beforeEach(() => {
        Grab.onChange = null;
        Grab.clear();
        Object.keys(domById).forEach((k) => delete domById[k]);
        page = {};
    });

    // ator "no palco": div com id/owner e parentNode = página
    function onStage (name, x, y, p) {
        const spr = actor(name, x, y);
        spr.id = name + ' 1';
        spr.div = {style: {opacity: 1}, owner: spr, parentNode: p || page};
        domById[spr.id] = spr.div;
        return spr;
    }
    function strip (spr, value) {
        return {spr: spr, thisblock: {getArgValue: () => value, next: null}};
    }

    it('recolhe o ator escolhido mesmo sem estar encostando', () => {
        const boy = onStage('Menino', 100, 200);
        const bag = onStage('Sacola', 400, 100);
        Prims.Grab(strip(boy, 'Sacola 1'));
        expect(bag.shown).toBe(false);
        expect(bag.div.style.opacity).toBe(0);
        expect(Grab.getSlots()[0]).toEqual({holder: boy, item: bag});
    });

    it('ator de outra cena ou apagado: não faz nada', () => {
        const boy = onStage('Menino', 100, 200);
        const other = onStage('Sacola', 400, 100, {});
        Prims.Grab(strip(boy, 'Sacola 1'));
        Prims.Grab(strip(boy, 'Lata 1'));
        expect(other.shown).toBe(true);
        expect(Grab.heldCount()).toBe(0);
    });

    it('4 atores pegam 4 itens; cada um só solta o próprio', () => {
        const holders = ['A', 'B', 'C', 'D', 'E'].map((n, i) => onStage(n, 50 + i * 80, 300));
        const items = ['i1', 'i2', 'i3', 'i4', 'i5'].map((n, i) => onStage(n, 50 + i * 80, 100));
        holders.forEach((h, i) => Prims.Grab(strip(h, items[i].id)));
        expect(Grab.heldCount()).toBe(4);
        expect(items[4].shown).toBe(true);
        Prims.Grab(strip(holders[1], 'soltar'));
        expect(items[1].shown).toBe(true);
        expect(Grab.heldBy(holders[0])).toBe(items[0]);
        expect(Grab.heldCount()).toBe(3);
    });
});

describe('SOLTAR próprio, colisão com ator e menus de ator', () => {
    var page;
    beforeEach(() => {
        Grab.onChange = null;
        Grab.clear();
        Object.keys(domById).forEach((k) => delete domById[k]);
        page = {sprites: '[]'};
    });
    function onStage (name, x, y, extra) {
        const spr = actor(name, x, y, extra);
        spr.id = name + ' 1';
        spr.div = {style: {opacity: 1}, owner: spr, parentNode: {owner: page}};
        spr.div.parentNode = page.divRef || (page.divRef = {owner: page});
        domById[spr.id] = spr.div;
        page.sprites = JSON.stringify(JSON.parse(page.sprites).concat([spr.id]));
        return spr;
    }
    function strip (spr, value) {
        return {spr: spr, stack: [], firstBlock: {id: 'first'}, thisblock: {getArgValue: () => value, next: {id: 'next'}}};
    }

    it('bloco SOLTAR (drop) larga o item do próprio ator', () => {
        const boy = onStage('Menino', 100, 200);
        const bag = onStage('Sacola', 400, 100);
        Prims.Grab(strip(boy, 'Sacola 1'));
        expect(bag.shown).toBe(false);
        expect(Prims.table.drop).toBe(Prims.Drop);
        Prims.Drop(strip(boy));
        expect(bag.shown).toBe(true);
        expect(Grab.heldCount()).toBe(0);
    });

    it('SOLTAR com ator escolhido solta só aquele e ele fica visível mesmo sobre outro item', () => {
        const boy = onStage('Menino', 100, 200);
        const a = onStage('Qubit', 400, 100);
        const b = onStage('Cachorro', 400, 100);
        Prims.Grab(strip(boy, 'Qubit 1'));
        Prims.Grab(strip(boy, 'Cachorro 1'));
        expect(Grab.itemsOf(boy)).toEqual([a, b]);
        // o Qubit solto cai em cima do Cachorro (também visível) - tudo no centro
        boy.touching = [];
        a.touching = [b];
        Prims.Drop(strip(boy, 'Qubit 1'));
        expect(a.shown).toBe(true);
        expect(b.shown).toBe(false);
        expect(Grab.itemsOf(boy)).toEqual([b]);
    });

    it('soltar afasta o item até os dois não se tocarem (colisão por pixel)', () => {
        const boy = onStage('Menino', 100, 200, );
        const bag = onStage('Sacola', 400, 100);
        Prims.Grab(strip(boy, 'Sacola 1'));
        // colisão falsa: tocam enquanto a distância entre os centros < 50
        bag.touchingSprites = function (exclude) {
            const near = Math.abs(bag.xcoor - boy.xcoor) < 50;
            return near && !(exclude || []).includes(boy) ? [boy] : [];
        };
        Prims.Drop(strip(boy));
        expect(Math.abs(bag.xcoor - boy.xcoor)).toBeGreaterThanOrEqual(50);
        expect(Math.abs(bag.xcoor - boy.xcoor)).toBeLessThan(65); // perto, com folga pequena
        expect(bag.shown).toBe(true);
    });

    it('colisão com: só dispara encostando NO ator escolhido', () => {
        const boy = onStage('Menino', 100, 200);
        const bin = onStage('Lixeira', 140, 200);
        const can = onStage('Lata', 120, 200);
        expect(Prims.table.ontouchwho).toBe(Prims.OnTouchWho);
        boy.touching = [can];
        let st = strip(boy, 'Lixeira 1');
        Prims.OnTouchWho(st);
        expect(st.thisblock.id).toBeUndefined(); // não avançou
        boy.touching = [can, bin];
        Prims.OnTouchWho(st);
        expect(st.thisblock.id).toBe('next');
        expect(st.stack).toEqual([st.firstBlock]);
    });

    it('colisão sem ator escolhido não dispara', () => {
        const boy = onStage('Menino', 100, 200);
        boy.touching = [onStage('Lata', 120, 200)];
        const st = strip(boy, '');
        Prims.OnTouchWho(st);
        expect(st.stack).toEqual([]);
    });

    it('menu de atores: ordem de inclusão, sem o próprio ator, no máximo 9', () => {
        const me = onStage('Eu', 10, 10);
        const names = [];
        for (let i = 0; i < 11; i++) {
            names.push(onStage('A' + i, 20, 20).id);
        }
        const opts = actorOptions(me);
        expect(MAX_MENU_ACTORS).toBe(9);
        expect(opts).toEqual(names.slice(0, 9));
        expect(opts).not.toContain(me.id);
    });

    it('limite de blocos PEGAR por cena é 4 (soltar fica livre)', () => {
        expect(Grab.MAX_BLOCKS_PER_SCENE).toBe(4);
        expect(Grab.BLOCK_TYPES).toEqual(['grab']); // soltar não tem limite
    });
});
