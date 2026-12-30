/**
 * 决胜一脚 · 画布 HUD
 * 原版界面全部由 DOM + CSS 绘制（得分/剩余时间/最高分三块、目标胶囊、右侧圆形按钮、
 * 力度条、底部提示、选关卡片、结算卡片、浮动得分、命中闪光、加载/报错层）。
 * 互动内容容器里只有画布，这里按原版 index.html 的样式逐项搬到离屏画布，
 * 再作为 CanvasTexture 叠在主 WebGL 画布上；绘制与命中用同一份矩形。
 */
import {
  CanvasTexture, LinearFilter, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry,
  Scene, SRGBColorSpace,
} from 'three';

const C = {
  ink: '#16233c',
  ink2: '#22314d',
  label: '#66799a',
  sub: '#5c6f8c',
  orange: '#ff9f1c',
  gold: '#ffcb45',
  orangeDeep: '#c47a00',
  card: 'rgba(255,255,255,0.9)',
  cardLine: 'rgba(31,64,120,0.08)',
  chip: 'rgba(255,255,255,0.92)',
  chipText: '#33456a',
  chipGoldBg: '#fff2cf',
  chipGoldText: '#a86500',
  cellBg: '#f3f7fe',
  cellLine: 'rgba(31,64,120,0.1)',
  cellNext: '#fff3e0',
  cellDone: '#e8fbf3',
};

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function stripTags(text) {
  return String(text == null ? '' : text).replace(/<[^>]*>/g, '');
}

function fitText(ctx, text, maxW) {
  const raw = stripTags(text);
  if (ctx.measureText(raw).width <= maxW) return raw;
  let out = raw;
  while (out.length > 1 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
  return out + '…';
}

function wrapLines(ctx, text, maxW, font, maxLines = 3) {
  ctx.font = font;
  const raw = stripTags(text);
  const lines = [];
  let line = '';
  for (const ch of raw) {
    if (ch === '\n') { lines.push(line); line = ''; continue; }
    if (ctx.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; }
    else line += ch;
    if (lines.length >= maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

/* ------------------------------------------------------------------ *
 * 元素记录：原版代码用 textContent / classList / hidden 驱动界面，
 * 这里用同名接口记录状态，绘制时按 id 读取。
 * ------------------------------------------------------------------ */
function createEl(id) {
  const classes = new Set();
  const attrs = Object.create(null);
  const handlers = Object.create(null);
  const el = {
    id,
    parentNode: null,
    children: [],
    _text: '',
    hidden: false,
    disabled: false,
    offsetWidth: 44,
    dataset: {},
    style: {},
    classList: {
      add(...names) { names.forEach((n) => classes.add(n)); },
      remove(...names) { names.forEach((n) => classes.delete(n)); },
      toggle(name, force) {
        if (force === undefined) { classes.has(name) ? classes.delete(name) : classes.add(name); }
        else if (force) classes.add(name);
        else classes.delete(name);
        return classes.has(name);
      },
      contains(name) { return classes.has(name); },
    },
    hasClass(name) { return classes.has(name); },
    setTextValue(value) { el._text = value == null ? '' : String(value); },
    setAttribute(name, value) { attrs[name] = String(value); },
    getAttribute(name) { return name in attrs ? attrs[name] : null; },
    addEventListener(type, fn) { (handlers[type] || (handlers[type] = [])).push(fn); },
    emit(type, event) { (handlers[type] || []).forEach((fn) => fn(event || {})); },
    appendChild(child) {
      child.parentNode = el;
      el.children.push(child);
      return child;
    },
    removeChild(child) {
      const i = el.children.indexOf(child);
      if (i >= 0) el.children.splice(i, 1);
      child.parentNode = null;
      return child;
    },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    querySelectorAll() { return []; },
  };
  Object.defineProperty(el, 'textContent', {
    get() { return el._text; },
    set(value) { el._text = value == null ? '' : String(value); },
  });
  return el;
}

export function createUi() {
  const els = new Map();
  const pops = [];
  let flashAt = 0;
  let flashGold = false;
  let bumpAt = 0;
  let hitList = [];
  let layoutRev = 0;
  let lastRenderKey = '';
  let font = '600 14px "DySans", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  let entryRect = null;
  let entryLabel = '';
  let mode = 'detail';
  let entryHandler = null;
  let toast = { text: '', at: 0, hold: 0 };
  let levelCells = [];
  let layout = { width: 390, height: 844, safe: { top: 0, bottom: 0, side: 0 }, dpr: 2 };

  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = 720;
  hudCanvas.height = 1560;
  const ctx = hudCanvas.getContext('2d');
  let texture = makeTexture(hudCanvas);
  const overlay = new Scene();
  const overlayCamera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 5);
  overlayCamera.position.z = 1;
  const quad = new Mesh(
    new PlaneGeometry(2, 2),
    new MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false }),
  );
  quad.frustumCulled = false;
  overlay.add(quad);

  function makeTexture(source) {
    const tex = new CanvasTexture(source);
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = LinearFilter;
    tex.magFilter = LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }

  function el(id) {
    if (!els.has(id)) els.set(id, createEl(id));
    return els.get(id);
  }

  function text(id, fallback = '') {
    const node = els.get(id);
    return node ? stripTags(node.textContent) : fallback;
  }

  function visible(id) {
    const node = els.get(id);
    return !!node && !node.hidden && !node.hasClass('is-hidden');
  }

  function setMode(next) {
    mode = next;
  }

  function setLayout(next) {
    layout = next;
    layoutRev += 1;
    lastRenderKey = '';
  }

  function setEntry(rect, label, handler) {
    entryRect = rect;
    entryLabel = label;
    if (handler) entryHandler = handler;
    lastRenderKey = '';
  }

  function showToast(message, holdMs) {
    toast = { text: stripTags(message), at: performance.now(), hold: holdMs || 1600 };
    lastRenderKey = '';
  }

  function popText(value, x, y, isGold) {
    pops.push({ text: stripTags(value), x, y, gold: !!isGold, at: performance.now() });
    if (pops.length > 8) pops.shift();
    lastRenderKey = '';
  }

  function flash(isGold) {
    flashAt = performance.now();
    flashGold = !!isGold;
    lastRenderKey = '';
  }

  function bump() {
    bumpAt = performance.now();
    lastRenderKey = '';
  }

  function setLevelCells(cells) {
    levelCells = cells || [];
    const grid = els.get('levelGrid');
    if (grid) grid.hidden = !cells || !cells.length;
    layoutRev += 1;
    lastRenderKey = '';
  }

  /* ---------------------------- 布局 ---------------------------- */

  function topPanels(box) {
    const pad = 12;
    const total = Math.min(box.w - pad * 2, 760);
    const gap = 8;
    const w = Math.max(96, (total - gap * 2) / 3);
    const h = 56;
    const x0 = box.cx - (w * 3 + gap * 2) / 2;
    const y0 = box.top + 10;
    return [0, 1, 2].map((i) => ({ x: x0 + i * (w + gap), y: y0, w, h }));
  }

  function sideButtons(box) {
    const size = 44;
    const gap = 10;
    const x = box.right - 12 - size;
    const y0 = box.top + 140;
    return ['soundBtn', 'levelsBtn', 'restartBtn'].map((id, i) => ({
      id, x, y: y0 + i * (size + gap), w: size, h: size,
    }));
  }

  function panelRect(box, contentH) {
    const w = Math.min(box.w - 40, 366);
    const h = Math.min(contentH, box.h - 40);
    // 卡片整体视口垂直居中，顶部不越过安全区
    return { x: box.cx - w / 2, y: Math.max(box.top + 8, (box.h - h) / 2), w, h };
  }

  /* ---------------------------- 绘制 ---------------------------- */

  function drawPanelChip(x, y, w, h, label, value, unit, gold) {
    roundRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = C.card;
    ctx.fill();
    ctx.strokeStyle = C.cardLine;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '400 12px "DySans", -apple-system, "PingFang SC", sans-serif';
    ctx.fillStyle = C.label;
    ctx.fillText(label, x + w / 2, y + 18);
    const scale = gold ? 1 : 1;
    const midX = x + w / 2;
    const baseY = y + 44;
    let bumpScale = 1;
    if (gold) {
      const t = (performance.now() - bumpAt) / 340;
      if (t >= 0 && t <= 1) bumpScale = t < 0.35 ? 1 + 0.3 * (t / 0.35) : 1 + 0.3 * (1 - (t - 0.35) / 0.65);
    }
    ctx.save();
    ctx.translate(midX, baseY);
    ctx.scale(bumpScale * scale, bumpScale * scale);
    ctx.font = '700 23px "DySans", -apple-system, "PingFang SC", sans-serif';
    ctx.fillStyle = gold ? '#dd7f00' : C.ink;
    let v = stripTags(value);
    if (unit) {
      const uw = ctx.measureText(v).width;
      ctx.font = '400 12px "DySans", -apple-system, "PingFang SC", sans-serif';
      const unitW = ctx.measureText(unit).width;
      ctx.textAlign = 'left';
      ctx.fillStyle = C.label;
      ctx.fillText(unit, -uw / 2 + uw + 1, 0);
      ctx.textAlign = 'center';
      ctx.font = '700 23px "DySans", -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = gold ? '#dd7f00' : C.ink;
      ctx.fillText(v, unitW > 0 ? -unitW / 2 - 1 : 0, 0);
    } else {
      ctx.fillText(v, 0, 0);
    }
    ctx.restore();
  }

  function drawChip(x, y, label, gold) {
    ctx.font = '400 13px "DySans", -apple-system, "PingFang SC", sans-serif';
    const textW = ctx.measureText(label).width;
    const w = textW + 24;
    const h = 28;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = gold ? C.chipGoldBg : C.chip;
    ctx.fill();
    ctx.strokeStyle = gold ? 'rgba(255,176,32,0.5)' : C.cardLine;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = gold ? C.chipGoldText : C.chipText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';
    return w;
  }

  function drawIconButton(x, y, size, kind, muted) {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.strokeStyle = C.cardLine;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    ctx.strokeStyle = C.chipText;
    ctx.fillStyle = C.chipText;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    if (kind === 'soundBtn') {
      ctx.beginPath();
      ctx.moveTo(-6, -3.2);
      ctx.lineTo(-2.4, -3.2);
      ctx.lineTo(1.4, -6.4);
      ctx.lineTo(1.4, 6.4);
      ctx.lineTo(-2.4, 3.2);
      ctx.lineTo(-6, 3.2);
      ctx.closePath();
      ctx.fill();
      if (muted) {
        ctx.beginPath();
        ctx.moveTo(4, -3.4); ctx.lineTo(8, 3.4);
        ctx.moveTo(8, -3.4); ctx.lineTo(4, 3.4);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(2.6, 0, 5, -0.8, 0.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(2.6, 0, 8, -0.7, 0.7);
        ctx.stroke();
      }
    } else if (kind === 'levelsBtn') {
      for (let r = 0; r < 2; r += 1) {
        for (let c = 0; c < 2; c += 1) {
          roundRect(ctx, -7 + c * 8, -7 + r * 8, 6, 6, 2);
          ctx.fill();
        }
      }
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 7, -Math.PI * 0.35, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5.4, -6.4);
      ctx.lineTo(8.2, -1.6);
      ctx.lineTo(3.0, -1.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPowerBar(box) {
    const fillNode = els.get('powerFill');
    const pct = fillNode ? parseFloat(String(fillNode.style.height || '0')) || 0 : 0;
    if (pct <= 0.5) return;
    const x = box.left + 12;
    const h = 120;
    const y = box.bottom - 132 - h + 132 - 132 + 132;
    const barY = box.bottom - 132 - h;
    roundRect(ctx, x, barY, 10, h, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(31,64,120,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const fh = Math.max(0, Math.min(h, (pct / 100) * h));
    if (fh > 2) {
      const grad = ctx.createLinearGradient(0, barY + h - fh, 0, barY + h);
      grad.addColorStop(0, C.gold);
      grad.addColorStop(1, C.orange);
      roundRect(ctx, x, barY + h - fh, 10, fh, 6);
      ctx.fillStyle = grad;
      ctx.fill();
    }
    void y;
  }

  function drawLevelGrid(box, cursor, maxW) {
    const cols = 4;
    const gap = 7;
    const cellW = (maxW - gap * (cols - 1)) / cols;
    const cellH = 44;
    const progress = els.get('lvProgressFill');
    const pct = progress ? parseFloat(String(progress.style.width || '0')) || 0 : 0;
    if (progress) {
      roundRect(ctx, cursor.x, cursor.y, maxW, 6, 4);
      ctx.fillStyle = 'rgba(31,64,120,0.1)';
      ctx.fill();
      if (pct > 0) {
        const grad = ctx.createLinearGradient(cursor.x, 0, cursor.x + maxW, 0);
        grad.addColorStop(0, C.orange);
        grad.addColorStop(1, C.gold);
        roundRect(ctx, cursor.x, cursor.y, Math.max(4, (maxW * pct) / 100), 6, 4);
        ctx.fillStyle = grad;
        ctx.fill();
      }
      cursor.y += 6 + 8;
    }
    levelCells.forEach((cell, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = cursor.x + col * (cellW + gap);
      const y = cursor.y + row * (cellH + gap);
      roundRect(ctx, x, y, cellW, cellH, 12);
      if (cell.cleared) ctx.fillStyle = C.cellDone;
      else if (cell.isNext) ctx.fillStyle = C.cellNext;
      else ctx.fillStyle = C.cellBg;
      ctx.globalAlpha = cell.locked ? 0.62 : 1;
      ctx.fill();
      ctx.strokeStyle = cell.cleared ? 'rgba(16,155,108,0.45)'
        : (cell.isNext ? C.orange : C.cellLine);
      ctx.lineWidth = cell.isNext ? 1.5 : 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '700 15px "DySans", -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = cell.cleared ? '#0e9b6c' : (cell.locked ? '#8fa1bb' : C.ink2);
      ctx.fillText(String(cell.id), x + cellW / 2, y + 20);
      ctx.font = '400 9.5px "DySans", -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = '#6b7f9e';
      ctx.fillText(fitText(ctx, cell.sub, cellW - 6), x + cellW / 2, y + 33);
      ctx.globalAlpha = 1;
      hitList.push({ id: `level:${cell.id}`, x: x - 2, y: y - 2, w: cellW + 4, h: cellH + 4 });
    });
    cursor.y += Math.ceil(levelCells.length / cols) * (cellH + gap);
    return cellH;
  }

  function drawActionButton(rect, label, primary) {
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    if (primary) {
      const grad = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
      grad.addColorStop(0, C.gold);
      grad.addColorStop(1, C.orange);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = '#eef3fc';
    }
    ctx.fill();
    ctx.strokeStyle = primary ? 'rgba(0,0,0,0)' : 'rgba(31,64,120,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13.5px "DySans", -apple-system, "PingFang SC", sans-serif';
    ctx.fillStyle = primary ? '#40260a' : C.ink2;
    ctx.fillText(fitText(ctx, label, rect.w - 12), rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';
  }

  function drawPanels(box) {
    const overlayVisible = visible('diffOverlay');
    if (!overlayVisible) return;
    ctx.fillStyle = 'rgba(28,56,96,0.26)';
    ctx.fillRect(0, 0, box.w, box.h);

    const innerW = Math.min(box.w - 40, 366) - 32;
    let contentH = 16 + 26 + 6;
    const head = text('diffHead');
    const sub = text('diffSub');
    const stats = text('diffStats');
    const result = text('diffResult');
    const headLines = wrapLines(ctx, head, innerW, '700 19px "DySans", sans-serif', 2);
    const subLines = sub ? wrapLines(ctx, sub, innerW, '400 12px "DySans", sans-serif', 2) : [];
    const resultLines = visible('diffResult') && result
      ? wrapLines(ctx, result, innerW, '700 13px "DySans", sans-serif', 3) : [];
    contentH += headLines.length * 25 + subLines.length * 18 + (stats ? 22 : 0) + resultLines.length * 19;

    const showGrid = !els.get('levelGrid')?.hidden && levelCells.length > 0;
    const gridRows = showGrid ? Math.ceil(levelCells.length / 4) : 0;
    if (showGrid) contentH += 6 + (els.get('lvProgressFill') ? 22 : 0) + gridRows * 51;

    const actionIds = [];
    if (visible('resultActions')) {
      ['nextLevelBtn', 'retryLevelBtn', 'backLevelsBtn'].forEach((id) => {
        const node = els.get(id);
        if (node && !node.hidden) actionIds.push(id);
      });
    } else if (visible('mapActions')) {
      actionIds.push('closeMapBtn');
    }
    if (actionIds.length) contentH += 12 + 42;
    contentH += 16;

    const card = panelRect(box, contentH);
    ctx.save();
    ctx.shadowColor = 'rgba(23,51,94,0.22)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    roundRect(ctx, card.x, card.y, card.w, card.h, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    const left = card.x + 16;
    const cursor = { x: left, y: card.y + 18 };
    ctx.textAlign = 'center';
    headLines.forEach((line) => {
      ctx.font = '700 19px "DySans", -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = C.ink;
      ctx.fillText(line, card.x + card.w / 2, cursor.y + 16);
      cursor.y += 25;
    });
    subLines.forEach((line) => {
      ctx.font = '400 12px "DySans", -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = C.sub;
      ctx.fillText(line, card.x + card.w / 2, cursor.y + 12);
      cursor.y += 18;
    });
    if (stats) {
      ctx.font = '700 12px "DySans", -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = C.orangeDeep;
      ctx.fillText(fitText(ctx, stats, innerW), card.x + card.w / 2, cursor.y + 14);
      cursor.y += 22;
    }
    resultLines.forEach((line) => {
      ctx.font = '700 13px "DySans", -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = C.orangeDeep;
      ctx.fillText(line, card.x + card.w / 2, cursor.y + 14);
      cursor.y += 19;
    });
    if (showGrid) {
      cursor.y += 6;
      drawLevelGrid(box, cursor, innerW);
    }
    if (actionIds.length) {
      cursor.y += 12;
      const gap = 8;
      const btnW = (innerW - gap * (actionIds.length - 1)) / actionIds.length;
      actionIds.forEach((id, i) => {
        const rect = { x: left + i * (btnW + gap), y: cursor.y, w: btnW, h: 42 };
        const fallback = id === 'nextLevelBtn' ? '下一关'
          : id === 'retryLevelBtn' ? '再来一次'
            : id === 'backLevelsBtn' ? '选关' : '继续射门';
        const label = text(id) || fallback;
        drawActionButton(rect, label, id === 'nextLevelBtn' || id === 'closeMapBtn');
        hitList.push({ id, x: rect.x, y: rect.y, w: rect.w, h: Math.max(rect.h, 48) });
      });
      cursor.y += 42;
    }
    void box;
  }

  function drawStage(box) {
    if (!visible('stage')) return;
    const grad = ctx.createLinearGradient(0, 0, 0, box.h);
    grad.addColorStop(0, '#f7fbff');
    grad.addColorStop(1, '#e6f1ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, box.w, box.h);
    ctx.textAlign = 'center';
    ctx.font = '700 22px "DySans", -apple-system, "PingFang SC", sans-serif';
    ctx.fillStyle = C.ink;
    ctx.fillText(text('stageTitle'), box.cx, box.cy - 14);
    const lines = wrapLines(ctx, text('stageText'), Math.min(300, box.w - 60), '400 14px "DySans", sans-serif', 3);
    ctx.font = '400 14px "DySans", -apple-system, "PingFang SC", sans-serif';
    ctx.fillStyle = C.sub;
    lines.forEach((line, i) => ctx.fillText(line, box.cx, box.cy + 14 + i * 22));
    const retry = els.get('stageRetry');
    if (retry && !retry.hidden) {
      const w = 132;
      const h = 42;
      const rect = { x: box.cx - w / 2, y: box.cy + 60, w, h };
      const g2 = ctx.createLinearGradient(0, rect.y, 0, rect.y + h);
      g2.addColorStop(0, C.gold);
      g2.addColorStop(1, C.orange);
      roundRect(ctx, rect.x, rect.y, w, h, 22);
      ctx.fillStyle = g2;
      ctx.fill();
      ctx.fillStyle = '#40260a';
      ctx.font = '700 15px "DySans", -apple-system, "PingFang SC", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('重试', box.cx, rect.y + h / 2 + 1);
      ctx.textBaseline = 'alphabetic';
      hitList.push({ id: 'stageRetry', x: rect.x, y: rect.y - 10, w, h: h + 20 });
    }
  }

  function drawFeedEntry(box) {
    if (mode !== 'feed' || !entryRect) return;
    const rect = entryRect;
    const g = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
    g.addColorStop(0, C.gold);
    g.addColorStop(1, C.orange);
    ctx.save();
    ctx.shadowColor = 'rgba(255,159,28,0.36)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.h / 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 17px "DySans", -apple-system, "PingFang SC", sans-serif';
    ctx.fillStyle = '#40260a';
    ctx.fillText(fitText(ctx, entryLabel || '进入详情', rect.w - 28), rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    // 命中区比可见胶囊再放大一圈（上下各 40px），手指点在胶囊边上也能进详情
    hitList.push({ id: '__entry', x: rect.x - 12, y: rect.y - 40, w: rect.w + 24, h: rect.h + 80 });
  }

  function drawPops() {
    const now = performance.now();
    for (let i = pops.length - 1; i >= 0; i -= 1) {
      const pop = pops[i];
      const t = (now - pop.at) / 740;
      if (t >= 1) { pops.splice(i, 1); continue; }
      const opacity = t < 0.18 ? t / 0.18 : (t > 0.62 ? 1 - (t - 0.62) / 0.38 : 1);
      const scale = t < 0.18 ? 0.6 + (t / 0.18) * 0.54 : (t < 0.62 ? 1.14 - (t - 0.18) / 0.44 * 0.14 : 1 - (t - 0.62) / 0.38 * 0.08);
      const rise = t < 0.18 ? (t / 0.18) * 0.08 : (t < 0.62 ? 0.08 + (t - 0.18) / 0.44 * 0.20 : 0.28 + (t - 0.62) / 0.38 * 0.34);
      ctx.save();
      ctx.globalAlpha = Math.max(0, opacity);
      ctx.translate(pop.x, pop.y - rise * 100);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${pop.gold ? 32 : 27}px "DySans", -apple-system, "PingFang SC", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.gold ? '#d97706' : C.ink;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }

  function drawFlash(box) {
    if (!flashAt) return;
    const dt = (performance.now() - flashAt) / 1000;
    const opacity = dt < 0.045 ? 1 : Math.max(0, 1 - (dt - 0.045) / 0.24);
    if (opacity <= 0) { flashAt = 0; return; }
    const grad = ctx.createRadialGradient(box.cx, box.h * 0.38, 0, box.cx, box.h * 0.38, box.h * 0.62);
    grad.addColorStop(0, flashGold ? 'rgba(255,235,140,0.5)' : 'rgba(255,236,190,0.5)');
    grad.addColorStop(0.34, flashGold ? 'rgba(255,190,50,0.18)' : 'rgba(255,210,130,0.22)');
    grad.addColorStop(0.6, 'rgba(255,200,120,0)');
    ctx.globalAlpha = opacity;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, box.w, box.h);
    ctx.globalAlpha = 1;
  }

  function drawVignette(box) {
    const grad = ctx.createRadialGradient(box.cx, box.h * 0.54, box.h * 0.2, box.cx, box.h * 0.54, box.h * 0.72);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(36,78,132,0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, box.w, box.h);
  }

  function drawToast(box) {
    if (!toast.text) return;
    const age = performance.now() - toast.at;
    if (age > toast.hold) { toast.text = ''; return; }
    ctx.save();
    ctx.globalAlpha = Math.min(1, (toast.hold - age) / 260);
    ctx.font = '400 13px "DySans", -apple-system, "PingFang SC", sans-serif';
    const w = Math.min(box.w - 48, ctx.measureText(toast.text).width + 28);
    const x = box.cx - w / 2;
    const y = box.cy + 40;
    roundRect(ctx, x, y, w, 34, 17);
    ctx.fillStyle = 'rgba(10,18,38,0.78)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitText(ctx, toast.text, w - 20), box.cx, y + 18);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  function boxFor() {
    const w = layout.width;
    const h = layout.height;
    const safe = layout.safe || { top: 0, bottom: 0, side: 0 };
    return {
      w, h, cx: w / 2, cy: h / 2,
      top: safe.top || 0,
      bottom: h - (safe.bottom || 0),
      left: safe.side || 0,
      right: w - (safe.side || 0),
      y0: safe.top || 0,
    };
  }

  function stateKey() {
    const parts = [layoutRev, mode, Math.round(layout.width), Math.round(layout.height)];
    ['score', 'highScore', 'timer', 'hint', 'goalChip', 'levelChip', 'comboChip'].forEach((id) => {
      parts.push(text(id), visible(id) ? 1 : 0);
    });
    ['diffOverlay', 'stage', 'resultActions', 'mapActions', 'stageRetry', 'levelGrid'].forEach((id) => {
      parts.push(visible(id) ? 1 : 0);
    });
    parts.push(text('diffHead'), text('diffSub'), text('diffStats'), text('diffResult'));
    parts.push(levelCells.map((c) => `${c.id}${c.locked ? 'l' : ''}${c.cleared ? 'c' : ''}${c.isNext ? 'n' : ''}`).join('|'));
    parts.push(els.get('powerFill') ? String(els.get('powerFill').style.height) : '');
    parts.push(els.get('lvProgressFill') ? String(els.get('lvProgressFill').style.width) : '');
    parts.push(text('nextLevelBtn'), text('retryLevelBtn'), text('backLevelsBtn'));
    parts.push(els.get('soundBtn')?.hasClass('is-muted') ? 'm' : 'u');
    parts.push(entryRect ? `${entryRect.x},${entryRect.y},${entryRect.w}` : '', entryLabel);
    parts.push(pops.length ? popSig() : '');
    parts.push(flashAt ? String(Math.round((performance.now() - flashAt) / 40)) : '');
    parts.push(toast.text ? String(Math.round((performance.now() - toast.at) / 60)) : '');
    parts.push(String(Math.round((performance.now() - bumpAt) / 30)));
    return parts.join('\u0001');
  }

  function popSig() {
    return pops.map((p) => `${p.text}@${Math.round((performance.now() - p.at) / 40)}`).join(',');
  }

  function draw() {
    const box = boxFor();
    const dpr = layout.dpr || 1;
    const targetW = Math.min(2048, Math.max(1, Math.round(box.w * dpr)));
    const targetH = Math.min(2048, Math.max(1, Math.round(box.h * dpr)));
    if (hudCanvas.width !== targetW || hudCanvas.height !== targetH) {
      texture.dispose();
      hudCanvas.width = targetW;
      hudCanvas.height = targetH;
      texture = makeTexture(hudCanvas);
      quad.material.map = texture;
      quad.material.needsUpdate = true;
      layoutRev += 1;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, box.w, box.h);
    hitList = [];

    drawVignette(box);

    // 顶栏三块
    const panels = topPanels(box);
    const timerText = text('timer', '60');
    drawPanelChip(panels[0].x, panels[0].y, panels[0].w, panels[0].h, '得分', text('score', '0'), '', false);
    drawPanelChip(panels[1].x, panels[1].y, panels[1].w, panels[1].h, '剩余时间', timerText, '秒', false);
    drawPanelChip(panels[2].x, panels[2].y, panels[2].w, panels[2].h, '最高分', text('highScore', '0'), '', true);

    // 关卡 / 目标 / 连击胶囊
    const chipY = panels[0].y + panels[0].h + 12;
    const levelLabel = text('levelChip');
    const goalLabel = text('goalChip');
    const comboLabel = visible('comboChip') ? text('comboChip') : '';
    const labels = [levelLabel, goalLabel, comboLabel].filter(Boolean);
    ctx.font = '400 13px "DySans", -apple-system, "PingFang SC", sans-serif';
    const widths = labels.map((l) => ctx.measureText(l).width + 24);
    const totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, labels.length - 1) * 8;
    let cx = box.cx - totalW / 2;
    labels.forEach((label, i) => {
      drawChip(cx, chipY, label, i === labels.length - 1 && !!comboLabel);
      cx += widths[i] + 8;
    });

    if (mode === 'detail') {
      drawPowerBar(box);
      sideButtons(box).forEach((btn) => {
        drawIconButton(btn.x, btn.y, btn.w, btn.id, els.get('soundBtn')?.hasClass('is-muted'));
        hitList.push({ id: btn.id, x: btn.x - 22, y: btn.y - 22, w: 88, h: 88 });
      });
    }

    // 底部提示：白色半透明胶囊打底，压在球场/足球上也看得清
    const hint = text('hint');
    if (hint) {
      ctx.font = '400 13px "DySans", -apple-system, "PingFang SC", sans-serif';
      const maxW = box.w - 32;
      const line = fitText(ctx, hint, maxW);
      const tw = Math.min(maxW, ctx.measureText(line).width);
      // Feed 里底部被主入口和宿主播主信息占着，提示条挪到入口上方
      const hy = entryRect && mode === 'feed' ? Math.min(box.bottom - 20, entryRect.y - 16) : box.bottom - 20;
      roundRect(ctx, box.cx - tw / 2 - 12, hy - 15, tw + 24, 26, 13);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2b3b5c';
      ctx.fillText(line, box.cx, hy + 3);
    }

    drawFeedEntry(box);
    drawStage(box);
    drawPanels(box);
    drawFlash(box);
    drawPops();
    drawToast(box);
    ctx.textAlign = 'left';
    return box;
  }

  function render(renderer) {
    const key = stateKey();
    if (key !== lastRenderKey) {
      lastRenderKey = key;
      draw();
      texture.needsUpdate = true;
    }
    renderer.clearDepth();
    renderer.render(overlay, overlayCamera);
    return hitList;
  }

  function hitTest(x, y) {
    for (let i = hitList.length - 1; i >= 0; i -= 1) {
      const r = hitList[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
    }
    return null;
  }

  function dispatch(x, y) {
    const id = hitTest(x, y);
    if (!id) return null;
    if (id === '__entry') {
      if (entryHandler) entryHandler();
      return id;
    }
    if (id.startsWith('level:')) {
      const target = els.get('levelGrid');
      const levelId = parseInt(id.slice(6), 10);
      if (target) target.emit('click', { target: { getAttribute: (n) => (n === 'data-level' ? String(levelId) : null) } });
      return id;
    }
    const node = els.get(id);
    if (node && id !== 'scorePanel') node.emit('click', {});
    return id;
  }

  function dispose() {
    texture.dispose();
    quad.geometry.dispose();
    quad.material.dispose();
  }

  return {
    el, text, setMode, setLayout, setEntry, showToast, popText, flash, bump, setLevelCells,
    render, hitTest, dispatch, dispose, visible,
    get font() { return font; },
    set font(v) { font = v; },
  };
}
