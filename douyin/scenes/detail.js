// 详情场景：完整玩法（按住足球上滑出手、力度条、选关、结算、音效开关）。
// 3D 球场与物理由共享的 game 引擎提供，这里只负责切换到完整操作模式。
export function createDetail({ game, ui }) {
  return {
    name: 'detail',
    mount() {
      game.setMode('detail');
      ui.setMode('detail');
      ui.setEntry(null, '');
    },
    unmount() {},
  };
}
