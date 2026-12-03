
import ScratchJr from '../ScratchJr.js';
import {LIBRARY_ASSET_VERSION} from '../../utils/libraryAssets.js';
import iOS from '../../iPad/iOS.js';
import IO from '../../iPad/IO.js';
import MediaLib from '../../iPad/MediaLib.js';
import Paint from '../../painteditor/Paint.js';
import Events from '../../utils/Events.js';
import Localization from '../../utils/Localization.js';
import ScratchAudio from '../../utils/ScratchAudio.js';
import {getGalleryRestriction, isCharacterAtLimit} from './GalleryRestriction.js';
import {isStudentSession} from '../../utils/userRole.js';
import {canonicalCharacterMd5} from '../../../../../shared/characterIdentity.mjs';
import {gn, newHTML, scaleMultiplier,
    getDocumentWidth, getDocumentHeight, setProps, newCanvas, frame} from '../../utils/lib.js';

let selectedOne;
let nativeJr = true;
let clickThumb;
let shaking;
let type;
let timeoutEvent;
let libFrame;

export default class Library {
    // Getters de leitura pra fora do módulo (mesmo padrão de ScratchJr.inFullscreen/
    // Palette.numcat) — usados pelo espelhamento professor→aluno em teacher.js/
    // LiveWatch.js pra saber se a biblioteca está aberta e de qual tipo, sem
    // duplicar o estado interno (`type`/`libFrame` continuam privados ao módulo).
    static get isOpen () {
        // ⚠️ NUNCA usar .indexOf('appear') aqui — "disappear" CONTÉM "appear"
        // como substring ('disappear'.indexOf('appear') === 3, não -1), então
        // essa checagem dava sempre true depois do primeiro open(), mesmo já
        // fechado (Library.close() usa exatamente 'libframe disappear').
        // Bug real confirmado em produção: o professor fechava a biblioteca
        // (ou selecionava um ator, que fecha por baixo) e ela nunca fechava
        // do lado do aluno — o getter buscado do LADO DO PROFESSOR também
        // usa isOpen, então nem o broadcast dele nunca dizia "fechou".
        // Comparar o token exato da classe evita a colisão de substring.
        if (!libFrame) return false;
        return libFrame.className.split(' ').indexOf('appear') !== -1;
    }

    static get currentType () {
        return type;
    }

    static init () {
        libFrame = document.getElementById('libframe');
        if (!libFrame) {
            console.error('[Library.init] ❌ libFrame não encontrado!');
            return;
        }
        libFrame.style.minHeight = Math.max(getDocumentHeight(), frame.offsetHeight) + 'px';
        var topbar = newHTML('div', 'topbar', libFrame);
        topbar.setAttribute('id', 'topbar');
        var actions = newHTML('div', 'actions', topbar);
        actions.setAttribute('id', 'libactions');
        var ascontainer = newHTML('div', 'assetname-container', topbar);
        var as = newHTML('div', 'assetname', ascontainer);
        var myname = newHTML('p', undefined, as);
        myname.setAttribute('id', 'assetname');
        myname.textContent = '';
        Library.layoutHeader();
    }

    static createScrollPanel () {
        var inner = newHTML('div', 'innerlibrary', libFrame);
        inner.setAttribute('id', 'asssetsview');
        var div = newHTML('div', 'scrollarea', inner);
        div.setAttribute('id', 'scrollarea');
        
        Library.resizeScroll();
    }

    static open (libType) {
        type = libType;
        gn('assetname').textContent = '';
        nativeJr = true;
        frame.style.display = 'none';
        libFrame.className = 'libframe appear';
        libFrame.focus();
        selectedOne = undefined;
        gn('okbut').onmousedown = (type == 'costumes') ? Library.closeSpriteSelection : Library.closeBkgSelection;
        Library.clean();
        Library.createScrollPanel();
        Library.addThumbnails(type);


        window.onmousedown = undefined;
        window.onmouseup = undefined;
        document.onmousemove = undefined;
        window.onresize = undefined;

        gn('library_paintme').style.opacity = 0;
        gn('library_paintme').style.pointerEvents = 'none';
        gn('library_paintme').onmousedown = null;

        // Set the back button callback
        ScratchJr.onBackButtonCallback.push(function () {
            var e = document.createEvent('TouchEvent');
            e.initTouchEvent();
            Library.cancelPick(e);
        });
    }

    static clean () {
        if (gn('scrollarea')) {
            var div = gn('scrollarea').parentNode;
            libFrame.removeChild(div);
        }
    }

    static close (e) {
        e.preventDefault();
        e.stopPropagation();
        ScratchAudio.sndFX('tap.wav');
        ScratchJr.blur();
        libFrame.className = 'libframe disappear';
        document.body.scrollTop = 0;
        frame.style.display = 'block';
        ScratchJr.editorEvents();
        ScratchJr.onBackButtonCallback.pop();
    }

    static layoutHeader () {
        var buttons = newHTML('div', 'bkgbuttons', gn('libactions'));
        var paintme = newHTML('div', 'painticon', buttons);
        paintme.id = 'library_paintme';
        paintme.style.opacity = 0;
        paintme.style.pointerEvents = 'none';
        paintme.onmousedown = null;
        var okbut = newHTML('div', 'okicon', buttons);
        okbut.setAttribute('id', 'okbut');
        var cancelbut = newHTML('div', 'cancelicon', buttons);
        cancelbut.onmousedown = Library.cancelPick;
    }

    static cancelPick (e) {
        ScratchJr.onHold = true;
        Library.close(e);
        setTimeout(function () {
            ScratchJr.onHold = false;
        }, 1000);
    }

    static addThumbnails () {
        var div = gn('scrollarea');
        Library.addEmptyThumb(div, (type == 'costumes') ? (118 * scaleMultiplier) : (120 * scaleMultiplier),
            (type == 'costumes') ? (90 * scaleMultiplier) : (90 * scaleMultiplier));

        // Achado em teste real (decisão explícita do usuário) - enquanto uma
        // missão ativa não foi concluída, a galeria "siga o exemplo do
        // professor primeiro" - e isso inclui esconder a aba de assets
        // PRÓPRIOS do aluno (desenhos/fotos de OUTROS projetos), não só
        // filtrar o catálogo embutido, senão ele ainda escolheria um
        // personagem/fundo fora do que a missão pede. Ver
        // GalleryRestriction.js#getGalleryRestriction (null = sem restrição,
        // mostra tudo como sempre foi).
        if (getGalleryRestriction()) {
            Library.addHR(div);
            Library.displayLibAssets(Library.libraryAssetsForType());
            return;
        }

        var key = (type == 'costumes') ? 'usershapes' : 'userbkgs';
        // Student' assets
        var json = {};
        json.cond = 'ext = ? AND version = ?';
        json.items = ((type == 'costumes') ?
            ['md5', 'altmd5', 'name', 'scale', 'width', 'height'] : ['altmd5', 'md5', 'width', 'height']);
        json.values = ['svg', ScratchJr.version];
        json.order = 'ctime desc';
        IO.query(key, json, Library.displayAssets);
    }

    static skipUserAssets () {
        var div = gn('scrollarea');
        Library.addEmptyThumb(div, (type == 'costumes') ? (118 * scaleMultiplier) : (120 * scaleMultiplier),
            (type == 'costumes') ? (90 * scaleMultiplier) : (90 * scaleMultiplier));
        Library.addHR(div);
        Library.displayLibAssets((type == 'costumes') ? Library.currentSprites() : MediaLib.backgrounds);
    }

    static getpadding (div) {
        var w = Math.min(getDocumentWidth(), libFrame.offsetWidth);
        var dw = div.childNodes[1].offsetLeft - div.childNodes[0].offsetLeft;
        var qty = Math.floor(w / dw);
        var pad = Math.floor((w - (qty * dw)) / 2);
        if (pad < 10) {
            return Math.floor((w - ((qty - 1) * dw)) / 2);
        }
        return pad;
    }

    static displayAssets (str) {
        nativeJr = true;
        var div = gn('scrollarea');
        var data;
        try {
            data = JSON.parse(str);
        } catch (e) {
            data = null;
        }
        if (!Array.isArray(data)) {
            // Fetching the student's own assets failed (backend/auth/network error) -
            // still show the built-in character library below instead of leaving the
            // picker empty.
            console.error('[Library.displayAssets] Falha ao carregar assets do usuário:', str);
            data = [];
        }
        if (data.length > 0) {
            for (var i = 0; i < data.length; i++) {
                Library.addAssetThumbChoose(div, data[i], 120 * scaleMultiplier, 90 * scaleMultiplier,
                    Library.selectAsset);
            }
        }
        Library.addHR(div);
        nativeJr = false;
        data = Library.libraryAssetsForType();
        Library.displayLibAssets(data);
    }

    // Characters flagged "legacy" in media.json stay resolvable (existing projects
    // still load them via MediaLib.keys) but are no longer offered when picking a
    // new character - only the current art pack shows up here.
    static currentSprites () {
        return MediaLib.sprites.filter(function (spr) {
            return !spr.legacy;
        });
    }

    /**
     * Catálogo embutido (personagens ou fundos, conforme `type`) que a
     * galeria deve mostrar agora - o catálogo INTEIRO quando não há
     * restrição ativa (mesmo comportamento de sempre), ou só os md5 que o
     * professor usou no projeto de referência desta missão enquanto ela não
     * foi concluída (ver GalleryRestriction.js#getGalleryRestriction).
     *
     * Filtra a partir de MediaLib.sprites BRUTO (não currentSprites(), que
     * já exclui "legacy") quando há restrição - um personagem legacy que o
     * professor tenha usado numa missão antiga precisa continuar escolhível
     * pro aluno, mesmo que legacy normalmente suma da galeria livre.
     */
    static libraryAssetsForType () {
        var all = (type == 'costumes') ? Library.currentSprites() : MediaLib.backgrounds;
        var restriction = getGalleryRestriction();
        if (!restriction) return all;
        var wanted = (type == 'costumes') ? restriction.characterMd5s : restriction.sceneMd5s;
        if (!wanted) return all; // sem requirements úteis pra esta galeria específica - mostra tudo (fallback seguro)
        var source = (type == 'costumes') ? MediaLib.sprites : MediaLib.backgrounds;
        // Personagens casam por IDENTIDADE (todo visual do mesmo personagem
        // aparece na galeria) - ver shared/characterIdentity.mjs. Cenas: md5 exato.
        var matched = source.filter(function (item) {
            return (type == 'costumes') ? wanted.has(canonicalCharacterMd5(item.md5)) : wanted.has(item.md5);
        });
        // Nenhum dos md5 do professor bateu com o catálogo atual (ex.: asset
        // removido/renomeado desde que a missão foi criada) - mesma regra de
        // nunca travar o aluno sem NENHUMA opção pra escolher.
        if (matched.length == 0) return all;
        // Limite de quantidade (só personagens): o exemplo do professor usa
        // N vezes cada um - quando o aluno já colocou N, ele some da galeria
        // até a missão concluir (a restrição inteira cai). Pode resultar em
        // lista vazia (todos no limite) - de propósito, não cai no "all".
        if (type == 'costumes') {
            matched = matched.filter(function (item) {
                return !isCharacterAtLimit(restriction, item.md5);
            });
        }
        return matched;
    }

    static displayLibAssets (data) {
        var div = gn('scrollarea');
        if (data.length < 1) {
            return;
        }
        var order = data[0].order;
        var key = order ? order.split(',')[1] : '';
        for (var i = 0; i < data.length; i++) {
            order = data[i].order;
            var key2 = order ? order.split(',')[1] : '';
            if (key2 != key) {
                Library.addHR(div);
                key = key2;
            }
            if ('separator' in data[i]) {
                Library.addHR(div);
            } else {
                Library.addLocalThumbChoose(div, data[i], 120 * scaleMultiplier,
                    90 * scaleMultiplier, Library.selectAsset);
            }
        }
    }

    static addAssetThumbChoose (parent, aa, w, h, fcn) {
        var data = Library.parseAssetData(aa);
        var tb = document.createElement('div');
        parent.appendChild(tb);
        tb.byme = nativeJr ? 1 : 0;
        var md5 = data.md5;
        tb.setAttribute('class', 'assetbox off');
        tb.setAttribute('id', md5);
        tb.scale = (!data.scale) ? 0.5 : data.scale;
        tb.fieldname = data.name;
        tb.w = Number(data.width);
        tb.h = Number(data.height);
        var scale = Math.min(w / tb.w, h / tb.h);
        var img = newHTML('img', undefined, tb);
        img.style.left = (9 * scaleMultiplier) + 'px';
        img.style.top = (7 * scaleMultiplier) + 'px';
        img.style.position = 'relative';
        img.style.display = 'block';
        img.style.height = (data.height * scale) + 'px';
        if (data.altmd5) {
            IO.getAsset(data.altmd5, drawMe);
        }
        function drawMe (dataurl) {
            img.src = dataurl;
        }
        tb.onmousedown = function (evt) {
            fcn(evt, tb);
        };
        return tb;
    }

    static addLocalThumbChoose (parent, data, w, h, fcn) {
        var tb = newHTML('div', 'assetbox off', parent);
        var md5 = data.md5;
        tb.byme = nativeJr ? 1 : 0;
        tb.setAttribute('id', md5);
        tb.scale = (!data.scale) ? 0.5 : data.scale;
        tb.fieldname = data.name;
        tb.w = Number(data.width);
        tb.h = Number(data.height);

        var img = newHTML('img', undefined, tb);
        var scale = Math.min(w / tb.w, h / tb.h);
        img.style.height = tb.h * scale + 'px';
        img.style.width = tb.w * scale + 'px';

        // Center against the card's CONTENT box (getComputedStyle width/height,
        // e.g. 140x140 from .assetbox's declared width/height) - NOT
        // clientWidth/clientHeight, which include the 12px padding on each side
        // and double-count it against position:relative's content-box-relative
        // offset, pushing the image toward one corner instead of centering it.
        var boxW = parseFloat(getComputedStyle(tb).width) || w;
        var boxH = parseFloat(getComputedStyle(tb).height) || h;
        img.style.left = Math.floor((boxW - (scale * tb.w)) / 2) + 'px';
        img.style.top = Math.floor((boxH - (scale * tb.h)) / 2) + 'px';
        img.style.position = 'relative';
        img.style.display = 'block';

        // Cached downsized-thumbnails are in pnglibrary
        var pngPath = MediaLib.path.replace('svg', 'png');
        img.src = pngPath + IO.getFilename(md5) + '.png?v=' + LIBRARY_ASSET_VERSION;

        tb.onmousedown = function (evt) {
            fcn(evt, tb);
        };
        return tb;
    }

    static userAssetThumbnail (img, cnv, sizew, sizeh) {
        var scale = Math.min(sizew / img.width, sizeh / img.height);
        var currentCtx = cnv.getContext('2d');
        var iw = Math.floor(scale * img.width);
        var ih = Math.floor(scale * img.height);
        var ix = Math.floor((sizew - (scale * img.width)) / 2);
        var iy = Math.floor((sizeh - (scale * img.height)) / 2);
        currentCtx.drawImage(img, 0, 0, img.width, img.height, ix, iy, iw, ih);
    }

    static addEmptyThumb (parent, w, h) {
        var tb = document.createElement('div');
        tb.setAttribute('class', 'assetbox off');
        tb.setAttribute('id', 'none');
        tb.fieldname = ((type == 'costumes') ?
            Localization.localize('LIBRARY_CHARACTER') : Localization.localize('LIBRARY_BACKGROUND'));
        tb.byme = 1;
        var cnv = newCanvas(tb, 9 * scaleMultiplier, 7 * scaleMultiplier, w, h, {
            position: 'relative'
        });
        var ctx = cnv.getContext('2d');
        ctx.fillStyle = ScratchJr.stagecolor;
        ctx.fillRect(0, 0, w, h);
        parent.appendChild(tb);
        tb.onmousedown = function (evt) {
            Library.selectAsset(evt, tb);
        };
    }

    static addHR (div) {
        var hr = document.createElement('hr');
        div.appendChild(hr);
        hr.setAttribute('class', 'bigdivide');
    }

    ///////////////////////////
    //selection


    static selectAsset (e, tb) {
        tb.pt = JSON.stringify(Events.getTargetPoint(e));
        if (shaking && (e.target.className == 'deleteasset')) {
            Library.removeFromAssetList();
            return;
        } else if (shaking) {
            Library.stopShaking();
        }
        if (tb.byme && (tb.id != 'none')) {
            holdit(tb);
        }
        tb.onmouseup = function (evt) {
            clickMe(evt, tb);
        };
        window.onmouseup = function (evt) {
            clickMe(evt, tb);
        };
        window.onmousemove = function (evt) {
            clearEvents(evt, tb);
        };
        function holdit () {
            // O aluno nunca apaga personagem da galeria (segurar não abre o X).
            if (type == 'costumes' && isStudentSession()) {
                return;
            }
            var repeat = function () {
                tb.onmouseup = undefined;
                window.onmouseup = undefined;
                window.onmousemove = undefined;
                timeoutEvent = undefined;
                Library.stopShaking();
                shaking = tb;
                Library.clearAllSelections();
                Library.startShaking(tb);
            };
            timeoutEvent = setTimeout(repeat, 500);
        }
        function clearEvents (e, tb) { // eslint-disable-line no-shadow
            var pt = Events.getTargetPoint(e);
            var pt2 = JSON.parse(tb.pt);
            if (Library.distance(pt, pt2) < 30) {
                return;
            }
            e.preventDefault();
            if (timeoutEvent) {
                clearTimeout(timeoutEvent);
            }
            if (clickThumb) {
                Library.unSelect(clickThumb);
            }
            timeoutEvent = undefined;
            tb.onmouseup = undefined;
            window.onmouseup = function () {
                window.onmousemove = undefined;
                window.onmouseup = undefined;
            };
        }
        function clickMe (e, tb) { // eslint-disable-line no-shadow
            if (timeoutEvent) {
                clearTimeout(timeoutEvent);
            }
            Library.selectThisAsset(e, tb);
            timeoutEvent = undefined;
            tb.onmouseup = undefined;
            tb.onmouseup = undefined;
            window.onmousemove = undefined;
            window.onmouseup = undefined;
        }
    }

    static startShaking (b) {
        b.className = b.className + ' shakeme';
        newHTML('div', 'deleteasset', b);
        shaking = b;
    }

    static stopShaking () {
        if (!shaking) {
            return;
        }
        var b = shaking;
        b.setAttribute('class', 'assetbox off');
        var ic = b.childNodes[b.childElementCount - 1];
        if (ic.getAttribute('class') == 'deleteasset') {
            b.removeChild(ic);
        }
        shaking = undefined;
    }

    static removeFromAssetList () {
        ScratchAudio.sndFX('cut.wav');
        var b = shaking;
        b.parentNode.removeChild(b);
        var key = (type == 'costumes') ? 'usershapes' : 'userbkgs';
        var json = {};
        json.cond = 'md5 = ?';
        json.items = ['*'];
        json.values = [b.id];
        IO.query(key, json, Library.removeAssetFromLib);
        clickThumb = undefined;
        selectedOne = undefined;
        return true;
    }

    // Determine if an asset thumbnail is unique
    // md5: thumbnail md5 to determine uniqueness
    // type: "costumes" or "backgrounds"
    // callback: called with true if unique, false if duplicate exists
    static assetThumbnailUnique (md5, type, callback) {
        var key = (type == 'costumes') ? 'usershapes' : 'userbkgs';
        var json = {};
        json.cond = 'ext = ? AND altmd5 = ?';
        json.items = ['md5', 'altmd5'];
        json.values = ['svg', md5];
        json.order = 'ctime desc';
        IO.query(key, json, function (results) {
            results = JSON.parse(results);
            callback(results.length <= 1);
        });
    }

    static removeAssetFromLib (str) {
        var key = (type == 'costumes') ? 'usershapes' : 'userbkgs';
        var aa = JSON.parse(str)[0];
        var data = Library.parseAssetData(aa);

        if (data.altmd5) {
            // Removes the thumbnail for the asset.
            // First ensure that there aren't other characters/bgs using the same thumb
            // (this is possible if we receive a duplicate project, for example)
            Library.assetThumbnailUnique(data.altmd5, type, function (isUnique) {
                if (isUnique) {
                    iOS.remove(data.altmd5, iOS.trace);
                }
            });
        }

        IO.deleteobject(key, data.id, iOS.trace);
    }

    static parseAssetData (data) {
        var res = {};
        for (var key in data) {
            res[key.toLowerCase()] = data[key];
        }
        return res;
    }

    static selectThisAsset (e, tb) {
        if (tb.id == selectedOne) {
            if (type == 'costumes') {
                Library.closeSpriteSelection(e);
            } else {
                Library.closeBkgSelection(e);
            }
        } else {
            Library.clearAllSelections();

            // Disable paint editor for PNG sprites
            var thumbID = tb.id;
            var thumbType = thumbID.substr(thumbID.length - 3);
            gn('library_paintme').style.opacity = 0;
            gn('library_paintme').style.pointerEvents = 'none';
            gn('library_paintme').onmousedown = null;

            tb.className = 'assetbox on';
            selectedOne = tb.id;
            clickThumb = tb;
            if (tb.fieldname) {
                gn('assetname').textContent = tb.fieldname;
            }
        }
    }

    static clearAllSelections () {
        var div = gn('scrollarea');
        for (var i = 0; i < div.childElementCount; i++) {
            if (div.childNodes[i].nodeName == 'DIV') {
                div.childNodes[i].className = 'assetbox off';
            }
        }
    }

    static unSelect (tb) {
        gn('assetname').textContent = '';
        tb.className = 'assetbox off';
        selectedOne = undefined;
        if (clickThumb) {
            if (tb.byme && (clickThumb.childElementCount > 1)) {
                clickThumb.childNodes[clickThumb.childElementCount - 1].style.visibility = 'hidden';
            }
            clickThumb = undefined;
        }
    }

    static resizeScroll () {
        var w = Math.min(getDocumentWidth(), frame.offsetWidth);
        var h = Math.max(getDocumentHeight(), frame.offsetHeight);
        var dx = w - 20 * scaleMultiplier;
        
        setProps(gn('scrollarea').style, {
            width: dx + 'px',
            height: (h - 120 * scaleMultiplier) + 'px'
        });
    }

    ///////////////////////////////////////////
    // Object actions
    //////////////////////////////////////////

    static editResource (e) {
        Library.close(e);
        if (type != 'costumes') {
            Library.editBackground(e);
        } else {
            Library.editCostume(e);
        }
    }

    static editBackground () {
        var md5 = selectedOne && (selectedOne != 'none') ? selectedOne : undefined;
        Paint.open(true, md5);
    }

    static editCostume () {
        var sname;
        var cname = selectedOne ? clickThumb.fieldname : Localization.localize('LIBRARY_CHARACTER');
        var scale = selectedOne && (selectedOne != 'none') ? clickThumb.scale : 0.5;
        var md5 = selectedOne && (selectedOne != 'none') ? selectedOne : undefined;
        var w = selectedOne && (selectedOne != 'none') ? Math.round(clickThumb.w) : undefined;
        var h = selectedOne && (selectedOne != 'none') ? Math.round(clickThumb.h) : undefined;
        Paint.open(false, md5, sname, cname, scale, w, h);
    }

    static closeSpriteSelection (e) {
        e.preventDefault();
        e.stopPropagation();
        var id = selectedOne ? clickThumb.fieldname : Localization.localize('LIBRARY_CHARACTER');
        if (selectedOne && (selectedOne != 'none')) {
            ScratchJr.stage.currentPage.addSprite(clickThumb.scale, selectedOne, id);
        }

        // Prevent reporting user asset names
        if (clickThumb) {
            var analyticsName = clickThumb.fieldname;
            if (!(selectedOne in MediaLib.keys)) {
                analyticsName = 'user_asset';
            }
            iOS.analyticsEvent('editor', 'new_character', analyticsName);
        }
        Library.close(e);
    }

    static closeBkgSelection (e) {
        e.preventDefault();
        e.stopPropagation();
        if (selectedOne) {
            ScratchJr.stage.currentPage.setBackground(selectedOne, ScratchJr.stage.currentPage.updateBkg);
        }
        Library.close(e);
    }

    /////////////////////////////////////////
    //Key Handeling Top Level prevention
    /////////////////////////////////////////

    static distance (pt1, pt2) {
        var dx = pt1.x - pt2.x;
        var dy = pt1.y - pt2.y;
        return Math.round(Math.sqrt((dx * dx) + (dy * dy)));
    }
}
