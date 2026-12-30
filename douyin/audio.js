// 音频（决胜一脚）：互动内容里不允许运行时合成（createOscillator），所有音效都是包内预制 44.1kHz MP3。
// hit/gold/miss 由原版 assets/*.wav 转码而来，bgm 沿用原曲。
// 每种音效复用 2–3 个播放器，重播用 currentTime = 0，避免每次触发都 new Audio()。
const DEFS = {
  bgm: { src: 'assets/bgm.mp3', volume: 0.3, loop: true, pool: 1 },
  hit: { src: 'assets/hit.mp3', volume: 0.6, pool: 3 },
  gold: { src: 'assets/gold.mp3', volume: 0.6, pool: 2 },
  miss: { src: 'assets/miss.mp3', volume: 0.5, pool: 3 },
  shoot: { src: 'assets/sfx-shoot.mp3', volume: 0.8, pool: 3 },
  click: { src: 'assets/sfx-click.mp3', volume: 0.7, pool: 2 },
  whistle: { src: 'assets/sfx-whistle.mp3', volume: 0.7, pool: 1 },
};

export function createAudio() {
  const pools = Object.create(null);
  let muted = false;
  let cursors = Object.create(null);

  function ensurePool(name) {
    if (pools[name]) return pools[name];
    const def = DEFS[name];
    if (!def) return null;
    const list = [];
    for (let i = 0; i < def.pool; i += 1) {
      try {
        const audio = new Audio();
        audio.src = def.src;
        audio.volume = def.volume;
        audio.loop = !!def.loop;
        list.push(audio);
      } catch (error) {
        break;
      }
    }
    pools[name] = list;
    cursors[name] = 0;
    return list;
  }

  function play(name) {
    if (muted) return false;
    const pool = ensurePool(name);
    if (!pool || !pool.length) return false;
    if (DEFS[name].loop) {
      const audio = pool[0];
      if (audio.paused) {
        try {
          const started = audio.play();
          if (started && typeof started.catch === 'function') started.catch(() => {});
        } catch (error) {
          return false;
        }
      }
      return true;
    }
    const index = (cursors[name] || 0) % pool.length;
    cursors[name] = index + 1;
    const audio = pool[index];
    try {
      audio.currentTime = 0;
      const started = audio.play();
      if (started && typeof started.catch === 'function') started.catch(() => {});
      return true;
    } catch (error) {
      return false;
    }
  }

  function pause() {
    Object.keys(pools).forEach((name) => {
      pools[name].forEach((audio) => {
        if (!audio.paused) {
          try { audio.pause(); } catch (error) { /* 忽略 */ }
        }
      });
    });
  }

  function resume() {
    if (muted) return;
    play('bgm');
  }

  function setMuted(next) {
    muted = !!next;
    if (muted) pause();
  }

  function preload() {
    Object.keys(DEFS).forEach((name) => {
      if (name !== 'bgm') ensurePool(name);
    });
  }

  return { play, pause, resume, setMuted, isMuted: () => muted, preload };
}
