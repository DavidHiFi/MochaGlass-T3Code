// Falling letters and Backspace dust, from the Neon theme's local-composer-motion.js
// (16 Dec 2026), adopted 18 Dec 2026 after a line-by-line read: no network, no files,
// no eval, no document edits, no draft text kept or logged.
// Each typed letter drops in as a small glass key; a deleted letter breaks into dust
// (630 ms). Draws in one isolated overlay; the editor keeps its own text.
// Settings on html:root (45-motion.css): --t3type-tint (key colour), --t3type-speed.
// Off: html[data-t3type-off]; also off under reduced motion.
(() => {
  window.__t3ComposerMotion?.stop();
  if (!CSS.highlights || !window.Highlight || !Intl.Segmenter) return;
  const abort = new AbortController();
  const listen = (el, name, handler) => el.addEventListener(name, handler,
    { capture: true, passive: true, signal: abort.signal });
  const segments = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const mask = new Highlight();
  const key = 't3-letter-in-flight';
  CSS.highlights.set(key, mask);
  const random = (min, max) => min + Math.random() * (max - min);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const LIFE = 630;

  // A single isolated host keeps T3's document observers out of the animation.
  // No per-frame layout writes, draft text nodes or canvas churn on the page.
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  host.style.cssText = 'all:initial;position:fixed;left:0;top:0;width:0;height:0;overflow:visible;' +
    'pointer-events:none;user-select:none;z-index:2147483000;contain:layout style';
  const layer = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = [
    '.slot,canvas{position:absolute;top:0;left:0;pointer-events:none}',
    '.tile{display:block;position:relative;transform-origin:50% 84%;white-space:pre;text-align:center}',
    '.glass{position:absolute;top:-2%;left:-12%;width:124%;height:104%;z-index:-1}',
    '.glint{position:absolute;bottom:4%;left:-42%;width:184%;height:17%;opacity:0}'
  ].join('');
  const dust = document.createElement('canvas');
  dust.hidden = true;
  const ctx = dust.getContext('2d');
  layer.append(style, dust);
  document.body.append(host);
  const drops = new Set(), clouds = [], spare = [], sprites = [];
  const DROP_LIMIT = 3, DUST_LIMIT = 16;
  const BURST_GAP = 145;
  let frame = 0, dirty = false, deletion, fallback, previous = -Infinity;
  let box, editor;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function remove(fx) {
    if (!drops.delete(fx)) return;
    if (!fx.burst) mask.delete(fx.range);
    const slot = fx.slot;
    if (!slot) return;
    for (const a of slot.animations) {
      a.onfinish = null;
      a.cancel();
    }
    slot.animations.length = 0;
    slot.label.data = '';
    slot.root.hidden = true;
    spare.push(slot);
  }
  function release(cloud) {
    const sprite = cloud.sprite;
    if (!sprite) return;
    sprite.resetTransform();
    sprite.clearRect(0, 0, sprite.canvas.width, sprite.canvas.height);
    sprites.push(sprite);
  }
  function clear() {
    deletion = editor = box = undefined;
    previous = -Infinity;
    dirty = false;
    cancelAnimationFrame(frame);
    frame = 0;
    for (const fx of drops) remove(fx);
    while (clouds.length) release(clouds.pop());
    dust.hidden = true;
  }
  function editorFor(event) {
    if (event.isComposing || document.hidden || reduce.matches ||
        document.documentElement.hasAttribute('data-t3type-off')) return;
    const el = event.target.closest?.('.composer-tiptap[contenteditable="true"]');
    return el?.closest('[data-chat-composer-form]') ? el : null;
  }
  function letterRange(node, end) {
    if (node?.nodeType !== Node.TEXT_NODE || !end || node.parentElement.closest('[contenteditable="false"]')) return;
    const text = node.data;
    let start = end - 1;
    // Ordinary ASCII within an ASCII run needs no whole-paragraph segmentation.
    // Keep the Unicode path at boundaries, including emoji and combining marks.
    if (text.charCodeAt(start) > 127 || text.charCodeAt(end) > 127 || text.charCodeAt(start-1) > 127) {
      const glyph = segments.segment(text).containing(start);
      if (!glyph || glyph.index + glyph.segment.length !== end || !glyph.segment.trim()) return;
      start = glyph.index;
    } else if (text.charCodeAt(start) <= 32) return;
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, end);
    return range;
  }
  function typeStyle(node) {
    const css = getComputedStyle(node.parentElement);
    const speed = Math.min(4, Math.max(.25, parseFloat(css.getPropertyValue('--t3type-speed')) || 1));
    return {
      speed,
      font: [css.fontStyle, css.fontWeight, css.fontSize, css.fontFamily].join(' '),
      size: parseFloat(css.fontSize), color: css.color, spacing: css.letterSpacing,
      edge: css.getPropertyValue('--t3-motion-edge').trim(),
      tint: css.getPropertyValue('--t3type-tint').trim() || css.getPropertyValue('--app-theme-accent').trim() || css.color
    };
  }

  // Small, reusable, software-painted textures. Rasterizing CSS gradients on
  // the first moving layer stalled a fresh GPU process on this machine.
  function finishGlass(slot, tint) {
    if (tint === slot.tint) return;
    slot.tint = tint;
    const glass = slot.glass, glint = slot.glint;
    glass.width = 48;
    glass.height = 64;
    const g = glass.getContext('2d', {willReadFrequently:true});
    g.beginPath();
    g.roundRect(2, 2, 44, 59, 10);
    g.fillStyle = tint;
    g.globalAlpha = .22;
    g.fill();
    g.globalAlpha = 1;
    const shine = g.createLinearGradient(10, 2, 29, 60);
    shine.addColorStop(0, '#ffffff68');
    shine.addColorStop(.39, '#ffffff08');
    shine.addColorStop(.85, '#00000018');
    shine.addColorStop(1, '#ffffff30');
    g.fillStyle = shine;
    g.fill();
    g.strokeStyle = '#ffffff65';
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.moveTo(9, 59);
    g.quadraticCurveTo(24, 62, 39, 59);
    g.lineWidth = 4;
    g.strokeStyle = tint;
    g.stroke();
    glint.width = 64;
    glint.height = 10;
    const s = glint.getContext('2d', {willReadFrequently:true});
    s.scale(1,.15625);
    const hot = s.createRadialGradient(32,32,0,32,32,32);
    hot.addColorStop(0,'white');
    hot.addColorStop(.35,tint);
    hot.addColorStop(1,'transparent');
    s.fillStyle = hot;
    s.fillRect(0,0,64,64);
  }
  function newSlot() {
    const root = document.createElement('div'), tile = document.createElement('span');
    const glass = document.createElement('canvas'), glint = document.createElement('canvas');
    const label = document.createTextNode('');
    root.className = 'slot';
    tile.className = 'tile';
    glass.className = 'glass';
    glint.className = 'glint';
    tile.append(glass, label);
    root.append(tile, glint);
    layer.append(root);
    return { root, tile, label, glass, glint, animations: [] };
  }
  function launch(fx) {
    const { rect, face, fast } = fx;
    if (!fx.burst && !fallback && !face.edge) {
      fallback = new CSSStyleSheet();
      fallback.replaceSync('.composer-tiptap ::highlight(' + key + '),.composer-tiptap::highlight(' + key +
        '){color:transparent;-webkit-text-fill-color:transparent;text-shadow:none}');
      document.adoptedStyleSheets.push(fallback);
    }
    const slot = fx.slot = spare.pop() || newSlot();
    const { root, tile, label, glass, glint, animations } = slot;
    root.hidden = false;
    label.data = fx.burst ? '' : fx.glyph;
    tile.style.height = rect.height + 'px';
    root.style.font = face.font;
    root.style.lineHeight = rect.height + 'px';
    root.style.color = face.color;
    root.style.letterSpacing = face.spacing;
    root.style.width = Math.max(face.size * .56, rect.width) + 'px';
    finishGlass(slot, face.tint);
    // In a burst the editor paints the actual character on its very first
    // frame. Only the translucent keycap moves. No duplicate glyph or mask.
    if (fx.burst) {
      const angle = random(5,11) * (Math.random() < .5 ? -1 : 1);
      const fall = tile.animate([
        { transform:'translate3d(' + angle*.012 + 'em,-.84em,0) rotate(' + angle + 'deg)', opacity:.36, easing:'cubic-bezier(.32,.04,.72,.45)' },
        { offset:.53, transform:'translate3d(0,0,0) scale(1.07,.91)', opacity:.74, easing:'ease-out' },
        { offset:.74, transform:'translate3d(0,-.065em,0) scale(.99,1.02)', opacity:.32 },
        { transform:'translate3d(0,0,0)', opacity:0 }
      ], { duration:(118 - fast * 42) / face.speed, fill:'both' });
      animations.push(fall);
      fall.onfinish = () => remove(fx);
      return;
    }
    // Accelerate to contact, absorb the impact, rock back onto the baseline.
    // Shorten the flight during bursts so the eye stays near the caret.
    const height = random(1.42, 1.72) * (1 - .32 * fast);
    const angle = random(7, 17) * (Math.random() < .5 ? -1 : 1);
    const side = random(-.28, .28);
    const transform = (x, y, a, w=1, h=1) =>
      'translate3d(' + x + 'em,' + y + 'em,0) rotate(' + a + 'deg) scale(' + w + ',' + h + ')';
    const timing = { duration: (195 - fast * 50 + random(-5, 5)) / face.speed, fill: 'both' };
    const flight = tile.animate([
      { transform: transform(side, -height, angle, .97, 1.02), opacity:.74, easing:'cubic-bezier(.36,.04,.78,.43)' },
      { offset:.49, transform:transform(.015, -.08, -angle*.06, .95, 1.08), opacity:1 },
      { offset:.55, transform:transform(0, .012, -angle*.09, 1.13, .87), easing:'ease-out' },
      { offset:.72, transform:transform(0, -.145, angle*.12, .98, 1.035), easing:'ease-in' },
      { offset:.90, transform:transform(0, 0, 0, 1.025, .98), easing:'ease-out' },
      { transform:transform(0,0,0) }
    ], timing);
    animations.push(flight, glass.animate([
      {opacity:.92}, {offset:.42,opacity:.72}, {offset:.56,opacity:1}, {offset:.85,opacity:0}, {opacity:0}
    ], timing), glint.animate([
      {opacity:0, transform:'scaleX(.1)'}, {offset:.47,opacity:0,transform:'scaleX(.3)'},
      {offset:.55,opacity:.86,transform:'scaleX(.72)'}, {offset:.84,opacity:0,transform:'scaleX(1.3)'}, {opacity:0}
    ], timing));
    flight.onfinish = () => remove(fx);
    mask.add(fx.range);
  }

  function layoutDrops() {
    // Tiptap can replace its first text node. Read after reconciliation, and
    // finish every layout read before modifying the overlay or highlights.
    let newest;
    for (const fx of drops) {
      const { range, parent, end, glyph } = fx;
      if (fx.burst && fx.slot) {
        // The cap lives for at most 118 ms. Don't remeasure preceding keys.
        if (range.collapsed || !range.startContainer.isConnected) fx.rect = null;
        continue;
      }
      if (range.collapsed && !fx.slot && parent?.isConnected) {
        const node = parent.firstChild;
        if (node?.nodeType === Node.TEXT_NODE && node.data.slice(end - glyph.length, end) === glyph) {
          range.setStart(node, end - glyph.length);
          range.setEnd(node, end);
        }
      }
      fx.rect = null;
      if (!range.collapsed && editor.contains(range.startContainer) && range.toString() === glyph) {
        const r = range.getBoundingClientRect();
        if (!fx.face) fx.face = typeStyle(range.startContainer);
        if (r.width && r.height && r.width <= fx.face.size * 3 && fx.face.size <= 80) {
          fx.rect = r;
          newest = r;
        }
      }
    }
    for (const fx of drops) {
      if (!fx.rect || (fx.burst && fx.slot && newest &&
          Math.abs(newest.top - fx.rect.top) > fx.rect.height * .7)) { remove(fx); continue; }
      if (!fx.slot) launch(fx);
      const r = fx.rect;
      const x = r.left + (r.width - Math.max(fx.face.size * .56, r.width)) / 2;
      if (fx.x !== x || fx.y !== r.top) {
        fx.slot.root.style.transform = 'translate3d(' + x + 'px,' + r.top + 'px,0)';
        fx.x = x;
        fx.y = r.top;
      }
    }
  }

  // Draw each erased glyph once into a tiny pooled sprite. Split using font
  // bounds instead of forcing a GPU pixel readback, then reuse it for 630 ms.
  function prepare(cloud, scale) {
    const { face, glyph, rect } = cloud;
    const ink = cloud.sprite = sprites.pop() || document.createElement('canvas').getContext('2d');
    const pad = Math.ceil(face.size * .35);
    const w = Math.ceil((rect.width + 2 * pad) * scale), h = Math.ceil((rect.height + 2 * pad) * scale);
    if (ink.canvas.width < w || ink.canvas.height < h) {
      ink.canvas.width = Math.max(64, w);
      ink.canvas.height = Math.max(64, h);
    }
    ink.setTransform(scale, 0, 0, scale, 0, 0);
    ink.font = face.font;
    ink.fillStyle = face.color;
    const m = ink.measureText(glyph);
    const baseline = pad + (rect.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    ink.fillText(glyph, pad, baseline);
    cloud.glyph = '';
    cloud.x = Math.round((rect.left - pad) * scale);
    cloud.y = Math.round((rect.top - pad) * scale);
    const left = Math.max(0, Math.floor((pad - m.actualBoundingBoxLeft) * scale) - 1);
    const top = Math.max(0, Math.floor((baseline - m.actualBoundingBoxAscent) * scale) - 1);
    const right = Math.min(w, Math.ceil((pad + m.actualBoundingBoxRight) * scale) + 1);
    const bottom = Math.min(h, Math.ceil((baseline + m.actualBoundingBoxDescent) * scale) + 1);
    const step = Math.max(2, Math.round(3 * scale));
    cloud.parts = [];
    for (let y = top; y < bottom; y += step) for (let x = left; x < right; x += step) {
      const angle = Math.atan2(y + step/2 - h/2, x + step/2 - w/2) + random(-.7,.7);
      const distance = random(.31,1.27) * face.size * scale;
      cloud.parts.push({ x, y, w:Math.min(step,right-x), h:Math.min(step,bottom-y),
        delay:random(0,.55), dx:Math.cos(angle)*distance + face.size*scale*.23,
        dy:Math.sin(angle)*distance, gravity:face.size*scale*random(.3,.66) });
    }
  }
  function paintDust(now) {
    const scale = Math.min(devicePixelRatio, 3);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = clouds.length-1; i >= 0; i--) {
      const c = clouds[i];
      if (now - c.born >= c.life) {
        if (c.sprite) release(c);
        clouds.splice(i,1);
        continue;
      }
      if (!c.sprite) prepare(c, scale);
      const { rect, face } = c, pad = face.size * 2.2;
      x0 = Math.min(x0, rect.left-pad);
      y0 = Math.min(y0, rect.top-pad);
      x1 = Math.max(x1, rect.right+pad);
      y1 = Math.max(y1, rect.bottom+pad);
    }
    if (!clouds.length) {
      dust.hidden = true;
      box = null;
      return;
    }
    // Reserve room to the left for key repeat. Jumping across the document
    // retires the old trail instead of allocating a window-sized canvas.
    if (x1-x0 > 720 || y1-y0 > 340) {
      if (clouds.length === 1) { clear(); return; }
      while (clouds.length > 1) release(clouds.shift());
      return paintDust(now);
    }
    if (!box || x0 < box.left || x1 > box.right || y0 < box.top || y1 > box.bottom) {
      const w = Math.max(320, Math.ceil(x1-x0)+80), h = Math.max(144,Math.ceil(y1-y0)+24);
      const left = Math.floor(x1-w+16), top = Math.floor(y0-10);
      box = { left, top, right:left+w, bottom:top+h };
      if (dust.width !== Math.ceil(w*scale)) dust.width = Math.ceil(w*scale);
      if (dust.height !== Math.ceil(h*scale)) dust.height = Math.ceil(h*scale);
      dust.style.cssText = 'width:'+w+'px;height:'+h+'px;transform:translate3d('+left+'px,'+top+'px,0)';
      dust.hidden = false;
    }
    ctx.clearRect(0, 0, dust.width, dust.height);
    const ox = Math.round(box.left*scale), oy = Math.round(box.top*scale);
    for (const c of clouds) {
      const t = Math.max(0,(now-c.born)/c.life);
      const sx = c.x-ox, sy = c.y-oy;
      for (const part of c.parts) {
        const u = Math.max(0,(t-part.delay)/.45);
        if (u >= 1) continue;
        const travel = u*(2-u);
        ctx.globalAlpha = (1-u) * c.alpha;
        const { x,y,w,h } = part;
        ctx.drawImage(c.sprite.canvas, x,y,w,h, sx+x+travel*part.dx,
          sy+y+travel*part.dy+part.gravity*u*u,w,h);
      }
    }
  }
  function render(now) {
    frame = 0;
    if (!editor?.isConnected) { clear(); return; }
    try {
      if (dirty) layoutDrops();
      dirty = false;
      if (clouds.length || box) paintDust(now);
      if (clouds.length) schedule();
    } catch (error) {
      clear();
      console.warn('Composer animation stopped:', error.name);
    }
  }
  listen(document,'input', event => {
    const before = deletion;
    deletion = undefined;
    const el = editorFor(event);
    if (!el) return;
    if (editor && editor !== el) clear();
    editor = el;
    if (drops.size) { dirty = true; schedule(); }
    if (event.inputType === 'deleteContentBackward' && before?.editor === el) {
      if (clouds.length >= DUST_LIMIT) {
        const oldest = clouds.shift();
        if (oldest.sprite) release(oldest);
      }
      clouds.push(before);
      schedule();
      return;
    }
    if (event.inputType !== 'insertText' || !event.data || event.data.length > 32) return;
    const now = performance.now();
    const gap = now - previous;
    previous = now;
    const burst = gap < BURST_GAP;
    // Settle the previous slow letter on the first rapid input, even a space.
    if (burst) for (const fx of drops) if (!fx.burst) remove(fx);
    if (!event.data.trim()) return;
    const sel = getSelection();
    if (!sel?.isCollapsed || !editor.contains(sel.focusNode)) return;
    const range = letterRange(sel.focusNode,sel.focusOffset);
    if (!range || range.toString() !== event.data) return;
    const node = range.startContainer;
    const fast = burst ? Math.min(1,(BURST_GAP-gap)/105) : Math.max(0,(245-gap)/100);
    // Don't leave residual pixels over a replacement at the same caret.
    if (clouds.length && now - clouds[clouds.length-1].born < 380) clouds[clouds.length-1].alpha *= .32;
    if (drops.size >= DROP_LIMIT) remove(drops.values().next().value);
    drops.add({range, fast, burst, glyph:event.data, end:range.endOffset,
      parent:node === node.parentNode.firstChild ? node.parentNode : null});
    dirty = true;
    schedule();
  });
  listen(document,'beforeinput', event => {
    deletion = undefined;
    if (event.inputType !== 'deleteContentBackward') return;
    const el = editorFor(event);
    if (!el) return;
    const target = event.getTargetRanges()[0];
    if (!target || target.startContainer !== target.endContainer) return;
    const range = letterRange(target.endContainer,target.endOffset);
    if (!range || range.startOffset !== target.startOffset) return;
    const face = typeStyle(range.startContainer);
    let rect = range.getBoundingClientRect();
    // A quick reversal should break up the falling block where it is now.
    for (const fx of drops) {
      if (fx.burst || !fx.slot || fx.range.startContainer !== range.startContainer ||
          fx.range.startOffset !== range.startOffset || fx.range.endOffset !== range.endOffset) continue;
      const moving = fx.slot.tile.getBoundingClientRect();
      rect = new DOMRect(moving.left + (moving.width - rect.width) / 2,
        moving.top + (moving.height - rect.height) / 2, rect.width, rect.height);
      break;
    }
    if (!rect.width || !rect.height || rect.width > face.size*3 || face.size > 60) return;
    const pending = deletion = {editor:el, glyph:range.toString(), rect, face, born:performance.now(), alpha:1,
      life:LIFE / face.speed};
    setTimeout(() => { if (deletion === pending) deletion = undefined; }, 0);
  });
  listen(document,'scroll',event => { if (editor && event.target.contains(editor)) clear(); });
  for (const name of ['compositionstart','focusout','visibilitychange']) listen(document,name,clear);
  listen(window,'resize',clear);
  window.__t3ComposerMotion = {
    // Aggregate diagnostics only. No glyphs, coordinates or drafts.
    counts: () => [drops.size, clouds.length],
    stop() {
      clear();
      abort.abort();
      CSS.highlights.delete(key);
      host.remove();
      if (fallback) document.adoptedStyleSheets = document.adoptedStyleSheets.filter(sheet => sheet !== fallback);
    }
  };
})();
