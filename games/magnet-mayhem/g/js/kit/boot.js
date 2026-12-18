/* Kit.boot(cfg): wires everything. Call once from game.js after the kit scripts.
   cfg = { id, title, tagline, palette:'ocean', version, levels:0|N (0 = endless/no level select), hint:'Swipe to merge', music:{bpm,root,minor}|null,
           shop:[{id,name,price,palette?|slot?,color?,draw?(ctx,cx,cy,size),def?}], missions:[{id,text,event,goal,reward}], achievements:[...same], daily:[..7 ints],
           menuArt(ctx,x,y,w,h,t), saveDefaults:{...game data...}, saveVersion, migrate(d,oldVer), game:{...see scenes.js} } */
(function () {
  'use strict';
  Kit.boot = function (cfg) {
    Kit.cfg = cfg; cfg.levels = cfg.levels || 0; cfg.shop = cfg.shop || []; cfg.missions = cfg.missions || []; cfg.achievements = cfg.achievements || [];
    var defs = { settings: { sound: true, music: true, vibrate: true, lang: '' }, meta: { seen: 0, tut: {}, offAt: 0, visits: 0 }, eco: { coins: 0, earned: 0, owned: {}, equip: {}, m: [], mday: 0, ach: {}, dlast: 0, dstreak: 0 }, lv: {}, unlocked: 1, best: 0, stats: { plays: 0, wins: 0 }, game: cfg.saveDefaults || {} };
    Kit.save.init(cfg.id, cfg.saveVersion || 1, defs, cfg.migrate); Kit.applyEquipped(); document.title = cfg.title;
    var cv = document.getElementById('c'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'c'; document.body.appendChild(cv); }
    Kit.loop.init(cv); Kit.input.attach(cv); Kit.platform.loadingStart(); Kit.platform.init();
    Kit.scenes.go('boot', null, true);
    Kit.loop.start({ update: Kit.scenes.update, render: Kit.scenes.render });
    /* bot / test helpers (no effect on gameplay) */
    Kit.test = {
      state: function () { return { scene: Kit.scenes.name, coins: Kit.eco.coins(), overflow: Kit.overflowNow || 0, overflowLog: Kit.ui.overflowLog.slice(), errors: Kit.errors.slice(), fps: Kit.loop.fps, modals: Kit.ui.modals.length, level: Kit.run && Kit.run.level, over: Kit.run && Kit.run.over, w: Kit.view.w, h: Kit.view.h, ids: Kit.ui.ids() }; },
      rect: Kit.ui.rect, press: Kit.ui.press, go: function (n, a) { Kit.scenes.go(n, a, true); Kit.loop.advance(0); Kit.loop.advance(0); }, advance: Kit.loop.advance
    };
  };
})();
