/* Platform adapter - the ONLY file that talks to portal SDKs.
 * Default build: no ads, every callback fires immediately.
 * To ship on a portal, replace the bodies below (see marked spots) and add the
 * portal's <script> tag to index.html. Game code only calls window.Platform.* */
(function () {
  'use strict';
  var Platform = {
    name: 'default',
    // Called once at startup. Return value is ignored; call cb when SDK is ready.
    init: function (cb) {
      // CrazyGames v3:  await window.CrazyGames.SDK.init();
      // GamePix:        GamePix.loaded()  (call when game is loaded)
      // GameDistribution: window.GD_OPTIONS = {gameId:'...', onEvent:function(e){...}} + gdsdk script
      // Poki:           PokiSDK.init().then(function(){ PokiSDK.gameLoadingFinished(); })
      if (cb) cb();
    },
    // Loading screen hooks (CrazyGames: SDK.game.loadingStart/Stop, Poki: gameLoadingFinished).
    loadingStart: function () {},
    loadingStop: function () {},
    // Player is actively playing (first input, resumed from menu/ad).
    gameplayStart: function () {
      // CrazyGames: window.CrazyGames.SDK.game.gameplayStart();
      // Poki:       PokiSDK.gameplayStart();
    },
    // Player stopped (tab hidden, menu, ad about to show).
    gameplayStop: function () {
      // CrazyGames: window.CrazyGames.SDK.game.gameplayStop();
      // Poki:       PokiSDK.gameplayStop();
    },
    // Celebration moment (prestige, rare drop) - portals may use it for better ad timing.
    happyTime: function () {
      // CrazyGames: window.CrazyGames.SDK.game.happytime();
    },
    // Interstitial at a natural break. cb() is ALWAYS called when finished or skipped.
    showMidgame: function (cb) {
      // CrazyGames: SDK.ad.requestAd('midgame', {adStarted, adFinished: cb, adError: cb});
      // Poki:       PokiSDK.commercialBreak().then(cb);
      // GamePix:    GamePix.interstitialAd().then(cb);
      // GameDistribution: gdsdk.showAd(); (resume on SDK_GAME_START event -> cb)
      if (cb) cb();
    },
    // Rewarded ad. cb(true) = reward granted, cb(false) = not granted / unavailable.
    showRewarded: function (cb) {
      // CrazyGames: SDK.ad.requestAd('rewarded', {adFinished: function(){cb(true)}, adError: function(){cb(false)}});
      // Poki:       PokiSDK.rewardedBreak().then(function(ok){ cb(!!ok); });
      // GamePix:    GamePix.rewardedAd().then(function(r){ cb(!!(r && r.success)); });
      // GameDistribution: gdsdk.showAd('rewarded').then(function(){cb(true)}).catch(function(){cb(false)});
      if (cb) cb(true);
    }
  };
  window.Platform = Platform;
})();
