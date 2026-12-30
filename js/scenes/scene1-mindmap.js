/* ==========================================================================
   Scene 1: Multi-Agent Automated Mindmap / Knowledge Graph Builder
   Pure Black & Gold · 3-Layer Tree + Cross-Links · Cursor-Driven Build & Verify Loop
   ========================================================================== */
(function () {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  class Scene1Mindmap {
    constructor() {
      this.canvas = document.getElementById('mindmap-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.elTitle = document.getElementById('mindmap-theme-title');
      this.elNodes = document.getElementById('mm-node-count');
      this.elEdges = document.getElementById('mm-edge-count');
      this.elVerified = document.getElementById('mm-verified-count');
      this.elPhase = document.getElementById('mm-phase-label');

      this.width = 1920;
      this.height = 1000;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.nodes = [];
      this.edges = [];
      this.crossLinks = [];
      this.packets = [];
      this.pulses = [];

      this.phase = 'grow'; // 'grow' | 'verify' | 'showcase' | 'collapse'
      this.phaseTimer = 0;
      this.globalAlpha = 1;
      this.templateKeys = Object.keys(window.StudioStore.MINDMAP_TEMPLATES);
      this.templateIdx = 0;
      this.pulseTimer = 0;
      this.lastHudUpdate = 0;

      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.loadTemplate(window.StudioStore.getActiveMindmap(), true);
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.width = Math.max(640, rect.width || window.innerWidth);
      this.height = Math.max(360, rect.height || window.innerHeight - 72);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.layoutNodes();
    }

    loadTemplate(tpl, preSeed = false) {
      if (!tpl || !tpl.root) return;
      this.currentTemplate = tpl;
      if (this.elTitle) this.elTitle.textContent = tpl.title || 'AI 知识图谱构建';

      this.nodes = [];
      this.edges = [];
      this.crossLinks = [];
      this.packets = [];
      this.pulses = [{ r: 20, maxR: 340, alpha: 0.7 }];
      this.phase = 'grow';
      this.phaseTimer = 0;
      this.globalAlpha = 1;

      // Root node (level 0)
      const rootNode = {
        id: 0,
        level: 0,
        side: 0,
        branchIdx: -1,
        leafIdx: -1,
        label: tpl.root.label,
        badge: tpl.root.badge || 'CORE',
        typedBadge: tpl.root.badge || 'CORE',
        spawned: true,
        appear: 1,
        verified: false,
        highlight: 0.8,
        ox: 0,
        oy: 0,
        targetOx: 0,
        targetOy: 0,
        x: 0,
        y: 0,
        w: 256,
        h: 78,
        claimedBy: null
      };
      this.nodes.push(rootNode);

      const branches = (tpl.root.children || []).slice(0, 4);
      let nextId = 1;

      branches.forEach((br, bIdx) => {
        const side = bIdx < 2 ? -1 : 1; // 0,1 on left; 2,3 on right
        const bNode = {
          id: nextId++,
          level: 1,
          parentId: 0,
          side,
          branchIdx: bIdx,
          leafIdx: -1,
          label: br.label,
          badge: br.badge || 'ACTIVE',
          typedBadge: '',
          spawned: preSeed && bIdx < 2,
          appear: preSeed && bIdx < 2 ? 1 : 0,
          verified: false,
          highlight: 0,
          ox: 0,
          oy: 0,
          targetOx: 0,
          targetOy: 0,
          x: 0,
          y: 0,
          w: 214,
          h: 66,
          claimedBy: null
        };
        if (bNode.spawned) bNode.typedBadge = bNode.badge;
        this.nodes.push(bNode);
        this.edges.push({
          from: 0,
          to: bNode.id,
          progress: bNode.spawned ? 1 : 0,
          active: bNode.spawned
        });

        const leaves = (br.children || []).slice(0, 3);
        leaves.forEach((lf, lIdx) => {
          const lNode = {
            id: nextId++,
            level: 2,
            parentId: bNode.id,
            side,
            branchIdx: bIdx,
            leafIdx: lIdx,
            label: lf.label,
            badge: lf.badge || 'SYNC',
            typedBadge: '',
            spawned: preSeed && bIdx === 0 && lIdx < 2,
            appear: preSeed && bIdx === 0 && lIdx < 2 ? 1 : 0,
            verified: false,
            highlight: 0,
            ox: 0,
            oy: 0,
            targetOx: 0,
            targetOy: 0,
            x: 0,
            y: 0,
            w: 196,
            h: 58,
            claimedBy: null
          };
          if (lNode.spawned) lNode.typedBadge = lNode.badge;
          this.nodes.push(lNode);
          this.edges.push({
            from: bNode.id,
            to: lNode.id,
            progress: lNode.spawned ? 1 : 0,
            active: lNode.spawned
          });
        });
      });

      // Add subtle semantic cross-links between adjacent branches (level 1 -> level 1)
      const lvl1 = this.nodes.filter((n) => n.level === 1);
      if (lvl1.length === 4) {
        this.crossLinks = [
          { from: lvl1[0].id, to: lvl1[1].id, progress: 0 },
          { from: lvl1[2].id, to: lvl1[3].id, progress: 0 },
          { from: lvl1[0].id, to: lvl1[2].id, progress: 0 },
          { from: lvl1[1].id, to: lvl1[3].id, progress: 0 }
        ];
      }

      this.layoutNodes();
    }

    layoutNodes() {
      const w = this.width;
      const h = this.height;
      const scale = Math.max(0.65, Math.min(1.85, w / 1920));
      const cy = h * 0.475;

      // Exact non-overlapping symmetric 16:9 geometry
      const l1YOffsets = [-0.205, 0.205];
      const l2YSlots = [0.155, 0.275, 0.395, 0.555, 0.675, 0.795];

      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        if (n.level === 0) {
          n.w = 264 * scale;
          n.h = 84 * scale;
          n.x = w * 0.5;
          n.y = cy;
        } else if (n.level === 1) {
          n.w = 220 * scale;
          n.h = 68 * scale;
          const isLeft = n.branchIdx < 2;
          const row = n.branchIdx % 2;
          n.x = isLeft ? w * 0.305 : w * 0.695;
          n.y = cy + l1YOffsets[row] * h;
        } else {
          n.w = 204 * scale;
          n.h = 60 * scale;
          const isLeft = n.branchIdx < 2;
          const slotIdx = (n.branchIdx % 2) * 3 + n.leafIdx;
          n.x = isLeft ? w * 0.115 : w * 0.885;
          n.y = (l2YSlots[slotIdx] || 0.5) * h;
        }
      }
    }

    screenCoords(node) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: rect.left + node.x + node.ox,
        y: rect.top + node.y + node.oy
      };
    }

    getActionForCursor(cursor) {
      const rect = this.canvas.getBoundingClientRect();

      if (this.phase === 'collapse') {
        const root = this.nodes[0];
        const pt = this.screenCoords(root);
        return {
          type: 'click',
          x: pt.x + (Math.random() - 0.5) * 140,
          y: pt.y + (Math.random() - 0.5) * 110,
          label: '归档收拢',
          workDuration: 0.45
        };
      }

      // Priority 1: Spawn an unspawned node whose parent IS spawned (drag golden branch from parent -> child)
      const unspawned = this.nodes.filter((n) => {
        if (n.spawned || n.claimedBy) return false;
        const parent = this.nodes[n.parentId];
        return parent && parent.spawned && parent.appear > 0.5;
      });

      if (unspawned.length > 0 && Math.random() < 0.78) {
        const target = unspawned[Math.floor(Math.random() * unspawned.length)];
        const parent = this.nodes[target.parentId];
        const pPt = this.screenCoords(parent);
        const tPt = this.screenCoords(target);
        const edge = this.edges.find((e) => e.to === target.id);
        target.claimedBy = cursor.id;

        return {
          type: 'drag',
          x: pPt.x,
          y: pPt.y,
          endX: tPt.x,
          endY: tPt.y,
          label: '拉线建节点',
          dragDuration: 0.78,
          onArrive: () => {
            parent.highlight = 1;
            if (edge) edge.active = true;
          },
          onProgress: (p) => {
            if (edge) edge.progress = Math.max(edge.progress, p);
            if (p > 0.65 && !target.spawned) {
              target.spawned = true;
            }
          },
          onComplete: () => {
            target.spawned = true;
            target.highlight = 1;
            target.claimedBy = null;
            if (edge) edge.progress = 1;
          }
        };
      }

      // Priority 2: Type badge summary into spawned nodes that haven't finished typing
      const needsTyping = this.nodes.filter((n) => n.spawned && n.typedBadge.length < n.badge.length && !n.claimedBy);
      if (needsTyping.length > 0 && Math.random() < 0.75) {
        const target = needsTyping[Math.floor(Math.random() * needsTyping.length)];
        const pt = this.screenCoords(target);
        target.claimedBy = cursor.id;
        return {
          type: 'type',
          x: pt.x,
          y: pt.y + target.h * 0.22,
          label: '写入摘要',
          workDuration: 0.85,
          onArrive: () => {
            target.highlight = 1;
          },
          onProgress: (p) => {
            const count = Math.ceil(target.badge.length * p);
            target.typedBadge = target.badge.slice(0, count);
          },
          onComplete: () => {
            target.typedBadge = target.badge;
            target.claimedBy = null;
          }
        };
      }

      // Priority 3: Stamp verification badge on key nodes
      const unverified = this.nodes.filter((n) => n.spawned && n.appear > 0.85 && !n.verified && !n.claimedBy);
      if (unverified.length > 0 && (this.phase === 'verify' || Math.random() < 0.35)) {
        const target = unverified[Math.floor(Math.random() * unverified.length)];
        const pt = this.screenCoords(target);
        target.claimedBy = cursor.id;
        return {
          type: 'click',
          x: pt.x + target.w * 0.36,
          y: pt.y - target.h * 0.34,
          label: '金色验收',
          rippleScale: 1.35,
          workDuration: 0.45,
          onArrive: () => {
            target.verified = true;
            target.highlight = 1.2;
            this.pulses.push({ x: target.x, y: target.y, r: 10, maxR: 120, alpha: 0.65 });
          },
          onComplete: () => {
            target.claimedBy = null;
          }
        };
      }

      // Priority 4: Gently nudge & align an existing node (drag organizer)
      const spawned = this.nodes.filter((n) => n.spawned && n.level > 0 && !n.claimedBy);
      if (spawned.length > 0) {
        const target = spawned[Math.floor(Math.random() * spawned.length)];
        const pt = this.screenCoords(target);
        const shiftX = (Math.random() - 0.5) * 18;
        const shiftY = (Math.random() - 0.5) * 14;
        target.claimedBy = cursor.id;
        return {
          type: 'drag',
          x: pt.x,
          y: pt.y,
          endX: pt.x + shiftX,
          endY: pt.y + shiftY,
          label: '整理对齐',
          dragDuration: 0.6,
          onArrive: () => {
            target.highlight = 0.85;
          },
          onProgress: (p) => {
            target.ox = shiftX * Math.sin(p * Math.PI);
            target.oy = shiftY * Math.sin(p * Math.PI);
          },
          onComplete: () => {
            target.ox = 0;
            target.oy = 0;
            target.claimedBy = null;
          }
        };
      }

      // Fallback: patrol outer spawned nodes & active edges without crowding the center hub
      const patrolPool = this.nodes.filter((n) => n.spawned && n.level > 0);
      if (patrolPool.length > 0) {
        const pick = patrolPool[(cursor.id + Math.floor(Math.random() * patrolPool.length)) % patrolPool.length];
        const pt = this.screenCoords(pick);
        return {
          type: 'click',
          x: pt.x + (Math.random() - 0.5) * pick.w * 0.7,
          y: pt.y + (Math.random() - 0.5) * pick.h * 0.65,
          label: '数据巡检',
          workDuration: 0.45,
          onArrive: () => {
            pick.highlight = Math.max(pick.highlight, 0.7);
            if (pick.parentId !== undefined) {
              this.packets.push({ from: pick.parentId, to: pick.id, t: 0, speed: 0.9, reverse: false });
            }
          }
        };
      }

      const angle = (cursor.id / 28) * Math.PI * 2 + Math.random() * 0.5;
      return {
        type: 'click',
        x: rect.left + this.width * 0.5 + Math.cos(angle) * this.width * 0.24,
        y: rect.top + this.height * 0.48 + Math.sin(angle) * this.height * 0.24,
        label: '网络巡航',
        workDuration: 0.4
      };
    }

    update(dt, now, speedMult) {
      const effDt = dt * speedMult;
      this.phaseTimer += effDt;

      // Center core periodic golden pulse
      this.pulseTimer += effDt;
      if (this.pulseTimer > 2.2) {
        this.pulseTimer = 0;
        const root = this.nodes[0];
        if (root) {
          this.pulses.push({ x: root.x, y: root.y, r: 30, maxR: Math.min(this.width, this.height) * 0.44, alpha: 0.42 });
        }
      }

      // Animate nodes
      let spawnedCount = 0;
      let verifiedCount = 0;
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        if (n.spawned) {
          spawnedCount++;
          n.appear = Math.min(1, n.appear + effDt * 2.6);
        }
        if (n.verified) verifiedCount++;
        if (n.highlight > 0) {
          n.highlight = Math.max(0, n.highlight - effDt * 1.4);
        }
      }

      // Fallback auto-progression so graph never stalls even with low cursor count
      if (this.phase === 'grow' && spawnedCount < this.nodes.length && this.phaseTimer > 16) {
        const next = this.nodes.find((n) => !n.spawned);
        if (next) {
          next.spawned = true;
          next.typedBadge = next.badge;
          const e = this.edges.find((ed) => ed.to === next.id);
          if (e) { e.active = true; e.progress = 1; }
        }
      }

      // Phase transitions
      if (this.phase === 'grow' && spawnedCount >= this.nodes.length) {
        this.phase = 'verify';
        this.phaseTimer = 0;
      } else if (this.phase === 'verify') {
        // Grow cross-links during verify phase
        for (let i = 0; i < this.crossLinks.length; i++) {
          this.crossLinks[i].progress = Math.min(1, this.crossLinks[i].progress + effDt * 0.55);
        }
        if (verifiedCount >= Math.floor(this.nodes.length * 0.72) || this.phaseTimer > 8) {
          this.phase = 'showcase';
          this.phaseTimer = 0;
        }
      } else if (this.phase === 'showcase') {
        if (this.phaseTimer > 6.5) {
          this.phase = 'collapse';
          this.phaseTimer = 0;
        }
      } else if (this.phase === 'collapse') {
        this.globalAlpha = Math.max(0, 1 - this.phaseTimer / 1.45);
        if (this.phaseTimer >= 1.55) {
          // Seamlessly advance to next template if no custom JSON override
          const st = window.StudioStore.get();
          if (st.customMindmapData) {
            this.loadTemplate(st.customMindmapData, false);
          } else {
            this.templateIdx = (this.templateIdx + 1) % this.templateKeys.length;
            const nextKey = this.templateKeys[this.templateIdx];
            this.loadTemplate(window.StudioStore.MINDMAP_TEMPLATES[nextKey], false);
          }
        }
      }

      // Update pulses
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.r += effDt * 135;
        if (p.r >= p.maxR) this.pulses.splice(i, 1);
      }

      // Spawn & move golden data packets along active edges
      if (this.packets.length < 44 && Math.random() < effDt * 16) {
        const activeEdges = this.edges.filter((e) => e.progress >= 0.98);
        if (activeEdges.length > 0) {
          const e = activeEdges[Math.floor(Math.random() * activeEdges.length)];
          this.packets.push({
            from: e.from,
            to: e.to,
            t: 0,
            speed: 0.45 + Math.random() * 0.45,
            reverse: Math.random() < 0.25
          });
        }
      }

      for (let i = this.packets.length - 1; i >= 0; i--) {
        const pk = this.packets[i];
        pk.t += effDt * pk.speed;
        if (pk.t >= 1) this.packets.splice(i, 1);
      }

      // Update HUD text at ~6Hz
      if (now - this.lastHudUpdate > 0.16) {
        this.lastHudUpdate = now;
        const activeEdgeCount = this.edges.filter((e) => e.progress > 0.5).length + this.crossLinks.filter((c) => c.progress > 0.5).length;
        if (this.elNodes) this.elNodes.textContent = `${spawnedCount} / ${this.nodes.length}`;
        if (this.elEdges) this.elEdges.textContent = `${activeEdgeCount} 条`;
        if (this.elVerified) this.elVerified.textContent = `${verifiedCount} 个`;
        if (this.elPhase) {
          const phaseMap = {
            grow: '多 Agent 协同生长',
            verify: '核心链路金色验收',
            showcase: '全网数据流闭环',
            collapse: '架构归档 · 准备下轮'
          };
          this.elPhase.textContent = phaseMap[this.phase] || '运行中';
        }
      }
    }

    getEdgeCurve(n1, n2) {
      const x1 = n1.x + n1.ox;
      const y1 = n1.y + n1.oy;
      const x2 = n2.x + n2.ox;
      const y2 = n2.y + n2.oy;
      const mx = (x1 + x2) * 0.5;
      return { x1, y1, cx1: mx, cy1: y1, cx2: mx, cy2: y2, x2, y2 };
    }

    render(now) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const scale = Math.max(0.65, Math.min(1.85, w / 1920));

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalAlpha = this.globalAlpha;

      // 1. Subtle architectural orbital rings behind root
      const root = this.nodes[0];
      if (root) {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.065)';
        ctx.lineWidth = 1;
        [150, 290, 460].forEach((rad, idx) => {
          ctx.beginPath();
          ctx.setLineDash(idx === 1 ? [6, 10] : []);
          ctx.arc(root.x, root.y, rad * scale, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();
      }

      // 2. Concentric golden pulse waves
      for (let i = 0; i < this.pulses.length; i++) {
        const p = this.pulses[i];
        const ratio = p.r / p.maxR;
        ctx.save();
        ctx.globalAlpha = (1 - ratio) * p.alpha * this.globalAlpha;
        ctx.strokeStyle = '#F5C65C';
        ctx.lineWidth = 1.6 * scale;
        ctx.beginPath();
        ctx.arc(p.x || (root ? root.x : w / 2), p.y || (root ? root.y : h / 2), p.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Cross-links (dashed warm amber curves)
      for (let i = 0; i < this.crossLinks.length; i++) {
        const cl = this.crossLinks[i];
        if (cl.progress <= 0.01) continue;
        const n1 = this.nodes[cl.from];
        const n2 = this.nodes[cl.to];
        if (!n1 || !n2) continue;
        ctx.save();
        ctx.strokeStyle = `rgba(216, 156, 60, ${0.26 * cl.progress})`;
        ctx.lineWidth = 1.2 * scale;
        ctx.setLineDash([5 * scale, 6 * scale]);
        ctx.beginPath();
        ctx.moveTo(n1.x + n1.ox, n1.y + n1.oy);
        const mx = (n1.x + n2.x) * 0.5;
        const my = (n1.y + n2.y) * 0.5 + (n1.y === n2.y ? (n1.y < h * 0.5 ? -44 : 44) * scale : 0);
        ctx.quadraticCurveTo(mx, my, n2.x + n2.ox, n2.y + n2.oy);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Primary Glowing Golden Cubic Bézier Edges
      for (let i = 0; i < this.edges.length; i++) {
        const e = this.edges[i];
        if (!e.active || e.progress <= 0.01) continue;
        const n1 = this.nodes[e.from];
        const n2 = this.nodes[e.to];
        if (!n1 || !n2) continue;

        const c = this.getEdgeCurve(n1, n2);
        const steps = 20;
        const maxStep = Math.max(1, Math.floor(steps * e.progress));

        ctx.save();
        ctx.beginPath();
        for (let s = 0; s <= maxStep; s++) {
          const t = (s / steps);
          const u = 1 - t;
          const px = u * u * u * c.x1 + 3 * u * u * t * c.cx1 + 3 * u * t * t * c.cx2 + t * t * t * c.x2;
          const py = u * u * u * c.y1 + 3 * u * u * t * c.cy1 + 3 * u * t * t * c.cy2 + t * t * t * c.y2;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        const grad = ctx.createLinearGradient(c.x1, c.y1, c.x2, c.y2);
        grad.addColorStop(0, 'rgba(245, 198, 92, 0.75)');
        grad.addColorStop(1, 'rgba(216, 156, 60, 0.38)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = (n1.level === 0 ? 2.4 : 1.75) * scale;
        ctx.shadowColor = 'rgba(245, 198, 92, 0.35)';
        ctx.shadowBlur = 10 * scale;
        ctx.stroke();
        ctx.restore();
      }

      // 5. Flowing Golden Data Packets along edges
      for (let i = 0; i < this.packets.length; i++) {
        const pk = this.packets[i];
        const n1 = this.nodes[pk.from];
        const n2 = this.nodes[pk.to];
        if (!n1 || !n2) continue;
        const c = this.getEdgeCurve(n1, n2);
        const t = pk.reverse ? 1 - pk.t : pk.t;
        const u = 1 - t;
        const px = u * u * u * c.x1 + 3 * u * u * t * c.cx1 + 3 * u * t * t * c.cx2 + t * t * t * c.x2;
        const py = u * u * u * c.y1 + 3 * u * u * t * c.cy1 + 3 * u * t * t * c.cy2 + t * t * t * c.y2;

        ctx.save();
        ctx.fillStyle = '#FFF1C2';
        ctx.shadowColor = '#F5C65C';
        ctx.shadowBlur = 12 * scale;
        ctx.beginPath();
        ctx.arc(px, py, 3.2 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Nodes (Obsidian cards with Champagne-Gold borders, typewriter badges & verification seals)
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        if (!n.spawned || n.appear <= 0.01) continue;

        const ease = 1 - Math.pow(1 - n.appear, 3);
        const cx = n.x + n.ox;
        const cy = n.y + n.oy;
        const nw = n.w * (0.76 + 0.24 * ease);
        const nh = n.h * (0.76 + 0.24 * ease);
        const x = cx - nw * 0.5;
        const y = cy - nh * 0.5;
        const rad = (n.level === 0 ? 16 : 11) * scale;

        ctx.save();
        ctx.globalAlpha = ease * this.globalAlpha;

        // Card fill
        const bgGrad = ctx.createLinearGradient(x, y, x, y + nh);
        if (n.level === 0) {
          bgGrad.addColorStop(0, '#211A0E');
          bgGrad.addColorStop(1, '#0D0B08');
        } else if (n.level === 1) {
          bgGrad.addColorStop(0, '#18140C');
          bgGrad.addColorStop(1, '#0B0A08');
        } else {
          bgGrad.addColorStop(0, '#14110B');
          bgGrad.addColorStop(1, '#0A0907');
        }

        roundRect(ctx, x, y, nw, nh, rad);
        ctx.fillStyle = bgGrad;
        if (n.level === 0 || n.highlight > 0.1) {
          ctx.shadowColor = `rgba(245, 198, 92, ${n.level === 0 ? 0.35 : 0.45 * n.highlight})`;
          ctx.shadowBlur = (n.level === 0 ? 28 : 22) * scale;
        }
        ctx.fill();
        ctx.shadowBlur = 0;

        // Border stroke
        ctx.lineWidth = (n.level === 0 ? 2.2 : 1.3 + n.highlight * 1.1) * scale;
        ctx.strokeStyle = n.level === 0
          ? '#F5C65C'
          : n.verified
            ? 'rgba(245, 198, 92, 0.72)'
            : `rgba(245, 198, 92, ${0.26 + n.highlight * 0.5})`;
        ctx.stroke();

        // Left golden accent bar for non-root cards
        if (n.level > 0) {
          ctx.fillStyle = n.verified ? '#F5C65C' : '#D89C3C';
          roundRect(ctx, x + 6 * scale, y + 10 * scale, 3.5 * scale, nh - 20 * scale, 2 * scale);
          ctx.fill();
        }

        // Main title text
        ctx.textAlign = n.level === 0 ? 'center' : 'left';
        ctx.textBaseline = 'middle';
        const titleSize = (n.level === 0 ? 19 : n.level === 1 ? 15.5 : 14) * scale;
        ctx.font = `700 ${titleSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.fillStyle = n.level === 0 ? '#F5C65C' : '#F2EAD9';
        const textX = n.level === 0 ? cx : x + 18 * scale;
        ctx.fillText(n.label, textX, cy - nh * 0.14);

        // Live typed badge / metric subtitle
        const badgeSize = (n.level === 0 ? 12.2 : 11.4) * scale;
        ctx.font = `600 ${badgeSize}px "SF Mono", "PingFang SC", monospace`;
        ctx.fillStyle = n.level === 0 ? '#E8D5A7' : '#D89C3C';
        const showCursorCaret = n.typedBadge.length < n.badge.length && Math.floor(now * 6) % 2 === 0;
        const badgeStr = n.typedBadge + (showCursorCaret ? '▍' : '');
        ctx.fillText(badgeStr, textX, cy + nh * 0.22);

        // Gold verification seal badge on top-right corner
        if (n.verified) {
          const bx = x + nw - 10 * scale;
          const by = y + 2 * scale;
          const br = 11 * scale;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fillStyle = '#F5C65C';
          ctx.shadowColor = 'rgba(245, 198, 92, 0.55)';
          ctx.shadowBlur = 10 * scale;
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.strokeStyle = '#090807';
          ctx.lineWidth = 2.2 * scale;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(bx - 4.5 * scale, by + 0.5 * scale);
          ctx.lineTo(bx - 1.2 * scale, by + 3.8 * scale);
          ctx.lineTo(bx + 5 * scale, by - 3.5 * scale);
          ctx.stroke();
        }

        ctx.restore();
      }

      ctx.restore();
    }
  }

  window.Scene1Mindmap = Scene1Mindmap;
})();
