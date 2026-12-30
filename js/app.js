/* ==========================================================================
   Main Application Orchestrator — Single 60fps Master Loop & Scene Crossfade
   ========================================================================== */
(function () {
  'use strict';

  class StudioApp {
    constructor() {
      this.store = window.StudioStore;
      this.scenes = {
        1: new window.Scene1Mindmap(),
        2: new window.Scene2CommandOS(),
        3: new window.Scene3VideoEditor(),
        4: new window.Scene4ContentFactory()
      };
      this.sceneEls = {
        1: document.getElementById('scene-1'),
        2: document.getElementById('scene-2'),
        3: document.getElementById('scene-3'),
        4: document.getElementById('scene-4')
      };

      this.cursorEngine = new window.SwarmCursorEngine(
        document.getElementById('swarm-cursor-canvas')
      );
      this.hud = new window.StudioHUD(this);

      this.activeScene = this.store.get().activeScene || 1;
      this.cycleElapsed = 0;
      this.lastTime = performance.now();

      // Allow URL query param ?scene=1..4&cycle=0 for studio bookmarks or capture
      const params = new URLSearchParams(window.location.search);
      const qScene = Number(params.get('scene'));
      if (qScene >= 1 && qScene <= 4) {
        this.activeScene = qScene;
      }
      if (params.get('cycle') === '0') {
        this.store.update({ autoCycle: false });
      }

      this.applySettings(this.store.get());
      this.store.subscribe((st) => this.applySettings(st));

      this.switchScene(this.activeScene, true);
      requestAnimationFrame((t) => this.loop(t));
    }

    applySettings(st) {
      this.cursorEngine.setCount(st.cursorCount);
      this.cursorEngine.setSpeedMultiplier(this.store.getSpeedMultiplier());
    }

    switchScene(num, immediate = false) {
      if (!this.scenes[num]) return;
      this.activeScene = num;
      this.cycleElapsed = 0;

      const rootEl = document.getElementById('studio-root');
      if (rootEl) rootEl.classList.toggle('scene-3-exact', num === 3);

      Object.keys(this.sceneEls).forEach((k) => {
        const el = this.sceneEls[k];
        if (el) el.classList.toggle('active', Number(k) === num);
      });

      if (this.scenes[3] && typeof this.scenes[3].setActive === 'function') {
        this.scenes[3].setActive(num === 3);
      }

      this.store.update({ activeScene: num });

      // Ensure newly active scene canvases measure correctly right after visibility
      requestAnimationFrame(() => {
        const sc = this.scenes[num];
        if (sc && typeof sc.resize === 'function') sc.resize();
        this.cursorEngine.setSceneProvider(num === 3 ? null : sc);
      });

      if (immediate) {
        const sc = this.scenes[num];
        if (sc && typeof sc.resize === 'function') sc.resize();
        this.cursorEngine.setSceneProvider(num === 3 ? null : sc);
      }
    }

    loop(nowMs) {
      const rawDt = (nowMs - this.lastTime) / 1000;
      this.lastTime = nowMs;
      // Clamp dt to prevent animation spikes after background tab sleep
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const now = nowMs / 1000;

      const st = this.store.get();
      const speedMult = this.store.getSpeedMultiplier();

      // Auto-cycle scenes smoothly every 35s when enabled
      if (st.autoCycle) {
        this.cycleElapsed += dt;
        if (this.cycleElapsed >= (st.cycleDurationSec || 35)) {
          const next = (this.activeScene % 4) + 1;
          this.switchScene(next);
        }
      }

      // Update & render active scene
      const currentScene = this.scenes[this.activeScene];
      if (currentScene) {
        currentScene.update(dt, now, speedMult);
        currentScene.render(now);
      }

      // Update & render generic Swarm Cursor Engine (Scene 3 uses its own exact 28-cursor Swarm SVG)
      if (this.activeScene !== 3) {
        this.cursorEngine.update(dt, now);
        this.cursorEngine.render();
      }

      // Update header telemetry pulse & clock
      this.hud.update(dt, now);

      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.__studioApp = new StudioApp();
  });
})();
