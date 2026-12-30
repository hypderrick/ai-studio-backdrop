/* ==========================================================================
   Scene 3: Multi-Agent Black-Gold Auto Video Editor (Advanced Loop Edition)
   Media Bin · Route & JSON Patch · 4K Preview (Local MP4 or Kinetic Graph)
   Bézier Curve Editor · 12-Ch Audio Meters · 11-Track Champagne-Gold Timeline
   ========================================================================== */
(function () {
  'use strict';

  const MEDIA_BIN = [
    { id: 'M01', name: 'A-Roll 口播主镜 4K', dur: '02:14', trackHint: 0 },
    { id: 'M02', name: '景别推拉 · 1.15x', dur: '00:18', trackHint: 1 },
    { id: 'M03', name: '黑金架构动效卡', dur: '00:12', trackHint: 2 },
    { id: 'M04', name: '黄金动态字幕轨', dur: '02:14', trackHint: 3 },
    { id: 'M05', name: '数据翻牌信息卡', dur: '00:16', trackHint: 4 },
    { id: 'M06', name: '金箔粒子扫光层', dur: '00:08', trackHint: 5 },
    { id: 'M07', name: '人声 EQ 精修轨', dur: '02:14', trackHint: 6 },
    { id: 'M08', name: '暗黑赛博氛围 BGM', dur: '02:30', trackHint: 7 }
  ];

  const TRACK_DEFS = [
    { code: 'V6', name: '光效粒子', type: 'video', color: '#E9B949' },
    { code: 'V5', name: '信息卡片', type: 'video', color: '#F5C65C' },
    { code: 'V4', name: '黄金字幕', type: 'video', color: '#DFAA46' },
    { code: 'V3', name: '动效图层', type: 'video', color: '#F2C14E' },
    { code: 'V2', name: '景别推拉', type: 'video', color: '#C98E34' },
    { code: 'V1', name: '主口播轨', type: 'video', color: '#F5C65C' },
    { code: 'A1', name: '人声精修', type: 'audio', color: '#D89C3C' },
    { code: 'A2', name: '氛围铺底', type: 'audio', color: '#B87E29' },
    { code: 'A3', name: '交互音效', type: 'audio', color: '#E5B24A' },
    { code: 'A4', name: '转场重音', type: 'audio', color: '#C98E34' },
    { code: 'FX', name: '黑金调色', type: 'fx',    color: '#F5C65C' }
  ];

  function genWaveSeed(len) {
    const arr = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      arr[i] = 0.22 + 0.72 * Math.abs(Math.sin(i * 0.65) * Math.cos(i * 0.23 + 0.7));
    }
    return arr;
  }

  class Scene3VideoEditor {
    constructor() {
      this.elBinGrid = document.getElementById('nle-bin-grid');
      this.elJson = document.getElementById('nle-json-stream');
      this.elRouteBar = document.getElementById('nle-route-bar');
      this.elTimecode = document.getElementById('nle-timecode');
      this.elCycleBadge = document.getElementById('nle-cycle-badge');
      this.elFillPct = document.getElementById('nle-fill-pct');
      this.elClipTotal = document.getElementById('nle-clip-total');
      this.elPhaseBadge = document.getElementById('nle-phase-badge');
      this.elBezierReadout = document.getElementById('nle-bezier-readout');
      this.elSourceTag = document.getElementById('nle-source-tag');
      this.elVideo = document.getElementById('nle-user-video');

      this.previewCanvas = document.getElementById('nle-preview-canvas');
      this.previewCtx = this.previewCanvas.getContext('2d');
      this.bezierCanvas = document.getElementById('nle-bezier-canvas');
      this.bezierCtx = this.bezierCanvas.getContext('2d');
      this.audioCanvas = document.getElementById('nle-audio-canvas');
      this.audioCtx = this.audioCanvas.getContext('2d');
      this.tlCanvas = document.getElementById('nle-timeline-canvas');
      this.tlCtx = this.tlCanvas.getContext('2d');

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.hasUserVideo = false;
      this.cycleNum = 1;
      this.playhead = 0.12; // 0..1
      this.timelineFade = 1;
      this.editState = 'building'; // 'building' | 'showcase' | 'clearing'
      this.stateTimer = 0;

      // Bézier control points in normalized [0..1]
      this.cp1 = { x: 0.24, y: 0.88 };
      this.cp2 = { x: 0.72, y: 0.18 };
      this.activeHandle = 0;

      // 12 audio channels
      this.audioCh = new Array(12).fill(0).map((_, i) => ({
        v: 0.4 + Math.random() * 0.4,
        peak: 0.7,
        seed: i * 0.7
      }));

      // Preview fallback kinetic graph nodes
      this.previewNodes = [
        { x: 0.5, y: 0.48, r: 22, label: 'AI 叙事主核' },
        { x: 0.26, y: 0.30, r: 14, label: '痛点引入' },
        { x: 0.74, y: 0.28, r: 14, label: '架构拆解' },
        { x: 0.24, y: 0.68, r: 14, label: '案例实证' },
        { x: 0.76, y: 0.68, r: 14, label: '价值转化' },
        { x: 0.50, y: 0.20, r: 11, label: '黄金3秒' },
        { x: 0.50, y: 0.78, r: 11, label: '行动号召' }
      ];

      this.jsonLines = [];
      this.tracks = [];

      this.buildMediaBin();
      this.resetTimeline(true);
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    buildMediaBin() {
      this.elBinGrid.innerHTML = MEDIA_BIN.map((m, idx) => `
        <div class="nle-clip-card" data-bin-idx="${idx}">
          <div class="clip-thumb-bar"></div>
          <div class="clip-name">${m.name}</div>
          <div class="clip-dur">${m.id} · ${m.dur}</div>
        </div>
      `).join('');
    }

    resetTimeline(preSeed = false) {
      this.tracks = TRACK_DEFS.map((def, idx) => ({
        ...def,
        index: idx,
        clips: []
      }));
      this.editState = 'building';
      this.stateTimer = 0;
      this.timelineFade = 1;
      if (this.elCycleBadge) {
        this.elCycleBadge.textContent = `AUTO EDIT #${String(this.cycleNum).padStart(2, '0')}`;
      }

      // Pre-seed a few base clips so Scene 3 looks immediately rich when switched to
      if (preSeed) {
        for (let t = 0; t < 11; t++) {
          const count = t === 5 || t === 6 ? 2 : 1;
          for (let c = 0; c < count; c++) {
            this.addClipToTrack(t, c * 0.22 + (t % 3) * 0.04, 0.14 + Math.random() * 0.12, true);
          }
        }
      }

      this.pushJsonPatch({
        op: 'init',
        path: `/sequence/pass_${this.cycleNum}`,
        tracks: 11,
        fps: 60
      });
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
      if (this.elSourceTag) {
        this.elSourceTag.textContent = `SOURCE: ${file.name.slice(0, 26)}`;
      }
      this.pushJsonPatch({ op: 'replace', path: '/monitor/source', file: file.name });
    }

    pushJsonPatch(obj) {
      const line = JSON.stringify(obj);
      this.jsonLines.push(line);
      if (this.jsonLines.length > 7) this.jsonLines.shift();
      if (this.elJson) {
        this.elJson.textContent = this.jsonLines.join('\n');
      }
    }

    highlightRoute(stepIdx) {
      if (!this.elRouteBar) return;
      const nodes = this.elRouteBar.querySelectorAll('.route-node');
      nodes.forEach((n, i) => n.classList.toggle('active', i <= stepIdx));
    }

    addClipToTrack(trackIdx, startNorm, durNorm, silent = false) {
      const tr = this.tracks[trackIdx];
      if (!tr) return null;
      const start = Math.max(0.01, Math.min(0.88, startNorm));
      const dur = Math.max(0.055, Math.min(0.98 - start, durNorm));

      // Prevent severe overlap on same track by finding next clear slot
      let s = start;
      for (let tries = 0; tries < 8; tries++) {
        const overlaps = tr.clips.some((c) => !(s + dur <= c.start + 0.005 || s >= c.start + c.dur - 0.005));
        if (!overlaps) break;
        s = (s + 0.13) % 0.86;
      }
      const overlapsStill = tr.clips.some((c) => !(s + dur <= c.start + 0.005 || s >= c.start + c.dur - 0.005));
      if (overlapsStill) return null;

      const clip = {
        start: s,
        dur,
        appear: silent ? 1 : 0,
        highlight: silent ? 0 : 1,
        label: `${tr.code}_${String(tr.clips.length + 1).padStart(2, '0')}`,
        wave: genWaveSeed(28)
      };
      tr.clips.push(clip);
      if (!silent) {
        this.pushJsonPatch({
          op: 'add',
          path: `/tracks/${tr.code}/clips/${tr.clips.length}`,
          in: Number(s.toFixed(2)),
          len: Number(dur.toFixed(2))
        });
      }
      return clip;
    }

    getTimelineCoverage() {
      let total = 0;
      let clipCount = 0;
      for (let i = 0; i < this.tracks.length; i++) {
        const tr = this.tracks[i];
        let cov = 0;
        for (let j = 0; j < tr.clips.length; j++) {
          cov += tr.clips[j].dur;
          clipCount++;
        }
        total += Math.min(1, cov / 0.82);
      }
      return { pct: total / this.tracks.length, clipCount };
    }

    resizeCanvas(canvas, ctx) {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(120, rect.width);
      const h = Math.max(80, rect.height);
      canvas.width = Math.round(w * this.dpr);
      canvas.height = Math.round(h * this.dpr);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      return { w, h };
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.previewSize = this.resizeCanvas(this.previewCanvas, this.previewCtx);
      this.bezierSize = this.resizeCanvas(this.bezierCanvas, this.bezierCtx);
      this.audioSize = this.resizeCanvas(this.audioCanvas, this.audioCtx);
      this.tlSize = this.resizeCanvas(this.tlCanvas, this.tlCtx);
    }

    getTrackRectInfo() {
      const rect = this.tlCanvas.getBoundingClientRect();
      const headerW = Math.max(96, rect.width * 0.085);
      const rulerH = 22;
      const bodyH = Math.max(100, rect.height - rulerH - 6);
      const rowH = bodyH / this.tracks.length;
      return { rect, headerW, rulerH, rowH, trackW: Math.max(120, rect.width - headerW - 14) };
    }

    getActionForCursor(cursor) {
      const r = Math.random();
      const tlInfo = this.getTrackRectInfo();

      // 1. Drag media clip from Media Bin onto an unfilled Timeline Track (42%)
      if (this.editState === 'building' && r < 0.44) {
        const cards = this.elBinGrid.querySelectorAll('.nle-clip-card');
        if (cards.length > 0 && tlInfo.rect.width > 100) {
          const binIdx = Math.floor(Math.random() * cards.length);
          const card = cards[binIdx];
          const cRect = card.getBoundingClientRect();
          // Pick a track with lowest clip coverage
          const sorted = [...this.tracks].sort((a, b) => a.clips.length - b.clips.length);
          const targetTrack = sorted[Math.floor(Math.random() * Math.min(5, sorted.length))];
          const startNorm = Math.random() * 0.78;
          const durNorm = 0.09 + Math.random() * 0.14;
          const destX = tlInfo.rect.left + tlInfo.headerW + (startNorm + durNorm * 0.5) * tlInfo.trackW;
          const destY = tlInfo.rect.top + tlInfo.rulerH + (targetTrack.index + 0.5) * tlInfo.rowH;

          return {
            type: 'drag',
            x: cRect.left + cRect.width * 0.5,
            y: cRect.top + cRect.height * 0.5,
            endX: destX,
            endY: destY,
            label: `铺轨 ${targetTrack.code}`,
            dragDuration: 0.74,
            onArrive: () => {
              card.classList.add('selected');
              this.highlightRoute(1);
            },
            onComplete: () => {
              card.classList.remove('selected');
              this.addClipToTrack(targetTrack.index, startNorm, durNorm, false);
              this.highlightRoute(2);
            }
          };
        }
      }

      // 2. Drag Bézier Keyframe curve handle (24%)
      if (r < 0.68) {
        const bRect = this.bezierCanvas.getBoundingClientRect();
        if (bRect.width > 80) {
          const pad = 26;
          const gw = bRect.width - pad * 2;
          const gh = bRect.height - pad * 2;
          const pick = Math.random() < 0.5 ? 1 : 2;
          const cp = pick === 1 ? this.cp1 : this.cp2;
          const startX = cp.x;
          const startY = cp.y;
          const endNormX = pick === 1 ? (0.12 + Math.random() * 0.34) : (0.54 + Math.random() * 0.34);
          const endNormY = 0.12 + Math.random() * 0.76;

          return {
            type: 'drag',
            x: bRect.left + pad + startX * gw,
            y: bRect.top + pad + (1 - startY) * gh,
            endX: bRect.left + pad + endNormX * gw,
            endY: bRect.top + pad + (1 - endNormY) * gh,
            label: '调贝塞尔曲线',
            dragDuration: 0.66,
            onArrive: () => {
              this.activeHandle = pick;
              this.highlightRoute(2);
            },
            onProgress: (p) => {
              cp.x = startX + (endNormX - startX) * p;
              cp.y = startY + (endNormY - startY) * p;
            },
            onComplete: () => {
              this.activeHandle = 0;
              this.pushJsonPatch({
                op: 'replace',
                path: '/easing/cubicBezier',
                val: [Number(this.cp1.x.toFixed(2)), Number(this.cp1.y.toFixed(2)), Number(this.cp2.x.toFixed(2)), Number(this.cp2.y.toFixed(2))]
              });
            }
          };
        }
      }

      // 3. Trim clip edge on timeline with trim-bracket feedback (22%)
      if (r < 0.90 && tlInfo.rect.width > 100) {
        const populated = this.tracks.filter((t) => t.clips.length > 0);
        if (populated.length > 0) {
          const tr = populated[Math.floor(Math.random() * populated.length)];
          const clip = tr.clips[Math.floor(Math.random() * tr.clips.length)];
          const edgeX = tlInfo.rect.left + tlInfo.headerW + (clip.start + clip.dur) * tlInfo.trackW;
          const edgeY = tlInfo.rect.top + tlInfo.rulerH + (tr.index + 0.5) * tlInfo.rowH;
          const deltaNorm = (Math.random() - 0.45) * 0.055;
          const origDur = clip.dur;

          return {
            type: 'trim',
            x: edgeX,
            y: edgeY,
            endX: edgeX + deltaNorm * tlInfo.trackW,
            endY: edgeY,
            trimHeight: Math.max(18, tlInfo.rowH * 1.15),
            label: '精剪裁切',
            dragDuration: 0.58,
            onArrive: () => {
              clip.highlight = 1;
              this.highlightRoute(3);
            },
            onProgress: (p) => {
              clip.dur = Math.max(0.045, Math.min(0.28, origDur + deltaNorm * p));
            },
            onComplete: () => {
              this.pushJsonPatch({ op: 'trim', path: `/tracks/${tr.code}/${clip.label}`, len: Number(clip.dur.toFixed(3)) });
            }
          };
        }
      }

      // 4. Inspect / scrub Program Monitor frame (10%)
      const pRect = this.previewCanvas.getBoundingClientRect();
      if (pRect.width > 100) {
        return {
          type: 'select',
          x: pRect.left + pRect.width * (0.2 + Math.random() * 0.3),
          y: pRect.top + pRect.height * (0.22 + Math.random() * 0.3),
          endX: pRect.left + pRect.width * (0.55 + Math.random() * 0.25),
          endY: pRect.top + pRect.height * (0.55 + Math.random() * 0.25),
          label: '构图校准',
          dragDuration: 0.65
        };
      }

      return null;
    }

    update(dt, now, speedMult) {
      const effDt = dt * speedMult;
      this.stateTimer += effDt;

      // Playhead glides smoothly across timeline
      this.playhead = (this.playhead + effDt * 0.068) % 1;

      // Timecode display
      if (this.elTimecode) {
        const totalFrames = Math.floor(this.playhead * 134 * 60);
        const fr = totalFrames % 60;
        const sec = Math.floor(totalFrames / 60) % 60;
        const min = Math.floor(totalFrames / 3600);
        this.elTimecode.textContent = `00:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}:${String(fr).padStart(2, '0')}`;
      }

      if (this.elBezierReadout) {
        this.elBezierReadout.textContent = `${this.cp1.x.toFixed(2)}, ${this.cp1.y.toFixed(2)}`;
      }

      // Animate clip appear & highlight decay
      for (let i = 0; i < this.tracks.length; i++) {
        const clips = this.tracks[i].clips;
        for (let j = 0; j < clips.length; j++) {
          const c = clips[j];
          if (c.appear < 1) c.appear = Math.min(1, c.appear + effDt * 3.8);
          if (c.highlight > 0) c.highlight = Math.max(0, c.highlight - effDt * 1.4);
        }
      }

      // Audio 12-channel bounce
      for (let i = 0; i < this.audioCh.length; i++) {
        const ch = this.audioCh[i];
        const target = 0.28 + 0.56 * Math.abs(Math.sin(now * 3.2 + ch.seed) * Math.cos(now * 1.7 + i));
        ch.v += (target - ch.v) * Math.min(1, effDt * 11);
        if (ch.v > ch.peak) ch.peak = ch.v;
        else ch.peak = Math.max(ch.v, ch.peak - effDt * 0.28);
      }

      // Autonomous fill → showcase → smooth fade → restart loop
      const { pct, clipCount } = this.getTimelineCoverage();
      if (this.elFillPct) this.elFillPct.textContent = `${Math.min(100, Math.round(pct * 100))}%`;
      if (this.elClipTotal) this.elClipTotal.textContent = `${clipCount}`;

      if (this.editState === 'building') {
        if (this.elPhaseBadge) this.elPhaseBadge.textContent = 'AI 铺轨精剪中';
        // Safety steady fill so tracks reach full richness within ~18s
        if (this.stateTimer > 1.8 && pct < 0.88 && Math.random() < effDt * 1.2) {
          const tIdx = Math.floor(Math.random() * this.tracks.length);
          this.addClipToTrack(tIdx, Math.random() * 0.82, 0.1 + Math.random() * 0.12, false);
        }
        if (pct >= 0.86 || this.stateTimer > 22) {
          this.editState = 'showcase';
          this.stateTimer = 0;
          this.highlightRoute(3);
        }
      } else if (this.editState === 'showcase') {
        if (this.elPhaseBadge) this.elPhaseBadge.textContent = '11 轨成片母带回放';
        if (this.stateTimer > 5.2) {
          this.editState = 'clearing';
          this.stateTimer = 0;
        }
      } else if (this.editState === 'clearing') {
        if (this.elPhaseBadge) this.elPhaseBadge.textContent = '导出归档 · 开启下轮';
        this.timelineFade = Math.max(0, 1 - this.stateTimer / 1.35);
        if (this.stateTimer >= 1.45) {
          this.cycleNum++;
          this.resetTimeline(false);
        }
      }
    }

    render(now) {
      this.renderPreview(now);
      this.renderBezier(now);
      this.renderAudio();
      this.renderTimeline();
    }

    renderPreview(now) {
      const ctx = this.previewCtx;
      const { w, h } = this.previewSize;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      // If no user video uploaded, render Black-Gold Luminous Kinetic Knowledge Graph inside Monitor
      if (!this.hasUserVideo) {
        const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 10, w * 0.5, h * 0.5, w * 0.6);
        bg.addColorStop(0, '#17120A');
        bg.addColorStop(0.6, '#0B0907');
        bg.addColorStop(1, '#050506');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Subtle golden perspective grid
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.06)';
        ctx.lineWidth = 1;
        const step = 36;
        for (let x = 0; x < w; x += step) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        // Animated golden waveform ribbon at bottom of monitor
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = 24; x < w - 24; x += 6) {
          const norm = x / w;
          const amp = (14 + 18 * Math.sin(norm * Math.PI)) * Math.sin(norm * 18 + now * 4.2);
          const y = h * 0.87 + amp * 0.42;
          if (x === 24) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // Orbital rings around center
        const cx = w * 0.5;
        const cy = h * 0.48;
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.16)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(w, h) * 0.34, now * 0.3, now * 0.3 + Math.PI * 1.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.setLineDash([5, 7]);
        ctx.arc(cx, cy, Math.min(w, h) * 0.24, -now * 0.25, -now * 0.25 + Math.PI * 1.8);
        ctx.stroke();
        ctx.restore();

        // Kinetic Knowledge Graph Edges & Nodes
        const pts = this.previewNodes.map((n, i) => ({
          ...n,
          px: n.x * w + (i === 0 ? 0 : Math.sin(now * 0.9 + i * 1.3) * 10),
          py: n.y * h + (i === 0 ? 0 : Math.cos(now * 1.1 + i * 0.9) * 8)
        }));

        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[0];
          const p1 = pts[i];
          ctx.strokeStyle = 'rgba(245, 198, 92, 0.38)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p0.px, p0.py);
          ctx.lineTo(p1.px, p1.py);
          ctx.stroke();

          // Moving packet along preview edge
          const t = (now * 0.55 + i * 0.17) % 1;
          const bx = p0.px + (p1.px - p0.px) * t;
          const by = p0.py + (p1.py - p0.py) * t;
          ctx.fillStyle = '#FFF0B8';
          ctx.beginPath();
          ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        pts.forEach((p, idx) => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
          ctx.fillStyle = idx === 0 ? '#241B0D' : '#120F0A';
          ctx.shadowColor = 'rgba(245, 198, 92, 0.45)';
          ctx.shadowBlur = idx === 0 ? 22 : 12;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.lineWidth = idx === 0 ? 2.2 : 1.5;
          ctx.strokeStyle = '#F5C65C';
          ctx.stroke();

          ctx.font = `700 ${idx === 0 ? 13 : 11.5}px -apple-system, "PingFang SC", sans-serif`;
          ctx.fillStyle = idx === 0 ? '#F5C65C' : '#F2EAD9';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(p.label, p.px, p.py + p.r + 6);
          ctx.restore();
        });
      }

      // Broadcast safe-area corner brackets (rendered over both default & user MP4 video)
      const m = 18;
      const l = 18;
      ctx.strokeStyle = 'rgba(245, 198, 92, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(m, m + l); ctx.lineTo(m, m); ctx.lineTo(m + l, m);
      ctx.moveTo(w - m - l, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + l);
      ctx.moveTo(m, h - m - l); ctx.lineTo(m, h - m); ctx.lineTo(m + l, h - m);
      ctx.moveTo(w - m - l, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - l);
      ctx.stroke();
    }

    renderBezier(now) {
      const ctx = this.bezierCtx;
      const { w, h } = this.bezierSize;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const pad = 26;
      const gw = w - pad * 2;
      const gh = h - pad * 2;

      // Grid
      ctx.strokeStyle = 'rgba(245, 198, 92, 0.1)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const x = pad + (gw / 4) * i;
        const y = pad + (gh / 4) * i;
        ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, pad + gh); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + gw, y); ctx.stroke();
      }

      const p0x = pad, p0y = pad + gh;
      const p3x = pad + gw, p3y = pad;
      const c1x = pad + this.cp1.x * gw, c1y = pad + (1 - this.cp1.y) * gh;
      const c2x = pad + this.cp2.x * gw, c2y = pad + (1 - this.cp2.y) * gh;

      // Tangent arms
      ctx.strokeStyle = 'rgba(216, 156, 60, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y); ctx.lineTo(c1x, c1y);
      ctx.moveTo(p3x, p3y); ctx.lineTo(c2x, c2y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Main glowing champagne-gold cubic Bézier curve
      ctx.save();
      ctx.strokeStyle = '#F5C65C';
      ctx.lineWidth = 2.8;
      ctx.shadowColor = 'rgba(245, 198, 92, 0.5)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p3x, p3y);
      ctx.stroke();
      ctx.restore();

      // Animated tracer dot moving along curve
      const t = (now * 0.55) % 1;
      const u = 1 - t;
      const tx = u*u*u*p0x + 3*u*u*t*c1x + 3*u*t*t*c2x + t*t*t*p3x;
      const ty = u*u*u*p0y + 3*u*u*t*c1y + 3*u*t*t*c2y + t*t*t*p3y;
      ctx.fillStyle = '#FFF4CC';
      ctx.beginPath();
      ctx.arc(tx, ty, 4, 0, Math.PI * 2);
      ctx.fill();

      // Control handles
      [
        { x: c1x, y: c1y, active: this.activeHandle === 1 },
        { x: c2x, y: c2y, active: this.activeHandle === 2 }
      ].forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.active ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = pt.active ? '#FFF1C2' : '#F5C65C';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#090807';
        ctx.stroke();
      });
    }

    renderAudio() {
      const ctx = this.audioCtx;
      const { w, h } = this.audioSize;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const padX = 16;
      const padY = 12;
      const usableW = w - padX * 2;
      const usableH = h - padY * 2 - 14;
      const n = this.audioCh.length;
      const gap = 6;
      const barW = (usableW - gap * (n - 1)) / n;
      const segs = 14;
      const segGap = 2;
      const segH = (usableH - segGap * (segs - 1)) / segs;

      for (let i = 0; i < n; i++) {
        const ch = this.audioCh[i];
        const x = padX + i * (barW + gap);
        const lit = Math.round(ch.v * segs);
        const pk = Math.min(segs - 1, Math.floor(ch.peak * segs));

        for (let s = 0; s < segs; s++) {
          const y = padY + usableH - (s + 1) * segH - s * segGap;
          if (s < lit) {
            ctx.fillStyle = s >= segs - 2 ? '#FFF0BA' : s >= segs - 5 ? '#F5C65C' : '#C68A30';
          } else if (s === pk) {
            ctx.fillStyle = '#F5C65C';
          } else {
            ctx.fillStyle = 'rgba(245, 198, 92, 0.08)';
          }
          ctx.fillRect(x, y, barW, segH);
        }

        ctx.font = '600 9.5px "SF Mono", monospace';
        ctx.fillStyle = '#8F8470';
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1).padStart(2, '0'), x + barW * 0.5, h - 6);
      }
    }

    renderTimeline() {
      const ctx = this.tlCtx;
      const { w, h } = this.tlSize;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const headerW = Math.max(96, w * 0.085);
      const rulerH = 22;
      const bodyH = h - rulerH - 6;
      const rowH = bodyH / this.tracks.length;
      const trackW = w - headerW - 14;

      // Top Timecode Ruler
      ctx.fillStyle = '#110E0A';
      ctx.fillRect(0, 0, w, rulerH);
      ctx.strokeStyle = 'rgba(245, 198, 92, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, rulerH); ctx.lineTo(w, rulerH);
      ctx.moveTo(headerW, 0); ctx.lineTo(headerW, h);
      ctx.stroke();

      ctx.font = '600 10px "SF Mono", monospace';
      ctx.fillStyle = '#9D917A';
      ctx.textAlign = 'left';
      for (let i = 0; i <= 12; i++) {
        const x = headerW + (trackW / 12) * i;
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.24)';
        ctx.beginPath();
        ctx.moveTo(x, rulerH - 7); ctx.lineTo(x, rulerH);
        ctx.stroke();
        if (i < 12) {
          const totalSec = i * 10;
          const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
          const ss = String(totalSec % 60).padStart(2, '0');
          ctx.fillText(`${mm}:${ss}`, x + 4, 13);
        }
      }

      // 11 Tracks
      for (let i = 0; i < this.tracks.length; i++) {
        const tr = this.tracks[i];
        const y = rulerH + i * rowH;

        // Alternating obsidian track lane
        ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 15, 11, 0.72)' : 'rgba(11, 10, 8, 0.72)';
        ctx.fillRect(headerW + 1, y, w - headerW, rowH);

        ctx.strokeStyle = 'rgba(245, 198, 92, 0.08)';
        ctx.beginPath();
        ctx.moveTo(0, y + rowH); ctx.lineTo(w, y + rowH);
        ctx.stroke();

        // Track Header label
        ctx.font = '700 10.5px "SF Mono", monospace';
        ctx.fillStyle = tr.color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(tr.code, 10, y + rowH * 0.5);

        ctx.font = '600 10.5px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = '#B8AD97';
        ctx.fillText(tr.name, 34, y + rowH * 0.5);

        // Clips on this track
        ctx.save();
        ctx.globalAlpha = this.timelineFade;
        for (let j = 0; j < tr.clips.length; j++) {
          const c = tr.clips[j];
          const cx = headerW + 4 + c.start * trackW;
          const cw = Math.max(12, c.dur * trackW * (0.3 + 0.7 * c.appear));
          const cy = y + 3;
          const ch = Math.max(8, rowH - 6);

          const grad = ctx.createLinearGradient(cx, cy, cx, cy + ch);
          if (tr.type === 'audio') {
            grad.addColorStop(0, 'rgba(216, 156, 60, 0.36)');
            grad.addColorStop(1, 'rgba(118, 80, 22, 0.28)');
          } else {
            grad.addColorStop(0, 'rgba(245, 198, 92, 0.34)');
            grad.addColorStop(1, 'rgba(156, 106, 30, 0.24)');
          }
          ctx.fillStyle = grad;
          ctx.fillRect(cx, cy, cw, ch);

          ctx.strokeStyle = c.highlight > 0.1 ? '#FFF2C2' : tr.color;
          ctx.lineWidth = c.highlight > 0.1 ? 1.8 : 1;
          ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);

          // Left gold accent edge
          ctx.fillStyle = '#F5C65C';
          ctx.fillRect(cx, cy, 3, ch);

          // Audio waveform inside audio tracks, or clip label on video/fx tracks
          if (tr.type === 'audio') {
            ctx.strokeStyle = 'rgba(245, 198, 92, 0.72)';
            ctx.lineWidth = 1;
            const bars = Math.min(c.wave.length, Math.floor(cw / 3.5));
            const midY = cy + ch * 0.5;
            ctx.beginPath();
            for (let b = 0; b < bars; b++) {
              const bx = cx + 5 + (b / Math.max(1, bars)) * (cw - 8);
              const bh = c.wave[b] * (ch * 0.42);
              ctx.moveTo(bx, midY - bh);
              ctx.lineTo(bx, midY + bh);
            }
            ctx.stroke();
          } else if (cw > 46) {
            ctx.font = '600 9.5px "SF Mono", monospace';
            ctx.fillStyle = '#F2EAD9';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(c.label, cx + 7, cy + ch * 0.5);
          }
        }
        ctx.restore();
      }

      // Moving Champagne-Gold Playhead
      const px = headerW + 4 + this.playhead * trackW;
      ctx.save();
      ctx.strokeStyle = '#F5C65C';
      ctx.lineWidth = 1.8;
      ctx.shadowColor = 'rgba(245, 198, 92, 0.65)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Playhead cap triangle
      ctx.fillStyle = '#F5C65C';
      ctx.beginPath();
      ctx.moveTo(px - 6, 0);
      ctx.lineTo(px + 6, 0);
      ctx.lineTo(px, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  window.Scene3VideoEditor = Scene3VideoEditor;
})();
