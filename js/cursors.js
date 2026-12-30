/* ==========================================================================
   Swarm Cursor Engine — 10~36 High-Contrast Multi-Agent Colored Cursors
   Cubic Bézier Paths · Eased Velocity · Motion Trails · Click Ripples · Drag/Trim UI
   ========================================================================== */
(function () {
  'use strict';

  const AGENT_CATALOG = [
    { name: 'Claude',     color: '#FF8A4C', bg: 'rgba(34, 18, 10, 0.92)' },
    { name: 'Codex',      color: '#2EE6B5', bg: 'rgba(8, 28, 22, 0.92)' },
    { name: 'Gemini',     color: '#5CA9FF', bg: 'rgba(10, 22, 38, 0.92)' },
    { name: 'GPT',        color: '#34D399', bg: 'rgba(8, 28, 20, 0.92)' },
    { name: 'DeepSeek',   color: '#6CA8FF', bg: 'rgba(12, 20, 38, 0.92)' },
    { name: 'WorkBuddy',  color: '#F5C65C', bg: 'rgba(32, 24, 9, 0.94)' },
    { name: 'Cursor',     color: '#E879F9', bg: 'rgba(32, 12, 36, 0.92)' },
    { name: 'Qwen',       color: '#B695FF', bg: 'rgba(22, 16, 38, 0.92)' },
    { name: 'Kimi',       color: '#38BDF8', bg: 'rgba(8, 24, 34, 0.92)' },
    { name: 'MiniMax',    color: '#FB7185', bg: 'rgba(36, 12, 18, 0.92)' },
    { name: 'Manus',      color: '#FBBF24', bg: 'rgba(34, 24, 8, 0.92)' },
    { name: 'Devin',      color: '#2DD4BF', bg: 'rgba(8, 28, 26, 0.92)' },
    { name: 'Perplexity', color: '#818CF8', bg: 'rgba(16, 18, 38, 0.92)' },
    { name: 'Grok',       color: '#F3EEE0', bg: 'rgba(24, 22, 18, 0.92)' },
    { name: 'OpenClaw',   color: '#FF6B6B', bg: 'rgba(36, 12, 12, 0.92)' },
    { name: 'GLM',        color: '#67E8F9', bg: 'rgba(8, 26, 32, 0.92)' },
    { name: 'Doubao',     color: '#F472B6', bg: 'rgba(36, 12, 26, 0.92)' },
    { name: 'Trae',       color: '#CDA6F2', bg: 'rgba(26, 16, 36, 0.92)' },
    { name: 'Qoder',      color: '#77DBF1', bg: 'rgba(8, 26, 32, 0.92)' }
  ];

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return uuu * p0 + 3 * uu * t * p1 + 3 * u * tt * p2 + ttt * p3;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  class SwarmCursorEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.cursors = [];
      this.ripples = [];
      this.targetCount = 28;
      this.speedMult = 1.0;
      this.sceneProvider = null;

      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.setCount(28);
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setSceneProvider(provider) {
      this.sceneProvider = provider;
      // Gently reassign active cursors onto the new scene
      for (let i = 0; i < this.cursors.length; i++) {
        const c = this.cursors[i];
        c.action = null;
        c.dragBox = null;
        c.trimVisual = null;
        c.phase = 'idle';
        c.waitTimer = rand(0.05, 0.7);
      }
    }

    setSpeedMultiplier(mult) {
      this.speedMult = mult;
    }

    setCount(count) {
      this.targetCount = Math.max(10, Math.min(36, count));
      while (this.cursors.length < this.targetCount) {
        const idx = this.cursors.length;
        const spec = AGENT_CATALOG[idx % AGENT_CATALOG.length];
        const x = rand(this.width * 0.08, this.width * 0.92);
        const y = rand(this.height * 0.14, this.height * 0.88);
        this.cursors.push({
          id: idx,
          name: spec.name,
          color: spec.color,
          bg: spec.bg,
          x,
          y,
          p0x: x, p0y: y,
          c1x: x, c1y: y,
          c2x: x, c2y: y,
          p3x: x, p3y: y,
          t: 1,
          duration: 1,
          phase: 'idle', // 'moving' | 'working' | 'dragging' | 'idle'
          waitTimer: rand(0.05, 1.1),
          workTimer: 0,
          workDuration: 0,
          clickScale: 1,
          action: null,
          dragBox: null,
          trimVisual: null,
          statusBadge: '',
          trail: new Array(14).fill(null).map(() => ({ x, y })),
          trailHead: 0,
          hoverSeed: rand(0, Math.PI * 2)
        });
      }
      if (this.cursors.length > this.targetCount) {
        this.cursors.length = this.targetCount;
      }
    }

    spawnRipple(x, y, color, radiusScale = 1) {
      if (this.ripples.length > 64) {
        this.ripples.shift();
      }
      this.ripples.push({
        x,
        y,
        color,
        age: 0,
        maxAge: 0.65,
        maxR: (28 + Math.random() * 14) * radiusScale
      });
    }

    planCurve(c, destX, destY, baseDur) {
      const dx = destX - c.x;
      const dy = destY - c.y;
      const dist = Math.hypot(dx, dy);
      const perpX = dist > 1 ? -dy / dist : 0;
      const perpY = dist > 1 ? dx / dist : 0;
      const arc = Math.min(dist * 0.36, 220) * (Math.random() < 0.5 ? 1 : -1) * rand(0.35, 1.0);

      c.p0x = c.x;
      c.p0y = c.y;
      c.c1x = c.x + dx * rand(0.22, 0.38) + perpX * arc;
      c.c1y = c.y + dy * rand(0.22, 0.38) + perpY * arc;
      c.c2x = c.x + dx * rand(0.62, 0.82) + perpX * arc * rand(0.3, 0.85);
      c.c2y = c.y + dy * rand(0.62, 0.82) + perpY * arc * rand(0.3, 0.85);
      c.p3x = destX;
      c.p3y = destY;
      c.t = 0;
      c.duration = Math.max(0.32, (baseDur || (0.55 + Math.min(dist / 900, 1.1))) / this.speedMult);
    }

    requestNextAction(c, now) {
      let action = null;
      if (this.sceneProvider && typeof this.sceneProvider.getActionForCursor === 'function') {
        action = this.sceneProvider.getActionForCursor(c, now);
      }

      if (!action) {
        // Fallback organic roam inside safe stage
        action = {
          type: 'click',
          x: rand(this.width * 0.08, this.width * 0.92),
          y: rand(this.height * 0.14, this.height * 0.88),
          workDuration: rand(0.25, 0.65)
        };
      }

      c.action = action;
      c.statusBadge = action.label || '';
      c.dragBox = null;
      c.trimVisual = null;
      this.planCurve(c, action.x, action.y, action.moveDuration);
      c.phase = 'moving';
    }

    update(dt, now) {
      const effDt = dt * this.speedMult;

      for (let i = 0; i < this.cursors.length; i++) {
        const c = this.cursors[i];

        // Recover click bounce
        if (c.clickScale < 1) {
          c.clickScale = Math.min(1, c.clickScale + dt * 4.5);
        }

        if (c.phase === 'idle') {
          c.waitTimer -= effDt;
          // Gentle alive breathing while idle
          c.x += Math.sin(now * 2.1 + c.hoverSeed) * 0.18;
          c.y += Math.cos(now * 1.8 + c.hoverSeed) * 0.18;
          if (c.waitTimer <= 0) {
            this.requestNextAction(c, now);
          }
        } else if (c.phase === 'moving') {
          c.t += dt / c.duration;
          const clamped = Math.min(1, c.t);
          const e = easeInOutCubic(clamped);
          c.x = cubicBezier(c.p0x, c.c1x, c.c2x, c.p3x, e);
          c.y = cubicBezier(c.p0y, c.c1y, c.c2y, c.p3y, e);

          if (clamped >= 1) {
            const act = c.action;
            c.clickScale = 0.78;
            this.spawnRipple(c.x, c.y, c.color, act && act.rippleScale ? act.rippleScale : 1);
            if (act && typeof act.onArrive === 'function') {
              act.onArrive(c);
            }

            if (act && (act.type === 'drag' || act.type === 'select' || act.type === 'trim') && typeof act.endX === 'number') {
              c.phase = 'dragging';
              c.dragStartX = c.x;
              c.dragStartY = c.y;
              this.planCurve(c, act.endX, act.endY, act.dragDuration || 0.75);
              if (act.type === 'select') {
                c.dragBox = { x1: c.x, y1: c.y, x2: c.x, y2: c.y, color: c.color };
              } else if (act.type === 'trim') {
                c.trimVisual = { x: c.x, y: c.y, h: act.trimHeight || 24, color: c.color };
              }
            } else {
              c.phase = 'working';
              c.workTimer = 0;
              c.workDuration = Math.max(0.18, ((act && act.workDuration) || rand(0.35, 0.9)) / this.speedMult);
            }
          }
        } else if (c.phase === 'dragging') {
          c.t += dt / c.duration;
          const clamped = Math.min(1, c.t);
          const e = easeInOutCubic(clamped);
          c.x = cubicBezier(c.p0x, c.c1x, c.c2x, c.p3x, e);
          c.y = cubicBezier(c.p0y, c.c1y, c.c2y, c.p3y, e);

          if (c.dragBox) {
            c.dragBox.x2 = c.x;
            c.dragBox.y2 = c.y;
          }
          if (c.trimVisual) {
            c.trimVisual.x = c.x;
            c.trimVisual.y = c.y;
          }

          if (c.action && typeof c.action.onProgress === 'function') {
            c.action.onProgress(e, c.x, c.y, c);
          }

          if (clamped >= 1) {
            this.spawnRipple(c.x, c.y, c.color, 0.85);
            if (c.action && typeof c.action.onComplete === 'function') {
              c.action.onComplete(c);
            }
            c.dragBox = null;
            c.trimVisual = null;
            c.statusBadge = '';
            c.action = null;
            c.phase = 'idle';
            c.waitTimer = rand(0.12, 0.55);
          }
        } else if (c.phase === 'working') {
          c.workTimer += dt;
          const p = Math.min(1, c.workTimer / c.workDuration);
          // Subtle typing / micro-editing jitter
          if (c.action && c.action.type === 'type') {
            c.x = c.p3x + Math.sin(now * 24 + c.hoverSeed) * 1.4;
            c.y = c.p3y + Math.cos(now * 18 + c.hoverSeed) * 0.9;
          }
          if (c.action && typeof c.action.onProgress === 'function') {
            c.action.onProgress(p, c.x, c.y, c);
          }
          if (p >= 1) {
            if (c.action && typeof c.action.onComplete === 'function') {
              c.action.onComplete(c);
            }
            c.statusBadge = '';
            c.action = null;
            c.phase = 'idle';
            c.waitTimer = rand(0.1, 0.55);
          }
        }

        // Update circular trail ring buffer (zero GC allocations)
        c.trailHead = (c.trailHead + 1) % c.trail.length;
        c.trail[c.trailHead].x = c.x;
        c.trail[c.trailHead].y = c.y;
      }

      // Update ripples
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
          this.ripples.splice(i, 1);
        }
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Scale cursor visual slightly for 4K vs 1080p
      const uiScale = Math.max(0.85, Math.min(1.85, this.width / 1920));

      // 1. Render drag selection marquees & trim brackets
      for (let i = 0; i < this.cursors.length; i++) {
        const c = this.cursors[i];
        if (c.dragBox) {
          const b = c.dragBox;
          const x = Math.min(b.x1, b.x2);
          const y = Math.min(b.y1, b.y2);
          const w = Math.abs(b.x2 - b.x1);
          const h = Math.abs(b.y2 - b.y1);
          if (w > 4 || h > 4) {
            ctx.save();
            ctx.fillStyle = c.color + '1C';
            ctx.strokeStyle = c.color;
            ctx.lineWidth = 1.4 * uiScale;
            ctx.setLineDash([5 * uiScale, 4 * uiScale]);
            ctx.fillRect(x, y, w, h);
            ctx.strokeRect(x, y, w, h);
            // Corner crop ticks
            ctx.setLineDash([]);
            const t = 5 * uiScale;
            ctx.fillStyle = c.color;
            ctx.fillRect(x - 2, y - 2, t, 2);
            ctx.fillRect(x + w - t + 2, y + h, t, 2);
            ctx.restore();
          }
        }
        if (c.trimVisual) {
          const tv = c.trimVisual;
          const hh = tv.h * 0.55;
          ctx.save();
          ctx.strokeStyle = '#F5C65C';
          ctx.lineWidth = 2 * uiScale;
          ctx.beginPath();
          ctx.moveTo(tv.x, tv.y - hh);
          ctx.lineTo(tv.x, tv.y + hh);
          ctx.stroke();
          // Trim brackets [ ]
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1.6 * uiScale;
          ctx.beginPath();
          ctx.moveTo(tv.x - 6 * uiScale, tv.y - hh + 2);
          ctx.lineTo(tv.x - 2 * uiScale, tv.y - hh + 2);
          ctx.lineTo(tv.x - 2 * uiScale, tv.y + hh - 2);
          ctx.lineTo(tv.x - 6 * uiScale, tv.y + hh - 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2. Render click ripples
      for (let i = 0; i < this.ripples.length; i++) {
        const r = this.ripples[i];
        const p = r.age / r.maxAge;
        const alpha = (1 - p) * (1 - p);
        const rad = r.maxR * (0.2 + 0.8 * (1 - Math.pow(1 - p, 3)));
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2 * uiScale * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.stroke();

        // Inner golden accent pulse
        ctx.globalAlpha = alpha * 0.45;
        ctx.strokeStyle = '#F5C65C';
        ctx.lineWidth = 1.2 * uiScale;
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad * 0.58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Render motion trails + pointer arrows + colored model pill capsules
      const fontSize = Math.round(11.5 * uiScale);
      ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif`;
      ctx.textBaseline = 'middle';

      for (let i = 0; i < this.cursors.length; i++) {
        const c = this.cursors[i];

        // Motion trail ribbon
        const len = c.trail.length;
        ctx.save();
        ctx.lineCap = 'round';
        for (let k = 1; k < len; k++) {
          const idxA = (c.trailHead - k + len) % len;
          const idxB = (c.trailHead - k + 1 + len) % len;
          const ptA = c.trail[idxA];
          const ptB = c.trail[idxB];
          const segDist = Math.hypot(ptB.x - ptA.x, ptB.y - ptA.y);
          if (segDist < 0.6 || segDist > 160) continue;
          const fade = 1 - k / len;
          ctx.globalAlpha = fade * fade * 0.48;
          ctx.strokeStyle = c.color;
          ctx.lineWidth = Math.max(1, fade * 3.4 * uiScale);
          ctx.beginPath();
          ctx.moveTo(ptA.x, ptA.y);
          ctx.lineTo(ptB.x, ptB.y);
          ctx.stroke();
        }
        ctx.restore();

        // Cursor pointer + Pill capsule
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.clickScale * uiScale, c.clickScale * uiScale);

        // Soft aura behind pointer
        ctx.shadowColor = c.color;
        ctx.shadowBlur = 12;

        // Crisp vector Figma/OS-style cursor arrow
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 17);
        ctx.lineTo(4.6, 13.2);
        ctx.lineTo(8.3, 19.8);
        ctx.lineTo(11.1, 18.2);
        ctx.lineTo(7.4, 11.7);
        ctx.lineTo(13.2, 11.2);
        ctx.closePath();
        ctx.fillStyle = c.color;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#060608';
        ctx.stroke();

        // Model name capsule pill (auto-flip left if near right viewport edge)
        const labelText = c.statusBadge ? `${c.name} · ${c.statusBadge}` : c.name;
        ctx.font = `700 11.2px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif`;
        const textW = ctx.measureText(labelText).width;
        const padX = 8;
        const pillW = textW + padX * 2 + 8;
        const pillH = 20;
        const flipLeft = c.x + (14 + pillW) * uiScale > this.width - 10;
        const flipUp = c.y + (16 + pillH) * uiScale > this.height - 10;
        const px = flipLeft ? -pillW - 8 : 12;
        const py = flipUp ? -pillH - 4 : 14;
        const r = 10;

        // Rounded capsule background
        ctx.beginPath();
        ctx.moveTo(px + r, py);
        ctx.lineTo(px + pillW - r, py);
        ctx.quadraticCurveTo(px + pillW, py, px + pillW, py + r);
        ctx.quadraticCurveTo(px + pillW, py + pillH, px + pillW - r, py + pillH);
        ctx.lineTo(px + r, py + pillH);
        ctx.quadraticCurveTo(px, py + pillH, px, py + r);
        ctx.quadraticCurveTo(px, py, px + r, py);
        ctx.closePath();

        ctx.fillStyle = c.bg;
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = c.color;
        ctx.stroke();

        // Glowing color indicator dot inside capsule
        ctx.beginPath();
        ctx.arc(px + 8.5, py + pillH * 0.5, 2.7, 0, Math.PI * 2);
        ctx.fillStyle = c.color;
        ctx.fill();

        // Capsule label text (draw unscaled by uiScale since canvas is scaled by uiScale)
        ctx.font = `700 11.2px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif`;
        ctx.fillStyle = '#F7F2E6';
        ctx.fillText(labelText, px + 15, py + pillH * 0.5 + 0.5);

        ctx.restore();
      }
    }
  }

  window.SwarmCursorEngine = SwarmCursorEngine;
})();
