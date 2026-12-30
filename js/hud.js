/* ==========================================================================
   Brand HUD, Telemetry Pulse Bar, Hidden Control Dock, Drag-Drop & JSON Modal
   ========================================================================== */
(function () {
  'use strict';

  const SCENE_META = {
    1: { idx: '01', name: '多 AGENT 知识图谱构建' },
    2: { idx: '02', name: '多 AGENT 操作系统指挥舱' },
    3: { idx: '03', name: '多 AGENT 黑金全自动剪辑台' },
    4: { idx: '04', name: '一人公司全链路内容工厂' }
  };

  class StudioHUD {
    constructor(app) {
      this.app = app;
      this.store = window.StudioStore;

      // Header elements
      this.elAvatarRing = document.getElementById('avatar-drop-zone');
      this.elAvatarImg = document.getElementById('brand-avatar-img');
      this.elSceneIdx = document.getElementById('scene-index-label');
      this.elSceneName = document.getElementById('scene-name-label');
      this.elLiveCount = document.getElementById('live-agents-count');
      this.elClock = document.getElementById('header-clock');
      this.elTps = document.getElementById('header-tps-label');
      this.pulseCanvas = document.getElementById('header-pulse-canvas');
      this.pulseCtx = this.pulseCanvas.getContext('2d');

      // Dock & Modal elements
      this.elDock = document.getElementById('control-dock');
      this.elTrigger = document.getElementById('dock-trigger-zone');
      this.elAutoCycleBtn = document.getElementById('btn-autocycle');
      this.elCursorSlider = document.getElementById('slider-cursors');
      this.elCursorVal = document.getElementById('dock-cursor-val');
      this.elAvatarInput = document.getElementById('input-avatar-file');
      this.elVideoInput = document.getElementById('input-video-file');
      this.elDropOverlay = document.getElementById('drop-overlay');

      this.elModal = document.getElementById('mindmap-modal');
      this.elJsonEditor = document.getElementById('mindmap-json-editor');
      this.elModalStatus = document.getElementById('modal-status-msg');

      this.dockPinned = false;
      this.dockHover = false;
      this.dockHideTimer = null;
      this.mouseIdleTimer = null;
      this.pulseBars = new Array(16).fill(0.4);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.initAvatar();
      this.initPulseCanvas();
      this.bindDockEvents();
      this.bindKeyboard();
      this.bindCursorAutoHide();
      this.bindDragAndDrop();
      this.syncUIWithState(this.store.get());

      this.store.subscribe((st) => this.syncUIWithState(st));
    }

    initAvatar() {
      const st = this.store.get();
      this.elAvatarImg.addEventListener('error', () => {
        this.elAvatarRing.classList.add('fallback-active');
      });
      this.elAvatarImg.addEventListener('load', () => {
        this.elAvatarRing.classList.remove('fallback-active');
      });

      if (st.avatarDataUrl) {
        this.elAvatarImg.src = st.avatarDataUrl;
      } else {
        this.elAvatarImg.src = './avatar.png';
      }
    }

    handleAvatarFile(file) {
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          // Compress neatly to 256x256 for reliable localStorage persistence
          const size = 256;
          const off = document.createElement('canvas');
          off.width = size;
          off.height = size;
          const ctx = off.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) * 0.5;
          const sy = (img.height - minSide) * 0.5;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          const dataUrl = off.toDataURL('image/jpeg', 0.88);
          this.elAvatarImg.src = dataUrl;
          this.elAvatarRing.classList.remove('fallback-active');
          this.store.update({ avatarDataUrl: dataUrl });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }

    initPulseCanvas() {
      const resize = () => {
        const rect = this.pulseCanvas.getBoundingClientRect();
        const w = Math.max(60, rect.width || 84);
        const h = Math.max(20, rect.height || 30);
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.pulseCanvas.width = Math.round(w * this.dpr);
        this.pulseCanvas.height = Math.round(h * this.dpr);
        this.pulseCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.pulseSize = { w, h };
      };
      resize();
      window.addEventListener('resize', resize);
    }

    showDock(pin = false) {
      if (pin) this.dockPinned = true;
      clearTimeout(this.dockHideTimer);
      this.elDock.classList.add('visible');
      document.getElementById('studio-root').classList.add('dock-open');
    }

    hideDock(force = false) {
      if (force) this.dockPinned = false;
      if (this.dockPinned || this.dockHover) return;
      this.elDock.classList.remove('visible');
      document.getElementById('studio-root').classList.remove('dock-open');
    }

    bindDockEvents() {
      this.elTrigger.addEventListener('mouseenter', () => {
        this.dockHover = true;
        this.showDock(false);
      });
      this.elDock.addEventListener('mouseenter', () => {
        this.dockHover = true;
        clearTimeout(this.dockHideTimer);
      });
      this.elDock.addEventListener('mouseleave', () => {
        this.dockHover = false;
        this.dockHideTimer = setTimeout(() => this.hideDock(false), 700);
      });
      this.elTrigger.addEventListener('mouseleave', () => {
        this.dockHover = false;
        this.dockHideTimer = setTimeout(() => this.hideDock(false), 700);
      });

      // Scene switcher buttons
      document.querySelectorAll('[data-scene-btn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const num = Number(btn.getAttribute('data-scene-btn'));
          this.app.switchScene(num);
        });
      });

      // Auto-cycle toggle
      this.elAutoCycleBtn.addEventListener('click', () => {
        const cur = this.store.get().autoCycle;
        this.store.update({ autoCycle: !cur });
      });

      // Cursor count slider
      this.elCursorSlider.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        this.store.update({ cursorCount: val });
      });

      // Speed preset buttons
      document.querySelectorAll('[data-speed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const preset = btn.getAttribute('data-speed');
          this.store.update({ speedPreset: preset });
        });
      });

      // Upload Avatar
      document.getElementById('btn-upload-avatar').addEventListener('click', () => {
        this.elAvatarInput.click();
      });
      this.elAvatarInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          this.handleAvatarFile(e.target.files[0]);
          e.target.value = '';
        }
      });

      // Upload Video
      document.getElementById('btn-upload-video').addEventListener('click', () => {
        this.elVideoInput.click();
      });
      this.elVideoInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          this.app.scenes[3].loadUserVideo(e.target.files[0]);
          this.app.switchScene(3);
          e.target.value = '';
        }
      });

      // Mindmap JSON Editor Modal
      document.getElementById('btn-edit-mindmap').addEventListener('click', () => this.openMindmapModal());
      document.getElementById('btn-close-modal').addEventListener('click', () => this.closeMindmapModal());

      document.querySelectorAll('#modal-template-btns [data-tpl]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-tpl');
          const tpl = this.store.MINDMAP_TEMPLATES[key];
          if (tpl) {
            this.elJsonEditor.value = JSON.stringify(tpl, null, 2);
            this.elModalStatus.textContent = `已载入预设「${tpl.title}」，点击“应用并重新构建”生效。`;
          }
        });
      });

      document.getElementById('btn-reset-mindmap').addEventListener('click', () => {
        const tpl = this.store.MINDMAP_TEMPLATES.monetization;
        this.elJsonEditor.value = JSON.stringify(tpl, null, 2);
        this.store.update({ customMindmapData: null, activeMindmapKey: 'monetization' });
        this.app.scenes[1].loadTemplate(tpl, false);
        this.elModalStatus.textContent = '已恢复默认黑金预设模板。';
      });

      document.getElementById('btn-apply-mindmap').addEventListener('click', () => {
        try {
          const parsed = JSON.parse(this.elJsonEditor.value);
          if (!parsed.root || !parsed.root.label) {
            throw new Error('JSON 需包含 root.label 字段');
          }
          this.store.update({ customMindmapData: parsed });
          this.app.scenes[1].loadTemplate(parsed, false);
          this.app.switchScene(1);
          this.closeMindmapModal();
        } catch (err) {
          this.elModalStatus.textContent = `JSON 格式错误：${err.message}`;
        }
      });

      // Fullscreen button
      document.getElementById('btn-fullscreen').addEventListener('click', () => this.toggleFullscreen());
    }

    openMindmapModal() {
      const current = this.store.getActiveMindmap();
      this.elJsonEditor.value = JSON.stringify(current, null, 2);
      this.elModal.classList.remove('hidden');
      document.body.classList.remove('cursor-hidden');
    }

    closeMindmapModal() {
      this.elModal.classList.add('hidden');
    }

    toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }

    bindKeyboard() {
      window.addEventListener('keydown', (e) => {
        if (document.activeElement === this.elJsonEditor) {
          if (e.key === 'Escape') this.closeMindmapModal();
          return;
        }
        if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
          this.app.switchScene(Number(e.key));
        } else if (e.key === 'm' || e.key === 'M') {
          if (this.elDock.classList.contains('visible')) {
            this.hideDock(true);
          } else {
            this.showDock(true);
          }
        } else if (e.key === 'f' || e.key === 'F') {
          this.toggleFullscreen();
        } else if (e.key === 'Escape') {
          this.closeMindmapModal();
          this.hideDock(true);
        }
      });
    }

    bindCursorAutoHide() {
      const resetIdle = () => {
        document.body.classList.remove('cursor-hidden');
        clearTimeout(this.mouseIdleTimer);
        this.mouseIdleTimer = setTimeout(() => {
          if (this.elModal.classList.contains('hidden') && !this.dockHover) {
            document.body.classList.add('cursor-hidden');
          }
        }, 2000);
      };
      window.addEventListener('mousemove', resetIdle, { passive: true });
      window.addEventListener('mousedown', resetIdle, { passive: true });
      // Start cleanly hidden after 2s on startup
      resetIdle();
    }

    bindDragAndDrop() {
      let dragDepth = 0;
      window.addEventListener('dragenter', (e) => {
        e.preventDefault();
        dragDepth++;
        this.elDropOverlay.classList.remove('hidden');
      });
      window.addEventListener('dragover', (e) => {
        e.preventDefault();
      });
      window.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) this.elDropOverlay.classList.add('hidden');
      });
      window.addEventListener('drop', (e) => {
        e.preventDefault();
        dragDepth = 0;
        this.elDropOverlay.classList.add('hidden');
        const files = e.dataTransfer && e.dataTransfer.files;
        if (!files || !files.length) return;
        const file = files[0];
        if (file.type.startsWith('image/')) {
          this.handleAvatarFile(file);
        } else if (file.type.startsWith('video/')) {
          this.app.scenes[3].loadUserVideo(file);
          this.app.switchScene(3);
        }
      });
    }

    syncUIWithState(st) {
      const meta = SCENE_META[st.activeScene] || SCENE_META[1];
      if (this.elSceneIdx) this.elSceneIdx.textContent = meta.idx;
      if (this.elSceneName) this.elSceneName.textContent = meta.name;
      if (this.elLiveCount) this.elLiveCount.textContent = String(st.cursorCount);
      if (this.elCursorVal) this.elCursorVal.textContent = String(st.cursorCount);
      if (this.elCursorSlider) this.elCursorSlider.value = String(st.cursorCount);
      if (this.elAutoCycleBtn) {
        this.elAutoCycleBtn.textContent = st.autoCycle ? '轮播: 开 (35s)' : '轮播: 关';
        this.elAutoCycleBtn.classList.toggle('active', st.autoCycle);
      }

      document.querySelectorAll('[data-scene-btn]').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.getAttribute('data-scene-btn')) === st.activeScene);
      });
      document.querySelectorAll('[data-speed]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-speed') === st.speedPreset);
      });
    }

    update(dt, now) {
      // Update real-time clock once per second
      const secTick = Math.floor(now * 2);
      if (secTick !== this._lastClockTick) {
        this._lastClockTick = secTick;
        const d = new Date();
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const ss = String(d.getSeconds()).padStart(2, '0');
        if (this.elClock) this.elClock.textContent = `${hh}:${mm}:${ss}`;

        const count = this.store.get().cursorCount;
        const tps = (count * 1.48 + Math.sin(now * 1.4) * 3.6 + 2.4).toFixed(1);
        if (this.elTps) this.elTps.textContent = `${tps}k tok/s`;
      }

      // Render header compute throughput pulse bar
      const ctx = this.pulseCtx;
      const { w, h } = this.pulseSize || { w: 84, h: 30 };
      ctx.clearRect(0, 0, w, h);

      const n = this.pulseBars.length;
      const gap = 2;
      const bw = (w - gap * (n - 1)) / n;
      for (let i = 0; i < n; i++) {
        const target = 0.22 + 0.72 * Math.abs(Math.sin(now * 2.8 + i * 0.45) * Math.cos(now * 1.3 + i * 0.2));
        this.pulseBars[i] += (target - this.pulseBars[i]) * Math.min(1, dt * 10);
        const bh = Math.max(3, this.pulseBars[i] * (h - 4));
        const x = i * (bw + gap);
        const y = h - bh - 2;
        ctx.fillStyle = this.pulseBars[i] > 0.72 ? '#F5C65C' : '#C68A30';
        ctx.fillRect(x, y, bw, bh);
      }
    }
  }

  window.StudioHUD = StudioHUD;
})();
