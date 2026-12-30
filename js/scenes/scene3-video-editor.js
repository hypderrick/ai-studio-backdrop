/* ==========================================================================
   Scene 3: Multi-Agent Black-Gold Auto Video Editor (Reference Studio Edition)
   Faithful real-time 60fps Canvas recreation of the Black-Gold NLE Workbench:
   - Left: 3x2 Media Bin (CLIP_001..024.mov) + ARCH / A+B Diamond Routing + SCENE PATCH JSON
   - Center: 实时成片预览 · SEQUENCE 01 (Local MP4 or Radiant Golden Knowledge-Graph Sphere) + FOLLOW EDITS Transport
   - Right: 属性调校 · INSPECTOR (POSITION/SCALE/ROTATION, Dual Bézier Keyframe Editor, 12-Ch Audio Bus, TYPE/SOUND/COMPOSE)
   - Bottom: SEQUENCE 01 · 11 TRACKS (V4..K1) · 268 Elements Progressive Build + Minimap + Markers + Footer
   ========================================================================== */
(function () {
  'use strict';

  const C = {
    bg: '#0A0908',
    panel: '#13110D',
    panelDark: '#100E0B',
    panelHi: '#261F12',
    edge: '#3A3122',
    edgeSoft: '#282117',
    muted: '#948870',
    text: '#F2EAD9',
    amber: '#F5C65C',
    goldBright: '#FFE294',
    cyan: '#D8A13E', // warm antique gold secondary (zero cyan!)
    barBg: '#2A2318'
  };

  // Exact 11 tracks from reference workbench-data.json
  const TRACKS = [
    { id: 0,  code: 'V4',  label: 'B-ROLL',     color: '#F5C65C', hWeight: 26, kind: 'video' },
    { id: 1,  code: 'V3',  label: 'MOTION',     color: '#E8B54A', hWeight: 24, kind: 'motion' },
    { id: 2,  code: 'V2',  label: 'TITLES',     color: '#FFE08C', hWeight: 25, kind: 'title' },
    { id: 3,  code: 'V1',  label: 'MASTER',     color: '#D99B32', hWeight: 38, kind: 'video' },
    { id: 4,  code: 'FX1', label: 'GRADE',      color: '#C88732', hWeight: 22, kind: 'grade' },
    { id: 5,  code: 'FX2', label: 'TRANS',      color: '#E3AE48', hWeight: 22, kind: 'transition' },
    { id: 6,  code: 'A1',  label: 'VOICE',      color: '#F2C464', hWeight: 29, kind: 'wave' },
    { id: 7,  code: 'A2',  label: 'SFX',        color: '#D49A3A', hWeight: 29, kind: 'wave' },
    { id: 8,  code: 'A3',  label: 'AMBIENCE',   color: '#B88032', hWeight: 26, kind: 'wave' },
    { id: 9,  code: 'A4',  label: 'MUSIC',      color: '#E6B95A', hWeight: 27, kind: 'wave' },
    { id: 10, code: 'K1',  label: 'AUTOMATION', color: '#F7D47A', hWeight: 25, kind: 'automation' }
  ];

  const PREVIEW_SUBTITLES = [
    '你现在看到的屏幕上',
    '整套搭建与维护方法 · 全自动黑金流水线',
    '28 个 AI Agent 同步接管 11 条剪辑轨道',
    '从素材入库、关键帧调校到多轨混音一键闭环',
    '一人公司也能拥有 24 小时不眠剪辑工作室'
  ];

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  // Deterministic pseudo-random for rich, consistent 268-element timeline architecture
  function seededRand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function generate268Clips() {
    const clips = [];
    let id = 1;
    const motionLabels = ['SCALE-01', 'CALLOUT', 'SPRING-04', 'MASK-15', 'CALLOUT-03', 'SCALE-08', 'SPRING-12', 'CALLOUT-18'];

    // Track 0: V4 B-ROLL (18 clips)
    for (let i = 0; i < 18; i++) {
      const start = (i / 18) * 0.94 + seededRand(i + 1) * 0.012;
      const dur = 0.028 + seededRand(i + 21) * 0.014;
      clips.push({ id: id++, track: 0, start, dur, kind: 'video', label: `B${String(i + 1).padStart(2, '0')}`, seed: i * 1.7 + 0.3, thumbStyle: i % 4 });
    }
    // Track 1: V3 MOTION (26 clips)
    for (let i = 0; i < 26; i++) {
      const start = (i / 26) * 0.95 + 0.004;
      const dur = 0.026 + seededRand(i + 41) * 0.011;
      clips.push({ id: id++, track: 1, start, dur, kind: 'motion', label: motionLabels[i % motionLabels.length], seed: i * 2.1 });
    }
    // Track 2: V2 TITLES (56 clips — dense subtitle lane)
    for (let i = 0; i < 56; i++) {
      const start = (i / 56) * 0.975;
      const dur = 0.0145 + seededRand(i + 80) * 0.002;
      clips.push({ id: id++, track: 2, start, dur, kind: 'title', label: `T${String((i % 28) + 1).padStart(2, '0')}`, seed: i });
    }
    // Track 3: V1 MASTER (28 clips — hero A-Roll with thumbnails)
    for (let i = 0; i < 28; i++) {
      const start = (i / 28) * 0.985;
      const dur = (1 / 28) * 0.94;
      clips.push({ id: id++, track: 3, start, dur, kind: 'video', label: `CLIP_${String(i + 1).padStart(3, '0')}`, seed: i * 3.1, thumbStyle: (i + 1) % 4 });
    }
    // Track 4: FX1 GRADE (12 clips)
    for (let i = 0; i < 12; i++) {
      const start = (i / 12) * 0.98;
      const dur = (1 / 12) * 0.96;
      clips.push({ id: id++, track: 4, start, dur, kind: 'grade', label: `LOOK_${String(i + 1).padStart(2, '0')}`, seed: i });
    }
    // Track 5: FX2 TRANS (26 crisp X transition squares)
    for (let i = 0; i < 26; i++) {
      const start = ((i + 0.5) / 26) * 0.96;
      const dur = 0.009;
      clips.push({ id: id++, track: 5, start, dur, kind: 'transition', label: '', seed: i });
    }
    // Track 6: A1 VOICE (30 dense voice clips)
    for (let i = 0; i < 30; i++) {
      const start = (i / 30) * 0.97;
      const dur = (1 / 30) * 0.88;
      clips.push({ id: id++, track: 6, start, dur, kind: 'wave', label: `VOX_${String(i + 1).padStart(2, '0')}`, seed: i * 1.9 + 2 });
    }
    // Track 7: A2 SFX (32 punctuated SFX clips)
    for (let i = 0; i < 32; i++) {
      const start = (i / 32) * 0.96 + seededRand(i + 200) * 0.008;
      const dur = 0.015 + seededRand(i + 250) * 0.01;
      clips.push({ id: id++, track: 7, start, dur, kind: 'wave', label: `SWEEP_${String(i + 1).padStart(2, '0')}`, seed: i * 2.7 + 1 });
    }
    // Track 8: A3 AMBIENCE (6 long beds)
    for (let i = 0; i < 6; i++) {
      const start = (i / 6) * 0.98;
      const dur = (1 / 6) * 0.96;
      clips.push({ id: id++, track: 8, start, dur, kind: 'wave', label: `AMB_0${i + 1}`, seed: i * 4.3 });
    }
    // Track 9: A4 MUSIC (6 musical blocks)
    for (let i = 0; i < 6; i++) {
      const start = (i / 6) * 0.98;
      const dur = (1 / 6) * 0.96;
      clips.push({ id: id++, track: 9, start, dur, kind: 'wave', label: `MUS_0${i + 1}`, seed: i * 5.1 + 3 });
    }
    // Track 10: K1 AUTOMATION (28 automation curve blocks = 268 total!)
    for (let i = 0; i < 28; i++) {
      const start = (i / 28) * 0.975;
      const dur = (1 / 28) * 0.93;
      clips.push({ id: id++, track: 10, start, dur, kind: 'automation', label: `AUTO_${i + 1}`, seed: i * 1.4 });
    }

    // Assign progressive reveal threshold `atNorm` (0.0 .. 0.98) following playhead sweep + slight stagger per track
    clips.forEach((c) => {
      c.color = TRACKS[c.track].color;
      c.atNorm = Math.max(0.005, Math.min(0.98, c.start + (seededRand(c.id * 7) - 0.5) * 0.035));
      c.highlight = 0;
    });
    clips.sort((a, b) => a.atNorm - b.atNorm);
    return clips;
  }

  // Generate 3D-like Radiant Golden Knowledge Graph Sphere (matching frame 2 of reference video)
  function generateGoldenSphere() {
    const nodes = [];
    const edges = [];
    const N = 135;
    for (let i = 0; i < N; i++) {
      const u = seededRand(i * 11 + 1);
      const v = seededRand(i * 17 + 3);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 0.28 + Math.pow(seededRand(i * 23 + 5), 0.65) * 0.72;
      nodes.push({
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        size: 1.1 + seededRand(i * 31) * 2.1,
        hub: i < 16
      });
    }
    // Dense radiant links from center & nearest neighbors
    for (let i = 0; i < N; i++) {
      // Link to core hub
      edges.push([i, i % 6]);
      // Link to 2 nearby nodes
      for (let k = 1; k <= 2; k++) {
        edges.push([i, (i + k * 7) % N]);
      }
    }
    return { nodes, edges };
  }

  class Scene3VideoEditor {
    constructor() {
      this.stageEl = document.getElementById('nle-monitor-drop');
      this.playerSlotEl = document.getElementById('nle-ref-player-slot');
      this.elVideo = document.getElementById('nle-user-video');
      this.previewCanvas = document.getElementById('nle-preview-canvas');
      this.previewCtx = this.previewCanvas.getContext('2d');
      this.studioCanvas = document.getElementById('nle-studio-canvas');
      this.ctx = this.studioCanvas.getContext('2d');

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = 1920;
      this.height = 1008;

      this.hasUserVideo = false;
      this.userVideoName = '';

      this.clips = generate268Clips();
      this.sphere = generateGoldenSphere();

      // Master cycle: 24s full build from 0 -> 268 elements, 4.5s hero showcase, 1.4s smooth fade reset
      this.cycleDuration = 23.0;
      this.showcaseDuration = 4.8;
      this.fadeDuration = 1.3;
      this.cycleTime = 7.5; // Start partway in (~33% built) so switching to Scene 3 looks immediately rich!
      this.phase = 'build'; // 'build' | 'showcase' | 'fade'
      this.timelineFade = 1;
      this.timelineSeconds = 56;

      // Interactive panel states driven by cursors
      this.mediaPage = 0;
      this.selectedMediaSlot = 4;
      this.activeControlBox = -1;
      this.activeInspectorBox = -1;
      this.activeTransportIdx = 1; // 0: CAPTION SYNC, 1: KEYFRAME LINK, 2: MULTITRACK MIX
      this.activeToolBtns = [true, true, false, false, false]; // LINK, SNAP active

      this.sliders = [
        { label: 'POSITION', val: 0.56, display: '1074.40' },
        { label: 'SCALE',    val: 0.64, display: '99.51%' },
        { label: 'ROTATION', val: 0.44, display: '-1.08°' }
      ];
      this.bezier = { y1: 0.38, y2: 0.24 };
      this.audioLevels = new Array(12).fill(0).map((_, i) => ({ v: 0.3 + (i % 5) * 0.12, peak: 0.65 }));

      this.activePatchClip = this.clips[0];
      this.patchHighlightRow = 2;

      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    loadUserVideo(file) {
      if (!file) return;
      const url = URL.createObjectURL(file);
      this.elVideo.src = url;
      this.elVideo.muted = true;
      this.elVideo.loop = true;
      this.elVideo.classList.add('loaded');
      this.elVideo.play().catch(() => {});
      this.hasUserVideo = true;
      this.userVideoName = file.name;
    }

    resize() {
      const rect = this.stageEl.getBoundingClientRect();
      this.width = Math.max(640, rect.width || window.innerWidth);
      this.height = Math.max(360, rect.height || window.innerHeight - 72);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.studioCanvas.width = Math.round(this.width * this.dpr);
      this.studioCanvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Compute exact layout rectangles matching reference layout.json
      const W = this.width;
      const H = this.height;
      const leftW = Math.round(W * 0.206);
      const rightW = Math.round(W * 0.195);
      const centerW = W - leftW - rightW;
      const upperH = Math.round(H * 0.592);
      const transportH = Math.round(H * 0.068);
      const playerHeaderH = Math.round(H * 0.044);
      const playerH = upperH - transportH - playerHeaderH;

      this.layout = {
        leftW,
        rightW,
        centerX: leftW,
        centerW,
        rightX: leftW + centerW,
        upperH,
        mediaH: Math.round(upperH * 0.525),
        controlsY: Math.round(upperH * 0.525),
        controlsH: upperH - Math.round(upperH * 0.525),
        playerHeaderH,
        playerY: playerHeaderH,
        playerH,
        transportY: upperH - transportH,
        transportH,
        timelineY: upperH,
        timelineH: H - upperH
      };

      // Sync central video/preview slot precisely to layout
      this.playerSlotEl.style.left = `${this.layout.centerX + 8}px`;
      this.playerSlotEl.style.top = `${this.layout.playerY + 4}px`;
      this.playerSlotEl.style.width = `${this.layout.centerW - 16}px`;
      this.playerSlotEl.style.height = `${this.layout.playerH - 8}px`;

      const pRect = this.playerSlotEl.getBoundingClientRect();
      const pw = Math.max(120, pRect.width || (this.layout.centerW - 16));
      const ph = Math.max(80, pRect.height || (this.layout.playerH - 8));
      this.previewCanvas.width = Math.round(pw * this.dpr);
      this.previewCanvas.height = Math.round(ph * this.dpr);
      this.previewCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.previewSize = { w: pw, h: ph };

      this.computeTrackGeometry();
    }

    computeTrackGeometry() {
      const L = this.layout;
      const toolbarH = Math.round(L.timelineH * 0.082);
      const minimapH = Math.round(L.timelineH * 0.046);
      const rulerH = Math.round(L.timelineH * 0.062);
      const footerH = Math.round(L.timelineH * 0.068);
      const tracksTop = L.timelineY + toolbarH + minimapH + rulerH;
      const tracksTotalH = L.timelineH - toolbarH - minimapH - rulerH - footerH;
      const totalWeight = TRACKS.reduce((s, t) => s + t.hWeight, 0);

      const headerW = Math.round(this.width * 0.086);
      const trackX = headerW + 10;
      const trackW = this.width - trackX - 18;

      let y = tracksTop;
      this.trackRects = TRACKS.map((tr) => {
        const h = (tr.hWeight / totalWeight) * tracksTotalH;
        const r = { ...tr, y, h, x: trackX, w: trackW };
        y += h;
        return r;
      });

      this.tlMetrics = {
        toolbarY: L.timelineY,
        toolbarH,
        minimapY: L.timelineY + toolbarH,
        minimapH,
        rulerY: L.timelineY + toolbarH + minimapH,
        rulerH,
        tracksTop,
        tracksBottom: tracksTop + tracksTotalH,
        footerY: L.timelineY + L.timelineH - footerH,
        footerH,
        headerW,
        trackX,
        trackW
      };
    }

    getProgressNorm() {
      if (this.phase === 'build') {
        return Math.min(1, this.cycleTime / this.cycleDuration);
      }
      return 1;
    }

    getVisibleClips() {
      const prog = this.getProgressNorm();
      return this.clips.filter((c) => c.atNorm <= prog);
    }

    // Map each cursor by its ID to a specialized NLE zone just like reference workbench-data.json!
    getActionForCursor(cursor) {
      const rect = this.stageEl.getBoundingClientRect();
      if (!rect.width || !this.layout) return null;
      const L = this.layout;
      const M = this.tlMetrics;

      // Zone assignment:
      // 0..17 -> Timeline (18 agents)
      // 18..19 -> Media Bin (2 agents)
      // 20..21 -> Controls (ARCH / A+B & SCENE PATCH, 2 agents)
      // 22..24 -> Inspector (Sliders, Bézier curve, 12-ch Audio Bus, 3 agents)
      // 25..27 -> Transport + Timeline Toolbar/Minimap (3 agents)
      const slot = cursor.id % 28;

      // --- MEDIA BIN SQUAD ---
      if (slot === 18 || slot === 19) {
        const pick = Math.floor(Math.random() * 6);
        const col = pick % 3;
        const row = Math.floor(pick / 3);
        const padX = 12;
        const topY = 42;
        const cellW = (L.leftW - padX * 2 - 12) / 3;
        const cellH = (L.mediaH - topY - 14 - 8) / 2;
        const cx = rect.left + padX + col * (cellW + 6) + cellW * 0.5;
        const cy = rect.top + topY + row * (cellH + 8) + cellH * 0.5;
        return {
          type: 'click',
          x: cx,
          y: cy,
          label: '',
          workDuration: 0.75,
          onArrive: () => {
            this.selectedMediaSlot = pick;
            if (Math.random() < 0.28) this.mediaPage = (this.mediaPage + 1) % 4;
          }
        };
      }

      // --- CONTROLS SQUAD (ARCH / A+B Diamond & SCENE PATCH JSON) ---
      if (slot === 20 || slot === 21) {
        const isArch = slot === 20;
        if (isArch) {
          const cx = rect.left + L.leftW * 0.24;
          const cy = rect.top + L.controlsY + L.controlsH * (Math.random() < 0.5 ? 0.44 : 0.64);
          return {
            type: 'click',
            x: cx + (Math.random() - 0.5) * 32,
            y: cy,
            label: '',
            workDuration: 0.85,
            onArrive: () => {
              this.activeControlBox = Math.random() < 0.5 ? 0 : 1;
            }
          };
        } else {
          const cx = rect.left + L.leftW * 0.72;
          const cy = rect.top + L.controlsY + L.controlsH * (0.34 + Math.random() * 0.46);
          return {
            type: 'select',
            x: cx - 32,
            y: cy - 10,
            endX: cx + 44,
            endY: cy + 12,
            label: '',
            dragDuration: 0.7,
            onArrive: () => {
              this.activeControlBox = 2;
              this.patchHighlightRow = 1 + Math.floor(Math.random() * 6);
            }
          };
        }
      }

      // --- INSPECTOR SQUAD (Sliders, Bézier Curve, Audio Bus) ---
      if (slot >= 22 && slot <= 24) {
        const rx = rect.left + L.rightX;
        const rw = L.rightW;
        if (slot === 22) {
          // Drag POSITION / SCALE / ROTATION slider
          const sIdx = Math.floor(Math.random() * 3);
          const sy = rect.top + 96 + sIdx * 34;
          const barX = rx + rw * 0.28;
          const barW = rw * 0.48;
          const cur = this.sliders[sIdx].val;
          const nxt = Math.max(0.22, Math.min(0.84, cur + (Math.random() - 0.5) * 0.36));
          return {
            type: 'drag',
            x: barX + cur * barW,
            y: sy,
            endX: barX + nxt * barW,
            endY: sy,
            label: '',
            dragDuration: 0.72,
            onArrive: () => { this.activeInspectorBox = sIdx; },
            onProgress: (p) => {
              const v = cur + (nxt - cur) * p;
              this.sliders[sIdx].val = v;
              if (sIdx === 0) this.sliders[0].display = (860 + v * 920).toFixed(2);
              else if (sIdx === 1) this.sliders[1].display = (96 + v * 6.5).toFixed(2) + '%';
              else this.sliders[2].display = ((v - 0.5) * 4.2).toFixed(2) + '°';
            },
            onComplete: () => { this.activeInspectorBox = -1; }
          };
        } else if (slot === 23) {
          // Bend Bézier curve handle
          const ky = rect.top + L.upperH * 0.43;
          const kh = L.upperH * 0.22;
          const isC1 = Math.random() < 0.5;
          const hx = rx + rw * (isC1 ? 0.34 : 0.68);
          const startY = isC1 ? this.bezier.y1 : this.bezier.y2;
          const endY = Math.max(0.14, Math.min(0.82, startY + (Math.random() - 0.5) * 0.42));
          return {
            type: 'drag',
            x: hx,
            y: ky + startY * kh,
            endX: hx + (Math.random() - 0.5) * 18,
            endY: ky + endY * kh,
            label: '',
            dragDuration: 0.76,
            onArrive: () => { this.activeInspectorBox = 3; },
            onProgress: (p) => {
              if (isC1) this.bezier.y1 = startY + (endY - startY) * p;
              else this.bezier.y2 = startY + (endY - startY) * p;
            },
            onComplete: () => { this.activeInspectorBox = -1; }
          };
        } else {
          // Touch 12-channel Audio Bus fader
          const ch = Math.floor(Math.random() * 12);
          const ax = rx + 14 + ((rw - 28) / 12) * (ch + 0.5);
          const ay = rect.top + L.upperH * 0.78;
          return {
            type: 'drag',
            x: ax,
            y: ay + 12,
            endX: ax,
            endY: ay - 16,
            label: '',
            dragDuration: 0.62,
            onArrive: () => {
              this.activeInspectorBox = 4;
              this.activeAudioCh = ch;
            },
            onComplete: () => {
              this.activeInspectorBox = -1;
            }
          };
        }
      }

      // --- TRANSPORT & MINIMAP SQUAD ---
      if (slot >= 25 && slot <= 27) {
        if (slot === 25 || slot === 26) {
          const idx = Math.floor(Math.random() * 3);
          const tx = rect.left + L.centerX + 26 + idx * (L.centerW * 0.295);
          const ty = rect.top + L.transportY + L.transportH * 0.52;
          return {
            type: 'click',
            x: tx,
            y: ty,
            label: '',
            workDuration: 0.7,
            onArrive: () => { this.activeTransportIdx = idx; }
          };
        } else {
          // Scrub minimap / toolbar buttons
          const mx = rect.left + M.trackX + Math.random() * M.trackW * Math.max(0.15, this.getProgressNorm());
          const my = rect.top + M.minimapY + M.minimapH * 0.5;
          return {
            type: 'drag',
            x: mx,
            y: my,
            endX: Math.min(rect.left + M.trackX + M.trackW - 12, mx + 64),
            endY: my,
            label: '',
            dragDuration: 0.85
          };
        }
      }

      // --- TIMELINE SQUAD (18 agents actively placing, trimming, nudging clips along the live build frontier!) ---
      const visible = this.getVisibleClips();
      if (visible.length > 0) {
        // Prefer working near the active build playhead frontier (last 35% of placed clips)
        const poolStart = Math.max(0, Math.floor(visible.length * 0.55));
        const pickIdx = Math.random() < 0.72
          ? poolStart + Math.floor(Math.random() * (visible.length - poolStart))
          : Math.floor(Math.random() * visible.length);
        const clip = visible[pickIdx];
        const tr = this.trackRects[clip.track];
        const cx = rect.left + M.trackX + (clip.start + clip.dur * 0.5) * M.trackW;
        const cy = rect.top + tr.y + tr.h * 0.5;

        const isTrim = Math.random() < 0.42;
        if (isTrim) {
          const edgeX = rect.left + M.trackX + (clip.start + clip.dur) * M.trackW;
          const dx = (Math.random() - 0.45) * 28;
          return {
            type: 'trim',
            x: edgeX,
            y: cy,
            endX: edgeX + dx,
            endY: cy,
            trimHeight: tr.h + 8,
            label: '',
            dragDuration: 0.58,
            onArrive: () => {
              clip.highlight = 1;
              this.activePatchClip = clip;
            }
          };
        } else {
          const dx = (Math.random() - 0.5) * 34;
          return {
            type: 'drag',
            x: cx,
            y: cy,
            endX: cx + dx,
            endY: cy,
            label: '',
            dragDuration: 0.64,
            onArrive: () => {
              clip.highlight = 1;
              this.activePatchClip = clip;
            }
          };
        }
      }

      // Fallback on timeline
      const tr = this.trackRects[cursor.id % this.trackRects.length];
      return {
        type: 'click',
        x: rect.left + M.trackX + Math.random() * M.trackW * 0.6,
        y: rect.top + tr.y + tr.h * 0.5,
        label: '',
        workDuration: 0.45
      };
    }

    update(dt, now, speedMult) {
      const effDt = dt * speedMult;
      this.cycleTime += effDt;

      if (this.phase === 'build') {
        this.timelineFade = 1;
        if (this.cycleTime >= this.cycleDuration) {
          this.phase = 'showcase';
          this.cycleTime = 0;
        }
      } else if (this.phase === 'showcase') {
        if (this.cycleTime >= this.showcaseDuration) {
          this.phase = 'fade';
          this.cycleTime = 0;
        }
      } else if (this.phase === 'fade') {
        this.timelineFade = Math.max(0, 1 - this.cycleTime / this.fadeDuration);
        if (this.cycleTime >= this.fadeDuration) {
          this.phase = 'build';
          this.cycleTime = 0.6;
          this.timelineFade = 1;
          this.mediaPage = (this.mediaPage + 1) % 4;
        }
      }

      // Decay clip selection highlights
      for (let i = 0; i < this.clips.length; i++) {
        if (this.clips[i].highlight > 0) {
          this.clips[i].highlight = Math.max(0, this.clips[i].highlight - effDt * 1.4);
        }
      }

      // Smooth 12-ch audio bus bounce
      for (let i = 0; i < 12; i++) {
        const ch = this.audioLevels[i];
        const target = 0.14 + 0.68 * Math.abs(Math.sin(now * (3.8 + i * 0.25) + i * 0.93) * Math.sin(now * 0.85 + i));
        ch.v += (target - ch.v) * Math.min(1, effDt * 11);
        if (ch.v > ch.peak) ch.peak = ch.v;
        else ch.peak = Math.max(ch.v, ch.peak - effDt * 0.28);
      }

      // Keep active patch clip synced near the build frontier
      const visible = this.getVisibleClips();
      if (visible.length > 0 && Math.floor(now * 2.5) !== this._lastPatchTick) {
        this._lastPatchTick = Math.floor(now * 2.5);
        this.activePatchClip = visible[visible.length - 1];
        this.patchHighlightRow = (this.patchHighlightRow + 1) % 8;
      }
    }

    render(now) {
      this.renderPreview(now);
      this.renderStudio(now);
    }

    // Center 16:9 Preview: User local MP4 OR Radiant Golden Dense Knowledge-Graph Sphere (reference frame 2!)
    renderPreview(now) {
      const ctx = this.previewCtx;
      const { w, h } = this.previewSize || { w: 0, h: 0 };
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      if (!this.hasUserVideo) {
        // Deep obsidian studio backdrop
        const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 8, w * 0.5, h * 0.48, w * 0.55);
        bg.addColorStop(0, '#1B1408');
        bg.addColorStop(0.45, '#0B0907');
        bg.addColorStop(1, '#050506');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Rotate & project the dense golden knowledge sphere
        const cx = w * 0.5;
        const cy = h * 0.46;
        const rad = Math.min(w, h) * 0.41;
        const rotY = now * 0.24;
        const rotX = Math.sin(now * 0.18) * 0.28;
        const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
        const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

        const proj = this.sphere.nodes.map((n) => {
          const x1 = n.x * cosY - n.z * sinY;
          const z1 = n.x * sinY + n.z * cosY;
          const y2 = n.y * cosX - z1 * sinX;
          const z2 = n.y * sinX + z1 * cosX;
          const persp = 1.65 / (2.35 - z2);
          return {
            x: cx + x1 * rad * persp,
            y: cy + y2 * rad * persp,
            z: z2,
            s: n.size * persp,
            hub: n.hub
          };
        });

        // Radiant golden core bloom
        const bloom = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad * 0.72);
        bloom.addColorStop(0, 'rgba(245, 198, 92, 0.34)');
        bloom.addColorStop(0.45, 'rgba(216, 156, 60, 0.11)');
        bloom.addColorStop(1, 'rgba(216, 156, 60, 0)');
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(cx, cy, rad * 0.72, 0, Math.PI * 2);
        ctx.fill();

        // Delicate gold web edges
        ctx.lineWidth = 0.75;
        for (let i = 0; i < this.sphere.edges.length; i++) {
          const [a, b] = this.sphere.edges[i];
          const pa = proj[a];
          const pb = proj[b];
          const depthAlpha = Math.max(0.08, Math.min(0.42, (pa.z + pb.z + 2) * 0.14));
          ctx.strokeStyle = `rgba(245, 198, 92, ${depthAlpha})`;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }

        // Luminous gold nodes
        for (let i = 0; i < proj.length; i++) {
          const p = proj[i];
          const alpha = Math.max(0.28, Math.min(1, (p.z + 1.4) * 0.55));
          ctx.fillStyle = p.hub ? `rgba(255, 240, 184, ${alpha})` : `rgba(245, 198, 92, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cinema broadcast subtitle bar matching reference video look!
        const subIdx = Math.floor(now / 4.2) % PREVIEW_SUBTITLES.length;
        const subText = PREVIEW_SUBTITLES[subIdx];
        ctx.font = `700 ${Math.round(h * 0.062)}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(8, 7, 6, 0.74)';
        const tw = ctx.measureText(subText).width;
        roundRect(ctx, cx - tw * 0.5 - 18, h * 0.855 - 18, tw + 36, 36, 6);
        ctx.fill();
        ctx.fillStyle = '#F7F1E3';
        ctx.fillText(subText, cx, h * 0.855);
      }
    }

    renderStudio(now) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const L = this.layout;
      const s = Math.max(0.7, Math.min(1.9, W / 1920));

      ctx.clearRect(0, 0, W, H);

      // Paint opaque panels AROUND the central player slot (leaving player slot transparent!)
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, L.leftW, L.upperH); // Left column
      ctx.fillRect(L.rightX, 0, L.rightW, L.upperH); // Right column
      ctx.fillRect(L.centerX, 0, L.centerW, L.playerHeaderH + 4); // Top player header
      ctx.fillRect(L.centerX, L.transportY, L.centerW, L.transportH); // Bottom transport strip
      ctx.fillRect(0, L.timelineY, W, L.timelineH); // Full bottom timeline

      // Subtle panel divider borders
      ctx.strokeStyle = C.edge;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(L.leftW, 0); ctx.lineTo(L.leftW, L.upperH);
      ctx.moveTo(L.rightX, 0); ctx.lineTo(L.rightX, L.upperH);
      ctx.moveTo(0, L.upperH); ctx.lineTo(W, L.upperH);
      ctx.stroke();

      const visible = this.getVisibleClips();
      const prog = this.getProgressNorm();

      this.drawLeftPanel(ctx, L, s, now, visible);
      this.drawCenterChrome(ctx, L, s, now, prog);
      this.drawRightInspector(ctx, L, s, now, visible);
      this.drawTimeline(ctx, s, now, visible, prog);
    }

    drawLeftPanel(ctx, L, s, now, visible) {
      const lw = L.leftW;
      const pad = 12 * s;

      // Top Header: 素材库 · MEDIA BIN + INDEX xxx / 132
      ctx.font = `700 ${11.5 * s}px -apple-system, "PingFang SC", sans-serif`;
      ctx.fillStyle = C.amber;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('素材库 · MEDIA BIN', pad, 19 * s);

      const idxVal = Math.max(1, Math.min(132, Math.round((visible.length / this.clips.length) * 132)));
      ctx.font = `700 ${10 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.amber;
      ctx.textAlign = 'right';
      ctx.fillText(`INDEX ${String(idxVal).padStart(3, '0')} / 132`, lw - pad, 19 * s);

      ctx.strokeStyle = C.edge;
      ctx.beginPath();
      ctx.moveTo(pad, 33 * s); ctx.lineTo(lw - pad, 33 * s);
      ctx.stroke();

      // 3x2 Media Bin Grid (6 clip cards matching reference!)
      const gridTop = 41 * s;
      const gridH = L.mediaH - gridTop - 10 * s;
      const gapX = 7 * s;
      const gapY = 7 * s;
      const cardW = (lw - pad * 2 - gapX * 2) / 3;
      const cardH = (gridH - gapY) / 2;

      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const x = pad + col * (cardW + gapX);
        const y = gridTop + row * (cardH + gapY);
        const clipNum = this.mediaPage * 6 + i + 1;
        const sel = i === this.selectedMediaSlot;
        const scrub = ((now * 0.28 + i * 0.23) % 1);

        roundRect(ctx, x, y, cardW, cardH, 4 * s);
        ctx.fillStyle = sel ? C.panelHi : C.panel;
        ctx.fill();
        ctx.strokeStyle = sel ? C.amber : C.edge;
        ctx.lineWidth = sel ? 1.4 : 0.8;
        ctx.stroke();

        // Dark-gold mini thumbnail preview inside card
        const tx = x + 5 * s, ty = y + 5 * s, tw = cardW - 10 * s, th = cardH - 28 * s;
        ctx.fillStyle = '#080706';
        ctx.fillRect(tx, ty, tw, th);
        this.drawMiniClipGraphic(ctx, tx, ty, tw, th, (clipNum + i) % 4, now);

        // Filename CLIP_0xx.mov
        ctx.font = `600 ${9.2 * s}px "SF Mono", Consolas, monospace`;
        ctx.fillStyle = sel ? C.amber : C.text;
        ctx.textAlign = 'left';
        ctx.fillText(`CLIP_${String(clipNum).padStart(3, '0')}.mov`, x + 6 * s, y + cardH - 13 * s);

        // Progress scrub line
        ctx.fillStyle = C.barBg;
        ctx.fillRect(x + 5 * s, y + cardH - 6 * s, tw, 2 * s);
        ctx.fillStyle = sel ? C.amber : C.cyan;
        ctx.fillRect(x + 5 * s, y + cardH - 6 * s, tw * scrub, 2 * s);
      }

      // Horizontal separator above ARCH + SCENE PATCH
      ctx.strokeStyle = C.edge;
      ctx.beginPath();
      ctx.moveTo(pad, L.controlsY); ctx.lineTo(lw - pad, L.controlsY);
      ctx.stroke();

      // Bottom Split: Left ARCH / A+B Diamond Routing (45%) + Right SCENE PATCH JSON (55%)
      const cY = L.controlsY + 9 * s;
      const cH = L.controlsH - 18 * s;
      const archW = (lw - pad * 2 - 8 * s) * 0.455;
      const patchX = pad + archW + 8 * s;
      const patchW = lw - pad - patchX;

      // ARCH / A + B Card
      roundRect(ctx, pad, cY, archW, cH, 5 * s);
      ctx.fillStyle = C.panel;
      ctx.fill();
      ctx.strokeStyle = C.edge;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.font = `700 ${9.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.text;
      ctx.textAlign = 'left';
      ctx.fillText('ARCH / A + B', pad + 9 * s, cY + 16 * s);
      ctx.font = `600 ${8.5 * s}px -apple-system, sans-serif`;
      ctx.fillStyle = C.muted;
      ctx.fillText('LAYER ROUTING', pad + 9 * s, cY + 30 * s);

      // Two overlapping isometric golden diamonds!
      const dCx = pad + archW * 0.5;
      const dRw = archW * 0.39;
      const dRh = cH * 0.165;
      const dY1 = cY + cH * 0.45;
      const dY2 = cY + cH * 0.65;

      // Dashed vertical routing connectors between diamonds
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 136, 112, 0.4)';
      ctx.setLineDash([3, 3]);
      [-0.6, -0.3, 0, 0.3, 0.6].forEach((f) => {
        const vx = dCx + f * dRw;
        const dy = Math.abs(f) * dRh;
        ctx.beginPath();
        ctx.moveTo(vx, dY1 - dRh + dy);
        ctx.lineTo(vx, dY2 - dRh + dy);
        ctx.stroke();
      });
      ctx.restore();

      // Diamond A (TITLES & FX)
      ctx.beginPath();
      ctx.moveTo(dCx - dRw, dY1); ctx.lineTo(dCx, dY1 - dRh); ctx.lineTo(dCx + dRw, dY1); ctx.lineTo(dCx, dY1 + dRh);
      ctx.closePath();
      ctx.fillStyle = 'rgba(245, 198, 92, 0.12)';
      ctx.fill();
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = this.activeControlBox === 0 ? 1.6 : 1;
      ctx.stroke();

      // Diamond B (VIDEO & AUDIO)
      ctx.beginPath();
      ctx.moveTo(dCx - dRw, dY2); ctx.lineTo(dCx, dY2 - dRh); ctx.lineTo(dCx + dRw, dY2); ctx.lineTo(dCx, dY2 + dRh);
      ctx.closePath();
      ctx.fillStyle = 'rgba(216, 161, 62, 0.1)';
      ctx.fill();
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = this.activeControlBox === 1 ? 1.6 : 1;
      ctx.stroke();

      ctx.font = `600 ${8.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = C.amber;
      ctx.fillText('A / TITLES & FX', dCx, dY1 + 1);
      ctx.fillStyle = C.cyan;
      ctx.fillText('B / VIDEO & AUDIO', dCx, dY2 + 1);

      // Moving luminous gold pulse dot through both diamonds
      const dotY = (dY1 - dRh) + ((now * 0.65) % 1) * ((dY2 + dRh) - (dY1 - dRh));
      ctx.fillStyle = C.amber;
      ctx.beginPath();
      ctx.arc(dCx, dotY, 2.8 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `600 ${8.4 * s}px "SF Mono", Consolas, monospace`;
      ctx.textAlign = 'left';
      ctx.fillStyle = C.muted;
      ctx.fillText('COMPOSE → TIMELINE', pad + 9 * s, cY + cH - 12 * s);

      // SCENE PATCH JSON Card
      roundRect(ctx, patchX, cY, patchW, cH, 5 * s);
      ctx.fillStyle = C.panelDark;
      ctx.fill();
      ctx.strokeStyle = C.edge;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.font = `700 ${9.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.amber;
      ctx.textAlign = 'left';
      ctx.fillText('SCENE PATCH', patchX + 9 * s, cY + 16 * s);
      ctx.textAlign = 'right';
      ctx.fillText('LIVE', patchX + patchW - 9 * s, cY + 16 * s);

      const pc = this.activePatchClip || this.clips[0];
      const laneCode = TRACKS[pc.track].code;
      const inSec = (pc.start * this.timelineSeconds).toFixed(3);
      const spanSec = (pc.dur * this.timelineSeconds).toFixed(3);
      const lines = [
        '{',
        `  "shot": "${pc.label || 'TRANS_01'}",`,
        `  "lane": "${laneCode}",`,
        `  "in": ${inSec},`,
        `  "span": ${spanSec},`,
        '  "link": ["caption","voice"],',
        `  "state": "${this.phase === 'build' ? 'updating' : 'committed'}"`,
        '}'
      ];

      const rowH = (cH - 34 * s) / 8;
      ctx.font = `600 ${8.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.textAlign = 'left';
      for (let i = 0; i < lines.length; i++) {
        const ly = cY + 32 * s + i * rowH;
        if (i === this.patchHighlightRow) {
          ctx.fillStyle = 'rgba(245, 198, 92, 0.1)';
          ctx.fillRect(patchX + 5 * s, ly - rowH * 0.45, patchW - 10 * s, rowH);
        }
        ctx.fillStyle = C.muted;
        ctx.fillText(String(i + 1).padStart(2, '0'), patchX + 8 * s, ly);
        ctx.fillStyle = (i === 1) ? C.amber : (i === 2 || i === 6) ? C.cyan : C.text;
        ctx.fillText(lines[i], patchX + 25 * s, ly);
      }
    }

    drawMiniClipGraphic(ctx, x, y, w, h, style, now) {
      if (style === 0) {
        // Radiant gold sphere preview thumb
        const cx = x + w * 0.5, cy = y + h * 0.5, r = Math.min(w, h) * 0.38;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
        g.addColorStop(0, 'rgba(245, 198, 92, 0.9)');
        g.addColorStop(0.55, 'rgba(216, 156, 60, 0.3)');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      } else if (style === 1) {
        // Studio card / slide preview thumb
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.45)';
        ctx.strokeRect(x + w * 0.14, y + h * 0.18, w * 0.72, h * 0.64);
        ctx.fillStyle = 'rgba(245, 198, 92, 0.65)';
        ctx.fillRect(x + w * 0.22, y + h * 0.34, w * 0.46, 2.5);
        ctx.fillStyle = 'rgba(216, 156, 60, 0.45)';
        ctx.fillRect(x + w * 0.22, y + h * 0.52, w * 0.56, 2);
      } else if (style === 2) {
        // Bar chart preview thumb
        for (let b = 0; b < 5; b++) {
          const bh = h * (0.25 + 0.55 * Math.abs(Math.sin(b * 1.4 + now * 0.6)));
          ctx.fillStyle = b === 3 ? C.amber : 'rgba(216, 161, 62, 0.65)';
          ctx.fillRect(x + w * (0.16 + b * 0.14), y + h * 0.85 - bh, w * 0.09, bh);
        }
      } else {
        // Waveform / speaker frame preview thumb
        ctx.strokeStyle = C.amber;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k < 14; k++) {
          const bx = x + 4 + (k / 13) * (w - 8);
          const bh = (0.15 + 0.32 * Math.abs(Math.sin(k * 1.3 + style))) * h;
          ctx.moveTo(bx, y + h * 0.5 - bh);
          ctx.lineTo(bx, y + h * 0.5 + bh);
        }
        ctx.stroke();
      }
    }

    drawCenterChrome(ctx, L, s, now, prog) {
      const cx = L.centerX;
      const cw = L.centerW;

      // Top bar above player: 实时成片预览 · SEQUENCE 01 + @何耀澎 · 实时预览 badge
      ctx.font = `700 ${11.5 * s}px -apple-system, "PingFang SC", sans-serif`;
      ctx.fillStyle = C.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('实时成片预览 · SEQUENCE 01', cx + 14 * s, L.playerHeaderH * 0.52);

      // Gold right pill: @何耀澎 · 实时预览
      const pillW = 148 * s, pillH = 22 * s;
      const px = cx + cw - pillW - 12 * s;
      const py = (L.playerHeaderH - pillH) * 0.5;
      roundRect(ctx, px, py, pillW, pillH, 11 * s);
      ctx.fillStyle = 'rgba(245, 198, 92, 0.1)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 198, 92, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = `600 ${10 * s}px -apple-system, "PingFang SC", sans-serif`;
      ctx.fillStyle = C.amber;
      ctx.textAlign = 'center';
      ctx.fillText(this.hasUserVideo ? `底片 · ${this.userVideoName.slice(0, 10)}` : '@何耀澎 · 实时预览', px + pillW * 0.5, py + pillH * 0.52);

      // Bottom Transport Bar (FOLLOW EDITS · CAPTION SYNC / KEYFRAME LINK / MULTITRACK MIX)
      const ty = L.transportY;
      const th = L.transportH;
      ctx.fillStyle = '#110F0B';
      ctx.fillRect(cx + 1, ty, cw - 2, th);
      ctx.strokeStyle = C.edgeSoft;
      ctx.beginPath();
      ctx.moveTo(cx, ty); ctx.lineTo(cx + cw, ty);
      ctx.stroke();

      ctx.font = `700 ${10.5 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.text;
      ctx.textAlign = 'left';
      ctx.fillText('FOLLOW EDITS', cx + 16 * s, ty + th * 0.28);

      ctx.fillStyle = C.cyan;
      ctx.textAlign = 'right';
      ctx.fillText('A + B', cx + cw - 18 * s, ty + th * 0.28);

      // 3 radio toggles
      const labels = ['CAPTION SYNC', 'KEYFRAME LINK', 'MULTITRACK MIX'];
      ctx.font = `700 ${10 * s}px "SF Mono", Consolas, monospace`;
      ctx.textAlign = 'left';
      labels.forEach((lbl, idx) => {
        const rx = cx + 22 * s + idx * (cw * 0.295);
        const ry = ty + th * 0.55;
        const active = idx === this.activeTransportIdx;
        ctx.beginPath();
        ctx.arc(rx, ry, 4.5 * s, 0, Math.PI * 2);
        ctx.fillStyle = active ? C.amber : 'transparent';
        ctx.fill();
        ctx.strokeStyle = active ? C.amber : C.muted;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = active ? C.amber : C.muted;
        ctx.fillText(lbl, rx + 11 * s, ry + 0.5);
      });

      // Live transport timecode + FPS
      const curSec = prog * this.timelineSeconds;
      const tc = `${String(Math.floor(curSec / 60)).padStart(2, '0')}:${(curSec % 60).toFixed(2).padStart(5, '0')}`;
      ctx.font = `700 ${10.5 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.text;
      ctx.textAlign = 'left';
      ctx.fillText(tc, cx + 16 * s, ty + th * 0.84);

      ctx.fillStyle = C.muted;
      ctx.textAlign = 'right';
      ctx.fillText('60 FPS / SILENT', cx + cw - 18 * s, ty + th * 0.84);
    }

    drawRightInspector(ctx, L, s, now, visible) {
      const rx = L.rightX;
      const rw = L.rightW;
      const pad = 12 * s;

      // Top Header: 属性调校 · INSPECTOR
      ctx.font = `700 ${11.5 * s}px -apple-system, "PingFang SC", sans-serif`;
      ctx.fillStyle = C.amber;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('属性调校 · INSPECTOR', rx + pad, 19 * s);

      ctx.strokeStyle = C.edge;
      ctx.beginPath();
      ctx.moveTo(rx + pad, 33 * s); ctx.lineTo(rx + rw - pad, 33 * s);
      ctx.stroke();

      // Active Clip Header Box (A2 / SWEEP_20 · LINKED ◇)
      const pc = this.activePatchClip || this.clips[0];
      const boxY = 42 * s, boxH = 30 * s;
      roundRect(ctx, rx + pad, boxY, rw - pad * 2, boxH, 4 * s);
      ctx.fillStyle = C.panel;
      ctx.fill();
      ctx.strokeStyle = C.edge;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.font = `700 ${10.5 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.text;
      ctx.textAlign = 'left';
      ctx.fillText(`${TRACKS[pc.track].code} / ${pc.label || 'TRANS'}`, rx + pad + 10 * s, boxY + boxH * 0.52);
      ctx.fillStyle = C.cyan;
      ctx.textAlign = 'right';
      ctx.fillText('LINKED ◇', rx + rw - pad - 10 * s, boxY + boxH * 0.52);

      // 3 Parameter Sliders: POSITION, SCALE, ROTATION
      this.sliders.forEach((sl, i) => {
        const sy = 96 * s + i * 34 * s;
        if (this.activeInspectorBox === i) {
          roundRect(ctx, rx + pad, sy - 12 * s, rw - pad * 2, 24 * s, 4 * s);
          ctx.fillStyle = 'rgba(245, 198, 92, 0.08)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(245, 198, 92, 0.55)';
          ctx.stroke();
        }
        ctx.font = `600 ${9.2 * s}px "SF Mono", Consolas, monospace`;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'left';
        ctx.fillText(sl.label, rx + pad + 2 * s, sy);

        const barX = rx + rw * 0.28;
        const barW = rw * 0.46;
        ctx.fillStyle = C.barBg;
        roundRect(ctx, barX, sy - 1.5 * s, barW, 3 * s, 1.5 * s);
        ctx.fill();
        ctx.fillStyle = i === 1 ? C.cyan : C.amber;
        roundRect(ctx, barX, sy - 1.5 * s, barW * sl.val, 3 * s, 1.5 * s);
        ctx.fill();

        // Hollow gold knob
        ctx.beginPath();
        ctx.arc(barX + barW * sl.val, sy, 4.2 * s, 0, Math.PI * 2);
        ctx.fillStyle = C.panel;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = i === 1 ? C.cyan : C.amber;
        ctx.stroke();

        ctx.font = `600 ${9.8 * s}px "SF Mono", Consolas, monospace`;
        ctx.fillStyle = C.text;
        ctx.textAlign = 'right';
        ctx.fillText(sl.display, rx + rw - pad, sy);
      });

      // KEYFRAME EDITOR · CUBIC / EASE
      const kfHeadY = L.upperH * 0.39;
      ctx.font = `700 ${9.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.text;
      ctx.textAlign = 'left';
      ctx.fillText('KEYFRAME EDITOR', rx + pad, kfHeadY);
      ctx.fillStyle = C.muted;
      ctx.textAlign = 'right';
      ctx.fillText('CUBIC / EASE', rx + rw - pad, kfHeadY);

      const kfY = kfHeadY + 12 * s;
      const kfH = L.upperH * 0.235;
      const kfW = rw - pad * 2;
      roundRect(ctx, rx + pad, kfY, kfW, kfH, 4 * s);
      ctx.fillStyle = C.panelDark;
      ctx.fill();
      ctx.strokeStyle = this.activeInspectorBox === 3 ? C.amber : C.edge;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Subtle inner grid
      ctx.strokeStyle = '#2B2418';
      ctx.lineWidth = 0.6;
      for (let gx = 1; gx <= 6; gx++) {
        const x = rx + pad + (kfW / 7) * gx;
        ctx.beginPath(); ctx.moveTo(x, kfY + 8); ctx.lineTo(x, kfY + kfH - 8); ctx.stroke();
      }
      for (let gy = 1; gy <= 3; gy++) {
        const y = kfY + (kfH / 4) * gy;
        ctx.beginPath(); ctx.moveTo(rx + pad + 8, y); ctx.lineTo(rx + pad + kfW - 8, y); ctx.stroke();
      }

      // Dual intersecting Bézier curves (Primary Champagne + Secondary Amber)
      const p0x = rx + pad + 14 * s, p0y = kfY + kfH - 16 * s;
      const p3x = rx + pad + kfW - 14 * s, p3y = kfY + 16 * s;
      const c1x = rx + pad + kfW * 0.30, c1y = kfY + this.bezier.y1 * kfH;
      const c2x = rx + pad + kfW * 0.70, c2y = kfY + this.bezier.y2 * kfH;

      // Dashed tangent handles
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 198, 92, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y); ctx.lineTo(c1x, c1y);
      ctx.moveTo(p3x, p3y); ctx.lineTo(c2x, c2y);
      ctx.stroke();
      ctx.restore();

      // Secondary curve
      ctx.strokeStyle = 'rgba(216, 161, 62, 0.7)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y - 4);
      ctx.bezierCurveTo(
        rx + pad + kfW * 0.28, kfY + kfH * 0.78 - Math.sin(now * 0.8) * 14,
        rx + pad + kfW * 0.66, kfY + kfH * 0.72 + Math.cos(now * 0.9) * 10,
        p3x, p3y + 22
      );
      ctx.stroke();

      // Primary champagne curve
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p3x, p3y);
      ctx.stroke();

      // Hollow square control handles
      [[p0x, p0y], [c1x, c1y], [c2x, c2y], [p3x, p3y]].forEach(([hx, hy]) => {
        ctx.fillStyle = C.panel;
        ctx.strokeStyle = C.amber;
        ctx.lineWidth = 1.1;
        ctx.fillRect(hx - 2.8, hy - 2.8, 5.6, 5.6);
        ctx.strokeRect(hx - 2.8, hy - 2.8, 5.6, 5.6);
      });

      // Moving golden bead on primary spline
      const u = (now * 0.35) % 1;
      const iu = 1 - u;
      const bx = iu*iu*iu*p0x + 3*iu*iu*u*c1x + 3*iu*u*u*c2x + u*u*u*p3x;
      const by = iu*iu*iu*p0y + 3*iu*iu*u*c1y + 3*iu*u*u*c2y + u*u*u*p3y;
      ctx.fillStyle = C.amber;
      ctx.beginPath(); ctx.arc(bx, by, 3.6 * s, 0, Math.PI * 2); ctx.fill();

      // AUDIO BUS / MULTICHANNEL · 12 CHANNELS
      const auHeadY = kfY + kfH + 18 * s;
      ctx.font = `700 ${9.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.text;
      ctx.textAlign = 'left';
      ctx.fillText('AUDIO BUS / MULTICHANNEL', rx + pad, auHeadY);
      ctx.fillStyle = C.muted;
      ctx.textAlign = 'right';
      ctx.fillText('12 CHANNELS', rx + rw - pad, auHeadY);

      const auTop = auHeadY + 11 * s;
      const auH = Math.max(36, L.upperH - auTop - 48 * s);
      const colStep = (rw - pad * 2) / 12;
      const barW = Math.max(8, colStep * 0.62);

      for (let i = 0; i < 12; i++) {
        const ch = this.audioLevels[i];
        const x = rx + pad + i * colStep + (colStep - barW) * 0.5;
        ctx.fillStyle = '#1E1A13';
        roundRect(ctx, x, auTop, barW, auH, 2);
        ctx.fill();

        const fh = ch.v * auH;
        ctx.fillStyle = i > 8 ? 'rgba(245, 198, 92, 0.82)' : 'rgba(216, 161, 62, 0.78)';
        ctx.fillRect(x, auTop + auH - fh, barW, fh);

        // Bright ivory peak-hold hairline
        const pkY = auTop + auH - ch.peak * auH;
        ctx.strokeStyle = '#FFF0C4';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x - 1, pkY); ctx.lineTo(x + barW + 1, pkY); ctx.stroke();

        // Highlight frame when cursor adjusts channel
        if (this.activeInspectorBox === 4 && this.activeAudioCh === i) {
          ctx.strokeStyle = C.amber;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x - 3, auTop - 3, barW + 6, auH + 6);
        }

        ctx.font = `600 ${8 * s}px "SF Mono", Consolas, monospace`;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1).padStart(2, '0'), x + barW * 0.5, auTop + auH + 10 * s);
      }

      // Bottom 3 completion progress bars: TYPE / SOUND / COMPOSE
      const typePct = Math.min(1, visible.filter((c) => c.kind === 'title').length / 56);
      const soundPct = Math.min(1, visible.filter((c) => c.kind === 'wave').length / 74);
      const compPct = Math.min(1, visible.length / this.clips.length);
      const metrics = [
        { k: 'TYPE', v: typePct, color: C.amber },
        { k: 'SOUND', v: soundPct, color: C.cyan },
        { k: 'COMPOSE', v: compPct, color: C.amber }
      ];
      const botY = L.upperH - 16 * s;
      const mW = (rw - pad * 2 - 16 * s) / 3;
      metrics.forEach((m, idx) => {
        const mx = rx + pad + idx * (mW + 8 * s);
        ctx.font = `600 ${8.5 * s}px "SF Mono", Consolas, monospace`;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'left';
        ctx.fillText(m.k, mx, botY - 8 * s);
        ctx.fillStyle = C.text;
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(m.v * 100)}%`, mx + mW, botY - 8 * s);

        ctx.fillStyle = C.barBg;
        roundRect(ctx, mx, botY, mW, 3 * s, 1.5);
        ctx.fill();
        ctx.fillStyle = m.color;
        roundRect(ctx, mx, botY, mW * m.v, 3 * s, 1.5);
        ctx.fill();
      });
    }

    drawTimeline(ctx, s, now, visible, prog) {
      const W = this.width;
      const M = this.tlMetrics;
      const headX = M.trackX + prog * M.trackW;

      // 1. Timeline Toolbar Strip
      ctx.fillStyle = '#14120E';
      ctx.fillRect(0, M.toolbarY, W, M.toolbarH);
      const tbMid = M.toolbarY + M.toolbarH * 0.52;

      ctx.font = `700 ${11.5 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.amber;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('SEQUENCE 01', 18 * s, tbMid);

      ctx.font = `700 ${9.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.cyan;
      ctx.fillText('11 TRACKS', M.trackX, tbMid);
      ctx.fillStyle = C.amber;
      ctx.fillText(`${String(visible.length).padStart(3, '0')} / ${this.clips.length} ELEMENTS`, M.trackX + 95 * s, tbMid);

      // 5 Tool Toggle Pills: LINK / SNAP / RIPPLE / MARKERS / KEYFRAMES
      const tools = ['LINK', 'SNAP', 'RIPPLE', 'MARKERS', 'KEYFRAMES'];
      const pillW = 94 * s, pillH = 17 * s, pillGap = 11 * s;
      const pillStartX = W * 0.305;
      tools.forEach((lbl, i) => {
        const px = pillStartX + i * (pillW + pillGap);
        const py = tbMid - pillH * 0.5;
        const on = this.activeToolBtns[i];
        roundRect(ctx, px, py, pillW, pillH, 3 * s);
        ctx.fillStyle = on ? '#2B2314' : '#1C1812';
        ctx.fill();
        ctx.strokeStyle = on ? '#6B562B' : '#332A1C';
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.font = `700 ${8.8 * s}px "SF Mono", Consolas, monospace`;
        ctx.fillStyle = on ? C.amber : C.muted;
        ctx.textAlign = 'left';
        ctx.fillText(lbl, px + 10 * s, tbMid + 0.5);
      });

      ctx.font = `600 ${9.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.fillStyle = C.muted;
      ctx.textAlign = 'right';
      ctx.fillText('2.5×   |   60 FPS   |   SILENT', W - 20 * s, tbMid);

      // 2. Overview Minimap Strip
      const mmY = M.minimapY + 2;
      const mmH = Math.max(10, M.minimapH - 4);
      roundRect(ctx, M.trackX, mmY, M.trackW, mmH, 2);
      ctx.fillStyle = '#1A1711';
      ctx.fill();

      // Micro clip bars inside minimap
      ctx.save();
      ctx.globalAlpha = 0.72 * this.timelineFade;
      for (let i = 0; i < visible.length; i++) {
        const c = visible[i];
        const mx = M.trackX + c.start * M.trackW;
        const mw = Math.max(1.2, c.dur * M.trackW);
        const my = mmY + 1 + (c.track / 11) * (mmH - 2);
        ctx.fillStyle = c.color;
        ctx.fillRect(mx, my, mw, 1.1);
      }
      ctx.restore();

      // Swept amber glow & minimap needle
      ctx.fillStyle = 'rgba(245, 198, 92, 0.08)';
      ctx.fillRect(M.trackX, mmY, Math.max(1, headX - M.trackX), mmH);
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(headX, mmY - 1); ctx.lineTo(headX, mmY + mmH + 1); ctx.stroke();

      // 3. Timecode Ruler (72 fine ticks + MM:SS labels)
      ctx.fillStyle = '#110F0B';
      ctx.fillRect(0, M.rulerY, W, M.rulerH);
      ctx.font = `600 ${8.8 * s}px "SF Mono", Consolas, monospace`;
      ctx.textAlign = 'left';
      for (let i = 0; i <= 72; i++) {
        const tx = M.trackX + (i / 72) * M.trackW;
        const major = i % 6 === 0;
        ctx.strokeStyle = major ? '#7C6A48' : '#362D1E';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(tx, M.rulerY + (major ? 4 : 11));
        ctx.lineTo(tx, M.rulerY + M.rulerH);
        ctx.stroke();
        if (major) {
          const sec = Math.floor((i / 72) * this.timelineSeconds);
          const lbl = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
          ctx.fillStyle = C.muted;
          if (i === 72) {
            ctx.textAlign = 'right';
            ctx.fillText(lbl, tx - 3, M.rulerY + 9 * s);
            ctx.textAlign = 'left';
          } else {
            ctx.fillText(lbl, tx + 4, M.rulerY + 9 * s);
          }
        }
      }

      // 4. Exact 11 Track Lanes & Left Track Headers
      for (let i = 0; i < this.trackRects.length; i++) {
        const tr = this.trackRects[i];
        ctx.fillStyle = i % 2 ? '#0F0D0A' : '#13110D';
        ctx.fillRect(0, tr.y, W, tr.h);

        ctx.strokeStyle = C.edgeSoft;
        ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(0, tr.y + tr.h); ctx.lineTo(W, tr.y + tr.h); ctx.stroke();

        // Left track header block
        ctx.fillStyle = '#14110C';
        ctx.fillRect(0, tr.y, M.headerW, tr.h);
        roundRect(ctx, 9 * s, tr.y + 4, 3 * s, Math.max(4, tr.h - 8), 1.5);
        ctx.fillStyle = tr.color;
        ctx.fill();

        const midY = tr.y + tr.h * 0.52;
        ctx.font = `700 ${9.6 * s}px "SF Mono", Consolas, monospace`;
        ctx.fillStyle = tr.color;
        ctx.textAlign = 'left';
        ctx.fillText(tr.code, 19 * s, midY);

        ctx.font = `600 ${8.8 * s}px "SF Mono", Consolas, monospace`;
        ctx.fillStyle = C.text;
        ctx.fillText(tr.label, 48 * s, midY);

        // Hollow record/sync indicator dot
        ctx.beginPath();
        ctx.arc(M.headerW - 18 * s, midY, 2.8 * s, 0, Math.PI * 2);
        ctx.strokeStyle = C.muted;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // 5. Render All Placed Elements Across 11 Tracks (exact reference visual grammars!)
      ctx.save();
      ctx.globalAlpha = this.timelineFade;
      for (let i = 0; i < visible.length; i++) {
        const c = visible[i];
        const tr = this.trackRects[c.track];
        const cx = M.trackX + c.start * M.trackW;
        const cw = Math.max(6, c.dur * M.trackW);
        const cy = tr.y + 2;
        const ch = Math.max(8, tr.h - 4);
        const isVideo = c.kind === 'video';
        const isWave = c.kind === 'wave';
        const selected = c.highlight > 0.12 || (prog - c.atNorm < 0.028 && this.phase === 'build');

        ctx.save();
        roundRect(ctx, cx, cy, cw, ch, 1.8);
        ctx.clip();

        // Clip fill
        ctx.fillStyle = c.color;
        ctx.globalAlpha = (isVideo ? 0.36 : isWave ? 0.18 : 0.26) * this.timelineFade;
        ctx.fillRect(cx, cy, cw, ch);
        ctx.globalAlpha = this.timelineFade;

        if (isVideo) {
          // Dark gold top title strip + mini-frame thumbnail visual
          const topH = Math.min(10 * s, ch * 0.34);
          ctx.fillStyle = '#362A15';
          ctx.fillRect(cx, cy, cw, topH);
          ctx.fillStyle = '#0D0B08';
          ctx.fillRect(cx, cy + topH, cw, ch - topH);
          this.drawMiniClipGraphic(ctx, cx + 1, cy + topH + 1, cw - 2, ch - topH - 2, c.thumbStyle, now);
        } else if (isWave) {
          // Dense golden vertical waveform + top volume envelope line
          const bars = Math.max(3, Math.min(54, Math.floor(cw / 2.8)));
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          for (let b = 0; b < bars; b++) {
            const a = (0.12 + 0.30 * Math.abs(Math.sin(b * 1.73 + c.seed)) + 0.22 * Math.abs(Math.sin(b * 0.31 + c.seed * 0.41))) * ch * 0.68;
            const xx = cx + 2 + (b / Math.max(1, bars - 1)) * Math.max(1, cw - 4);
            ctx.moveTo(xx, cy + ch * 0.5 - a);
            ctx.lineTo(xx, cy + ch * 0.5 + a);
          }
          ctx.stroke();

          ctx.strokeStyle = 'rgba(245, 228, 184, 0.42)';
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(cx, cy + 4);
          ctx.lineTo(cx + cw * 0.2, cy + 6);
          ctx.lineTo(cx + cw * 0.8, cy + 6);
          ctx.lineTo(cx + cw, cy + 4);
          ctx.stroke();
        } else if (c.kind === 'motion') {
          // Embedded easing motion spline
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx + 4, cy + ch - 3);
          ctx.quadraticCurveTo(cx + cw * 0.35, cy + 2, cx + cw * 0.62, cy + ch * 0.5);
          ctx.quadraticCurveTo(cx + cw * 0.82, cy + ch * 0.85, cx + cw - 3, cy + 3);
          ctx.stroke();
        } else if (c.kind === 'automation') {
          // Automation polyline + rotated 45° golden diamond keyframes!
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1;
          const pts = [
            [cx + 3, cy + ch * 0.72],
            [cx + cw * 0.26, cy + 4],
            [cx + cw * 0.62, cy + ch * 0.66],
            [cx + cw - 3, cy + 4]
          ];
          ctx.beginPath();
          pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
          ctx.stroke();
          ctx.fillStyle = C.amber;
          pts.forEach(([px, py]) => {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(Math.PI / 4);
            ctx.fillRect(-1.7, -1.7, 3.4, 3.4);
            ctx.restore();
          });
        } else if (c.kind === 'transition') {
          // Crisp golden X transition block
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(cx + 2, cy + 2); ctx.lineTo(cx + cw - 2, cy + ch - 2);
          ctx.moveTo(cx + 2, cy + ch - 2); ctx.lineTo(cx + cw - 2, cy + 2);
          ctx.stroke();
        }

        // Clip label text
        if (!isWave && c.kind !== 'automation' && c.kind !== 'transition' && cw > 22) {
          ctx.font = `700 ${(isVideo ? 7.6 : 8.1) * s}px "SF Mono", Consolas, monospace`;
          ctx.fillStyle = isVideo ? '#F7E5B8' : C.text;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.label, cx + 3.5, isVideo ? cy + 5.2 * s : cy + ch * 0.52);
        }

        ctx.restore();

        // Outer border stroke
        roundRect(ctx, cx + 0.4, cy + 0.4, cw - 0.8, ch - 0.8, 1.8);
        ctx.strokeStyle = selected ? C.goldBright : c.color;
        ctx.globalAlpha = (selected ? 0.96 : 0.52) * this.timelineFade;
        ctx.lineWidth = selected ? 1.25 : 0.7;
        ctx.stroke();
        ctx.globalAlpha = this.timelineFade;
      }
      ctx.restore();

      // 6. 5 Golden Diamond Timeline Markers (M1..M5) + Vertical Guide Lines
      for (let i = 0; i < 5; i++) {
        const mx = M.trackX + ((i + 1) / 6) * M.trackW;
        // Diamond marker on ruler
        ctx.fillStyle = 'rgba(245, 198, 92, 0.78)';
        ctx.beginPath();
        ctx.moveTo(mx - 3, M.rulerY + M.rulerH - 5);
        ctx.lineTo(mx, M.rulerY + M.rulerH - 9);
        ctx.lineTo(mx + 3, M.rulerY + M.rulerH - 5);
        ctx.lineTo(mx, M.rulerY + M.rulerH - 1);
        ctx.closePath();
        ctx.fill();

        // Subtle dashed vertical guide
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.09)';
        ctx.setLineDash([2, 5]);
        ctx.beginPath();
        ctx.moveTo(mx, M.tracksTop);
        ctx.lineTo(mx, M.tracksBottom);
        ctx.stroke();
        ctx.restore();

        if (prog > (i + 1) / 6.8) {
          ctx.font = `700 ${7.5 * s}px "SF Mono", Consolas, monospace`;
          ctx.fillStyle = C.amber;
          ctx.textAlign = 'left';
          ctx.fillText(`M${i + 1}`, mx + 4, mmY + mmH * 0.55);
        }
      }

      // 7. Full-Height Champagne-Gold Playhead Needle + Pentagon Cap
      ctx.save();
      ctx.strokeStyle = '#F5D380';
      ctx.lineWidth = 1.45;
      ctx.shadowColor = 'rgba(245, 198, 92, 0.55)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(headX, M.rulerY + 3);
      ctx.lineTo(headX, M.tracksBottom);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = C.amber;
      ctx.beginPath();
      ctx.moveTo(headX - 4.5, M.rulerY);
      ctx.lineTo(headX + 4.5, M.rulerY);
      ctx.lineTo(headX + 4.5, M.rulerY + 6);
      ctx.lineTo(headX, M.rulerY + 10);
      ctx.lineTo(headX - 4.5, M.rulerY + 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 8. Bottom Session Status Footer Bar
      ctx.fillStyle = '#0D0C09';
      ctx.fillRect(0, M.footerY, W, M.footerH);
      const fMid = M.footerY + M.footerH * 0.52;

      ctx.font = `700 ${9.2 * s}px "SF Mono", "PingFang SC", monospace`;
      ctx.fillStyle = C.amber;
      ctx.textAlign = 'left';
      ctx.fillText('@何耀澎 · BLACK-GOLD EDIT SESSION', 18 * s, fMid);

      ctx.fillStyle = C.muted;
      ctx.textAlign = 'center';
      ctx.fillText(`NESTED COMPOSITIONS  28   ·   LINKED TRACKS  11   ·   ${visible.length} ELEMENTS`, W * 0.5, fMid);

      const barW = 240 * s;
      const barX = W - barW - 22 * s;
      roundRect(ctx, barX, fMid - 1.5, barW, 3, 1.5);
      ctx.fillStyle = C.barBg;
      ctx.fill();
      roundRect(ctx, barX, fMid - 1.5, barW * (visible.length / this.clips.length), 3, 1.5);
      ctx.fillStyle = C.amber;
      ctx.fill();
    }
  }

  window.Scene3VideoEditor = Scene3VideoEditor;
})();
