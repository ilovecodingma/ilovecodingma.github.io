/* Kit.platform: the ONLY file that talks to portal SDKs. Without an SDK every callback fires at once and rewards are granted.
   Add the portal's <script> to index.html when packaging for that portal; detection is automatic (or ?portal=poki). */
(function (g) {
  'use strict';
  var P = Kit.platform = { name: 'none', ready: false, adActive: false, lastAd: 0, minGap: 120000, playing: false };
  function detect() {
    var q = Kit.param('portal'); if (q) return q;
    if (g.CrazyGames && g.CrazyGames.SDK) return 'crazygames'; if (g.PokiSDK) return 'poki';
    if (g.gdsdk || g.GD_OPTIONS) return 'gd'; if (g.GamePix) return 'gamepix'; return 'none';
  }
  function sdk(fn) { try { fn(); return true; } catch (e) { return false; } }   /* true = SDK call was made (its callbacks finish the ad); false = fall back to finishing at once */
  P.init = function (cb) {
    P.name = detect(); var done = false;
    function fin() { if (done) return; done = true; P.ready = true; cb && cb(); }
    setTimeout(fin, 4000);   /* never block the game on a broken SDK */
    if (P.name === 'crazygames') sdk(function () { g.CrazyGames.SDK.init().then(fin, fin); }) || fin();
    else if (P.name === 'poki') sdk(function () { g.PokiSDK.init().then(fin, fin); }) || fin();
    else fin();
  };
  P.loadingStart = function () { if (P.name === 'crazygames') sdk(function () { g.CrazyGames.SDK.game.loadingStart(); }); };
  P.loadingStop = function () {
    if (P.name === 'crazygames') sdk(function () { g.CrazyGames.SDK.game.loadingStop(); });
    else if (P.name === 'poki') sdk(function () { g.PokiSDK.gameLoadingFinished(); });
    else if (P.name === 'gamepix') sdk(function () { g.GamePix.loaded(); });
  };
  P.gameplayStart = function () {
    if (P.playing) return; P.playing = true;
    if (P.name === 'crazygames') sdk(function () { g.CrazyGames.SDK.game.gameplayStart(); }); else if (P.name === 'poki') sdk(function () { g.PokiSDK.gameplayStart(); });
  };
  P.gameplayStop = function () {
    if (!P.playing) return; P.playing = false;
    if (P.name === 'crazygames') sdk(function () { g.CrazyGames.SDK.game.gameplayStop(); }); else if (P.name === 'poki') sdk(function () { g.PokiSDK.gameplayStop(); });
  };
  P.happy = function () { if (P.name === 'crazygames') sdk(function () { g.CrazyGames.SDK.game.happytime(); }); else if (P.name === 'poki') sdk(function () { g.PokiSDK.happyTime(1); }); else if (P.name === 'gamepix') sdk(function () { g.GamePix.happyMoment(); }); };
  /* pause/mute reasons: ad (interstitial/rewarded), sdk (GamePix pause/resume), snd (GamePix soundOff/soundOn).
     Audio goes through AudioContext.suspend() plus muting every media element, so the player's own sound/music settings are never touched and survive the restore. */
  var R = { ad: 0, sdk: 0, snd: 0 }, mem = [];
  function media(mute) {
    var els = document.querySelectorAll('audio,video'), i, e;
    if (mute) { for (i = 0; i < els.length; i++) { e = els[i]; if (mem.indexOf(e) < 0) { mem.push(e); e._pm = [e.muted, e.paused]; } e.muted = true; try { e.pause(); } catch (x) { } } }
    else { for (i = 0; i < mem.length; i++) { e = mem[i]; e.muted = e._pm[0]; if (!e._pm[1]) { try { var pr = e.play(); pr && pr.catch && pr.catch(function () { }); } catch (x) { } } } mem = []; }
  }
  function apply() {
    var halt = !!(R.ad || R.sdk), mute = halt || !!R.snd;
    Kit.paused = halt; P.adActive = !!R.ad; P.muted = mute; P.halted = halt;
    Kit.audio && Kit.audio.suspend(mute); media(mute);
  }
  P.setReason = function (k, on) { R[k] = on ? 1 : 0; apply(); };
  function begin() { var was = P.playing; R.ad = 1; apply(); P.gameplayStop(); return was; }
  function end(was) { P.lastAd = Date.now(); R.ad = 0; apply(); if (was) P.gameplayStart(); }
  /* GamePix SDK events: pause/resume (halt game + audio), soundOff/soundOn (audio only) */
  function gpEvent(n) {
    n = String(n || '').toLowerCase().replace(/[^a-z]/g, '');
    if (n === 'pause') P.setReason('sdk', true); else if (n === 'resume') P.setReason('sdk', false);
    else if (n === 'soundoff' || n === 'mute') P.setReason('snd', true); else if (n === 'soundon' || n === 'unmute') P.setReason('snd', false);
  }
  P.gpEvent = gpEvent;
  function hookGamePix() {
    var G = g.GamePix; if (!G) return;
    ['pause', 'resume', 'soundOff', 'soundOn'].forEach(function (n) {
      sdk(function () { if (typeof G.on === 'function') G.on(n, function () { gpEvent(n); }); });
      sdk(function () { if (typeof G.addEventListener === 'function') G.addEventListener(n, function () { gpEvent(n); }); });
      sdk(function () { document.addEventListener(n, function () { gpEvent(n); }); g.addEventListener(n, function () { gpEvent(n); }); });
    });
    g.addEventListener('message', function (e) { var d = e && e.data; if (typeof d === 'string') gpEvent(d); else if (d && typeof d === 'object') { var t = d.type || d.event || d.name || d.action; if (typeof t === 'string' && /^(pause|resume|soundOff|soundOn)$/i.test(t)) gpEvent(t); } });
  }
  hookGamePix();
  function guard(cb, arg) {   /* callback exactly once, 90 s safety */
    var d = false, f = function (v) { if (d) return; d = true; clearTimeout(t); cb && cb(v); }, t = setTimeout(function () { f(arg); }, 90000); return f;
  }
  /* interstitial at a natural break only (result screen / level change). cb() always fires. */
  P.midgame = function (cb) {
    if (P.name === 'none' || Date.now() - P.lastAd < P.minGap) { cb && cb(); return; }
    var was = begin(), f = guard(function () { end(was); cb && cb(); });
    if (P.name === 'crazygames') sdk(function () { g.CrazyGames.SDK.ad.requestAd('midgame', { adStarted: function () { }, adFinished: f, adError: f }); }) || f();
    else if (P.name === 'poki') sdk(function () { g.PokiSDK.commercialBreak().then(f, f); }) || f();
    else if (P.name === 'gamepix') sdk(function () { g.GamePix.interstitialAd().then(f, f); }) || f();
    else if (P.name === 'gd') sdk(function () { g.gdsdk.showAd().then(f, f); }) || f(); else f();
  };
  /* rewarded: cb(true) only when the reward is earned. No SDK = granted (local / portals without ads). */
  P.rewarded = function (cb) {
    if (P.name === 'none') { cb && cb(true); return; }
    var was = begin(), f = guard(function (ok) { end(was); cb && cb(!!ok); }, false);
    if (P.name === 'crazygames') sdk(function () { g.CrazyGames.SDK.ad.requestAd('rewarded', { adStarted: function () { }, adFinished: function () { f(true); }, adError: function () { f(false); } }); }) || f(false);
    else if (P.name === 'poki') sdk(function () { g.PokiSDK.rewardedBreak().then(function (ok) { f(ok); }, function () { f(false); }); }) || f(false);
    else if (P.name === 'gamepix') sdk(function () { g.GamePix.rewardAd().then(function (r) { f(!!(r && r.success)); }, function () { f(false); }); }) || f(false);
    else if (P.name === 'gd') sdk(function () { g.gdsdk.showAd('rewarded').then(function () { f(true); }, function () { f(false); }); }) || f(false); else f(true);
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) P.gameplayStop(); });
})(window);
