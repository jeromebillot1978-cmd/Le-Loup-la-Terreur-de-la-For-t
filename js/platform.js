// Couche plateforme : SDK Playgama Bridge (s'il est là), sauvegarde protégée, pubs à rythme limité, télémétrie.
// Sans SDK (ordinateur, autre site), le jeu tourne quand même : sauvegarde dans le navigateur, pas de pub.
export const GAME_VERSION = '5.0.0';
const SAVE_KEY = 'save', LOCAL_KEY = 'wolf3d_bonnes_affaires', BACKUP_KEY = 'wolf3d_bonnes_affaires_backup';
const B = () => window.bridge;

export const Platform = {
  ok: false, lang: 'fr', lastAd: 0, sessionStart: Date.now(), adBusy: false, onPause: null, onResume: null,
  pending: null, timer: 0, readOK: false, lastPr: null,

  async init() {
    try {
      if (B() && B().initialize) {
        try { B().gameVersion = GAME_VERSION; } catch (e) { }
        await Promise.race([B().initialize(), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 8000))]);
        this.ok = true;
        try { this.lang = (B().platform.language || 'fr').slice(0, 2); } catch (e) { }
        try {
          B().platform.on(B().EVENT_NAME.PAUSE_STATE_CHANGED, p => { if (p) this.onPause && this.onPause(true); else this.onResume && this.onResume(true); });
          B().platform.on(B().EVENT_NAME.AUDIO_STATE_CHANGED, on => { this.onAudio && this.onAudio(!!on); });
        } catch (e) { }
        try {
          B().advertisement.on(B().EVENT_NAME.INTERSTITIAL_STATE_CHANGED, st => { if (st === 'opened') this.onPause && this.onPause(true); if (st === 'closed' || st === 'failed') { this.adBusy = false; this.onResume && this.onResume(true); } });
        } catch (e) { }
      }
    } catch (e) { this.ok = false; }
    if (!this.ok) this.lang = (navigator.language || 'fr').slice(0, 2);
    if (this.lang !== 'fr') this.lang = 'en';
  },
  msg(m) { try { if (this.ok) B().platform.sendMessage(m); } catch (e) { } },
  ready() { this.msg('game_ready'); },
  start() { this.msg('level_started'); },
  pause() { this.msg('level_paused'); },
  resume() { this.msg('level_resumed'); },

  // --- sauvegarde : plateforme + copie de secours immédiate dans le navigateur ; à la lecture, la copie la plus avancée gagne
  async load(score) {
    const c = [];
    if (this.ok) {
      for (let i = 0; i < 4; i++) {
        try { const d = await B().storage.get([SAVE_KEY]); const v = Array.isArray(d) ? d[0] : d && d[SAVE_KEY]; if (v) c.push(typeof v === 'string' ? v : JSON.stringify(v)); this.readOK = true; break; }
        catch (e) { await new Promise(r => setTimeout(r, 700 * (i + 1))); }
      }
    }
    for (const k of [BACKUP_KEY, LOCAL_KEY]) { try { const v = localStorage.getItem(k); if (v) c.push(v); } catch (e) { } }
    let best = null, bs = -1;
    for (const raw of c) { try { const d = JSON.parse(raw), s = score(d); if (s > bs) { bs = s; best = d; } } catch (e) { } }
    return best;
  },
  save(obj, now) {
    const json = JSON.stringify(obj);
    try { localStorage.setItem(BACKUP_KEY, json); } catch (e) { }
    this.pending = json;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), now ? 0 : 6000);
  },
  flush() {
    const v = this.pending; if (!v) return Promise.resolve(); this.pending = null;
    if (!this.ok) { try { localStorage.setItem(LOCAL_KEY, v); } catch (e) { } return Promise.resolve(); }
    try { const p = B().storage.set([SAVE_KEY], [v]); this.lastPr = p; return p && p.catch ? p.catch(() => { }) : Promise.resolve(); } catch (e) { return Promise.resolve(); }
  },
  wipe() {
    try { localStorage.removeItem(LOCAL_KEY); localStorage.removeItem(BACKUP_KEY); } catch (e) { }
    try { if (this.ok) return B().storage.delete([SAVE_KEY]); } catch (e) { }
    return Promise.resolve();
  },

  // --- pubs : jamais pendant les 3 premières minutes, puis au plus une toutes les 4 minutes
  adsOK() { try { return this.ok && !!B().advertisement.isRewardedSupported; } catch (e) { return false; } },
  interstitial() {
    const n = Date.now(); if (!this.ok || this.adBusy || n - this.sessionStart < 180000 || n - this.lastAd < 240000) return;
    this.lastAd = n; this.adBusy = true;
    try { B().advertisement.showInterstitial(); } catch (e) { this.adBusy = false; }
    setTimeout(() => { this.adBusy = false; }, 30000);
  },
  rewardedOK() { return this.adsOK(); },
  rewarded(onReward) {
    if (!this.ok || this.adBusy) return false;
    try {
      this.adBusy = true; const A = B().advertisement, E = B().EVENT_NAME; let done = false;
      const h = st => {
        if (st === 'opened') this.onPause && this.onPause(true);
        if (st === 'rewarded' && !done) { done = true; onReward(); }
        if (st === 'closed' || st === 'failed') { this.adBusy = false; this.lastAd = Date.now(); this.onResume && this.onResume(true); try { A.off(E.REWARDED_STATE_CHANGED, h); } catch (e) { } }
      };
      A.on(E.REWARDED_STATE_CHANGED, h); A.showRewarded(); return true;
    } catch (e) { this.adBusy = false; return false; }
  },
};

// --- télémétrie : événements propres au jeu (Bridge enregistre déjà session, game_ready, level_started et pubs)
export const Tel = {
  send(name, data) { try { if (Platform.ok && B().analytics && B().analytics.send) B().analytics.send(name, Object.assign({ game_version: GAME_VERSION }, data || {})); } catch (e) { } },
  pf: { ft: [], t0: 0, act: 0, last: 0 },
  frame(now, active) {
    const p = this.pf; if (!active || document.hidden) { p.last = 0; return; }
    if (!p.t0) p.t0 = now; if (p.last) { const d = now - p.last; if (d < 5000) { p.ft.push(d); p.act += d; } } p.last = now;
    if (p.act >= 30000 && p.ft.length > 10) {
      const ft = p.ft.slice().sort((a, b) => a - b), n = ft.length, q = x => ft[Math.min(n - 1, Math.floor(x * n))], over = m => ft.filter(d => d > m).length;
      this.send('performance_sample', { target_fps: 60, window_ms: Math.round(now - p.t0), active_ms: Math.round(p.act), frame_count: n, fps_avg: Math.round(n * 10000 / p.act) / 10, fps_p10: Math.round(10000 / q(.9)) / 10,
        frame_time_p50_ms: Math.round(q(.5) * 10) / 10, frame_time_p95_ms: Math.round(q(.95) * 10) / 10, frame_time_p99_ms: Math.round(q(.99) * 10) / 10, frame_time_max_ms: Math.round(ft[n - 1]),
        frames_over_50ms: over(50), frames_over_100ms: over(100), frames_over_250ms: over(250), frames_over_500ms: over(500), frames_over_1000ms: over(1000) });
      p.ft = []; p.t0 = now; p.act = 0;
    }
  },
};
