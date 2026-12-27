/* ==========================================================================
 * 决胜一脚 · 3D 点球射门（小红书小工具版）
 * - Three.js r128（three.min.js 单独文件，无内联脚本）
 * - 明亮球馆：白天球场 + 看台 + 球门网 + 守门员
 * - 玩法：按住球向上滑射门，滑得越远力量越大；死角双倍；连进加成
 * ========================================================================== */
(function () {
  'use strict';

  /* ---------------------------- DOM ---------------------------- */
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('gameCanvas');
  var wrap = $('game');
  var elScore = $('score');
  var elTimer = $('timer');
  var elHigh = $('highScore');
  var elScorePanel = $('scorePanel');
  var elComboChip = $('comboChip');
  var elLevelChip = $('levelChip');
  var elGoalChip = $('goalChip');
  var elPowerFill = $('powerFill');
  var elHint = $('hint');
  var elPopLayer = $('popLayer');
  var elStage = $('stage');
  var elStageRetry = $('stageRetry');
  var elSoundBtn = $('soundBtn');
  var elLevelsBtn = $('levelsBtn');
  var elRankBtn = $('rankBtn');
  var elFollowBtn = $('followBtn');
  var elRestartBtn = $('restartBtn');
  var elDiffOverlay = $('diffOverlay');
  var elDiffHead = $('diffHead');
  var elDiffSub = $('diffSub');
  var elDiffStats = $('diffStats');
  var elDiffResult = $('diffResult');
  var elLevelGrid = $('levelGrid');
  var elLvProgressFill = $('lvProgressFill');
  var elMapActions = $('mapActions');
  var elCloseMapBtn = $('closeMapBtn');
  var elResultActions = $('resultActions');
  var elNextLevelBtn = $('nextLevelBtn');
  var elRetryLevelBtn = $('retryLevelBtn');
  var elBackLevelsBtn = $('backLevelsBtn');
  var elNoteShareBtn = $('noteShareBtn');
  var elFollowCard = $('followCard');
  var elFollowTitle = $('followTitle');
  var elFollowText = $('followText');
  var elFollowCardBtn = $('followCardBtn');
  var elRewardBtn = $('rewardBtn');
  var elRankEntryBtn = $('rankEntryBtn');
  var elRankOverlay = $('rankOverlay');
  var elRankList = $('rankList');
  var elRankMine = $('rankMine');
  var elRankCloseBtn = $('rankCloseBtn');


  /* -------------------------- 关卡 / 状态 -------------------------- */
  // 20 关：keeperAmp 巡游幅度，keeperSpeed 巡游角速度，dive 扑救横移速度，saveW 扑救判定宽度，spotZ 射门点离门距离
  var LEVELS = [
    { id: 1,  time: 60, target: 400,  keeperAmp: 1.35, keeperSpeed: 0.95, dive: 2.1, saveW: 0.62, spotZ: 3.5, tip: '守门员动得慢，先找手感：滑得越远力量越大' },
    { id: 2,  time: 60, target: 450,  keeperAmp: 1.45, keeperSpeed: 1.00, dive: 2.2, saveW: 0.66, spotZ: 3.6, tip: '试着往死角打：左右上角是双倍分' },
    { id: 3,  time: 60, target: 500,  keeperAmp: 1.55, keeperSpeed: 1.05, dive: 2.3, saveW: 0.70, spotZ: 3.7, tip: '连进 3 球起每球多 +50，别轻易断连进' },
    { id: 4,  time: 58, target: 550,  keeperAmp: 1.65, keeperSpeed: 1.10, dive: 2.4, saveW: 0.74, spotZ: 3.8, tip: '守门员开始来回跑，等他跑向一边再打另一边' },
    { id: 5,  time: 56, target: 600,  keeperAmp: 1.70, keeperSpeed: 1.15, dive: 2.5, saveW: 0.78, spotZ: 3.9, tip: '力量别拉满，太正的球会被扑出来' },
    { id: 6,  time: 55, target: 650,  keeperAmp: 1.75, keeperSpeed: 1.20, dive: 2.6, saveW: 0.82, spotZ: 4.0, tip: '罚球点后撤了一点，弧线要留余量' },
    { id: 7,  time: 54, target: 700,  keeperAmp: 1.80, keeperSpeed: 1.25, dive: 2.7, saveW: 0.86, spotZ: 4.1, tip: '守门员扑救范围变宽，往边网打' },
    { id: 8,  time: 52, target: 720,  keeperAmp: 1.85, keeperSpeed: 1.30, dive: 2.8, saveW: 0.90, spotZ: 4.2, tip: '领先半个身位出手，球到门时正好空出来' },
    { id: 9,  time: 50, target: 750,  keeperAmp: 1.90, keeperSpeed: 1.35, dive: 2.9, saveW: 0.94, spotZ: 4.3, tip: '时间缩到 50 秒了，出手要果断' },
    { id: 10, time: 50, target: 780,  keeperAmp: 1.92, keeperSpeed: 1.40, dive: 3.0, saveW: 0.96, spotZ: 4.4, tip: '半程了，双倍死角是追分关键' },
    { id: 11, time: 48, target: 800,  keeperAmp: 1.95, keeperSpeed: 1.45, dive: 3.0, saveW: 0.98, spotZ: 4.5, tip: '守门员几乎不停，靠节奏而不是瞄准' },
    { id: 12, time: 48, target: 850,  keeperAmp: 2.00, keeperSpeed: 1.50, dive: 3.1, saveW: 1.00, spotZ: 4.6, tip: '斜滑可以调左右，别只往上拉' },
    { id: 13, time: 46, target: 900,  keeperAmp: 2.00, keeperSpeed: 1.55, dive: 3.1, saveW: 1.02, spotZ: 4.7, tip: '禁区外远射，力量条至少一半' },
    { id: 14, time: 46, target: 950,  keeperAmp: 2.05, keeperSpeed: 1.60, dive: 3.2, saveW: 1.04, spotZ: 4.8, tip: '被扑出也别慌，连进归零后重新起势' },
    { id: 15, time: 44, target: 1000, keeperAmp: 2.05, keeperSpeed: 1.65, dive: 3.2, saveW: 1.05, spotZ: 4.9, tip: '还剩 6 关，稳住命中率就能推过去' },
    { id: 16, time: 44, target: 1050, keeperAmp: 2.10, keeperSpeed: 1.70, dive: 3.3, saveW: 1.06, spotZ: 5.0, tip: '远射吊角最有效：高一点、靠边一点' },
    { id: 17, time: 42, target: 1100, keeperAmp: 2.10, keeperSpeed: 1.75, dive: 3.3, saveW: 1.08, spotZ: 5.1, tip: '短促出手比长距离拉杆稳' },
    { id: 18, time: 40, target: 1150, keeperAmp: 2.15, keeperSpeed: 1.80, dive: 3.4, saveW: 1.10, spotZ: 5.2, tip: '最后三关，目标分贴着上限，先保命中' },
    { id: 19, time: 38, target: 1200, keeperAmp: 2.15, keeperSpeed: 1.90, dive: 3.4, saveW: 1.12, spotZ: 5.3, tip: '差一点就全通了，连进别断' },
    { id: 20, time: 36, target: 1300, keeperAmp: 2.20, keeperSpeed: 2.00, dive: 3.5, saveW: 1.15, spotZ: 5.4, tip: '终极关：36 秒 1300 分，死角全压上' }
  ];
  var LEVELS_KEY = 'football_levels_v1';   // 关卡进度
  var HIGH_SCORE_KEY = 'football_high';     // 最高单局
  var UNLOCK_ALL = false;                   // 调试用：全部解锁

  function levelMeta(id) {
    for (var i = 0; i < LEVELS.length; i += 1) if (LEVELS[i].id === id) return LEVELS[i];
    return LEVELS[0];
  }

  var POST_X = 2.2;          // 门柱内侧 x
  var BAR_Y = 2.4;           // 横梁高度
  var GOAL_Z = -5;           // 门线 z
  var BALL_R = 0.24;
  var SPOT = { x: 0, y: BALL_R, z: 3.5 };

  var level = 1;
  var GAME_SECONDS = 60;
  var TARGET_SCORE = 400;

  var score = 0;
  var shots = 0;
  var goals = 0;
  var combo = 0;
  var maxCombo = 0;
  var elapsed = 0;           // 已用秒数
  var running = false;       // 计时中
  var ended = false;
  var flying = false;
  var ballFree = false;
  var lastOutcome = '';   // 判定后：球被扑出 / 撞网后继续飞
  var keeperX = 0;
  var dive = 0;
  var bestScore = 0;
  var muted = false;
  var rounds = 0;

  var overlayOpen = false;
  var lastPanelMode = 'none';
  var lastResultPassed = false;
  var clockWasRunning = false;

  var ballVel = new THREE.Vector3();
  var pointer = null;


  /* -------------------------- 存储（平台 Storage，浏览器 local 兜底） -------------------------- */
  var STORAGE_MIN_CLIENT_VERSION = 9460; // 客户端 9.46.0
  var VIBRATE_MIN_CLIENT_VERSION = 9500; // 9.50.0
  var SHARE_MIN_CLIENT_VERSION = 9530;   // 9.53.0
  var REWARD_MIN_CLIENT_VERSION = 9533;  // 9.53.3
  var RANK_MIN_CLIENT_VERSION = 9510;    // 9.51.0

  function readBuildVersion(launchOptions) {
    var miniToolEnv = launchOptions && launchOptions.miniToolEnv;
    var value = miniToolEnv && miniToolEnv.buildVersion;
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    if (!/^[1-9]\d{6,}$/.test(String(value))) return null;
    var version = Number(value);
    return Number.isSafeInteger(version) ? version : null;
  }

  var buildVersionPromise = null;

  function getBuildVersion() {
    if (buildVersionPromise) return buildVersionPromise;
    buildVersionPromise = (function () {
      var xhs = window.xhs;
      var syncVersion = readBuildVersion(xhs && xhs.launchOptions);
      if (syncVersion !== null) return Promise.resolve(syncVersion);
      var miniTool = xhs && xhs.miniTool;
      if (!miniTool || typeof miniTool.getLaunchOptions !== 'function') return Promise.resolve(null);
      return Promise.resolve()
        .then(function () { return miniTool.getLaunchOptions(); })
        .then(function (options) { return readBuildVersion(options); })
        .catch(function () {
          console.warn('Capability unavailable: getLaunchOptions failed; client version unknown');
          return null;
        });
    }());
    return buildVersionPromise;
  }

  function getClientVersion(buildVersion) {
    return Number.isSafeInteger(buildVersion) && buildVersion > 0
      ? Math.floor(buildVersion / 1000)
      : null;
  }

  function isClientVersionAtLeast(buildVersion, minimumClientVersion) {
    var clientVersion = getClientVersion(buildVersion);
    return clientVersion !== null && clientVersion >= minimumClientVersion;
  }

  function getMiniToolForClient(minimumClientVersion, methodNames) {
    return getBuildVersion().then(function (buildVersion) {
      if (!isClientVersionAtLeast(buildVersion, minimumClientVersion)) {
        console.warn('Capability unavailable: client version unknown or too old');
        return null;
      }
      var miniTool = window.xhs && window.xhs.miniTool;
      if (!miniTool) return null;
      for (var i = 0; i < methodNames.length; i += 1) {
        if (typeof miniTool[methodNames[i]] !== 'function') {
          console.warn('Capability unavailable: SDK or method missing');
          return null;
        }
      }
      return miniTool;
    });
  }

  function localGet(key) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw === null || raw === '' ? null : JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function localSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function storageGet(key) {
    return getMiniToolForClient(STORAGE_MIN_CLIENT_VERSION, ['getStorage']).then(function (miniTool) {
      if (!miniTool) return localGet(key);
      return miniTool.getStorage({ key: key }).then(function (result) {
        var data = result && result.data;
        if (data === null || data === undefined || data === '') return localGet(key);
        try { return JSON.parse(data); } catch (error) { return null; }
      }).catch(function () { return localGet(key); });
    }).catch(function () { return localGet(key); });
  }

  function storageSet(key, value) {
    localSet(key, value);
    return getMiniToolForClient(STORAGE_MIN_CLIENT_VERSION, ['setStorage']).then(function (miniTool) {
      if (!miniTool) return false;
      return miniTool.setStorage({ key: key, data: JSON.stringify(value) }).then(function (result) {
        return !!result && result.errMsg === 'setStorage:ok';
      }).catch(function () { return false; });
    }).catch(function () { return false; });
  }

  // 关卡进度：{ best: { 关卡号: 最高分 }, cleared: 已连续通关到第几关 }
  var progress = { best: {}, cleared: 0 };

  function readProgress() {
    return storageGet(LEVELS_KEY).then(function (parsed) {
      if (!parsed || typeof parsed !== 'object') return progress;
      var best = {};
      var source = parsed.best && typeof parsed.best === 'object' ? parsed.best : {};
      for (var key in source) {
        if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
        var id = parseInt(key, 10);
        var value = Number(source[key]);
        if (!isFinite(id) || !isFinite(value) || value <= 0) continue;
        if (id < 1 || id > LEVELS.length) continue;
        best[id] = Math.max(0, Math.floor(value));
      }
      var cleared = parseInt(parsed.cleared, 10);
      if (!isFinite(cleared) || cleared < 0) cleared = 0;
      progress.best = best;
      progress.cleared = Math.min(LEVELS.length, Math.floor(cleared));
      return progress;
    });
  }

  function saveProgress() {
    return storageSet(LEVELS_KEY, { best: progress.best, cleared: progress.cleared });
  }

  function readHighScore() {
    return storageGet(HIGH_SCORE_KEY).then(function (parsed) {
      if (!parsed || typeof parsed.best !== 'number' || !isFinite(parsed.best)) return 0;
      return Math.max(0, Math.floor(parsed.best));
    });
  }

  function saveHighScore(best) {
    return storageSet(HIGH_SCORE_KEY, { best: best });
  }

  function totalPoints() {
    var sum = 0;
    for (var key in progress.best) {
      if (Object.prototype.hasOwnProperty.call(progress.best, key)) sum += progress.best[key] || 0;
    }
    return sum;
  }

  function unlockedLevel() {
    return Math.min(LEVELS.length, progress.cleared + 1);
  }

  function isLevelUnlocked(id) {
    return UNLOCK_ALL || (id >= 1 && id <= unlockedLevel());
  }

  function refreshStatsLine() {
    if (elDiffStats) {
      elDiffStats.textContent = '已通关 ' + Math.min(progress.cleared, LEVELS.length) + '/' + LEVELS.length +
        ' · 总积分 ' + totalPoints() + ' · 最高单局 ' + bestScore + ' 分';
    }
    if (elLvProgressFill) {
      elLvProgressFill.style.width = Math.round(Math.min(progress.cleared, LEVELS.length) / LEVELS.length * 100) + '%';
    }
  }

  /* -------------------------- 短振动 -------------------------- */
  function shortFeedback(type) {
    getMiniToolForClient(VIBRATE_MIN_CLIENT_VERSION, ['vibrateShort']).then(function (miniTool) {
      if (!miniTool) return null;
      return miniTool.vibrateShort({ type: type || 'light' }).catch(function () {});
    }).catch(function () {});
  }

  /* -------------------------- 关注 / 分享 / 赞赏 / 排行 -------------------------- */
  var platform = { canReward: false };
  var retentionEnabled = false;
  var rankState = { available: true, submitting: false, submitted: -1, period: 'all', cacheAt: 0 };

  // 关注引导统一走分享卡片：用户触发分享 → 卡片进入对话 → 打开后自然能关注作者
  function shareCard() {
    getMiniToolForClient(SHARE_MIN_CLIENT_VERSION, ['share']).then(function (miniTool) {
      if (!miniTool) {
        setHint('在小红书 App 内打开才能分享给朋友', false);
        return null;
      }
      return miniTool.share({ type: 'card' }).then(function () {
        setHint('分享面板已打开 · 关注作者，新关卡先看到', false);
      }).catch(function (error) {
        var code = error && error.errCode;
        if (code === 15503) setHint('今天的分享次数用完了，明天再来', false);
        else if (code === 15502) setHint('分享面板没打开，稍后再试', false);
        else setHint('分享没成功，稍后再试', false);
      });
    }).catch(function () {});
  }

  /* -------------------------- 分享笔记：本地画战绩海报 → postNote -------------------------- */
  var noteSharing = false;

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arc(x + w - rr, y + rr, rr, -Math.PI / 2, 0);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arc(x + w - rr, y + h - rr, rr, 0, Math.PI / 2);
    ctx.lineTo(x + rr, y + h);
    ctx.arc(x + rr, y + h - rr, rr, Math.PI / 2, Math.PI);
    ctx.lineTo(x, y + rr);
    ctx.arc(x + rr, y + rr, rr, Math.PI, Math.PI * 1.5);
    ctx.closePath();
  }

  function drawSoccer(ctx, cx, cy, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.035);
    ctx.strokeStyle = 'rgba(140, 156, 178, 0.55)';
    ctx.stroke();

    function patch(px, py, pr, rot) {
      ctx.beginPath();
      for (var i = 0; i < 5; i += 1) {
        var a = rot - Math.PI / 2 + (i / 5) * Math.PI * 2;
        var x = px + Math.cos(a) * pr;
        var y = py + Math.sin(a) * pr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = '#22314d';
      ctx.fill();
    }

    // 中央五边形 + 五条缝线 + 五个边缘黑块
    var center = r * 0.36;
    patch(cx, cy, center, 0);
    for (var k = 0; k < 5; k += 1) {
      var a2 = -Math.PI / 2 + (k / 5) * Math.PI * 2;
      var ex = cx + Math.cos(a2) * r * 0.94;
      var ey = cy + Math.sin(a2) * r * 0.94;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a2) * center, cy + Math.sin(a2) * center);
      ctx.lineTo(ex, ey);
      ctx.lineWidth = Math.max(1, r * 0.03);
      ctx.strokeStyle = 'rgba(140, 156, 178, 0.55)';
      ctx.stroke();
      patch(cx + Math.cos(a2) * r * 0.86, cy + Math.sin(a2) * r * 0.86, r * 0.22, a2);
    }

    var glaze = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.4, r * 0.1, cx, cy, r * 1.15);
    glaze.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    glaze.addColorStop(0.55, 'rgba(255, 255, 255, 0.06)');
    glaze.addColorStop(1, 'rgba(90, 110, 140, 0.16)');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = glaze;
    ctx.fill();
    ctx.restore();
  }

  // 战绩海报：900 × 1200（3:4，笔记首图比例）
  function buildSharePoster() {
    var W = 900, H = 1200;
    var cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext('2d');
    var meta0 = levelMeta(level);
    var passed = score >= meta0.target;
    var rate = shots ? Math.round(goals / shots * 100) : 0;
    var fontStack = ' -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

    var bg = ctx.createLinearGradient(0, 0, W * 0.5, H);
    bg.addColorStop(0, '#e8f7ff');
    bg.addColorStop(0.48, '#f4fdf7');
    bg.addColorStop(1, '#fff8e8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(W - 70, 120, 200, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(126, 211, 155, 0.4)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(50, H - 80, 240, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 208, 120, 0.32)';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#4f7f5f';
    ctx.font = '600 32px' + fontStack;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('决胜一脚 · 3D 射门', 72, 96);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8ba1b6';
    ctx.font = '500 28px' + fontStack;
    ctx.fillText('第 ' + level + ' / ' + LEVELS.length + ' 关', W - 72, 96);

    // 主卡片
    ctx.save();
    ctx.shadowColor = 'rgba(58, 96, 150, 0.16)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
    roundRectPath(ctx, 56, 140, W - 112, 880, 44);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, 56, 140, W - 112, 880, 44);
    ctx.clip();

    var band = ctx.createLinearGradient(56, 0, W - 56, 0);
    band.addColorStop(0, '#4ec98a');
    band.addColorStop(1, '#a8e6b8');
    ctx.fillStyle = band;
    ctx.fillRect(56, 140, W - 112, 132);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 42px' + fontStack;
    ctx.fillText(passed ? '第 ' + level + ' 关 通过' : '第 ' + level + ' 关 差一点', W / 2, 226);
    drawSoccer(ctx, W - 148, 206, 34);

    // 主分数
    ctx.fillStyle = '#16233c';
    ctx.font = '800 150px' + fontStack;
    ctx.fillText(String(score), W / 2, 400);
    ctx.fillStyle = '#7b8daa';
    ctx.font = '600 34px' + fontStack;
    ctx.fillText('目标 ' + meta0.target + ' 分', W / 2, 448);

    // 三格数据
    var stats = [
      { v: goals + '/' + shots, k: '进球 / 射门' },
      { v: String(maxCombo), k: '最长连进' },
      { v: rate + '%', k: '命中率' }
    ];
    for (var i = 0; i < stats.length; i += 1) {
      var x = 96 + i * 236;
      roundRectPath(ctx, x, 496, 208, 132, 24);
      ctx.fillStyle = '#f1f7fd';
      ctx.fill();
      ctx.fillStyle = '#16233c';
      ctx.font = '800 46px' + fontStack;
      ctx.fillText(stats[i].v, x + 104, 568);
      ctx.fillStyle = '#7b8daa';
      ctx.font = '500 26px' + fontStack;
      ctx.fillText(stats[i].k, x + 104, 606);
    }

    // 两行小字
    ctx.fillStyle = '#5c6f8c';
    ctx.font = '500 30px' + fontStack;
    ctx.fillText('最高分 ' + bestScore + ' 分 · 总积分 ' + totalPoints(), W / 2, 700);
    ctx.fillStyle = '#8ba1b6';
    ctx.font = '500 26px' + fontStack;
    ctx.fillText(meta0.tip.length > 22 ? meta0.tip.slice(0, 22) + '…' : meta0.tip, W / 2, 748);

    // 大球装饰
    drawSoccer(ctx, W / 2, 892, 86);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#22314d';
    ctx.font = '700 38px' + fontStack;
    ctx.fillText('点开笔记里的小工具，来比比谁更准', W / 2, 1120);
    ctx.fillStyle = '#8ba1b6';
    ctx.font = '500 28px' + fontStack;
    ctx.fillText('决胜一脚 · 3D 射门 · 按住足球上滑出手', W / 2, 1164);

    return cv;
  }

  function noteTitle() {
    var meta0 = levelMeta(level);
    var head = score >= meta0.target ? '第' + level + '关过关' : '第' + level + '关';
    return head + '轰下' + score + '分，来比比脚法';
  }

  function noteContent() {
    var meta0 = levelMeta(level);
    var rate = shots ? Math.round(goals / shots * 100) : 0;
    return '决胜一脚 · 3D 射门 · 第 ' + level + ' 关（目标 ' + meta0.target + ' 分）\n' +
      '本局 ' + score + ' 分｜进球 ' + goals + '/' + shots + '（' + rate + '%）｜最长连进 ' + maxCombo +
      '｜最高分 ' + bestScore + '\n总积分 ' + totalPoints() + '\n\n' +
      '点开笔记里的小工具就能一起踢，20 关限时挑战，看看你能不能超过我。';
  }

  function shareNote() {
    if (noteSharing) return;
    var miniTool = window.xhs && window.xhs.miniTool;
    if (!miniTool || typeof miniTool.postNote !== 'function') {
      setHint('当前版本还不能发笔记，先用卡片分享给朋友', false);
      shareCard();
      return;
    }
    var cv;
    try {
      cv = buildSharePoster();
    } catch (error) {
      setHint('海报没画出来，稍后再试', false);
      return;
    }
    noteSharing = true;
    if (elNoteShareBtn) {
      elNoteShareBtn.disabled = true;
      elNoteShareBtn.textContent = '正在准备…';
    }
    function done() {
      noteSharing = false;
      if (elNoteShareBtn) {
        elNoteShareBtn.disabled = false;
        elNoteShareBtn.textContent = '分享笔记';
      }
    }
    var dataUrl;
    try {
      dataUrl = cv.toDataURL('image/jpeg', 0.92);
    } catch (error) {
      done();
      setHint('海报没画出来，稍后再试', false);
      return;
    }
    var ready = (typeof miniTool.writeTempFile === 'function')
      ? miniTool.writeTempFile({ data: dataUrl }).then(function (res) {
          return res && res.filePath ? res.filePath : dataUrl;
        }).catch(function () { return dataUrl; })
      : Promise.resolve(dataUrl);

    ready.then(function (url) {
      return miniTool.postNote({
        title: noteTitle(),
        content: noteContent(),
        pageType: 'photo_publish',
        mediaInfo: { image_resources: [{ url: url }] }
      });
    }).then(function () {
      done();
      setHint('笔记发布页已打开 · 发出去让朋友来比分数', false);
    }).catch(function (error) {
      done();
      var msg = error && error.errMsg ? String(error.errMsg) : '';
      if (msg.indexOf('cancel') >= 0) setHint('已取消发笔记', false);
      else setHint('笔记发布页没打开，稍后再试', false);
    });
  }

  // 赞赏：仅 9.53.3+ 展示入口（发布配置里也要开启赞赏）
  function rewardAuthor() {
    getMiniToolForClient(REWARD_MIN_CLIENT_VERSION, ['rewardAuthor']).then(function (miniTool) {
      if (!miniTool) {
        setHint('当前客户端版本暂不支持赞赏', false);
        return null;
      }
      return miniTool.rewardAuthor().then(function () {
        setHint('谢谢你的支持，下一关继续加油', false);
      }).catch(function () {
        setHint('赞赏没打开，稍后再试', false);
      });
    }).catch(function () {});
  }

  function maybeEnableRetention() {
    if (retentionEnabled || !platform.canReward) return;
    retentionEnabled = true;
    getMiniToolForClient(REWARD_MIN_CLIENT_VERSION, ['setCloseRetentionEnabled']).then(function (miniTool) {
      if (!miniTool) return null;
      return miniTool.setCloseRetentionEnabled({ enabled: true }).catch(function () {});
    }).catch(function () {});
  }

  function submitRankScore() {
    if (!rankState.available || rankState.submitting) return;
    var value = totalPoints();
    if (value <= 0 || value === rankState.submitted) return;
    rankState.submitting = true;
    getMiniToolForClient(RANK_MIN_CLIENT_VERSION, ['submitScore']).then(function (miniTool) {
      if (!miniTool) { rankState.submitting = false; return null; }
      return miniTool.submitScore({ board: 1, score: value }).then(function (result) {
        rankState.submitting = false;
        rankState.submitted = value;
        rankState.cacheAt = 0;
        if (result && typeof result.score === 'number' && result.score > rankState.submitted) {
          rankState.submitted = result.score;
        }
      }).catch(function (error) {
        rankState.submitting = false;
        var code = error && error.errCode;
        if (code === 1005 || code === 1006) hideRankEntry();
      });
    }).catch(function () { rankState.submitting = false; });
  }

  function hideRankEntry() {
    rankState.available = false;
    if (elRankBtn) elRankBtn.hidden = true;
    if (elRankEntryBtn) elRankEntryBtn.hidden = true;
  }

  function rankRow(rank, nickname, value, isMe) {
    return '<li class="rank-row' + (isMe ? ' is-me' : '') + '">' +
      '<span class="r-no">' + rank + '</span>' +
      '<span class="r-name">' + nickname + '</span>' +
      '<span class="r-score">' + value + '</span></li>';
  }

  function renderRankMessage(text) {
    if (elRankList) elRankList.innerHTML = '<li class="rank-empty">' + text + '</li>';
    if (elRankMine) elRankMine.textContent = '我的总积分 ' + totalPoints() + '（各关最高分之和）';
  }

  function loadRanks(period, attempt) {
    var tryTimes = attempt || 0;
    if (!rankState.available) { renderRankMessage('这个版本还没开放排行榜'); return; }
    if (elRankMine) elRankMine.textContent = '正在读取…';
    if (elRankList) elRankList.innerHTML = '<li class="rank-empty">加载中…</li>';

    getMiniToolForClient(RANK_MIN_CLIENT_VERSION, ['getRankList', 'getMyRank']).then(function (miniTool) {
      if (!miniTool) { renderRankMessage('当前环境不支持排行榜'); return null; }
      return Promise.all([
        miniTool.getRankList({ board: 1, period: period }).catch(function (error) { return { error: error }; }),
        miniTool.getMyRank({ board: 1, period: period }).catch(function (error) { return { error: error }; })
      ]).then(function (results) {
        var listRes = results[0] || {};
        var mineRes = results[1] || {};
        var error = listRes.error || mineRes.error;
        var code = error && error.errCode;
        if (code === 1005 || code === 1006) {
          hideRankEntry();
          renderRankMessage('这个版本还没开放排行榜');
          return;
        }
        if (code === 2002 && tryTimes < 4) {
          window.setTimeout(function () { loadRanks(period, tryTimes + 1); }, 500 * Math.pow(2, tryTimes));
          return;
        }
        if (error) { renderRankMessage('榜单读取失败，稍后再试'); return; }

        var data = listRes.data || [];
        var html = '';
        for (var i = 0; i < data.length; i += 1) {
          var row = data[i] || {};
          var name = row.nickname ? String(row.nickname) : '匿名球友';
          html += rankRow((i + 1), name, (typeof row.score === 'number' ? row.score : 0), false);
        }
        if (elRankList) elRankList.innerHTML = html || '<li class="rank-empty">还没有人上榜，通关一关来当第一个</li>';
        if (elRankMine) {
          if (mineRes.status === 'EXACT') {
            elRankMine.textContent = '我的排名：第 ' + mineRes.rank + ' 名 · 总积分 ' + mineRes.score;
          } else if (mineRes.status === 'OVER_LIMIT') {
            elRankMine.textContent = '我的排名：500+ · 总积分 ' + totalPoints();
          } else if (mineRes.status === 'NO_SCORE') {
            elRankMine.textContent = '本期还没成绩，通关一关就能上榜';
          } else {
            elRankMine.textContent = '还没上榜 · 我的总积分 ' + totalPoints();
          }
        }
        rankState.cacheAt = Date.now();
      });
    }).catch(function () { renderRankMessage('当前环境不支持排行榜'); });
  }


  var bgm = null;
  var audioReady = false;

  function initAudio() {
    if (audioReady) return;
    audioReady = true;
    try {
      bgm = new Audio('./assets/bgm.mp3');
      bgm.loop = true;
      bgm.volume = 0.35;
    } catch (e) { bgm = null; }
  }

  function playSfx(name, freq) {
    if (muted) return;
    var done = false;
    try {
      var a = new Audio('./assets/' + name + '.wav');
      a.volume = 0.55;
      a.addEventListener('ended', function () { done = true; });
      a.play().catch(function () { /* 自动播放被拦截时静默 */ });
      setTimeout(function () { if (!done) { try { a.pause(); } catch (e2) {} } }, 1200);
      return;
    } catch (e) { /* 回退到振荡器 */ }
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.frequency.value = freq || 520;
      gain.gain.value = 0.12;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (e3) { /* 无音频能力 */ }
  }

  function startBgm() {
    if (!bgm || muted) return;
    bgm.play().catch(function () { /* 用户首次交互后可播 */ });
  }

  function setMuted(next) {
    muted = next;
    if (bgm) {
      if (muted) bgm.pause();
      else bgm.play().catch(function () {});
    }
    if (elSoundBtn) {
      elSoundBtn.classList.toggle('is-muted', muted);
      elSoundBtn.setAttribute('aria-label', muted ? '打开音效' : '关闭音效');
    }
  }

  if (elSoundBtn) {
    elSoundBtn.addEventListener('click', function () {
      setMuted(!muted);
    });
  }

  /* -------------------------- Three 场景 -------------------------- */
  var scene = new THREE.Scene();
  // 天空：把原来的 CSS 渐变画进 canvas 当 scene.background，画布就能不透明
  (function buildSkyBackground() {
    var cv = document.createElement('canvas');
    cv.width = 32; cv.height = 512;
    var g = cv.getContext('2d');
    var lg = g.createLinearGradient(0, 0, 0, 512);
    lg.addColorStop(0, '#cbe4fb');
    lg.addColorStop(0.42, '#e4f2ff');
    lg.addColorStop(1, '#f8fcff');
    g.fillStyle = lg;
    g.fillRect(0, 0, 32, 512);
    var rg = g.createRadialGradient(16, 40, 2, 16, 40, 240);
    rg.addColorStop(0, 'rgba(255,255,255,0.95)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 32, 300);
    var tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    scene.background = tex;
  })();
  var camera = new THREE.PerspectiveCamera(52, wrap.clientWidth / wrap.clientHeight, 0.1, 120);
  // 高分屏上 MSAA 没必要（DPR 本身就在抗锯齿），关掉省一半带宽；DPR 上限压到 1.75
  var dpr0 = window.devicePixelRatio || 1;
  // 不透明画布：省掉和页面背景逐帧混合，安卓上提升最明显
  var renderer = new THREE.WebGLRenderer({
    canvas: canvas, antialias: false, alpha: false,
    powerPreference: 'high-performance', stencil: false, depth: true
  });
  renderer.shadowMap.enabled = false;   // 全场景没有实时阴影需求，省一遍 pass
  renderer.setPixelRatio(Math.min(dpr0, 1.5));
  renderer.setSize(wrap.clientWidth, wrap.clientHeight, false);

  function layoutCamera() {
    var aspect = wrap.clientWidth / wrap.clientHeight;
    camera.aspect = aspect;
    // 窄屏时稍微后退，保证门框完整入画
    var dist = aspect < 0.62 ? 8.3 : (aspect < 0.85 ? 7.8 : 7.3);
    var height = aspect < 0.62 ? 3.05 : 2.95;
    camera.position.set(0, height, dist);
    camera.lookAt(0, 1.5, -3.7);
    camera.updateProjectionMatrix();
  }
  layoutCamera();

  scene.add(new THREE.AmbientLight(0xfff4e2, 0.48));
  var hemi = new THREE.HemisphereLight(0xdcefff, 0x4e9a55, 0.32);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff3d6, 0.62);
  sun.position.set(6, 12, 8);
  scene.add(sun);

  var world = new THREE.Group();
  scene.add(world);

  function mat(color, opts) {
    var o = { color: color, roughness: 0.85, metalness: 0.04 };
    if (opts) for (var k in opts) o[k] = opts[k];
    return new THREE.MeshStandardMaterial(o);
  }

  /* ---- 草皮（细噪点贴图 + 割草条纹） ---- */
  function grassTexture(tone) {
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    var g2 = cv.getContext('2d');
    g2.fillStyle = tone;
    g2.fillRect(0, 0, 256, 256);
    for (var k = 0; k < 2400; k += 1) {
      var gx = Math.random() * 256;
      var gy = Math.random() * 256;
      g2.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(20,62,28,0.07)';
      g2.fillRect(gx, gy, 1 + Math.random() * 1.6, 2 + Math.random() * 5);
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 8);
    return tex;
  }
  var grassA = grassTexture('#41984a');
  var grassB = grassTexture('#4aa453');
  var pitch = new THREE.Mesh(new THREE.PlaneGeometry(30, 34), new THREE.MeshStandardMaterial({ map: grassA, roughness: 0.96 }));
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(0, 0, -6);
  world.add(pitch);

  for (var i = 0; i < 12; i += 1) {
    var stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 2.6),
      new THREE.MeshStandardMaterial({ map: grassB, roughness: 0.96, color: i % 2 ? 0xffffff : 0xe4ece4 })
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.004, 9 - i * 2.6);
    world.add(stripe);
  }

  /* ---- 场地白线 ---- */
  var lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  function addLine(w, d, x, z) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.012, z);
    world.add(m);
  }
  addLine(14.4, 0.1, 0, GOAL_Z);              // 门线
  addLine(0.1, 6.6, -4.6, GOAL_Z + 3.3);      // 禁区左线
  addLine(0.1, 6.6, 4.6, GOAL_Z + 3.3);       // 禁区右线
  addLine(9.3, 0.1, 0, GOAL_Z + 6.6);         // 禁区前沿
  // 边线在竖屏视角里只会斜穿画面，去掉更干净

  var spotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
  var spotMark = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), spotMat);
  spotMark.rotation.x = -Math.PI / 2;
  spotMark.position.set(SPOT.x, 0.014, SPOT.z);
  world.add(spotMark);

  // 罚球弧
  var arc = new THREE.Mesh(new THREE.RingGeometry(2.98, 3.12, 46, 1, -0.86, 1.72), lineMat);
  arc.rotation.x = -Math.PI / 2;
  arc.position.set(SPOT.x, 0.014, SPOT.z);
  world.add(arc);

  /* ---- 看台（紧贴球门后方，三级台阶 + 人群点阵） ---- */
  var STAND_Z = -7.4;
  function seatTexture(base, seat, shade) {
    var cv = document.createElement('canvas');
    cv.width = 192; cv.height = 64;
    var g2 = cv.getContext('2d');
    g2.fillStyle = base;
    g2.fillRect(0, 0, 192, 64);
    // 两排小座椅
    for (var row = 0; row < 2; row += 1) {
      for (var col = 0; col < 12; col += 1) {
        var sx = col * 16 + 3;
        var sy = row * 32 + 6;
        g2.fillStyle = shade;
        g2.fillRect(sx, sy + 12, 10, 3);
        g2.fillStyle = seat;
        g2.beginPath();
        if (g2.roundRect) g2.roundRect(sx, sy, 10, 13, 3);
        else g2.rect(sx, sy, 10, 13);
        g2.fill();
        g2.fillStyle = 'rgba(255,255,255,0.34)';
        g2.fillRect(sx + 1.5, sy + 1.5, 7, 2);
      }
      g2.fillStyle = 'rgba(18,42,80,0.1)';
      g2.fillRect(0, row * 32 + 30, 192, 2);
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 1);
    return tex;
  }
  var seatTexA = seatTexture('#8aa8cb', '#c2d8ee', 'rgba(18,42,80,0.16)');
  var seatTexB = seatTexture('#7f9dc2', '#b6cde8', 'rgba(18,42,80,0.18)');
  var STAND_TIERS = 6;
  for (var t = 0; t < STAND_TIERS; t += 1) {
    var stand = new THREE.Mesh(
      new THREE.BoxGeometry(28, 1.05, 1.5),
      new THREE.MeshStandardMaterial({ map: t % 2 ? seatTexA : seatTexB, roughness: 0.92 })
    );
    stand.position.set(0, 0.9 + t * 1.02, STAND_Z - t * 1.35);
    world.add(stand);
    var rail = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.09, 0.12),
      mat(t === 0 ? 0xff9f1c : (t % 2 ? 0xdae8f8 : 0xc9dcf2), { roughness: 0.7 })
    );
    rail.position.set(0, 1.44 + t * 1.02, STAND_Z + 0.72 - t * 1.35);
    world.add(rail);
  }

  // 球门后方的挡板墙（把球门和看台之间的空隙填满）
  (function buildBarrier() {
    // 远处挡板底墙
    var wall = new THREE.Mesh(new THREE.BoxGeometry(26, 0.95, 0.22), mat(0xe8f1fb, { roughness: 0.92 }));
    wall.position.set(0, 0.48, -6.95);
    world.add(wall);
    var cap = new THREE.Mesh(new THREE.BoxGeometry(26, 0.07, 0.3), mat(0xf7fbff, { roughness: 0.8 }));
    cap.position.set(0, 0.97, -6.95);
    world.add(cap);

    // 广告牌：一排小面板，间隔排布三句口号
    var ads = [
      { text: '决胜一脚', bg: '#2f6fd0' },
      { text: '死角双倍', bg: '#f5a623' },
      { text: '连进加成', bg: '#22a06b' }
    ];
    var textures = ads.map(function (ad) {
      var cv = document.createElement('canvas');
      cv.width = 448; cv.height = 192;
      var g2 = cv.getContext('2d');
      g2.fillStyle = '#ffffff';
      g2.fillRect(0, 0, 448, 192);
      g2.fillStyle = ad.bg;
      g2.fillRect(7, 7, 434, 178);
      g2.fillStyle = '#ffffff';
      g2.font = 'bold 76px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      g2.textAlign = 'center';
      g2.textBaseline = 'middle';
      g2.fillText(ad.text, 224, 100);
      return new THREE.CanvasTexture(cv);
    });
    var idx = 0;
    for (var px = -10.8; px <= 10.8; px += 2.42) {
      var panel = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 0.94),
        new THREE.MeshBasicMaterial({ map: textures[idx % textures.length] })
      );
      panel.position.set(px, 0.5, -6.82);
      world.add(panel);
      idx += 1;
    }
  })();

  /* ---- 远景背景墙（挡住天空接缝） ---- */
  var backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 12), mat(0xbdd6f0, { roughness: 1 }));
  backWall.position.set(0, 5.4, -13.4);
  world.add(backWall);

  /* ---- 观众：点云，坐在各级台阶上 ---- */
  (function buildCrowd() {
    var count = 760;
    var pos = new Float32Array(count * 3);
    var col = new Float32Array(count * 3);
    var palette = [
      [0.99, 0.62, 0.20], [0.98, 0.83, 0.32], [0.35, 0.66, 0.94],
      [0.94, 0.42, 0.42], [0.55, 0.80, 0.55], [0.96, 0.96, 0.98],
      [0.72, 0.60, 0.94], [0.30, 0.45, 0.70]
    ];
    for (var k = 0; k < count; k += 1) {
      var tier = Math.floor(Math.random() * STAND_TIERS);
      pos[k * 3] = (Math.random() - 0.5) * 24;
      pos[k * 3 + 1] = 1.5 + tier * 1.02 + Math.random() * 0.34;
      pos[k * 3 + 2] = -7.15 - tier * 1.35 + (Math.random() - 0.5) * 1.0;
      var c = palette[Math.floor(Math.random() * palette.length)];
      col[k * 3] = c[0]; col[k * 3 + 1] = c[1]; col[k * 3 + 2] = c[2];
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var dotCv = document.createElement('canvas');
    dotCv.width = 64; dotCv.height = 64;
    var dg = dotCv.getContext('2d');
    var dgrad = dg.createRadialGradient(32, 30, 2, 32, 32, 30);
    dgrad.addColorStop(0, 'rgba(255,255,255,1)');
    dgrad.addColorStop(1, 'rgba(255,255,255,0.18)');
    dg.fillStyle = dgrad;
    dg.beginPath();
    dg.arc(32, 32, 30, 0, Math.PI * 2);
    dg.fill();
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.33, vertexColors: true, sizeAttenuation: true,
      map: new THREE.CanvasTexture(dotCv), transparent: true, alphaTest: 0.12, depthWrite: false
    }));
    world.add(pts);
  })();

  /* ---- 灯柱 ---- */
  [-10.4, 10.4].forEach(function (x) {
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7.6, 8), mat(0xcfdcea, { roughness: 0.6 }));
    pole.position.set(x, 3.8, -10.8);
    world.add(pole);
    var head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.28), mat(0xffffff, { roughness: 0.4 }));
    head.position.set(x, 7.5, -10.8);
    world.add(head);
  });

  /* ---- 球门 ---- */
  var goalGroup = new THREE.Group();
  world.add(goalGroup);

  var postMat = mat(0xffffff, { roughness: 0.35, metalness: 0.12 });
  [-POST_X, POST_X].forEach(function (x) {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, BAR_Y, 12), postMat);
    post.position.set(x, BAR_Y / 2, GOAL_Z);
    goalGroup.add(post);
  });
  var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, POST_X * 2 + 0.15, 12), postMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, BAR_Y, GOAL_Z);
  goalGroup.add(bar);

  // 球网：白色方格网贴图（后网 / 顶网 / 左右侧网），比细线更像真网
  var NET_BACK_Z = GOAL_Z - 1.05;
  var NET_H = 2.28;
  (function buildNet() {
    var cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    var g2 = cv.getContext('2d');
    g2.clearRect(0, 0, 64, 64);
    g2.strokeStyle = 'rgba(255,255,255,0.95)';
    g2.lineWidth = 5;
    g2.beginPath();
    g2.moveTo(0, 2.5); g2.lineTo(64, 2.5);
    g2.moveTo(2.5, 0); g2.lineTo(2.5, 64);
    g2.stroke();
    var netTex = new THREE.CanvasTexture(cv);
    netTex.wrapS = THREE.RepeatWrapping;
    netTex.wrapT = THREE.RepeatWrapping;

    function netPanel(w, h, repeatX, repeatY) {
      var t = netTex.clone();
      t.needsUpdate = true;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeatX, repeatY);
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          map: t, transparent: true, opacity: 0.75, depthWrite: false,
          side: THREE.DoubleSide, color: 0xffffff
        })
      );
      goalGroup.add(m);
      return m;
    }
    // 后网
    var back = netPanel(POST_X * 2, NET_H - 0.02, 9, 5);
    back.position.set(0, (NET_H - 0.02) / 2, NET_BACK_Z);
    // 顶网
    var top = netPanel(POST_X * 2, GOAL_Z - NET_BACK_Z, 9, 2);
    top.rotation.x = Math.PI / 2;
    top.position.set(0, NET_H, (GOAL_Z + NET_BACK_Z) / 2);
    // 左右侧网
    [-1, 1].forEach(function (side) {
      var w = GOAL_Z - NET_BACK_Z;
      var sp = netPanel(w, NET_H - 0.02, 2, 5);
      sp.rotation.y = Math.PI / 2;
      sp.position.set(side * POST_X, (NET_H - 0.02) / 2, (GOAL_Z + NET_BACK_Z) / 2);
    });
  })();

  /* ---- 死角提示（半透明金色光斑） ---- */
  [-1, 1].forEach(function (side) {
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    var g2 = cv.getContext('2d');
    var grad = g2.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 214, 90, 0.9)');
    grad.addColorStop(0.55, 'rgba(255, 214, 90, 0.35)');
    grad.addColorStop(1, 'rgba(255, 214, 90, 0)');
    g2.fillStyle = grad;
    g2.fillRect(0, 0, 128, 128);
    var zone = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.78),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.8, depthWrite: false })
    );
    zone.position.set(side * 1.8, 2.0, GOAL_Z + 0.05);
    goalGroup.add(zone);
  });

  /* ---- 足球 ---- */
  function ballTexture() {
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    var g2 = cv.getContext('2d');
    g2.fillStyle = '#ffffff';
    g2.fillRect(0, 0, 256, 256);
    g2.fillStyle = '#1f2937';
    function patch(cx, cy, r, rot) {
      g2.beginPath();
      for (var k = 0; k < 5; k += 1) {
        var a = rot + (k / 5) * Math.PI * 2;
        var px = cx + Math.cos(a) * r;
        var py = cy + Math.sin(a) * r;
        if (k === 0) g2.moveTo(px, py); else g2.lineTo(px, py);
      }
      g2.closePath();
      g2.fill();
    }
    patch(48, 60, 26, 0.2);
    patch(160, 46, 24, 1.1);
    patch(210, 140, 26, 2.2);
    patch(104, 150, 28, 0.6);
    patch(36, 196, 24, 1.8);
    patch(168, 226, 22, 2.6);
    g2.strokeStyle = 'rgba(31,41,55,0.35)';
    g2.lineWidth = 3;
    g2.beginPath();
    g2.moveTo(0, 100); g2.quadraticCurveTo(128, 70, 256, 104);
    g2.moveTo(0, 210); g2.quadraticCurveTo(120, 176, 256, 214);
    g2.stroke();
    return new THREE.CanvasTexture(cv);
  }

  // 足球：按等距柱面投影逐像素判断「离 12 个二十面体顶点是否在 19.6° 内」，
  // 得到 12 块正五边形；比顶点色分区圆得多，也不再被 UV 拉伸。
  function soccerTexture() {
    var W = 1024, H = 512;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g2 = cv.getContext('2d');
    var img = g2.createImageData(W, H);
    var data = img.data;
    var PHI = (1 + Math.sqrt(5)) / 2;
    var raw = [
      [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
      [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
      [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]
    ];
    var dirs = raw.map(function (v) {
      var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
      return [v[0] / l, v[1] / l, v[2] / l];
    });
    var LIMIT = Math.cos(19.6 * Math.PI / 180);
    var y, x, k;
    for (y = 0; y < H; y += 1) {
      var lat = (0.5 - (y + 0.5) / H) * Math.PI;
      var cy = Math.sin(lat);
      var rr = Math.cos(lat);
      for (x = 0; x < W; x += 1) {
        var lon = ((x + 0.5) / W) * Math.PI * 2;
        var dx = rr * Math.cos(lon);
        var dz = rr * Math.sin(lon);
        var best = -1;
        for (k = 0; k < 12; k += 1) {
          var dot = dx * dirs[k][0] + cy * dirs[k][1] + dz * dirs[k][2];
          if (dot > best) best = dot;
        }
        var i4 = (y * W + x) * 4;
        if (best > LIMIT) {
          data[i4] = 26; data[i4 + 1] = 30; data[i4 + 2] = 40;
        } else {
          data[i4] = 251; data[i4 + 1] = 252; data[i4 + 2] = 255;
        }
        data[i4 + 3] = 255;
      }
    }
    g2.putImageData(img, 0, 0);
    var tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  var ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_R, 32, 24),
    new THREE.MeshStandardMaterial({ map: soccerTexture(), roughness: 0.45, metalness: 0.02 })
  );
  world.add(ball);

  // 影子
  var shadowCv = document.createElement('canvas');
  shadowCv.width = 128; shadowCv.height = 128;
  (function () {
    var g2 = shadowCv.getContext('2d');
    var grad = g2.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(28, 46, 30, 0.42)');
    grad.addColorStop(0.6, 'rgba(28, 46, 30, 0.18)');
    grad.addColorStop(1, 'rgba(28, 46, 30, 0)');
    g2.fillStyle = grad;
    g2.fillRect(0, 0, 128, 128);
  })();
  var ballShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.82),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCv),
      color: 0x1d3320, transparent: true, opacity: 0.55, depthWrite: false
    })
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.set(SPOT.x, 0.02, SPOT.z);
  world.add(ballShadow);

  /* ---- 守门员：多关节骨架（髋 / 腰 / 颈 / 肩肘 / 髋膝），关键帧驱动扑救 ---- */
  var HIP_Y = 0.92;

  var keeper = new THREE.Group();       // 根：站位 x、贴地
  var keeperLean = new THREE.Group();   // 髋部转体（侧扑时整个人倒向一边）
  var kTorso = new THREE.Group();       // 腰椎（躯干前倾 / 扭转）
  var kHead = new THREE.Group();        // 颈
  var kArmR, kArmL, kLegR, kLegL;       // 肩 → 肘、髋 → 膝

  // 守门员脚下的软阴影（贴地椭圆，随腾空高度变淡、变小）
  var keeperShadow = (function () {
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    var g2 = cv.getContext('2d');
    var grad = g2.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(20,40,20,0.62)');
    grad.addColorStop(0.55, 'rgba(20,40,20,0.26)');
    grad.addColorStop(1, 'rgba(20,40,20,0)');
    g2.fillStyle = grad;
    g2.fillRect(0, 0, 128, 128);
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.15),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    world.add(m);
    return m;
  })();

  world.add(keeper);
  keeper.add(keeperLean);
  keeperLean.position.y = HIP_Y;
  keeperLean.add(kTorso);
  keeperLean.add(kHead);

  (function buildKeeper() {
    var jersey = mat(0xffd23f, { roughness: 0.78 });
    var jerseyDark = mat(0xe0a024, { roughness: 0.85 });
    var shorts = mat(0x24437c, { roughness: 0.85 });
    var shortsDark = mat(0x1b3160, { roughness: 0.85 });
    var skin = mat(0xf7c9a2, { roughness: 0.72 });
    var glove = mat(0xfbfbfd, { roughness: 0.58 });
    var sock = mat(0xffffff, { roughness: 0.85 });
    var boot = mat(0x2b3a50, { roughness: 0.6 });
    var hairMat = mat(0x2e251f, { roughness: 0.95 });
    var darkMat = mat(0x24262c, { roughness: 0.5 });

    // ---- 髋 / 球裤 ----
    var pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.242, 0.26, 16), shorts);
    pelvis.position.y = -0.02;
    kTorso.add(pelvis);
    [1, -1].forEach(function (side) {
      var cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.117, 0.27, 12), shorts);
      cuff.position.set(side * 0.132, -0.2, 0);
      kTorso.add(cuff);
      var hem = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.035, 12), shortsDark);
      hem.position.set(side * 0.132, -0.335, 0);
      kTorso.add(hem);
    });

    // ---- 躯干：收腰 + 胸 + 肩 ----
    var waist = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.24, 0.32, 16), jersey);
    waist.position.y = 0.28;
    kTorso.add(waist);
    var chest = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.222, 0.34, 16), jersey);
    chest.position.y = 0.6;
    kTorso.add(chest);
    var shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.252, 18, 12), jersey);
    shoulderCap.position.y = 0.755;
    shoulderCap.scale.set(1.06, 0.52, 0.86);
    kTorso.add(shoulderCap);
    // 领口
    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 20), jerseyDark);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.845;
    kTorso.add(collar);

    // ---- 颈 / 头 ----
    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.1, 12), skin);
    neck.position.y = 0.9;
    kTorso.add(neck);

    kHead.position.y = 0.95;
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.176, 20, 16), skin);
    head.position.y = 0.1;
    head.scale.set(0.95, 1.04, 0.95);
    kHead.add(head);
    // 短发：半球帽 + 前刘海
    var hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.179, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.4),
      hairMat
    );
    hair.position.y = 0.1;
    hair.scale.set(0.96, 1.06, 0.96);
    kHead.add(hair);
    var fringe = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.036, 0.06), hairMat);
    fringe.position.set(0.012, 0.196, 0.128);
    fringe.rotation.x = -0.3;
    kHead.add(fringe);

    // ---- 五官 ----
    var eyeWhiteMat = mat(0xffffff, { roughness: 0.3 });
    var mouthMat = mat(0xa8584c, { roughness: 0.85 });
    [1, -1].forEach(function (side) {
      var w = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), eyeWhiteMat);
      w.position.set(side * 0.062, 0.115, 0.132);
      w.scale.set(1.05, 1.18, 0.62);
      kHead.add(w);
      var pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), darkMat);
      pupil.position.set(side * 0.064, 0.112, 0.158);
      pupil.scale.set(1, 1, 0.85);
      kHead.add(pupil);
      var brow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.011, 0.018), hairMat);
      brow.position.set(side * 0.064, 0.158, 0.14);
      brow.rotation.z = side * -0.15;
      kHead.add(brow);
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), skin);
      ear.position.set(side * 0.163, 0.095, 0.0);
      ear.scale.set(0.5, 1, 0.85);
      kHead.add(ear);
    });
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.033, 10, 8), skin);
    nose.position.set(0, 0.075, 0.15);
    nose.scale.set(1, 0.9, 1.1);
    kHead.add(nose);
    var mouth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.013, 0.016), mouthMat);
    mouth.position.set(0, 0.028, 0.148);
    kHead.add(mouth);

    // 胸前号码
    (function jerseyNumber() {
      var cv = document.createElement('canvas');
      cv.width = 128; cv.height = 128;
      var g2 = cv.getContext('2d');
      g2.clearRect(0, 0, 128, 128);
      g2.fillStyle = 'rgba(36,67,124,0.92)';
      g2.font = 'bold 110px "Helvetica Neue", Arial, sans-serif';
      g2.textAlign = 'center';
      g2.textBaseline = 'middle';
      g2.fillText('1', 64, 70);
      var t = new THREE.CanvasTexture(cv);
      var badge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 0.16),
        new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
      );
      badge.position.set(0, 0.63, 0.243);
      kTorso.add(badge);
    })();

    // ---- 手臂：肩轴 → 大臂 → 肘轴 → 小臂 → 袖口 → 手套 ----
    function buildArm(side) {
      var shoulder = new THREE.Group();
      shoulder.position.set(side * 0.262, 0.73, 0.015);
      kTorso.add(shoulder);
      var delt = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), jersey);
      delt.position.y = -0.01;
      delt.scale.set(1, 0.9, 0.95);
      shoulder.add(delt);
      var upper = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.36, 12), jersey);
      upper.position.y = -0.2;
      shoulder.add(upper);
      var elbow = new THREE.Group();
      elbow.position.y = -0.38;
      shoulder.add(elbow);
      var fore = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.064, 0.32, 12), jersey);
      fore.position.y = -0.16;
      elbow.add(fore);
      var cuffBand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 12), jerseyDark);
      cuffBand.position.y = -0.31;
      elbow.add(cuffBand);
      // 手套：手掌 + 四指 + 拇指
      var palm = new THREE.Mesh(new THREE.SphereGeometry(0.097, 14, 12), glove);
      palm.position.y = -0.365;
      palm.scale.set(1.0, 1.2, 0.74);
      elbow.add(palm);
      var fingerPad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.055, 0.115), glove);
      fingerPad.position.set(0, -0.44, 0.005);
      elbow.add(fingerPad);
      var thumb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), glove);
      thumb.position.set(side * 0.078, -0.335, 0.03);
      thumb.scale.set(0.9, 1.25, 0.9);
      elbow.add(thumb);
      return { shoulder: shoulder, elbow: elbow };
    }
    kArmR = buildArm(1);
    kArmL = buildArm(-1);

    // ---- 腿：髋轴 → 大腿 → 膝轴 → 球袜 → 球鞋 ----
    function buildLeg(side) {
      var hip = new THREE.Group();
      hip.position.set(side * 0.118, 0, 0);
      keeperLean.add(hip);
      var thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.086, 0.46, 12), skin);
      thigh.position.y = -0.23;
      hip.add(thigh);
      var knee = new THREE.Group();
      knee.position.y = -0.46;
      hip.add(knee);
      var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.072, 0.38, 12), sock);
      shin.position.y = -0.19;
      knee.add(shin);
      var sockTop = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.05, 12), jerseyDark);
      sockTop.position.y = -0.02;
      knee.add(sockTop);
      // 球鞋：鞋面 + 鞋底 + 鞋头
      var shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.085, 0.24), boot);
      shoeUpper.position.set(0, -0.4, 0.03);
      knee.add(shoeUpper);
      var shoeToe = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.06, 0.1), boot);
      shoeToe.position.set(0, -0.412, 0.17);
      knee.add(shoeToe);
      var sole = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.035, 0.36), mat(0xf2f4f6, { roughness: 0.6 }));
      sole.position.set(0, -0.445, 0.07);
      knee.add(sole);
      return { hip: hip, knee: knee };
    }
    kLegR = buildLeg(1);
    kLegL = buildLeg(-1);

    keeper.position.set(0, 0, GOAL_Z + 0.5);
    keeper.visible = true;    // 先显示内置守门员，外部模型到了再替换（不阻塞首屏）
  })();

  /* ---- 外部守门员模型（Polyfork · Goalkeeper · CC BY 4.0）----
     加载成功就隐藏内置模型、由骨骼驱动；加载失败自动退回内置模型。 */
  var glbKeeper = { root: null, bones: {}, ready: false, hipY: 0.95 };
  function loadGlbKeeper() {
    if (!THREE.GLTFLoader) { keeper.visible = true; return; }
    function b64ToBuffer(b64) {
      var bin = atob(String(b64).replace(/\s+/g, ''));
      var len = bin.length;
      var buf = new Uint8Array(len);
      for (var i = 0; i < len; i += 1) buf[i] = bin.charCodeAt(i);
      return buf.buffer;
    }
    // 代码包不允许 .glb，模型以 base64 内嵌在 assets/keeper-model.js
    var onError = function (err) {
      if (window.console && console.warn) console.warn('keeper model failed, fallback to builtin', err && err.message ? err.message : err);
      glbKeeper.ready = false; keeper.visible = true;
    };
    if (!window.KEEPER_GLB_B64) { onError(); return; }
    var buf;
    try { buf = b64ToBuffer(window.KEEPER_GLB_B64); } catch (e) { onError(); return; }
    new THREE.GLTFLoader().parse(buf, '', function (gltf) {
      var inner = gltf.scene;
      inner.traverse(function (o) {
        if (o.isBone) glbKeeper.bones[o.name] = o;
        if (o.isMesh) {
          o.frustumCulled = false;
          o.castShadow = false;
          // 换成更轻的材质：顶点色 + 蒙皮在低端机上更稳
          o.material = new THREE.MeshLambertMaterial({
            vertexColors: true,
            skinning: true,          // r128 必须手动打开，否则模型停在绑定姿势
            color: o.material && o.material.color ? o.material.color.clone() : 0xffffff
          });
        }
      });
      if (!glbKeeper.bones.Hips) return;
      // 求出模型自身的髋高，转体绕髋部而不是绕脚底，才不会整个人埋进草皮
      inner.updateMatrixWorld(true);
      var hp = new THREE.Vector3();
      glbKeeper.bones.Hips.getWorldPosition(hp);
      var scale = 1.06;
      glbKeeper.hipY = hp.y * scale;
      var pivot = new THREE.Group();          // 髋部轴心：位置 + 整体侧倒
      inner.position.y = -glbKeeper.hipY;
      inner.scale.setScalar(scale);
      pivot.add(inner);
      pivot.position.set(0, glbKeeper.hipY, GOAL_Z + 0.5);
      world.add(pivot);
      glbKeeper.root = pivot;
      glbKeeper.ready = true;
      keeper.visible = false;      // 内置模型只做兜底
    }, onError);
  }

  // 外部模型 1.08MB base64，绝不能挡首屏：游戏先跑起来，空闲时再下载+换成 GLB 骨骼
  var keeperModelRequested = false;
  function requestKeeperModel() {
    if (keeperModelRequested || window.KEEPER_GLB_B64) return;
    keeperModelRequested = true;
    var sc = document.createElement('script');
    sc.src = './assets/keeper-model.js';
    sc.async = true;
    sc.onload = function () { try { loadGlbKeeper(); } catch (e) {} };
    sc.onerror = function () { keeper.visible = true; };
    document.body.appendChild(sc);
  }

  var HALF_PI = Math.PI / 2;

  // 把同一套关键帧映射到 Mixamo 骨骼上（模型是 T-pose 绑定，骨骼局部坐标与世界轴一致）
  function poseGlbKeeper(dir, kf, t, ready) {
    if (!glbKeeper.ready) return;
    var B = glbKeeper.bones;
    var root = glbKeeper.root;
    root.position.set(keeperX, glbKeeper.hipY + kf.hipsY, GOAL_Z + 0.5);
    root.rotation.z = -dir * kf.roll;
    root.rotation.y = Math.sin(t * 1.7) * 0.05 * ready;

    var sway = Math.sin(t * 2.2) * 0.055 * ready;
    // 手臂：A 为「相对下垂方向、朝 +X 的角度」，左右臂各自换算
    var aLead = kf.lead + sway;
    var aTrail = kf.trail + sway;
    var aL = dir >= 0 ? aLead : -aTrail;
    var aR = dir >= 0 ? aTrail : -aLead;
    if (B.LeftArm) B.LeftArm.rotation.z = -HALF_PI + aL;
    if (B.RightArm) B.RightArm.rotation.z = HALF_PI + aR;
    var eL = dir >= 0 ? kf.eLead : kf.eTrail;
    var eR = dir >= 0 ? kf.eTrail : kf.eLead;
    if (B.LeftForeArm) B.LeftForeArm.rotation.z = eL;
    if (B.RightForeArm) B.RightForeArm.rotation.z = -eR;
    if (B.LeftArm) B.LeftArm.rotation.x = -0.1 - (dir >= 0 ? 0 : kf.fwd) * 0.6;
    if (B.RightArm) B.RightArm.rotation.x = -0.1 - (dir >= 0 ? kf.fwd : 0) * 0.6;

    // 躯干：前倾 / 侧弯 / 扭转分摊到三节脊椎
    if (B.Spine) {
      B.Spine.rotation.x = kf.bend * 0.4;
      B.Spine.rotation.z = dir * kf.side * 0.45;
      B.Spine.rotation.y = dir * kf.twist * 0.35;
    }
    if (B.Spine1) {
      B.Spine1.rotation.x = kf.bend * 0.35;
      B.Spine1.rotation.z = dir * kf.side * 0.4;
      B.Spine1.rotation.y = dir * kf.twist * 0.35;
    }
    if (B.Spine2) {
      B.Spine2.rotation.x = kf.bend * 0.3;
      B.Spine2.rotation.z = dir * kf.side * 0.25;
      B.Spine2.rotation.y = dir * kf.twist * 0.3;
    }
    // 头：扑救时盯球
    var lookX = Math.max(-0.6, Math.min(0.6, (ball.position.x - keeperX) * 0.25));
    if (B.Neck) { B.Neck.rotation.x = kf.head * 0.5; B.Neck.rotation.y = lookX * 0.5; }
    if (B.Head) { B.Head.rotation.x = kf.head * 0.5; B.Head.rotation.y = lookX * 0.5; }

    // 腿：髋 / 膝
    if (B.LeftUpLeg) B.LeftUpLeg.rotation.x = kf.hL;
    if (B.LeftLeg) B.LeftLeg.rotation.x = kf.kL;
    if (B.RightUpLeg) B.RightUpLeg.rotation.x = kf.hR;
    if (B.RightLeg) B.RightLeg.rotation.x = kf.kR;
    if (B.LeftUpLeg) B.LeftUpLeg.rotation.z = dir * 0.05 * (1 - ready);
    if (B.RightUpLeg) B.RightUpLeg.rotation.z = dir * 0.05 * (1 - ready);
  }

  /* ---- 扑救关键帧：p 从 0（站位）到 1（侧倒触地），再倒着播就是起身 ---- */
  var DIVE_KEYS = [
    //          髋高     转体   腰前倾  腰侧弯  扭转   主动手角 副手角 主动肘 副肘  副手前摆  右髋   右膝   左髋   左膝   头
    { p: 0.00, hipsY: -0.05, roll: 0.00, bend: 0.15, side: 0.00,  twist: 0.00, lead: 0.95, trail: -0.95, eLead: 0.62, eTrail: 0.62, fwd: 0.00, hR: -0.06, kR: 0.30, hL: -0.06, kL: 0.30, head: 0.00 },
    { p: 0.14, hipsY: -0.21, roll: 0.04, bend: 0.36, side: 0.02,  twist: 0.05, lead: 0.72, trail: -0.55, eLead: 0.95, eTrail: 1.05, fwd: 0.12, hR: -0.40, kR: 1.05, hL: -0.40, kL: 1.05, head: -0.08 },
    { p: 0.33, hipsY: 0.32,  roll: 0.70, bend: 0.02, side: -0.24, twist: 0.16, lead: 1.72, trail: 1.28, eLead: 0.12, eTrail: 0.46, fwd: 0.42, hR: 0.80,  kR: 0.78, hL: -0.55, kL: 0.55, head: 0.18 },
    { p: 0.52, hipsY: 0.36,  roll: 1.05, bend: 0.00, side: -0.34, twist: 0.20, lead: 1.96, trail: 1.52, eLead: 0.06, eTrail: 0.38, fwd: 0.55, hR: 0.45,  kR: 0.52, hL: -0.68, kL: 0.35, head: 0.24 },
    { p: 0.72, hipsY: 0.02,  roll: 1.30, bend: 0.04, side: -0.22, twist: 0.14, lead: 1.88, trail: 1.44, eLead: 0.14, eTrail: 0.45, fwd: 0.48, hR: 0.10,  kR: 0.28, hL: -0.25, kL: 0.70, head: 0.18 },
    { p: 0.88, hipsY: -0.36, roll: 1.45, bend: 0.08, side: -0.03, twist: 0.10, lead: 1.56, trail: 1.22, eLead: 0.38, eTrail: 0.62, fwd: 0.32, hR: 0.05,  kR: 0.70, hL: -0.10, kL: 0.95, head: 0.12 },
    { p: 1.00, hipsY: -0.56, roll: 1.52, bend: 0.12, side: 0.05,  twist: 0.06, lead: 1.16, trail: 0.92, eLead: 0.62, eTrail: 0.82, fwd: 0.18, hR: 0.02,  kR: 0.85, hL: -0.05, kL: 1.05, head: 0.08 }
  ];

  function smoothstep(u) { return u * u * (3 - 2 * u); }

  function sampleDive(p) {
    var last = DIVE_KEYS.length - 1;
    if (p <= 0) return cloneKey(DIVE_KEYS[0]);
    if (p >= 1) return cloneKey(DIVE_KEYS[last]);
    for (var i = 0; i < last; i += 1) {
      var a = DIVE_KEYS[i];
      var b = DIVE_KEYS[i + 1];
      if (p <= b.p) {
        var u = smoothstep((p - a.p) / (b.p - a.p));
        var out = {};
        for (var key in a) {
          if (!Object.prototype.hasOwnProperty.call(a, key) || key === 'p') continue;
          out[key] = a[key] + (b[key] - a[key]) * u;
        }
        return out;
      }
    }
    return cloneKey(DIVE_KEYS[last]);
  }

  function cloneKey(k) {
    var o = {};
    for (var key in k) {
      if (Object.prototype.hasOwnProperty.call(k, key) && key !== 'p') o[key] = k[key];
    }
    return o;
  }

  var keeperAnim = { shotT: 0, p: 0, hold: 0, dir: 0, dust: false, aimX: 0, aimY: 1.1, hi: 0, live: false };
  var keeperFreeze = false;   // 调试用：把扑救进度钉在某个值上逐帧查看

  function updateKeeper(dt, now) {
    var lvMeta = levelMeta(level);
    var t = now / 1000;

    if (keeperFreeze) {
      keeperX = lvMeta.keeperAmp * Math.sin(t * lvMeta.keeperSpeed);
    } else if (flying) {
      keeperAnim.shotT += dt;
      var u = Math.min(1, keeperAnim.shotT / 0.9);
      keeperAnim.p = 1 - Math.pow(1 - u, 2.1);   // 起跳快、滞空慢，看起来有重量
      keeperAnim.hold = 0.18;
      if (dive !== 0) keeperAnim.dir = dive;
      // 先愣 0.1 秒再爆发式蹬地横移，比匀速平移像人
      var react = Math.max(0, Math.min(1, (keeperAnim.shotT - 0.07) / 0.15));
      var toward = keeperAnim.aimX - keeperX;
      var spd = lvMeta.dive * react * (keeperAnim.live ? 0.92 : 0.7);
      if (Math.abs(toward) > 0.015) {
        var stepX = Math.min(Math.abs(toward), spd * dt);
        keeperX += (toward > 0 ? 1 : -1) * stepX;
      }
      // 落地后顺势滑一小段
      if (keeperAnim.p > 0.86) keeperX += dive * dt * 0.9;
    } else {
      keeperAnim.shotT = 0;
      keeperX = lvMeta.keeperAmp * Math.sin(t * lvMeta.keeperSpeed);
      if (keeperAnim.hold > 0) keeperAnim.hold -= dt;
      else keeperAnim.p = Math.max(0, keeperAnim.p - dt / 0.42);
    }
    keeperX = Math.max(-2.05, Math.min(2.05, keeperX));
    keeper.position.x = keeperX;

    var p = keeperAnim.p;
    var kf = sampleDive(p);

    // 按来球高度微调：高球手臂抬更高、跳得更高；低球更贴地
    if (p > 0.02) {
      var hi = keeperAnim.hi;
      var lift = Math.min(1, p * 3);
      kf.lead += hi * 0.7 * lift;
      kf.trail += hi * 0.6 * lift;
      kf.roll -= hi * 0.18 * lift;
      kf.hipsY += hi * 0.32 * lift;
      kf.head += hi * 0.08 * lift;
      var lo = Math.max(0, 1 - hi * 1.6);
      kf.hipsY -= lo * 0.1 * lift;
      kf.lead -= lo * 0.16 * lift;
      kf.trail -= lo * 0.12 * lift;
    }

    // 落地扬尘：每次扑救只放一次
    if (p > 0.9 && !keeperAnim.dust) {
      keeperAnim.dust = true;
      spawnDust(keeperX, keeper.position.z);
    }
    if (p < 0.2) keeperAnim.dust = false;
    // 直塞中路时给一个朝向球的小幅侧倾，不至于站着不动
    var dir = keeperAnim.dir !== 0 ? keeperAnim.dir : (ball.position.x >= 0 ? 0.45 : -0.45);
    var ready = Math.max(0, 1 - p * 3.2);   // 站位权重：只有接近 p=0 时才加碎步/呼吸

    // 髋部转体 + 上升/下沉
    keeperLean.rotation.z = -dir * kf.roll;
    keeperLean.position.y = HIP_Y + kf.hipsY + Math.abs(Math.sin(t * 2.4)) * 0.016 * ready;
    keeperLean.rotation.y = Math.sin(t * lvMeta.keeperSpeed * 0.9) * 0.12 * ready;

    // 躯干
    kTorso.rotation.x = kf.bend;
    kTorso.rotation.y = dir * kf.twist;
    kTorso.rotation.z = dir * kf.side + Math.sin(t * lvMeta.keeperSpeed) * 0.06 * ready;

    // 手臂：关键帧写的是「相对身体下垂方向的世界角」，加回 roll 抵消转身，
    // 于是主动手永远伸向扑救方向；向左扑整体镜像，副手也不会甩到反侧穿模。
    var sway = Math.sin(t * 2.2) * 0.055 * ready;
    var leadZ = kf.lead + kf.roll;
    var trailZ = kf.trail + kf.roll;
    var fwd = kf.fwd;
    if (dir >= 0) {
      kArmR.shoulder.rotation.z = leadZ + sway;
      kArmL.shoulder.rotation.z = trailZ + sway;
      kArmR.elbow.rotation.z = -kf.eLead;     // 右臂肘向内弯
      kArmL.elbow.rotation.z = kf.eTrail;     // 左臂肘向反侧弯，站位时两臂对称
      kArmR.shoulder.rotation.x = -0.12;
      kArmL.shoulder.rotation.x = -0.12 - fwd;
    } else {
      kArmL.shoulder.rotation.z = -(leadZ + sway);
      kArmR.shoulder.rotation.z = -(trailZ + sway);
      kArmL.elbow.rotation.z = kf.eLead;
      kArmR.elbow.rotation.z = -kf.eTrail;
      kArmL.shoulder.rotation.x = -0.12;
      kArmR.shoulder.rotation.x = -0.12 - fwd;
    }

    // 腿：起跳收腿、滞空后伸、落地屈膝吸收
    kLegR.hip.rotation.x = kf.hR;
    kLegR.knee.rotation.x = kf.kR;
    kLegL.hip.rotation.x = kf.hL;
    kLegL.knee.rotation.x = kf.kL;
    kLegR.hip.rotation.z = -dir * 0.06 * p;
    kLegL.hip.rotation.z = -dir * 0.06 * p;

    poseGlbKeeper(dir, kf, t, ready);

    // 影子跟着走：腾空越高越淡越小
    var air = Math.max(0, kf.hipsY);
    keeperShadow.position.set(keeperX + dir * 0.25 * p, 0.03, keeper.position.z + 0.05);
    keeperShadow.scale.setScalar(Math.max(0.55, 1 - air * 0.55));
    keeperShadow.material.opacity = Math.max(0.18, 0.85 - air * 0.7);

    // 站定时的小碎步
    if (ready > 0.35) {
      var step = Math.sin(t * 6.0);
      kLegR.knee.position.y = -0.46 + Math.max(0, step) * 0.02;
      kLegL.knee.position.y = -0.46 + Math.max(0, -step) * 0.02;
    } else {
      kLegR.knee.position.y = -0.46;
      kLegL.knee.position.y = -0.46;
    }

    // 头：盯球 + 滞空时仰头
    var look = Math.max(-0.55, Math.min(0.55, (ball.position.x - keeperX) * 0.2)) * ready;
    kHead.rotation.y = look;
    kHead.rotation.x = -kf.head;
    kHead.rotation.z = dir * kf.roll * 0.35;
  }

  /* ---- 轨迹预览点 ---- */
  var dots = [];
  for (var d = 0; d < 18; d += 1) {
    var dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
    );
    dot.visible = false;
    world.add(dot);
    dots.push(dot);
  }

  /* ---- 纸屑 ---- */
  var confetti = [];
  var confettiGeo = new THREE.PlaneGeometry(0.09, 0.05);
  var confettiColors = [0xff8c1a, 0xffd166, 0x4cc9f0, 0xff5d8f, 0x90e0a0, 0xffffff];

  function burst(x, y) {
    for (var i = 0; i < 46; i += 1) {
      var m = new THREE.Mesh(confettiGeo, new THREE.MeshBasicMaterial({
        color: confettiColors[i % confettiColors.length], side: THREE.DoubleSide
      }));
      m.position.set(x, y, GOAL_Z + 0.1);
      m.userData.vx = (Math.random() - 0.5) * 4.2;
      m.userData.vy = Math.random() * 3.4 + 0.6;
      m.userData.vz = Math.random() * 1.6;
      m.userData.spin = (Math.random() - 0.5) * 10;
      m.userData.life = 1.4 + Math.random() * 0.6;
      world.add(m);
      confetti.push(m);
    }
  }

  // 落地扬尘：从守门员落点向外扩散、逐渐透明
  function spawnDust(x, z) {
    for (var i = 0; i < 9; i += 1) {
      var m = new THREE.Mesh(
        confettiGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })
      );
      m.position.set(x + (Math.random() - 0.5) * 0.7, 0.08 + Math.random() * 0.12, z + (Math.random() - 0.5) * 0.5);
      m.userData.vx = (Math.random() - 0.5) * 2.2;
      m.userData.vy = 0.5 + Math.random() * 0.9;
      m.userData.vz = (Math.random() - 0.5) * 0.7;
      m.userData.spin = (Math.random() - 0.5) * 4;
      m.userData.life = 0.5;
      m.userData.fade = 0.5;
      m.userData.scale = 0.6;
      world.add(m);
      confetti.push(m);
    }
  }

  /* -------------------------- 浮动得分 -------------------------- */
  function floatScore(text, gold) {
    if (!elPopLayer) return;
    var el = document.createElement('div');
    el.className = 'pop' + (gold ? ' is-gold' : '');
    el.textContent = text;
    el.style.left = '50%';
    el.style.top = '42%';
    elPopLayer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 820);
  }


  /* -------------------------- HUD -------------------------- */
  function bumpScore() {
    if (!elScorePanel) return;
    elScorePanel.classList.remove('is-bump');
    void elScorePanel.offsetWidth;
    elScorePanel.classList.add('is-bump');
  }

  var hudCache = { score: -1, best: -1, timer: -1, level: -1, goal: '', combo: -1 };
  function setTxt(el, val, key) {
    if (!el) return;
    if (hudCache[key] === val) return;
    hudCache[key] = val;
    el.textContent = val;
  }

  function updateHud() {
    if (elScore) setTxt(elScore, String(score), 'score');
    if (elHigh) setTxt(elHigh, String(bestScore), 'best');
    if (elTimer) setTxt(elTimer, String(Math.max(0, Math.ceil(GAME_SECONDS - elapsed))), 'timer');
    if (elLevelChip) setTxt(elLevelChip, '第 ' + level + ' 关', 'level');
    if (elGoalChip) {
      var left = Math.max(0, TARGET_SCORE - score);
      setTxt(elGoalChip, left > 0 ? '目标 ' + TARGET_SCORE + ' 分 · 还差 ' + left
                                  : '目标 ' + TARGET_SCORE + ' 分 · 已达标', 'goal');
    }
    if (elComboChip) {
      if (combo >= 2) {
        elComboChip.hidden = false;
        if (hudCache.combo !== combo) {
          hudCache.combo = combo;
          elComboChip.textContent = '连进 ' + combo + (combo >= 3 ? ' · 每球 +50' : ' · 再进 1 球加成');
          elComboChip.classList.toggle('is-hot', combo >= 3);
        }
      } else if (hudCache.combo !== 0) {
        hudCache.combo = 0;
        elComboChip.hidden = true;
      }
    }
  }

  function setHint(text, hot) {
    if (!elHint) return;
    elHint.textContent = text;
    elHint.classList.toggle('is-hot', !!hot);
  }


  /* -------------------------- 回合 / 关卡流程 -------------------------- */
  function clearConfetti() {
    for (var i = confetti.length - 1; i >= 0; i -= 1) world.remove(confetti[i]);
    confetti.length = 0;
  }

  function resetBall() {
    flying = false;
    ballFree = false;
    keeperAnim.shotT = 0;
    keeperAnim.dust = false;
    dive = 0;
    ball.position.set(SPOT.x, SPOT.y, SPOT.z);
    ball.rotation.set(0, 0, 0);
    ballVel.set(0, 0, 0);
    ballShadow.position.set(SPOT.x, 0.02, SPOT.z);
    ballShadow.material.opacity = 0.55;
  }

  function resetRoundState() {
    score = 0; shots = 0; goals = 0; combo = 0; maxCombo = 0;
    elapsed = 0; running = false; ended = false; flying = false;
    dive = 0; keeperX = 0;
    clockWasRunning = false;
    clearConfetti();
    hideTrajectory();
    resetBall();
    updateHud();
  }

  function idleMessage() {
    return levelMeta(level).tip;
  }

  function startLevel(id) {
    if (!isLevelUnlocked(id)) {
      setHint('先通过第 ' + unlockedLevel() + ' 关才能解锁这一关', false);
      return;
    }
    level = id;
    var meta0 = levelMeta(id);
    GAME_SECONDS = meta0.time;
    TARGET_SCORE = meta0.target;
    SPOT.z = meta0.spotZ;
    resetRoundState();
    lastPanelMode = 'none';
    closePanels();
    clockStart = null;
    startBgm();
    rounds += 1;
    refreshStatsLine();
    setHint(meta0.tip, false);
    if (elLevelChip) elLevelChip.textContent = '第 ' + id + ' 关';
    updateHud();
  }

  function restart() {
    startLevel(level);
    setHint('重来 · 第 ' + level + ' 关 · ' + GAME_SECONDS + ' 秒冲 ' + TARGET_SCORE + ' 分', false);
  }

  // 浮层打开时暂停计时，关闭后按剩余时间继续
  function pauseClock() {
    if (!running) return;
    clockWasRunning = true;
    running = false;
  }

  function resumeClock() {
    if (!clockWasRunning || ended) return;
    clockWasRunning = false;
    running = true;
    clockStart = null;
  }

  function finishRound() {
    ended = true;
    running = false;
    clockWasRunning = false;
    var meta0 = levelMeta(level);
    var passed = score >= meta0.target;
    var previousBest = progress.best[level] || 0;
    if (score > previousBest) progress.best[level] = score;
    if (passed && level > progress.cleared) progress.cleared = Math.min(LEVELS.length, level);
    saveProgress();
    if (score > bestScore) {
      bestScore = score;
      saveHighScore(bestScore);
    }
    submitRankScore();
    shortFeedback(passed ? 'medium' : 'light');
    openResult(passed);
  }

  /* -------------------------- 关卡面板 / 结算 -------------------------- */
  function renderLevelGrid() {
    if (!elLevelGrid) return;
    var html = '';
    for (var i = 0; i < LEVELS.length; i += 1) {
      var lv = LEVELS[i];
      var locked = !isLevelUnlocked(lv.id);
      var cleared = progress.best[lv.id] !== undefined;
      var isNext = !locked && lv.id === unlockedLevel() && !cleared;
      var cls = 'level-cell';
      if (locked) cls += ' is-locked';
      if (cleared) cls += ' is-cleared';
      if (isNext) cls += ' is-next';
      var sub = locked ? '锁' : (cleared ? '★' + progress.best[lv.id] : lv.target + '分');
      html += '<button class="' + cls + '" type="button" data-level="' + lv.id + '">' +
        '<span class="lv-no">' + lv.id + '</span>' +
        '<span class="lv-sub">' + sub + '</span></button>';
    }
    elLevelGrid.innerHTML = html;
  }

  function followCopy(mode) {
    var cleared = Math.min(progress.cleared, LEVELS.length);
    var allClear = cleared >= LEVELS.length;
    if (elFollowTitle) {
      elFollowTitle.textContent = allClear ? '20 关全通 · 等我做新关卡' : '关注作者 · 新关卡先给你';
    }
    if (!elFollowText) return;
    if (allClear) {
      elFollowText.textContent = '你在球场踢了 ' + totalPoints() + ' 分。新关卡和隐藏玩法还在做，关注后上线第一时间收到。';
    } else if (mode === 'pass') {
      elFollowText.textContent = '还剩 ' + (LEVELS.length - cleared) + ' 关，越往后守门员越难缠。关注作者，新关卡先看到。';
    } else if (mode === 'fail') {
      elFollowText.textContent = '还差 ' + Math.max(0, levelMeta(level).target - score) + ' 分，再来一次就过了。关注作者，更新不迷路。';
    } else {
      elFollowText.textContent = '目前打到第 ' + cleared + ' 关。关注作者，新关卡上线第一时间看到。';
    }
  }

  function showPanel() {
    overlayOpen = true;
    pauseClock();
    pointer = null;
    hideTrajectory();
    if (elDiffOverlay) elDiffOverlay.classList.remove('is-hidden');
  }

  function openLevels(resultText) {
    lastPanelMode = 'levels';
    if (elDiffHead) elDiffHead.textContent = '决胜一脚 · 20 关挑战';
    if (elDiffSub) elDiffSub.textContent = '挑一关开始，限时内射进目标分就算通关';
    refreshStatsLine();
    if (elDiffResult) {
      elDiffResult.textContent = resultText || '';
      elDiffResult.classList.toggle('is-hidden', !resultText);
    }
    if (elLevelGrid) elLevelGrid.hidden = false;
    if (elResultActions) elResultActions.hidden = true;
    if (elMapActions) elMapActions.hidden = false;
    if (elFollowCard) elFollowCard.classList.remove('is-hidden');
    renderLevelGrid();
    followCopy('levels');
    showPanel();
  }

  function openResult(passed) {
    lastPanelMode = 'result';
    lastResultPassed = passed;
    var meta0 = levelMeta(level);
    var nextId = level + 1;
    if (elDiffHead) {
      elDiffHead.textContent = passed
        ? (level >= LEVELS.length ? '全部通关！' : '第 ' + level + ' 关通过')
        : '第 ' + level + ' 关 · 差 ' + Math.max(0, meta0.target - score) + ' 分';
    }
    if (elDiffSub) {
      elDiffSub.textContent = passed
        ? (level >= LEVELS.length ? '20 关全清，禁区之王就是你' : '下一关：' + levelMeta(nextId).tip)
        : '目标 ' + meta0.target + ' 分，再试一次就能追上';
    }
    refreshStatsLine();
    if (elDiffResult) {
      var rate = shots ? Math.round(goals / shots * 100) : 0;
      elDiffResult.textContent = '本局 ' + score + '/' + meta0.target + ' 分 · 进球 ' + goals + '/' + shots +
        '（' + rate + '%）· 最长连进 ' + maxCombo + ' · 最高分 ' + bestScore;
      elDiffResult.classList.remove('is-hidden');
    }
    if (elLevelGrid) elLevelGrid.hidden = true;
    if (elResultActions) elResultActions.hidden = false;
    if (elMapActions) elMapActions.hidden = true;
    if (elNextLevelBtn) {
      var hasNext = passed && nextId <= LEVELS.length && isLevelUnlocked(nextId);
      elNextLevelBtn.hidden = !hasNext;
      if (hasNext) elNextLevelBtn.textContent = '下一关';
    }
    if (elRetryLevelBtn) elRetryLevelBtn.textContent = '再来一次';
    followCopy(passed ? 'pass' : 'fail');
    showPanel();
  }

  function closePanels() {
    overlayOpen = false;
    if (elDiffOverlay) elDiffOverlay.classList.add('is-hidden');
    if (elRankOverlay) elRankOverlay.classList.add('is-hidden');
  }

  function closeAndResume() {
    lastPanelMode = 'none';
    closePanels();
    resumeClock();
  }

  function reopenOverlay() {
    if (elRankOverlay) elRankOverlay.classList.add('is-hidden');
    if (lastPanelMode === 'result') openResult(lastResultPassed);
    else if (lastPanelMode === 'levels') openLevels('');
    else closeAndResume();
  }

  function openRank() {
    if (elDiffOverlay) elDiffOverlay.classList.add('is-hidden');
    overlayOpen = true;
    pauseClock();
    pointer = null;
    hideTrajectory();
    if (elRankOverlay) elRankOverlay.classList.remove('is-hidden');
    if (rankState.cacheAt && Date.now() - rankState.cacheAt < 45000) return;
    rankState.period = 'all';
    var tabs = elRankOverlay ? elRankOverlay.querySelectorAll('.rank-tab') : [];
    for (var i = 0; i < tabs.length; i += 1) {
      tabs[i].classList.toggle('is-active', tabs[i].getAttribute('data-period') === 'all');
    }
    loadRanks('all', 0);
  }

  // 入口续玩：接着当前进度的下一关，全通则停在最后一关
  function resumeLevelId() {
    return Math.min(LEVELS.length, Math.max(1, progress.cleared + 1));
  }

  function shoot(dx, dy) {
    if (overlayOpen || ended || flying) return;
    if (elapsed >= GAME_SECONDS) return;
    if (!running) { running = true; clockStart = null; }
    shots += 1;
    ballVel.set(dx * 9.6, 2.9 + Math.min(dy, 0.85) * 5.4, -12.4);
    flying = true;
    keeperAnim.shotT = 0;

    // 预判球到门线的落点，守门员朝这个点扑（不是只朝球的方向扑）
    var tg = (GOAL_Z + BALL_R - ball.position.z) / ballVel.z;
    var predX = ball.position.x + ballVel.x * tg;
    var predY = ball.position.y + ballVel.y * tg - 0.5 * 9.8 * tg * tg;
    var onTarget = Math.abs(predX) < POST_X + 0.25 && predY > 0.15 && predY < BAR_Y + 0.2;
    var err = (Math.random() - 0.5) * 1.6;           // 读球误差，别像开了挂
    if (onTarget) {
      keeperAnim.aimX = Math.max(-2.02, Math.min(2.02, predX + err));
      keeperAnim.aimY = Math.max(0.35, Math.min(2.3, predY));
    } else {
      // 明显打飞/打偏的球，只做象征性小步，不做整套鱼跃
      keeperAnim.aimX = Math.max(-2.02, Math.min(2.02, predX * 0.3));
      keeperAnim.aimY = Math.max(0.35, Math.min(2.3, predY));
    }
    keeperAnim.live = onTarget;
    keeperAnim.hi = Math.max(0, Math.min(1, (keeperAnim.aimY - 0.8) / 1.15));
    dive = keeperAnim.aimX > keeperX + 0.12 ? 1 : (keeperAnim.aimX < keeperX - 0.12 ? -1 : 0);
    playSfx('hit', 700);
    shortFeedback('light');
  }

  function scoreGoal(x, y) {
    var corner = Math.abs(x) > 1.55 && y > 1.62;
    combo += 1;
    goals += 1;
    maxCombo = Math.max(maxCombo, combo);
    var pts = corner ? 200 : 100;
    if (combo >= 3) pts += 50;
    score += pts;
    if (score > bestScore) { bestScore = score; saveHighScore(bestScore); }
    burst(x, y);
    bumpScore();
    floatScore('+' + pts, corner);
    playSfx(corner ? 'gold' : 'gold', corner ? 900 : 620);
    setHint((corner ? '死角双倍！' : '进球！') + ' +' + pts + ' 分 · 连进 ' + combo, true);
    shortFeedback(corner ? 'medium' : 'light');
  }

  function missShot(saved) {
    combo = 0;
    playSfx('miss', 180);
    setHint(saved ? '被守门员扑出！' : '射偏了，稳住再打', false);
  }

  /* -------------------------- 输入 -------------------------- */
  function pointerPos(e) {
    var rect = wrap.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
  }

  function showTrajectory(dx, dy) {
    var pos = ball.position.clone();
    var vel = new THREE.Vector3(dx * 9.6, 2.9 + Math.min(Math.max(dy, 0), 0.85) * 5.4, -12.4);
    var step = 0.028;
    for (var i = 0; i < dots.length; i += 1) {
      for (var k = 0; k < 3; k += 1) {
        pos.addScaledVector(vel, step);
        vel.y -= 9.8 * step;
      }
      dots[i].position.copy(pos);
      dots[i].visible = dy > 0.02;
    }
    if (elPowerFill) elPowerFill.style.height = Math.min(100, Math.max(0, dy * 150)) + '%';
  }

  function hideTrajectory() {
    for (var i = 0; i < dots.length; i += 1) dots[i].visible = false;
    if (elPowerFill) elPowerFill.style.height = '0';
  }

  canvas.addEventListener('pointerdown', function (e) {
    initAudio();
    startBgm();
    if (flying || ended || overlayOpen) return;
    pointer = pointerPos(e);
    // 抓指针：手指滑出画布（滑到提示条/按钮上）也能收到抬起事件
    if (canvas.setPointerCapture && e.pointerId !== undefined) {
      try { canvas.setPointerCapture(e.pointerId); } catch (error) {}
    }
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('pointermove', function (e) {
    if (!pointer || flying || ended || overlayOpen) return;
    var p = pointerPos(e);
    showTrajectory(p.x - pointer.x, pointer.y - p.y);
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('pointerup', function (e) {
    if (!pointer || flying || ended || overlayOpen) { pointer = null; hideTrajectory(); return; }
    var p = pointerPos(e);
    var dx = p.x - pointer.x;
    var dy = pointer.y - p.y;
    pointer = null;
    hideTrajectory();
    if (dy < 0.05) return;
    shoot(dx, dy);
  });

  window.addEventListener('pointercancel', function () {
    pointer = null;
    hideTrajectory();
  });

  /* -------------------------- 按钮 -------------------------- */
  function bind(el, handler) {
    if (el) el.addEventListener('click', handler);
  }

  bind(elRestartBtn, function () { initAudio(); startBgm(); restart(); });
  bind(elSoundBtn, function () { initAudio(); setMuted(!muted); });
  bind(elLevelsBtn, function () { if (overlayOpen && lastPanelMode === 'levels') closeAndResume(); else openLevels(''); });
  bind(elCloseMapBtn, function () { closeAndResume(); });
  bind(elRankBtn, function () { openRank(); });
  bind(elRankEntryBtn, function () { openRank(); });
  bind(elRankCloseBtn, function () { reopenOverlay(); });
  bind(elFollowBtn, function () { shareCard(); });
  bind(elFollowCardBtn, function () { shareCard(); });
  bind(elRewardBtn, function () { rewardAuthor(); });
  bind(elNoteShareBtn, function () { shareNote(); });
  bind(elNextLevelBtn, function () { startLevel(Math.min(LEVELS.length, level + 1)); });
  bind(elRetryLevelBtn, function () { startLevel(level); });
  bind(elBackLevelsBtn, function () { openLevels(''); });
  bind(elStageRetry, function () { window.location.reload(); });
  if (elLevelGrid) {
    elLevelGrid.addEventListener('click', function (event) {
      var target = event.target;
      while (target && target !== elLevelGrid && !target.getAttribute('data-level')) {
        target = target.parentNode;
      }
      if (!target || target === elLevelGrid) return;
      var id = parseInt(target.getAttribute('data-level'), 10);
      if (!isFinite(id)) return;
      startLevel(id);
    });
  }
  if (elRankOverlay) {
    elRankOverlay.addEventListener('click', function (event) {
      var tab = event.target;
      while (tab && tab !== elRankOverlay && !tab.getAttribute('data-period')) tab = tab.parentNode;
      if (!tab || tab === elRankOverlay) return;
      var period = tab.getAttribute('data-period');
      if (!period || period === rankState.period) return;
      rankState.period = period;
      rankState.cacheAt = 0;
      var tabs = elRankOverlay.querySelectorAll('.rank-tab');
      for (var i = 0; i < tabs.length; i += 1) tabs[i].classList.toggle('is-active', tabs[i] === tab);
      loadRanks(period, 0);
    });
  }


  var last = 0;
  var clockStart = null;

  var simNow = 0;
  var loopPaused = false;   // 调试用：暂停实时循环，改由 __sim 固定步长推进

  function stepWorld(dt, now) {

    if (running && !ended) {
      if (clockStart === null) clockStart = now - elapsed * 1000;
      elapsed = (now - clockStart) / 1000;
      if (elapsed >= GAME_SECONDS) {
        elapsed = GAME_SECONDS;
        finishRound();
      }
    }

    var lvMeta = levelMeta(level);

    // 守门员动作（站位巡游 / 扑救）
    updateKeeper(dt, now);

    // 球
    if (flying) {
      ball.position.addScaledVector(ballVel, dt);
      ballVel.y -= 9.8 * dt;
      ball.rotation.x -= dt * 11;
      ball.rotation.z += ballVel.x * dt * 0.6;

      // 影子跟球
      ballShadow.position.set(ball.position.x, 0.02, Math.max(GOAL_Z - 0.4, ball.position.z));
      var height = Math.max(0, ball.position.y - BALL_R);
      ballShadow.scale.setScalar(Math.max(0.35, 1 - height * 0.12));
      ballShadow.material.opacity = Math.max(0.12, 0.55 - height * 0.1);

      // 落地反弹
      if (ball.position.y < BALL_R && ballVel.y < 0) {
        ball.position.y = BALL_R;
        ballVel.y *= -0.42;
        ballVel.x *= 0.82;
        ballVel.z *= 0.82;
      }

      // 到门线判定
      if (ball.position.z <= GOAL_Z + BALL_R) {
        var bx = ball.position.x;
        var by = ball.position.y;
        var inGoal = Math.abs(bx) <= POST_X - 0.05 && by <= BAR_Y - 0.05 && by >= 0;
        var saved = Math.abs(bx - keeperX) < lvMeta.saveW * 0.72 && by < 2.15;
        // 手套够到也算扑出：用真实手骨位置判定，扑救才像真的
        if (!saved && glbKeeper.ready && keeperAnim.live) {
          var hpv = new THREE.Vector3();
          var names = ['LeftHand', 'RightHand'];
          for (var hi2 = 0; hi2 < names.length; hi2 += 1) {
            var hb = glbKeeper.bones[names[hi2]];
            if (!hb) continue;
            hb.getWorldPosition(hpv);
            var hdx = hpv.x - bx;
            var hdy = hpv.y - by;
            if (Math.sqrt(hdx * hdx + hdy * hdy) < 0.22) { saved = true; break; }
          }
        }
        if (inGoal && !saved) {
          lastOutcome = 'goal';
          scoreGoal(bx, by);
          // 进球：撞网后减速下坠
          ballVel.set(ballVel.x * 0.3, ballVel.y * 0.15, -3.4);
        } else {
          lastOutcome = saved ? 'save' : (inGoal ? 'save' : 'out');
          missShot(saved || inGoal);
          if (saved) {
            // 被扑出：手掌把球弹出，往侧前方飞走
            ballVel.set((bx - keeperX) * 5.5 + dive * 2.2, 2.4 + Math.random() * 1.6, 3.6);
          } else {
            ballVel.multiplyScalar(0.45);
          }
        }
        flying = false;
        ballFree = true;
        setTimeout(function () {
          if (!ended) { resetBall(); updateHud(); }
        }, 480);
      } else if (ball.position.y < -1 || ball.position.z < GOAL_Z - 6) {
        flying = false;
        missShot(false);
        setTimeout(function () { if (!ended) resetBall(); }, 420);
      }
    }

    // 判定之后的球：撞网 / 被扑出后继续飞一小段，再回到罚球点
    if (!flying && ballFree) {
      ball.position.addScaledVector(ballVel, dt);
      ballVel.y -= 9.8 * dt;
      ball.rotation.x -= dt * 9;
      ball.rotation.z += ballVel.x * dt * 0.5;
      if (ball.position.y < BALL_R) {
        ball.position.y = BALL_R;
        ballVel.y *= -0.45;
        ballVel.x *= 0.72;
        ballVel.z *= 0.72;
      }
      if (ball.position.z < GOAL_Z - 1.0) {
        ball.position.z = GOAL_Z - 1.0;
        ballVel.z *= -0.28;
        ballVel.x *= 0.6;
      }
      ballShadow.position.set(ball.position.x, 0.02, Math.max(GOAL_Z - 0.4, ball.position.z));
      var h2 = Math.max(0, ball.position.y - BALL_R);
      ballShadow.scale.setScalar(Math.max(0.35, 1 - h2 * 0.12));
      ballShadow.material.opacity = Math.max(0.12, 0.55 - h2 * 0.1);
    }

    // 纸屑
    for (var i = confetti.length - 1; i >= 0; i -= 1) {
      var p = confetti[i];
      p.userData.life -= dt;
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.position.z += p.userData.vz * dt;
      p.userData.vy -= 6.4 * dt;
      p.rotation.z += p.userData.spin * dt;
      p.rotation.x += p.userData.spin * 0.6 * dt;
      if (p.userData.fade) {
        p.material.opacity = Math.max(0, 0.5 * (p.userData.life / p.userData.fade));
        p.scale.setScalar(1 + (1 - p.userData.life / p.userData.fade) * 2.4);
      }
      if (p.userData.life <= 0 || p.position.y < 0) {
        world.remove(p);
        confetti.splice(i, 1);
      }
    }

    updateHud();
    renderer.render(scene, camera);
  }

  function tick(now) {
    requestAnimationFrame(tick);
    watchPerf(now);
    window.__fpsAvg = window.__fpsAvg ? window.__fpsAvg * 0.95 + (1000 / Math.max(1, now - (last || now))) * 0.05 : 60;
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var __t1 = performance.now();
    if (!loopPaused) stepWorld(dt, now);
    window.__jsMs = window.__jsMs ? window.__jsMs * 0.9 + (performance.now() - __t1) * 0.1 : (performance.now() - __t1);
  }

  /* -------------------------- 自适应 -------------------------- */
  // ---------- 自适应画质：按实测帧率在几档分辨率之间自动调，保 50+ 帧 ----------
  var DPR_STEPS = [0.7, 0.85, 1.0, 1.25, 1.5];
  var perfState = { step: DPR_STEPS.length - 1, frames: 0, t0: 0, window: 0, changes: 0 };

  function applyDprStep(idx) {
    idx = Math.max(0, Math.min(DPR_STEPS.length - 1, idx));
    if (idx === perfState.step) return;
    perfState.step = idx;
    perfState.changes += 1;
    renderer.setPixelRatio(Math.min(dpr0, DPR_STEPS[idx]));
    renderer.setSize(wrap.clientWidth, wrap.clientHeight, false);
  }

  function watchPerf(now) {
    if (!perfState.t0) { perfState.t0 = now; return; }
    perfState.frames += 1;
    var el = now - perfState.t0;
    if (el < 1800) return;
    var fps = perfState.frames / (el / 1000);
    perfState.frames = 0;
    perfState.t0 = now;
    perfState.window += 1;
    if (perfState.window < 2) return;          // 前两秒可能还在编译着色器，先不动
    if (fps < 45) applyDprStep(perfState.step - 1);
    else if (fps > 58 && perfState.window > 6) applyDprStep(perfState.step + 1);
  }

  function onResize() {
    renderer.setSize(wrap.clientWidth, wrap.clientHeight, false);
    layoutCamera();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 120); });

  /* -------------------------- 启动 -------------------------- */
  resetRoundState();
  if (elStage) elStage.classList.add('is-hidden');
  requestAnimationFrame(tick);
  // 首帧出来之后再拉 1MB 的外部守门员模型，先能玩再慢慢加细节
  setTimeout(requestKeeperModel, 1100);

  Promise.all([readProgress(), readHighScore()]).then(function (res) {
    bestScore = res[1] || 0;
    getMiniToolForClient(REWARD_MIN_CLIENT_VERSION, ['rewardAuthor']).then(function (miniTool) {
      platform.canReward = !!miniTool;
      if (elRewardBtn) elRewardBtn.hidden = !platform.canReward;
      maybeEnableRetention();
    }).catch(function () {});
    startLevel(resumeLevelId());
  }).catch(function () { startLevel(1); });

  // 调试钩子（?debug=1）
  if (window.location.search.indexOf('debug=1') >= 0) {
    window.__bgm = function () {
      return bgm ? { src: bgm.src.split('/').pop(), paused: bgm.paused, t: Math.round(bgm.currentTime * 100) / 100, vol: bgm.volume, dur: Math.round(bgm.duration) } : null;
    };
    window.__perf = function () {
      var i = renderer.info;
      return {
        fps: Math.round(window.__fpsAvg || 0), jsMs: Math.round((window.__jsMs||0) * 10) / 10,
        dpr: renderer.getPixelRatio(),
        calls: i.render.calls, tris: i.render.triangles, geoms: i.memory.geometries,
        tex: i.memory.textures, progs: i.programs ? i.programs.length : -1
      };
    };
    window.__dbg = function () {
      return {
        level: level, target: TARGET_SCORE, seconds: GAME_SECONDS,
        score: score, shots: shots, goals: goals, combo: combo, maxCombo: maxCombo,
        elapsed: Math.round(elapsed * 10) / 10, running: running, ended: ended,
        flying: flying, keeperX: Math.round(keeperX * 100) / 100, best: bestScore,
        overlay: overlayOpen, panel: lastPanelMode, outcome: lastOutcome,
        keeperP: Math.round(keeperAnim.p * 100) / 100, keeperShotT: Math.round(keeperAnim.shotT * 100) / 100,
        cleared: progress.cleared, total: totalPoints(),
        ball: [Math.round(ball.position.x * 100) / 100, Math.round(ball.position.y * 100) / 100, Math.round(ball.position.z * 100) / 100]
      };
    };
    window.__shoot = function (dx, dy) { shoot(dx, dy); };
    window.__reset = function () { startLevel(level); };
    window.__end = function () { finishRound(); };
    window.__start = function (id) { startLevel(id || level); };
    window.__next = function () { closeAndResume(); };
    window.__levels = function () { openLevels(''); };
    window.__openResult = function (passed) { openResult(!!passed); };
    window.__poster = function () { return buildSharePoster().toDataURL('image/jpeg', 0.92); };
    window.__unlockAll = function () { UNLOCK_ALL = true; renderLevelGrid(); };
    window.__setScore = function (value) { score = value; ended = false; finishRound(); };
    window.__glb = function () {
      var B = glbKeeper.bones;
      return {
        ready: glbKeeper.ready,
        hipY: glbKeeper.hipY,
        rootY: glbKeeper.root ? Math.round(glbKeeper.root.position.y * 100) / 100 : null,
        rootZ: glbKeeper.root ? Math.round(glbKeeper.root.rotation.z * 100) / 100 : null,
        armLz: B.LeftArm ? Math.round(B.LeftArm.rotation.z * 100) / 100 : null,
        armRz: B.RightArm ? Math.round(B.RightArm.rotation.z * 100) / 100 : null,
        boneCount: Object.keys(B).length,
        skinned: (function () { var n = 0; world.traverse(function (o) { if (o.isSkinnedMesh) n += 1; }); return n; })()
      };
    };
    window.__pose = function (value, dir) {
      keeperFreeze = true;
      keeperAnim.p = Math.max(0, Math.min(1, value));
      keeperAnim.dir = dir === undefined ? 1 : dir;
    };
    window.__unpose = function () { keeperFreeze = false; keeperAnim.p = 0; keeperAnim.dir = 0; };
    window.__grab = function () { renderer.render(scene, camera); return canvas.toDataURL('image/png'); };
    window.__pauseLoop = function (value) { loopPaused = !!value; };
    window.__sim = function (steps, dt) {
      var step = dt || 1 / 60;
      if (!simNow) simNow = performance.now();
      for (var i = 0; i < (steps || 1); i += 1) {
        simNow += step * 1000;
        stepWorld(step, simNow);
      }
      return window.__dbg();
    };
  }
})();
