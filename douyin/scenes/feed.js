import { placeCenteredHitbox, resolveSafeRegions } from '../safe-layout.js';

// Feed 场景：只有独立单击。
// 点一下球场 = 固定力度直投一次；底部自绘主入口进详情玩完整 20 关。
const ENTRY_LABEL = '进入详情 · 20 关挑战';

export function createFeed({ game, ui }) {
  return {
    name: 'feed',
    entryLabel: ENTRY_LABEL,
    mount() {
      game.setMode('feed');
      ui.setMode('feed');
    },
    unmount() {
      ui.setEntry(null, '');
    },
    layoutEntry(regions, snapshot) {
      const safe = regions.safe;
      const width = Math.min(Math.max(170, safe.right - safe.left - 40), 300);
      const rect = placeCenteredHitbox(
        {
          width,
          height: 56,
          minHeight: 48,
          hardMinWidth: 120,
          preferredY: safe.bottom - 44,
          bottomGap: 16,
        },
        regions,
        snapshot,
        'feed',
      );
      ui.setEntry({ x: rect.x, y: rect.y, w: rect.width, h: rect.height }, ENTRY_LABEL, () => {
        if (typeof dy !== 'undefined' && typeof dy.enterDetail === 'function') {
          const started = dy.enterDetail();
          if (started && typeof started.catch === 'function') {
            started.catch((error) => console.warn('[射门] 进入详情失败', error));
          }
        }
      });
      return rect;
    },
  };
}
