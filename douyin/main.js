import { createUi } from './ui.js';
import { createGame } from './game.js';
import { createFeed } from './scenes/feed.js';
import { resolveSafeRegions } from './safe-layout.js';

const canvas = document.getElementById('game');
const ui = createUi();
const viewport = { width: 390, height: 844 };
const hasDy = typeof dy !== 'undefined';

let snapshot = null;
let safeSub = null;
let regions = null;
let scene = 'detail';
let feedScene = null;
let detailScene = null;
let detailLoading = null;
let readySent = false;
let disposed = false;
// 首屏就绪：画好第一帧且点按可用后回调（容器规范要求 Feed 启动链里必须有）
const feedReady = dy.deferFeedReady();

function safeInsets() {
  if (!regions) return { top: 0, bottom: 0, side: 0 };
  const w = viewport.width;
  return {
    top: Math.round(regions.safe.top),
    bottom: Math.round(viewport.height - regions.safe.bottom),
    side: Math.round(Math.max(regions.safe.left, w - regions.safe.right)),
  };
}

const archive = {
  async load() {
    if (!hasDy || typeof dy.loadArchive !== 'function') return null;
    try {
      const raw = await dy.loadArchive();
      if (!raw) return {};
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      // 云档读回来的对象在宿主侧是只读的，工程里另存一份可写副本
      return parsed && typeof parsed === 'object' ? Object.assign({}, parsed) : {};
    } catch (error) {
      console.warn('[射门] 云存档读取失败，按空进度继续', error);
      return null;
    }
  },
  async save(data) {
    if (!hasDy || typeof dy.saveArchive !== 'function') return false;
    try {
      await dy.saveArchive(JSON.stringify(data));
      return true;
    } catch (error) {
      console.warn('[射门] 云存档写入失败', error);
      return false;
    }
  },
};

function measure() {
  const rect = canvas.getBoundingClientRect();
  viewport.width = Math.max(1, Math.round(rect.width || window.innerWidth || 390));
  viewport.height = Math.max(1, Math.round(rect.height || window.innerHeight || 844));
}

function refreshRegions() {
  const w = viewport.width;
  const h = viewport.height;
  regions = resolveSafeRegions({ left: 0, top: 0, right: w, bottom: h }, snapshot, scene);
  return regions;
}

function isHudHit(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return ui.hitTest(clientX - rect.left, clientY - rect.top) !== null;
}

let game = null;

function layout() {
  measure();
  const r = refreshRegions();
  if (scene === 'feed' && feedScene) feedScene.layoutEntry(r, snapshot);
  else ui.setEntry(null, '');
  game?.resize();
}

function applyScene(next) {
  const target = next === 'detail' ? 'detail' : 'feed';
  if (target === scene && (target === 'feed' ? feedScene : detailScene)) return;
  scene = target;
  ui.setMode(target);
  refreshRegions();
  if (target === 'feed') {
    feedScene = feedScene || createFeed({ game, ui });
    detailScene?.unmount?.();
    feedScene.mount();
  } else if (detailScene) {
    feedScene?.unmount?.();
    detailScene.mount();
  } else {
    feedScene?.unmount?.();
    loadDetail();
  }
  layout();
}

// 详情入口按容器规范用动态 import() 加载（打包时拆成详情分包）
function loadDetail() {
  if (detailLoading) return detailLoading;
  detailLoading = import('./scenes/detail.js')
    .then((module) => {
      detailScene = module.createDetail({ game, ui });
      if (scene === 'detail') detailScene.mount();
      layout();
      return detailScene;
    })
    .catch((error) => {
      console.warn('[射门] 详情分包加载失败', error);
      game?.setMode('detail');
      ui.setMode('detail');
      return null;
    })
    .finally(() => { detailLoading = null; });
  return detailLoading;
}

function boot() {
  measure();
  game = createGame({
    canvas,
    viewport,
    ui,
    safeArea: safeInsets,
    archive,
    isHudHit,
    onVisibilityChange(fn) {
      document.addEventListener('visibilitychange', fn);
    },
    onResize(fn) {
      window.addEventListener('resize', () => {
        measure();
        refreshRegions();
        fn();
      });
    },
  });
  game.onFirstFrame(() => {
    if (readySent) return;
    readySent = true;
    try { feedReady(); } catch (error) { console.warn('[射门] 首屏就绪回调失败', error); }
    loadFont();
    if (typeof dy !== 'undefined' && typeof dy.setPreferredFramesPerSecond === 'function') {
      dy.setPreferredFramesPerSecond(60);
    }
  });
  applyScene('feed');
  game.boot();

  // HUD 点击（进入详情 / 选关 / 重开 / 音效 / 结算按钮）统一在这里派发。
  // 容器有的版本给 pointer 事件、有的只给 touch 事件，两条路都接，300ms 内去重。
  let lastTapAt = 0;
  function dispatchTap(clientX, clientY) {
    const now = performance.now();
    if (lastTapAt && now - lastTapAt < 300) return;
    lastTapAt = now;
    const rect = canvas.getBoundingClientRect();
    ui.dispatch(clientX - rect.left, clientY - rect.top);
  }
  canvas.addEventListener('pointerup', (event) => {
    dispatchTap(event.clientX, event.clientY);
  });
  canvas.addEventListener('touchend', (event) => {
    const touch = (event.changedTouches && event.changedTouches[0]) || (event.touches && event.touches[0]);
    if (!touch) return;
    dispatchTap(touch.clientX, touch.clientY);
  }, { passive: true });

  if (hasDy && typeof dy.watchSafeArea === 'function') {
    safeSub = dy.watchSafeArea((next) => {
      snapshot = next;
      layout();
    });
  }
  if (hasDy && typeof dy.onLifecycleChange === 'function') {
    dy.onLifecycleChange((state) => {
      if (!state) return;
      if (state.type === 'init') {
        applyScene(state.scene || scene);
        game.resume();
        return;
      }
      if (state.type === 'scene') {
        applyScene(state.scene || 'feed');
      }
      if (state.visible === false || state.type === 'hide') game.pause();
      else game.resume();
    });
  }
  window.addEventListener('resize', layout);
}

async function loadFont() {
  const path = 'fonts/NotoSansSC-Subset.ttf';
  try {
    if (typeof FontFace === 'function' && document.fonts) {
      const face = await new FontFace('DySans', 'url(' + path + ')').load();
      document.fonts.add(face);
      ui.font = '600 14px "DySans", sans-serif';
    }
  } catch (error) {
    console.warn('[射门] 中文字体加载失败，用系统字体', error);
  }
}

function dispose() {
  if (disposed) return;
  disposed = true;
  safeSub?.unsubscribe?.();
  safeSub = null;
  game?.dispose?.();
  ui.dispose();
  if (typeof dy !== 'undefined') dy.disposePlatform?.({ sceneOnly: false });
}

window.addEventListener('pagehide', (event) => {
  if (event && event.persisted) return;
  dispose();
});

boot();

export { applyScene, dispose };
