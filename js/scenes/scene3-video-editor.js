/* ==========================================================================
   Scene 3: 1:1 Exact Migration of Black-Gold Multi-Cursor Auto Video Editor
   Exact port of Workbench.tsx + WorkspacePanels.tsx + Swarm.tsx + geometry.ts
   Driven directly by migrated workbench-data.js, workspace.png, player.mp4,
   timeline-thumbnails.png, and thumbs/00.png..27.png at locked 60fps.
   ========================================================================== */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const C = {
    bg: '#0A0908',
    bgPanel: '#0C0B09',
    panel: '#14120E',
    edge: '#3A3122',
    muted: '#948870',
    text: '#F2EAD9',
    amber: '#F5C65C',
    cyan: '#D8A13E'
  };
  const MONO = 'Consolas, "Microsoft YaHei", monospace';
  const SANS = '"Segoe UI", Arial, "Microsoft YaHei", sans-serif';

  function clamp(v, a = 0, b = 1) {
    return Math.max(a, Math.min(b, v));
  }

  function smooth(p) {
    return p * p * (3 - 2 * p);
  }

  function svgEl(tag, attrs = {}, textContent) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
    if (textContent !== undefined) el.textContent = String(textContent);
    return el;
  }

  function latest(items, frame) {
    if (!items || !items.length) return undefined;
    let start = 0;
    let end = items.length;
    while (start < end) {
      const mid = (start + end) >>> 1;
      if (items[mid].at <= frame) start = mid + 1;
      else end = mid;
    }
    return items[start - 1];
  }

  function wavePath(x, y, w, h, seed) {
    const n = Math.max(3, Math.min(70, Math.floor(w / 3)));
    let p = '';
    for (let i = 0; i < n; i++) {
      const a = (0.10 + 0.30 * Math.abs(Math.sin(i * 1.73 + seed)) + 0.23 * Math.abs(Math.sin(i * 0.31 + seed * 0.41))) * h * 0.65;
      const xx = x + 2 + (i / Math.max(1, n - 1)) * Math.max(1, w - 4);
      p += `M${xx.toFixed(1)} ${(y + h / 2 - a).toFixed(1)}V${(y + h / 2 + a).toFixed(1)}`;
    }
    return p;
  }

  class Scene3VideoEditor {
    constructor() {
      this.D = window.NLE_WORKBENCH_DATA;
      this.wbSvg = document.getElementById('nle-workbench-svg');
      this.swarmSvg = document.getElementById('nle-swarm-svg');
      this.video = document.getElementById('nle-user-video');

      this.isActive = false;
      this.frameFloat = 0;
      this.lastRenderedFrame = -1;
      this.customVideoLoaded = false;

      if (!this.D || !this.wbSvg || !this.swarmSvg) return;

      this.clipsById = new Map(this.D.clips.map((c) => [c.id, c]));
      this.setupGeometry();
      this.preloadThumbnails();
      this.buildWorkbenchDOM();
      this.buildSwarmDOM();
      this.renderFrame(0);
    }

    setupGeometry() {
      const D = this.D;
      this.reference = {
        timeline: [0, 618, 1920, 1016],
        media: [0, 98, 680, 378],
        controls: [0, 378, 680, 618],
        inspector: [1360, 98, 1920, 618],
        transport: [680, 500, 1360, 618]
      };
      this.areas = Object.keys(this.reference).filter((a) => Boolean(D.layout[a]));
    }

    boundsFor(area) {
      const r = this.D.layout[area] || this.D.layout.timeline;
      return [r.x * 1920, r.y * 1016, (r.x + r.width) * 1920, (r.y + r.height) * 1016];
    }

    panelTransform(area) {
      const [x, y, right, bottom] = this.boundsFor(area);
      const [left, top, refR, refB] = this.reference[area];
      return `translate(${x} ${y}) scale(${(right - x) / (refR - left)} ${(bottom - y) / (refB - top)}) translate(${-left} ${-top})`;
    }

    mapPoint([x, y], area) {
      const [left, top, right, bottom] = this.reference[area];
      const [dx, dy, dr, db] = this.boundsFor(area);
      return [
        dx + ((x - left) / (right - left)) * (dr - dx),
        dy + ((y - top) / (bottom - top)) * (db - dy)
      ];
    }

    preloadThumbnails() {
      this._preloaded = [];
      for (let i = 0; i < 28; i++) {
        const img = new Image();
        img.src = `./assets/nle/thumbs/${String(i).padStart(2, '0')}.png`;
        this._preloaded.push(img);
      }
      const strip = new Image();
      strip.src = './assets/nle/timeline-thumbnails.png';
      this._preloaded.push(strip);
    }

    setActive(active) {
      this.isActive = active;
      if (!this.video) return;
      if (active) {
        this.video.muted = true;
        this.video.play().catch(() => {});
      } else {
        this.video.pause();
      }
    }

    loadUserVideo(file) {
      if (!file || !this.video) return;
      const url = URL.createObjectURL(file);
      this.video.src = url;
      this.video.muted = true;
      this.video.loop = true;
      this.customVideoLoaded = true;
      this.video.play().catch(() => {});
    }

    // Build all static & reusable SVG nodes ONCE for locked 60fps with zero GC
    buildWorkbenchDOM() {
      const D = this.D;
      const svg = this.wbSvg;
      svg.innerHTML = '';

      const defs = svgEl('defs');
      svg.appendChild(defs);

      // Clip paths for panels
      const originalBoxes = {
        media: [0, 98, 680, 280],
        controls: [0, 378, 680, 240],
        inspector: [1360, 98, 560, 520],
        transport: [680, 500, 680, 118]
      };

      // --- 1. MEDIA PANEL (Left Top) ---
      if (this.areas.includes('media')) {
        const [bx, by, bw, bh] = originalBoxes.media;
        const cp = svgEl('clipPath', { id: 'nle-panel-media' });
        cp.appendChild(svgEl('rect', { x: bx, y: by, width: bw, height: bh }));
        defs.appendChild(cp);

        const gWrap = svgEl('g', { transform: this.panelTransform('media') });
        const g = svgEl('g', { 'clip-path': 'url(#nle-panel-media)' });
        g.appendChild(svgEl('rect', { x: 0, y: 44, width: 680, height: 574, fill: C.bgPanel }));
        g.appendChild(svgEl('path', { d: 'M16 96H664 M16 378H664', stroke: C.edge }));
        g.appendChild(svgEl('text', { x: 24, y: 118, fill: C.muted, 'font-size': 10, 'font-family': MONO }, 'MEDIA BIN'));
        this.elMediaIndex = svgEl('text', { x: 500, y: 118, fill: C.amber, 'font-size': 10, 'font-family': MONO }, 'INDEX 001 / 132');
        g.appendChild(this.elMediaIndex);

        this.mediaSlots = [];
        for (let i = 0; i < 6; i++) {
          const xx = 24 + (i % 3) * 214;
          const yy = 132 + Math.floor(i / 3) * 120;
          const card = svgEl('rect', { x: xx, y: yy, width: 202, height: 109, rx: 5, fill: C.panel, stroke: C.edge, 'stroke-width': 0.8 });
          const img = svgEl('image', { x: xx + 7, y: yy + 7, width: 188, height: 72, preserveAspectRatio: 'xMidYMid slice', href: './assets/nle/thumbs/00.png' });
          const lbl = svgEl('text', { x: xx + 8, y: yy + 94, fill: C.text, 'font-size': 10, 'font-family': MONO }, 'CLIP_001.mov');
          const bgBar = svgEl('rect', { x: xx + 7, y: yy + 102, width: 188, height: 2, fill: '#2A2318' });
          const fgBar = svgEl('rect', { x: xx + 7, y: yy + 102, width: 40, height: 2, fill: C.cyan });
          g.append(card, img, lbl, bgBar, fgBar);
          this.mediaSlots.push({ card, img, lbl, fgBar, lastId: -1 });
        }
        gWrap.appendChild(g);
        svg.appendChild(gWrap);
      }

      // --- 2. CONTROLS PANEL (Left Bottom: ARCH / A+B + SCENE PATCH) ---
      if (this.areas.includes('controls')) {
        const [bx, by, bw, bh] = originalBoxes.controls;
        const cp = svgEl('clipPath', { id: 'nle-panel-controls' });
        cp.appendChild(svgEl('rect', { x: bx, y: by, width: bw, height: bh }));
        defs.appendChild(cp);

        const gWrap = svgEl('g', { transform: this.panelTransform('controls') });
        const g = svgEl('g', { 'clip-path': 'url(#nle-panel-controls)' });
        g.appendChild(svgEl('rect', { x: 0, y: 378, width: 680, height: 240, fill: C.bgPanel }));
        g.appendChild(svgEl('path', { d: 'M16 378H664', stroke: C.edge }));

        // ARCH / A + B box
        g.appendChild(svgEl('rect', { x: 20, y: 390, width: 290, height: 208, rx: 6, fill: C.panel, stroke: C.edge }));
        g.appendChild(svgEl('text', { x: 34, y: 412, fill: C.text, 'font-size': 11, 'font-family': MONO }, 'ARCH  /  A + B'));
        g.appendChild(svgEl('text', { x: 34, y: 429, fill: C.muted, 'font-size': 10, 'font-family': SANS }, 'LAYER ROUTING'));
        g.appendChild(svgEl('path', { d: 'M66 476L166 446L266 476L166 506Z', fill: '#F5C65C', 'fill-opacity': 0.11, stroke: C.amber, 'stroke-width': 1 }));
        g.appendChild(svgEl('path', { d: 'M66 528L166 498L266 528L166 558Z', fill: '#D8A13E', 'fill-opacity': 0.09, stroke: C.cyan, 'stroke-width': 1 }));
        [86, 126, 166, 206, 246].forEach((x) => {
          g.appendChild(svgEl('path', {
            d: `M${x} ${476 - Math.abs(x - 166) * 0.3}V${528 - Math.abs(x - 166) * 0.3}`,
            stroke: C.muted, 'stroke-opacity': 0.35, 'stroke-dasharray': '3 4'
          }));
        });
        g.appendChild(svgEl('text', { x: 115, y: 478, fill: C.amber, 'font-size': 11, 'font-family': SANS }, 'A / TITLES & FX'));
        g.appendChild(svgEl('text', { x: 115, y: 530, fill: C.cyan, 'font-size': 11, 'font-family': SANS }, 'B / VIDEO & AUDIO'));
        this.elArchDot = svgEl('circle', { cx: 166, cy: 451, r: 3, fill: C.amber });
        g.appendChild(this.elArchDot);
        g.appendChild(svgEl('text', { x: 34, y: 581, fill: C.muted, 'font-size': 10, 'font-family': MONO }, 'COMPOSE  →  TIMELINE'));

        // SCENE PATCH box
        g.appendChild(svgEl('rect', { x: 324, y: 390, width: 336, height: 208, rx: 6, fill: '#100E0B', stroke: C.edge }));
        g.appendChild(svgEl('text', { x: 338, y: 412, fill: C.amber, 'font-size': 11, 'font-family': MONO }, 'SCENE PATCH'));
        g.appendChild(svgEl('text', { x: 573, y: 412, fill: C.amber, 'font-size': 10, 'font-family': MONO }, 'LIVE'));

        // Control active highlight boxes
        this.controlBoxes = [[60, 447, 130, 40], [151, 486, 129, 43], [380, 435, 210, 36], [391, 502, 216, 35]].map(([x, y, w, h]) => {
          const r = svgEl('rect', { x, y, width: w, height: h, rx: 5, fill: C.amber, 'fill-opacity': 0.14, stroke: C.amber, 'stroke-opacity': 0.9, display: 'none' });
          g.appendChild(r);
          return r;
        });

        this.elPatchHiRow = svgEl('rect', { x: 332, y: 424, width: 318, height: 19, fill: '#F5C65C', 'fill-opacity': 0.08 });
        g.appendChild(this.elPatchHiRow);

        this.patchLines = [];
        for (let i = 0; i < 8; i++) {
          g.appendChild(svgEl('text', { x: 337, y: 438 + i * 20, fill: C.muted, 'font-size': 9, 'font-family': MONO }, String(i + 1).padStart(2, '0')));
          const t = svgEl('text', {
            x: 364, y: 438 + i * 20,
            fill: i === 2 || i === 6 ? C.cyan : i === 1 ? C.amber : C.text,
            'font-size': 10, 'font-family': MONO
          }, '');
          g.appendChild(t);
          this.patchLines.push(t);
        }

        gWrap.appendChild(g);
        svg.appendChild(gWrap);
      }

      // --- 3. INSPECTOR PANEL (Right) ---
      if (this.areas.includes('inspector')) {
        const [bx, by, bw, bh] = originalBoxes.inspector;
        const cp = svgEl('clipPath', { id: 'nle-panel-inspector' });
        cp.appendChild(svgEl('rect', { x: bx, y: by, width: bw, height: bh }));
        defs.appendChild(cp);

        const gWrap = svgEl('g', { transform: this.panelTransform('inspector') });
        const g = svgEl('g', { 'clip-path': 'url(#nle-panel-inspector)' });
        g.appendChild(svgEl('rect', { x: 1360, y: 44, width: 560, height: 574, fill: C.bgPanel }));
        g.appendChild(svgEl('rect', { x: 1380, y: 108, width: 520, height: 39, rx: 5, fill: C.panel, stroke: C.edge }));
        this.elInspClip = svgEl('text', { x: 1394, y: 133, fill: C.text, 'font-size': 12, 'font-family': MONO }, 'V1 / CLIP_001');
        g.appendChild(this.elInspClip);
        g.appendChild(svgEl('text', { x: 1760, y: 133, fill: C.cyan, 'font-size': 10, 'font-family': MONO }, 'LINKED  ◇'));

        // Sliders: POSITION, SCALE, ROTATION
        this.inspSliders = ['POSITION', 'SCALE', 'ROTATION'].map((label, i) => {
          g.appendChild(svgEl('text', { x: 1384, y: 177 + i * 41, fill: C.muted, 'font-size': 10, 'font-family': MONO }, label));
          g.appendChild(svgEl('rect', { x: 1508, y: 168 + i * 41, width: 273, height: 3, rx: 1.5, fill: '#2A2318' }));
          const fill = svgEl('rect', { x: 1508, y: 168 + i * 41, width: 120, height: 3, rx: 1.5, fill: i === 1 ? C.cyan : C.amber });
          const knob = svgEl('circle', { cx: 1628, cy: 169.5 + i * 41, r: 4.5, fill: C.panel, stroke: i === 1 ? C.cyan : C.amber, 'stroke-width': 1.4 });
          const val = svgEl('text', { x: 1798, y: 177 + i * 41, fill: C.text, 'font-size': 11, 'font-family': MONO }, '0.00');
          g.append(fill, knob, val);
          return { fill, knob, val };
        });

        // KEYFRAME EDITOR
        g.appendChild(svgEl('text', { x: 1384, y: 297, fill: C.text, 'font-size': 11, 'font-family': MONO }, 'KEYFRAME EDITOR'));
        g.appendChild(svgEl('text', { x: 1747, y: 297, fill: C.muted, 'font-size': 10, 'font-family': MONO }, 'CUBIC / EASE'));
        g.appendChild(svgEl('rect', { x: 1382, y: 308, width: 516, height: 132, rx: 4, fill: '#100E0B', stroke: C.edge }));
        for (let i = 0; i < 8; i++) g.appendChild(svgEl('line', { x1: 1407 + i * 67, x2: 1407 + i * 67, y1: 320, y2: 427, stroke: '#2B2418', 'stroke-width': 0.6 }));
        for (let i = 0; i < 4; i++) g.appendChild(svgEl('line', { x1: 1394, x2: 1888, y1: 325 + i * 31, y2: 325 + i * 31, stroke: '#2B2418', 'stroke-width': 0.6 }));

        this.elKfTan = svgEl('path', { fill: 'none', stroke: C.amber, 'stroke-opacity': 0.45, 'stroke-dasharray': '3 4' });
        this.elKfMain = svgEl('path', { fill: 'none', stroke: C.amber, 'stroke-width': 1.8 });
        this.elKfSec = svgEl('path', { fill: 'none', stroke: C.cyan, 'stroke-opacity': 0.72, 'stroke-width': 1.2 });
        g.append(this.elKfTan, this.elKfMain, this.elKfSec);

        this.elKfHandles = [0, 1, 2, 3].map(() => {
          const r = svgEl('rect', { width: 6, height: 6, fill: C.panel, stroke: C.amber, 'stroke-width': 1 });
          g.appendChild(r);
          return r;
        });
        this.elKfBead = svgEl('circle', { r: 4, fill: C.amber });
        g.appendChild(this.elKfBead);

        // AUDIO BUS / MULTICHANNEL
        g.appendChild(svgEl('text', { x: 1384, y: 463, fill: C.text, 'font-size': 11, 'font-family': MONO }, 'AUDIO BUS / MULTICHANNEL'));
        g.appendChild(svgEl('text', { x: 1770, y: 463, fill: C.muted, 'font-size': 10, 'font-family': MONO }, '12 CHANNELS'));

        this.inspectorBoxes = [[1531, 155, 89, 31], [1644, 196, 100, 35], [1478, 341, 95, 43], [1702, 365, 111, 44], [1724, 472, 57, 63]].map(([x, y, w, h]) => {
          const r = svgEl('rect', { x, y, width: w, height: h, rx: 4, fill: C.amber, 'fill-opacity': 0.11, stroke: C.amber, 'stroke-opacity': 0.8, display: 'none' });
          g.appendChild(r);
          return r;
        });

        this.audioBars = [];
        for (let i = 0; i < 12; i++) {
          const bx = 1394 + i * 41.6;
          g.appendChild(svgEl('rect', { x: bx, y: 476, width: 22, height: 57, rx: 2, fill: '#1E1A13' }));
          const fill = svgEl('rect', { x: bx, y: 510, width: 22, height: 23, rx: 1, fill: i > 8 ? C.amber : C.cyan, 'fill-opacity': 0.78 });
          const peak = svgEl('line', { x1: bx - 2, x2: bx + 24, y1: 505, y2: 505, stroke: '#FFF0C4', 'stroke-width': 1 });
          g.append(fill, peak);
          g.appendChild(svgEl('text', { x: bx + 4, y: 548, fill: C.muted, 'font-size': 8, 'font-family': MONO }, String(i + 1).padStart(2, '0')));
          this.audioBars.push({ fill, peak });
        }

        // TYPE / SOUND / COMPOSE bars
        this.inspMetrics = ['TYPE', 'SOUND', 'COMPOSE'].map((label, i) => {
          const x = 1386 + i * 173;
          g.appendChild(svgEl('text', { x, y: 573, fill: C.muted, 'font-size': 9, 'font-family': MONO }, label));
          g.appendChild(svgEl('rect', { x, y: 583, width: 152, height: 3, rx: 1.5, fill: '#2A2318' }));
          const fill = svgEl('rect', { x, y: 583, width: 0, height: 3, rx: 1.5, fill: i === 1 ? C.cyan : C.amber });
          const pct = svgEl('text', { x: 1490 + i * 173, y: 573, fill: C.text, 'font-size': 9, 'font-family': MONO }, '0%');
          g.append(fill, pct);
          return { fill, pct };
        });

        gWrap.appendChild(g);
        svg.appendChild(gWrap);
      }

      // --- 4. TRANSPORT PANEL (Center Bottom) ---
      if (this.areas.includes('transport')) {
        const [bx, by, bw, bh] = originalBoxes.transport;
        const cp = svgEl('clipPath', { id: 'nle-panel-transport' });
        cp.appendChild(svgEl('rect', { x: bx, y: by, width: bw, height: bh }));
        defs.appendChild(cp);

        const gWrap = svgEl('g', { transform: this.panelTransform('transport') });
        const g = svgEl('g', { 'clip-path': 'url(#nle-panel-transport)' });
        g.appendChild(svgEl('rect', { x: 680, y: 500, width: 680, height: 118, fill: '#110F0B' }));
        g.appendChild(svgEl('text', { x: 700, y: 524, fill: C.text, 'font-size': 12, 'font-family': MONO }, 'FOLLOW EDITS'));
        g.appendChild(svgEl('text', { x: 1241, y: 524, fill: C.cyan, 'font-size': 11, 'font-family': MONO }, 'A + B'));

        this.transportRadios = ['CAPTION SYNC', 'KEYFRAME LINK', 'MULTITRACK MIX'].map((label, i) => {
          const x = 707 + i * 201;
          const circ = svgEl('circle', { cx: x, cy: 549, r: 5, fill: 'none', stroke: C.muted });
          const txt = svgEl('text', { x: x + 13, y: 553, fill: C.muted, 'font-size': 11, 'font-family': MONO }, label);
          g.append(circ, txt);
          return { circ, txt };
        });

        this.elTransportTC = svgEl('text', { x: 700, y: 586, fill: C.text, 'font-size': 12, 'font-family': MONO }, '00:00.00');
        g.appendChild(this.elTransportTC);
        g.appendChild(svgEl('text', { x: 1134, y: 586, fill: C.muted, 'font-size': 10, 'font-family': MONO }, `${D.fps} FPS  /  SILENT`));

        gWrap.appendChild(g);
        svg.appendChild(gWrap);
      }

      // --- 5. TIMELINE (Bottom Full-Width, Exact 11 Tracks + 268 Elements) ---
      const tlG = svgEl('g', { transform: this.panelTransform('timeline') });

      // Clip paths for all 268 clips
      D.clips.forEach((c) => {
        const cp = svgEl('clipPath', { id: `nle-clip-${c.id}` });
        cp.appendChild(svgEl('rect', { x: c.x, y: c.y, width: c.w, height: c.h, rx: 1.8 }));
        defs.appendChild(cp);
      });

      tlG.appendChild(svgEl('rect', { x: 0, y: 618, width: 1920, height: 398, fill: C.bg }));
      tlG.appendChild(svgEl('rect', { x: 0, y: 618, width: 1920, height: 31, fill: '#14120E' }));
      tlG.appendChild(svgEl('text', { x: 20, y: 638, fill: C.amber, 'font-size': 12, 'font-family': MONO }, 'SEQUENCE 01'));
      tlG.appendChild(svgEl('text', { x: 182, y: 638, fill: C.cyan, 'font-size': 10, 'font-family': MONO }, '11 TRACKS'));
      this.elTlCount = svgEl('text', { x: 289, y: 638, fill: C.amber, 'font-size': 10, 'font-family': MONO }, '000 / 268 ELEMENTS');
      tlG.appendChild(this.elTlCount);

      ['LINK', 'SNAP', 'RIPPLE', 'MARKERS', 'KEYFRAMES'].forEach((s, i) => {
        tlG.appendChild(svgEl('rect', {
          x: 588 + i * 113, y: 625, width: 101, height: 17, rx: 3,
          fill: i < 2 ? '#2B2314' : '#1C1812',
          stroke: i < 2 ? '#6B562B' : '#332A1C', 'stroke-width': 0.6
        }));
        tlG.appendChild(svgEl('text', {
          x: 600 + i * 113, y: 637, fill: i < 2 ? C.amber : C.muted, 'font-size': 9, 'font-family': MONO
        }, s));
      });
      tlG.appendChild(svgEl('text', { x: 1600, y: 638, fill: C.muted, 'font-size': 10, 'font-family': MONO }, `${D.speed}×   |   ${D.fps} FPS   |   SILENT`));

      // Minimap background & micro-bars
      tlG.appendChild(svgEl('rect', { x: 176, y: 654, width: 1714, height: 15, rx: 2, fill: '#1A1711' }));
      this.miniRects = D.clips.map((c) => {
        const r = svgEl('rect', {
          x: c.x, y: 655 + c.track * 0.95, width: Math.max(1, c.w), height: 1,
          fill: c.color, 'fill-opacity': 0.72, display: 'none'
        });
        tlG.appendChild(r);
        return r;
      });
      this.elMiniSweep = svgEl('rect', { x: 176, y: 654, width: 1, height: 15, fill: C.amber, 'fill-opacity': 0.06 });
      this.elMiniHead = svgEl('line', { x1: 176, x2: 176, y1: 652, y2: 671, stroke: C.amber, 'stroke-width': 1.5 });
      tlG.append(this.elMiniSweep, this.elMiniHead);

      // Ruler
      tlG.appendChild(svgEl('rect', { x: 0, y: 673, width: 1920, height: 22, fill: '#110F0B' }));
      for (let i = 0; i < 73; i++) {
        const x = 176 + (i / 72) * 1714;
        tlG.appendChild(svgEl('line', {
          x1: x, x2: x, y1: i % 6 === 0 ? 678 : 686, y2: 695,
          stroke: i % 6 === 0 ? '#7C6A48' : '#362D1E', 'stroke-width': 0.7
        }));
        if (i % 6 === 0) {
          const sec = Math.floor((i / 72) * D.timelineSeconds);
          const lbl = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
          tlG.appendChild(svgEl('text', {
            x: i === 72 ? x - 28 : x + 4, y: 684, fill: C.muted, 'font-size': 9, 'font-family': MONO
          }, lbl));
        }
      }

      // 11 Track Lanes
      D.tracks.forEach((t) => {
        tlG.appendChild(svgEl('rect', { x: 0, y: t.y, width: 1920, height: t.h, fill: t.id % 2 ? '#0F0D0A' : '#13110D' }));
        tlG.appendChild(svgEl('line', { x1: 0, y1: t.y + t.h, x2: 1920, y2: t.y + t.h, stroke: '#282117', 'stroke-width': 0.5 }));
        tlG.appendChild(svgEl('rect', { x: 0, y: t.y, width: 157, height: t.h, fill: '#14110C' }));
        tlG.appendChild(svgEl('rect', { x: 9, y: t.y + 6, width: 3, height: t.h - 12, rx: 1.5, fill: t.color }));
        tlG.appendChild(svgEl('text', { x: 20, y: t.y + t.h / 2 + 4, fill: t.color, 'font-size': 10, 'font-family': MONO }, t.code));
        tlG.appendChild(svgEl('text', { x: 52, y: t.y + t.h / 2 + 4, fill: C.text, 'font-size': 9, 'font-family': MONO }, t.label.split(' / ')[0]));
        tlG.appendChild(svgEl('circle', { cx: 132, cy: t.y + t.h / 2, r: 3, fill: 'none', stroke: C.muted, 'stroke-width': 0.7 }));
      });

      // Pre-build all 268 clip elements ONCE!
      this.clipNodes = D.clips.map((c) => {
        const hasImage = c.kind === 'video';
        const hasWave = c.kind === 'wave';
        const grp = svgEl('g', { display: 'none', opacity: 0 });
        const inner = svgEl('g', { 'clip-path': `url(#nle-clip-${c.id})` });

        inner.appendChild(svgEl('rect', {
          x: c.x, y: c.y, width: c.w, height: c.h, rx: 1.8,
          fill: c.color, 'fill-opacity': hasImage ? 0.42 : hasWave ? 0.20 : 0.28
        }));

        if (hasImage) {
          inner.appendChild(svgEl('image', {
            href: './assets/nle/timeline-thumbnails.png',
            x: 176, y: c.y + 10, width: 1714, height: c.h - 10,
            preserveAspectRatio: 'none'
          }));
          inner.appendChild(svgEl('rect', { x: c.x, y: c.y, width: c.w, height: 10, fill: '#362A15' }));
        }

        if (hasWave) {
          inner.appendChild(svgEl('path', {
            d: wavePath(c.x, c.y, c.w, c.h, c.seed),
            stroke: c.color, 'stroke-width': 1.05, 'stroke-opacity': 0.88
          }));
          inner.appendChild(svgEl('path', {
            d: `M${c.x} ${c.y + 5}L${c.x + c.w * 0.2} ${c.y + 7}L${c.x + c.w * 0.8} ${c.y + 7}L${c.x + c.w} ${c.y + 5}`,
            fill: 'none', stroke: '#F5E4B8', 'stroke-opacity': 0.4, 'stroke-width': 0.65
          }));
        }

        if (c.kind === 'motion') {
          inner.appendChild(svgEl('path', {
            d: `M${c.x + 5} ${c.y + c.h - 4}Q${c.x + c.w * 0.35} ${c.y + 3} ${c.x + c.w * 0.6} ${c.y + c.h * 0.5}T${c.x + c.w - 4} ${c.y + 4}`,
            stroke: c.color, 'stroke-width': 1, fill: 'none'
          }));
        }

        if (c.kind === 'automation') {
          inner.appendChild(svgEl('path', {
            d: `M${c.x + 3} ${c.y + c.h * 0.7}L${c.x + c.w * 0.25} ${c.y + 5}L${c.x + c.w * 0.62} ${c.y + c.h * 0.65}L${c.x + c.w - 3} ${c.y + 4}`,
            stroke: c.color, 'stroke-width': 1, fill: 'none'
          }));
          [0.05, 0.25, 0.62, 0.94].forEach((a, i) => {
            const dx = c.x + c.w * a;
            const dy = c.y + 4 + (i % 2 ? 0 : c.h * 0.42);
            inner.appendChild(svgEl('rect', {
              x: dx - 1.6, y: dy, width: 3.2, height: 3.2, fill: C.amber,
              transform: `rotate(45 ${dx} ${dy + 1.6})`
            }));
          });
        }

        if (c.kind === 'transition') {
          inner.appendChild(svgEl('path', {
            d: `M${c.x + 2} ${c.y + 2}L${c.x + c.w - 2} ${c.y + c.h - 2}M${c.x + 2} ${c.y + c.h - 2}L${c.x + c.w - 2} ${c.y + 2}`,
            stroke: c.color, 'stroke-width': 0.7
          }));
        }

        if (c.kind !== 'wave' && c.kind !== 'automation' && c.w > 25) {
          inner.appendChild(svgEl('text', {
            x: c.x + 4, y: c.y + (hasImage ? 8 : Math.min(13, c.h - 3)),
            fill: hasImage ? '#F7E5B8' : C.text,
            'font-size': hasImage ? 8 : 8.5, 'font-family': MONO
          }, c.label));
        }

        const border = svgEl('rect', {
          x: c.x + 0.4, y: c.y + 0.4, width: c.w - 0.8, height: c.h - 0.8, rx: 1.8,
          fill: 'none', stroke: c.color, 'stroke-opacity': 0.50, 'stroke-width': 0.65
        });
        const selDot = svgEl('circle', {
          cx: c.x + Math.min(c.w - 3, 7), cy: c.y + 3.5, r: 1.4, fill: '#FFE294', display: 'none'
        });

        grp.append(inner, border, selDot);
        tlG.appendChild(grp);
        return { clip: c, grp, border, selDot, visible: false, selected: false };
      });

      // Markers M1..M5
      this.markerLabels = [1, 2, 3, 4, 5].map((s, i) => {
        const x = 176 + (s / 6) * 1714;
        tlG.appendChild(svgEl('path', { d: `M${x - 3} 689L${x} 685L${x + 3} 689L${x} 693Z`, fill: C.amber, 'fill-opacity': 0.75 }));
        tlG.appendChild(svgEl('line', { x1: x, x2: x, y1: 696, y2: 989, stroke: C.amber, 'stroke-opacity': 0.09, 'stroke-dasharray': '2 5' }));
        const mTxt = svgEl('text', { x: x + 4, y: 663, fill: C.amber, 'font-size': 7, 'font-family': MONO, display: 'none' }, `M${i + 1}`);
        tlG.appendChild(mTxt);
        return mTxt;
      });

      // Playhead
      this.elHeadLine = svgEl('line', { x1: 176, x2: 176, y1: 676, y2: 990, stroke: '#F5D380', 'stroke-width': 1.35 });
      this.elHeadCap = svgEl('path', { d: 'M172 673H180V679L176 683L172 679Z', fill: C.amber });
      tlG.append(this.elHeadLine, this.elHeadCap);

      // Footer
      tlG.appendChild(svgEl('rect', { x: 0, y: 991, width: 1920, height: 25, fill: '#0D0C09' }));
      tlG.appendChild(svgEl('text', { x: 18, y: 1007, fill: C.amber, 'font-size': 9, 'font-family': MONO }, '@何耀澎 · BLACK-GOLD EDIT SESSION'));
      this.elFooterMeta = svgEl('text', { x: 687, y: 1007, fill: C.muted, 'font-size': 9, 'font-family': MONO }, 'NESTED COMPOSITIONS   28    ·    LINKED TRACKS   11    ·    0 ELEMENTS');
      tlG.appendChild(this.elFooterMeta);
      tlG.appendChild(svgEl('rect', { x: 1613, y: 1001, width: 268, height: 3, rx: 1.5, fill: '#2A2318' }));
      this.elFooterBar = svgEl('rect', { x: 1613, y: 1001, width: 0, height: 3, rx: 1.5, fill: C.amber });
      tlG.appendChild(this.elFooterBar);

      svg.appendChild(tlG);
    }

    // Build exact 28 Swarm cursors & FeedbackLayer nodes ONCE
    buildSwarmDOM() {
      const D = this.D;
      const svg = this.swarmSvg;
      svg.innerHTML = '';

      const defs = svgEl('defs');
      this.areas.forEach((area) => {
        const [x, y, right, bottom] = this.boundsFor(area);
        const cp = svgEl('clipPath', { id: `nle-cursor-${area}` });
        cp.appendChild(svgEl('rect', { x, y, width: right - x, height: bottom - y }));
        defs.appendChild(cp);
      });
      svg.appendChild(defs);

      const areaGroups = {};
      const timelineFeedbackG = svgEl('g', { transform: this.panelTransform('timeline') });
      this.areas.forEach((area) => {
        const g = svgEl('g', { 'clip-path': `url(#nle-cursor-${area})` });
        if (area === 'timeline') g.appendChild(timelineFeedbackG);
        svg.appendChild(g);
        areaGroups[area] = g;
      });

      this.workerNodes = D.crew.map((w) => {
        const area = w.area || 'timeline';
        const parent = areaGroups[area] || areaGroups.timeline;
        const tint = w.color;

        // Feedback layer (only for timeline workers)
        let fb = null;
        if (area === 'timeline') {
          const fbG = svgEl('g', { display: 'none' });
          const trimRect = svgEl('rect', { fill: tint, 'fill-opacity': 0.055, stroke: tint, 'stroke-width': 1.15 });
          const trimLine = svgEl('line', { stroke: tint, 'stroke-width': 2 });
          const trimCaps = svgEl('path', { stroke: tint, 'stroke-width': 1.2 });

          const dragOrig = svgEl('rect', { rx: 2, fill: 'none', stroke: tint, 'stroke-width': 0.8, 'stroke-opacity': 0.4, 'stroke-dasharray': '3 4' });
          const dragMove = svgEl('rect', { rx: 2, fill: tint, 'fill-opacity': 0.09, stroke: tint, 'stroke-width': 1.2 });
          const dragV = svgEl('line', { stroke: tint, 'stroke-width': 0.7, 'stroke-opacity': 0.5 });
          const dragH = svgEl('line', { stroke: tint, 'stroke-width': 0.8, 'stroke-dasharray': '2 3' });
          const dragHandles = [0, 1, 2, 3].map(() => svgEl('rect', { width: 3.6, height: 3.6, fill: '#E6F2EE', stroke: tint, 'stroke-width': 0.8 }));

          const trimSub = svgEl('g', { display: 'none' });
          trimSub.append(trimRect, trimLine, trimCaps);
          const dragSub = svgEl('g', { display: 'none' });
          dragSub.append(dragOrig, dragMove, dragV, dragH, ...dragHandles);
          fbG.append(trimSub, dragSub);
          timelineFeedbackG.appendChild(fbG);
          fb = { fbG, trimSub, trimRect, trimLine, trimCaps, dragSub, dragOrig, dragMove, dragV, dragH, dragHandles };
        }

        // Pointer group
        const g = svgEl('g');
        const ripple = svgEl('circle', { fill: 'none', stroke: tint, 'stroke-width': 1.2, display: 'none' });
        const ghost1 = svgEl('path', { d: 'M0 0 L1 20 L6 15 L10.5 24 L14.5 22 L10 13 L18.5 11 Z', fill: tint, opacity: 0.10, display: 'none' });
        const ghost2 = svgEl('path', { d: 'M0 0 L1 20 L6 15 L10.5 24 L14.5 22 L10 13 L18.5 11 Z', fill: tint, opacity: 0.045, display: 'none' });
        const arrow = svgEl('path', {
          d: 'M0 0 L1 20 L6 15 L10.5 24 L14.5 22 L10 13 L18.5 11 Z',
          fill: tint, stroke: '#FFFFFF', 'stroke-width': 1.25, 'stroke-linejoin': 'round'
        });
        const trimArrow = svgEl('g', { stroke: '#FFFFFF', 'stroke-linejoin': 'round', display: 'none' });
        trimArrow.appendChild(svgEl('path', {
          d: 'M0 10 L5 5 L5 8 L15 8 L15 5 L20 10 L15 15 L15 12 L5 12 L5 15 Z',
          fill: tint, 'stroke-width': 1.3
        }));

        // Pill label
        const lblG = svgEl('g');
        const lblGlow = svgEl('rect', { rx: 7.2, fill: tint, opacity: 0.18 });
        const lblBg = svgEl('rect', { rx: 6.4, fill: tint, stroke: '#FFFFFF', 'stroke-opacity': 0.64, 'stroke-width': 0.7 });
        const lblTxt = svgEl('text', {
          fill: '#18232A', 'font-size': 11.2, 'font-weight': 750,
          'font-family': 'Arial, "Microsoft YaHei", sans-serif', 'text-anchor': 'middle', 'letter-spacing': 0.03
        }, w.name);
        lblG.append(lblGlow, lblBg, lblTxt);

        g.append(ripple, ghost2, ghost1, arrow, trimArrow, lblG);
        parent.appendChild(g);

        return { w, area, fb, g, ripple, ghost1, ghost2, arrow, trimArrow, lblG, lblGlow, lblBg, lblTxt };
      });
    }

    stateAt(w, frame) {
      let lo = 0;
      let hi = w.segments.length - 1;
      while (lo < hi) {
        const m = (lo + hi) >>> 1;
        if (w.segments[m].to <= frame) lo = m + 1;
        else hi = m;
      }
      const s = w.segments[lo];
      const u = clamp((frame - s.from) / Math.max(1, s.to - s.from), 0, 1);
      const e = s.kind === 'drag' || s.kind === 'trim'
        ? smooth(u)
        : u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const dx = s.p1[0] - s.p0[0];
      const dy = s.p1[1] - s.p0[1];
      const bend = Math.sin(Math.PI * u) * s.bend;
      const p = this.mapPoint([s.p0[0] + dx * e - dy * bend, s.p0[1] + dy * e + dx * bend], w.area || 'timeline');
      const velocity = Math.hypot(dx, dy) / Math.max(1, s.to - s.from) * (s.kind === 'hold' ? 0 : Math.sin(Math.PI * u));
      return { worker: w, p, segment: s, u, velocity, opacity: clamp((frame + 4) / 8, 0.15, 1) };
    }

    layoutLabels(states) {
      const occupied = [];
      for (let idx = 0; idx < states.length; idx++) {
        const state = states[idx];
        const w = state.worker;
        const [x, y] = state.p;
        const [left, top, right, bottom] = this.boundsFor(w.area || 'timeline');
        const width = Math.min(w.name.length * 6.25 + 17, right - left - 10);
        const height = 19;
        if (width < 24 || bottom - top < 29) continue;
        const candidates = [
          [x + 12, y + 18], [x - width - 4, y + 17],
          [x + 14, y - 24], [x - width - 6, y - 23],
          [x + 19, y + 34], [x - width - 9, y - 38]
        ];
        let best = { x: 0, y: 0, w: width, h: height };
        let score = Infinity;
        for (let k = 0; k < candidates.length; k++) {
          const cx = clamp(candidates[k][0], left + 5, right - width - 5);
          const cy = clamp(candidates[k][1], top + 5, bottom - height - 5);
          let q = k * 8;
          for (let j = 0; j < occupied.length; j++) {
            const a = occupied[j];
            const ow = Math.max(0, Math.min(cx + width, a.x + a.w) - Math.max(cx, a.x));
            const oh = Math.max(0, Math.min(cy + height, a.y + a.h) - Math.max(cy, a.y));
            q += ow * oh * 8;
          }
          if (q < score) {
            score = q;
            best = { x: cx, y: cy, w: width, h: height };
          }
        }
        state.label = best;
        occupied.push(best);
      }
      return states;
    }

    update(dt, now, speedMult) {
      if (!this.D) return;
      const total = this.D.durationInFrames;

      // Keep video playback speed synced cleanly
      if (this.video) {
        if (Math.abs(this.video.playbackRate - speedMult) > 0.05) {
          this.video.playbackRate = speedMult;
        }
        if (!this.customVideoLoaded && !this.video.paused && this.video.readyState >= 2 && this.video.duration > 0) {
          // Lock exact frame to player.mp4 timestamp for 100% synchronization!
          this.frameFloat = ((this.video.currentTime / this.video.duration) * total) % total;
        } else {
          this.frameFloat = (this.frameFloat + dt * this.D.fps * speedMult) % total;
        }
      } else {
        this.frameFloat = (this.frameFloat + dt * this.D.fps * speedMult) % total;
      }
    }

    render() {
      if (!this.D) return;
      const frame = Math.floor(this.frameFloat) % this.D.durationInFrames;
      if (frame === this.lastRenderedFrame) return;
      this.lastRenderedFrame = frame;
      this.renderFrame(frame);
    }

    renderFrame(frame) {
      const D = this.D;
      const head = D.playhead[Math.min(frame, D.playhead.length - 1)];
      const activeCommit = latest(D.commits, frame) || D.commits[0];
      const commitIdx = D.commits.indexOf(activeCommit);
      const piece = this.clipsById.get(activeCommit.clips[0]) || D.clips[0];

      // --- 1. Update Timeline 268 Clips & Minimap ---
      let visCount = 0;
      let titleVis = 0;
      let waveVis = 0;
      for (let i = 0; i < this.clipNodes.length; i++) {
        const cn = this.clipNodes[i];
        const c = cn.clip;
        const isVis = frame > c.at;
        if (isVis) {
          visCount++;
          if (c.kind === 'title') titleVis++;
          else if (c.kind === 'wave') waveVis++;

          const age = frame - c.at;
          const alpha = clamp(age / (5 * D.timeScale));
          const sel = age < 24 * D.timeScale;

          if (!cn.visible) {
            cn.grp.removeAttribute('display');
            this.miniRects[i].removeAttribute('display');
            cn.visible = true;
          }
          cn.grp.setAttribute('opacity', alpha.toFixed(3));
          if (sel !== cn.selected) {
            cn.border.setAttribute('stroke', sel ? '#FFE294' : c.color);
            cn.border.setAttribute('stroke-opacity', sel ? '0.98' : '0.50');
            cn.border.setAttribute('stroke-width', sel ? '1.2' : '0.65');
            if (sel) cn.selDot.removeAttribute('display');
            else cn.selDot.setAttribute('display', 'none');
            cn.selected = sel;
          }
        } else if (cn.visible) {
          cn.grp.setAttribute('display', 'none');
          this.miniRects[i].setAttribute('display', 'none');
          cn.visible = false;
          cn.selected = false;
        }
      }

      // Playhead, minimap sweep, markers & footer
      this.elTlCount.textContent = `${String(visCount).padStart(3, '0')} / 268 ELEMENTS`;
      this.elMiniSweep.setAttribute('width', Math.max(1, head - 176));
      this.elMiniHead.setAttribute('x1', head);
      this.elMiniHead.setAttribute('x2', head);
      this.elHeadLine.setAttribute('x1', head);
      this.elHeadLine.setAttribute('x2', head);
      this.elHeadCap.setAttribute('d', `M${head - 4} 673H${head + 4}V679L${head} 683L${head - 4} 679Z`);

      this.markerLabels.forEach((m, i) => {
        if (frame > (180 + i * 250) * D.timeScale) m.removeAttribute('display');
        else m.setAttribute('display', 'none');
      });

      this.elFooterMeta.textContent = `NESTED COMPOSITIONS   28    ·    LINKED TRACKS   11    ·    ${visCount} ELEMENTS`;
      this.elFooterBar.setAttribute('width', (268 * visCount) / 268);

      // --- 2. Update Left Media Bin ---
      const mediaSel = latest(D.panelActions.media || [], frame);
      const selectedMedia = mediaSel ? mediaSel.slot : -1;
      const page = Math.floor((mediaSel ? mediaSel.at : 0) / (D.fps * 2.8)) % 4;
      if (this.elMediaIndex) {
        this.elMediaIndex.textContent = `INDEX ${String(commitIdx + 1).padStart(3, '0')} / ${D.commits.length}`;
      }
      if (this.mediaSlots) {
        for (let i = 0; i < 6; i++) {
          const sl = this.mediaSlots[i];
          const id = page * 6 + i;
          const sel = i === selectedMedia;
          const p = ((frame / (D.fps * 2.83) + i * 0.23) % 1);
          sl.card.setAttribute('fill', sel ? '#261F12' : C.panel);
          sl.card.setAttribute('stroke', sel ? C.amber : C.edge);
          sl.card.setAttribute('stroke-width', sel ? '1.4' : '0.8');
          if (sl.lastId !== id) {
            sl.img.setAttribute('href', `./assets/nle/thumbs/${String(id).padStart(2, '0')}.png`);
            sl.lbl.textContent = `CLIP_${String(id + 1).padStart(3, '0')}.mov`;
            sl.lastId = id;
          }
          sl.lbl.setAttribute('fill', sel ? C.amber : C.text);
          sl.fgBar.setAttribute('width', (188 * p).toFixed(1));
          sl.fgBar.setAttribute('fill', sel ? C.amber : C.cyan);
        }
      }

      // --- 3. Update Controls (ARCH / A+B + SCENE PATCH) ---
      if (this.elArchDot) {
        this.elArchDot.setAttribute('cy', (451 + ((frame % (D.fps * 1.66)) / (D.fps * 1.66)) * 96).toFixed(1));
      }
      const ctrlSel = latest(D.panelActions.controls || [], frame);
      const toolActive = ctrlSel && frame - ctrlSel.at < D.fps * 0.42 ? ctrlSel.slot : -1;
      if (this.controlBoxes) {
        this.controlBoxes.forEach((b, idx) => {
          if (idx === toolActive) b.removeAttribute('display');
          else b.setAttribute('display', 'none');
        });
      }
      if (this.patchLines) {
        const lines = [
          '{',
          `  "shot": "${piece.label}",`,
          `  "lane": "${D.tracks[piece.track].code}",`,
          `  "in": ${(((piece.x - 176) / 1714) * D.timelineSeconds).toFixed(3)},`,
          `  "span": ${((piece.w / 1714) * D.timelineSeconds).toFixed(3)},`,
          '  "link": ["caption", "voice"],',
          `  "state": "${frame > activeCommit.at + D.fps * 0.25 ? 'committed' : 'updating'}"`,
          '}'
        ];
        lines.forEach((l, i) => { this.patchLines[i].textContent = l; });
        this.elPatchHiRow.setAttribute('y', 424 + (Math.floor(frame / 17) % 8) * 20);
      }

      // --- 4. Update Inspector (Sliders, Dual Bézier, 12-ch Audio, Metrics) ---
      const t = (frame * 60) / D.fps;
      const u = (t % 180) / 180;
      if (this.elInspClip) {
        this.elInspClip.textContent = `${D.tracks[piece.track].code} / ${piece.label}`;
      }
      if (this.inspSliders) {
        this.inspSliders.forEach((sl, i) => {
          const q = 0.46 + Math.sin(t / (79 + i * 21) + i * 2.1) * (0.19 - i * 0.025);
          const valStr = i === 0
            ? (piece.x + Math.sin(t / 80) * 9).toFixed(2)
            : i === 1
              ? (100 + Math.sin(t / 110) * 2.8).toFixed(2) + '%'
              : (Math.sin(t / 130) * 1.2).toFixed(2) + '°';
          sl.fill.setAttribute('width', (273 * q).toFixed(1));
          sl.knob.setAttribute('cx', (1508 + 273 * q).toFixed(1));
          sl.val.textContent = valStr;
        });
      }

      if (this.elKfMain) {
        const y1 = 370 + Math.sin(t / 70) * 29;
        const y2 = 352 + Math.sin(t / 87 + 1) * 25;
        const iu = 1 - u;
        const bx = iu * iu * iu * 1408 + 3 * iu * iu * u * 1530 + 3 * iu * u * u * 1708 + u * u * u * 1874;
        const by = iu * iu * iu * 413 + 3 * iu * iu * u * y1 + 3 * iu * u * u * y2 + u * u * u * 326;

        this.elKfTan.setAttribute('d', `M1408 413L1530 ${y1.toFixed(1)} M1708 ${y2.toFixed(1)}L1874 326`);
        this.elKfMain.setAttribute('d', `M1408 413C1530 ${y1.toFixed(1)} 1708 ${y2.toFixed(1)} 1874 326`);
        this.elKfSec.setAttribute('d', `M1408 406C1517 ${(396 - Math.sin(t / 100) * 20).toFixed(1)} 1685 ${(405 + Math.sin(t / 80) * 10).toFixed(1)} 1874 352`);
        [[1408, 413], [1530, y1], [1708, y2], [1874, 326]].forEach(([hx, hy], i) => {
          this.elKfHandles[i].setAttribute('x', (hx - 3).toFixed(1));
          this.elKfHandles[i].setAttribute('y', (hy - 3).toFixed(1));
        });
        this.elKfBead.setAttribute('cx', bx.toFixed(1));
        this.elKfBead.setAttribute('cy', by.toFixed(1));
      }

      const inspSel = latest(D.panelActions.inspector || [], frame);
      const inspActive = inspSel && frame - inspSel.at < D.fps * 0.32 ? inspSel.slot : -1;
      if (this.inspectorBoxes) {
        this.inspectorBoxes.forEach((b, idx) => {
          if (idx === inspActive) b.removeAttribute('display');
          else b.setAttribute('display', 'none');
        });
      }

      if (this.audioBars) {
        for (let i = 0; i < 12; i++) {
          const q = 0.13 + 0.65 * Math.abs(Math.sin(t / (10 + i * 0.42) + i * 0.93)) * Math.abs(Math.sin(t / 71 + i));
          this.audioBars[i].fill.setAttribute('y', (533 - q * 57).toFixed(1));
          this.audioBars[i].fill.setAttribute('height', (q * 57).toFixed(1));
          const py = (519 - q * 40).toFixed(1);
          this.audioBars[i].peak.setAttribute('y1', py);
          this.audioBars[i].peak.setAttribute('y2', py);
        }
      }

      if (this.inspMetrics) {
        const counts = [clamp(titleVis / 56), clamp(waveVis / 74), clamp(visCount / 268)];
        this.inspMetrics.forEach((m, i) => {
          m.fill.setAttribute('width', (152 * counts[i]).toFixed(1));
          m.pct.textContent = `${Math.round(counts[i] * 100)}%`;
        });
      }

      // --- 5. Update Transport ---
      if (this.transportRadios) {
        const trSel = latest(D.panelActions.transport || [], frame);
        const trActive = trSel ? trSel.slot : -1;
        this.transportRadios.forEach((r, i) => {
          const on = i === trActive;
          const col = on ? C.amber : C.muted;
          r.circ.setAttribute('fill', on ? col : 'none');
          r.circ.setAttribute('stroke', col);
          r.txt.setAttribute('fill', col);
        });
        const time = (frame / D.fps) * D.speed;
        this.elTransportTC.textContent = `${String(Math.floor(time / 60)).padStart(2, '0')}:${(time % 60).toFixed(2).padStart(5, '0')}`;
      }

      // --- 6. Update Exact 28-Cursor Swarm & FeedbackLayer ---
      const states = this.layoutLabels(D.crew.map((w) => this.stateAt(w, frame)));
      for (let i = 0; i < this.workerNodes.length; i++) {
        const wn = this.workerNodes[i];
        const st = states[i];
        const [x, y] = st.p;
        const seg = st.segment;
        const uVal = st.u;
        const press = (seg.kind === 'click' && uVal < 0.2) || seg.kind === 'drag' || seg.kind === 'trim';
        const scale = wn.w.size * (press ? 0.94 : 1);

        wn.g.setAttribute('opacity', st.opacity.toFixed(2));

        // Click ripple
        if (seg.kind === 'click' && uVal < 0.38) {
          wn.ripple.removeAttribute('display');
          wn.ripple.setAttribute('cx', (x + 1).toFixed(1));
          wn.ripple.setAttribute('cy', (y + 1).toFixed(1));
          wn.ripple.setAttribute('r', (3 + uVal * 23).toFixed(1));
          wn.ripple.setAttribute('opacity', (0.5 * (1 - uVal / 0.38)).toFixed(2));
        } else {
          wn.ripple.setAttribute('display', 'none');
        }

        // Velocity ghosts
        if (st.velocity > 11 && seg.kind === 'move') {
          const p1 = this.stateAt(wn.w, Math.max(0, frame - 2));
          const p2 = this.stateAt(wn.w, Math.max(0, frame - 4));
          wn.ghost1.removeAttribute('display');
          wn.ghost2.removeAttribute('display');
          wn.ghost1.setAttribute('transform', `translate(${p1.p[0].toFixed(1)} ${p1.p[1].toFixed(1)}) scale(${scale.toFixed(2)})`);
          wn.ghost2.setAttribute('transform', `translate(${p2.p[0].toFixed(1)} ${p2.p[1].toFixed(1)}) scale(${scale.toFixed(2)})`);
        } else {
          wn.ghost1.setAttribute('display', 'none');
          wn.ghost2.setAttribute('display', 'none');
        }

        // Trim double-arrow vs standard pointer
        if (seg.kind === 'trim') {
          wn.arrow.setAttribute('display', 'none');
          wn.trimArrow.removeAttribute('display');
          wn.trimArrow.setAttribute('transform', `translate(${(x - 10).toFixed(1)} ${(y - 9).toFixed(1)})`);
        } else {
          wn.trimArrow.setAttribute('display', 'none');
          wn.arrow.removeAttribute('display');
          wn.arrow.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(2)})`);
        }

        // Label capsule
        if (st.label) {
          const lb = st.label;
          wn.lblG.removeAttribute('display');
          wn.lblGlow.setAttribute('x', (lb.x - 0.7).toFixed(1));
          wn.lblGlow.setAttribute('y', (lb.y - 0.7).toFixed(1));
          wn.lblGlow.setAttribute('width', (lb.w + 1.4).toFixed(1));
          wn.lblGlow.setAttribute('height', (lb.h + 1.4).toFixed(1));
          wn.lblBg.setAttribute('x', lb.x.toFixed(1));
          wn.lblBg.setAttribute('y', lb.y.toFixed(1));
          wn.lblBg.setAttribute('width', lb.w.toFixed(1));
          wn.lblBg.setAttribute('height', lb.h.toFixed(1));
          wn.lblTxt.setAttribute('x', (lb.x + lb.w / 2).toFixed(1));
          wn.lblTxt.setAttribute('y', (lb.y + 13.15).toFixed(1));
        } else {
          wn.lblG.setAttribute('display', 'none');
        }

        // Feedback layer (trim brackets / drag ghost boxes)
        if (wn.fb) {
          const f = seg.feedback;
          if (!f) {
            wn.fb.fbG.setAttribute('display', 'none');
          } else {
            const p = smooth(uVal);
            const alpha = Math.min(1, uVal / 0.12, (1 - uVal) / 0.13) * 0.80;
            wn.fb.fbG.removeAttribute('display');
            wn.fb.fbG.setAttribute('opacity', Math.max(0, alpha).toFixed(2));

            if (f.type === 'trim') {
              const edge = f.dx > 0 ? f.x + f.w + f.dx * p : f.x + f.dx * p;
              wn.fb.trimSub.removeAttribute('display');
              wn.fb.dragSub.setAttribute('display', 'none');
              wn.fb.trimRect.setAttribute('x', Math.min(f.x, edge).toFixed(1));
              wn.fb.trimRect.setAttribute('y', f.y);
              wn.fb.trimRect.setAttribute('width', Math.max(12, f.w + f.dx * p).toFixed(1));
              wn.fb.trimRect.setAttribute('height', f.h);
              wn.fb.trimLine.setAttribute('x1', edge.toFixed(1));
              wn.fb.trimLine.setAttribute('x2', edge.toFixed(1));
              wn.fb.trimLine.setAttribute('y1', f.y - 5);
              wn.fb.trimLine.setAttribute('y2', f.y + f.h + 5);
              wn.fb.trimCaps.setAttribute('d', `M${(edge - 4).toFixed(1)} ${f.y - 5}h8 M${(edge - 4).toFixed(1)} ${f.y + f.h + 5}h8`);
            } else {
              const fx = f.x + f.dx * p;
              const fy = f.y + f.dy * p;
              wn.fb.trimSub.setAttribute('display', 'none');
              wn.fb.dragSub.removeAttribute('display');
              wn.fb.dragOrig.setAttribute('x', f.x);
              wn.fb.dragOrig.setAttribute('y', f.y);
              wn.fb.dragOrig.setAttribute('width', f.w);
              wn.fb.dragOrig.setAttribute('height', f.h);
              wn.fb.dragMove.setAttribute('x', fx.toFixed(1));
              wn.fb.dragMove.setAttribute('y', fy.toFixed(1));
              wn.fb.dragMove.setAttribute('width', f.w);
              wn.fb.dragMove.setAttribute('height', f.h);
              wn.fb.dragV.setAttribute('x1', (fx + f.w / 2).toFixed(1));
              wn.fb.dragV.setAttribute('x2', (fx + f.w / 2).toFixed(1));
              wn.fb.dragV.setAttribute('y1', f.y - 6);
              wn.fb.dragV.setAttribute('y2', f.y + f.h + 7);
              wn.fb.dragH.setAttribute('x1', (f.x + f.w / 2).toFixed(1));
              wn.fb.dragH.setAttribute('x2', (fx + f.w / 2).toFixed(1));
              wn.fb.dragH.setAttribute('y1', f.y - 7);
              wn.fb.dragH.setAttribute('y2', f.y - 7);
              let hi = 0;
              for (let a = 0; a <= 1; a++) {
                for (let b = 0; b <= 1; b++) {
                  wn.fb.dragHandles[hi].setAttribute('x', (fx + a * f.w - 1.8).toFixed(1));
                  wn.fb.dragHandles[hi].setAttribute('y', (fy + b * f.h - 1.8).toFixed(1));
                  hi++;
                }
              }
            }
          }
        }
      }
    }
  }

  window.Scene3VideoEditor = Scene3VideoEditor;
})();
