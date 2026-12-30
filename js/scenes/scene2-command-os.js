/* ==========================================================================
   Scene 2: Multi-Agent OS / Command Cockpit
   Left: Task Queue + Agent Tree · Center: Topology Network + Dual Terminals
   Right: API Radar + 12-Ch Compute Meters + Live Sliders + Closed-Loop Rings
   ========================================================================== */
(function () {
  'use strict';

  const STAGES = ['派单', '执行', '验收', '发布'];

  const INITIAL_TASKS = [
    { id: 'TSK-401', title: '口播爆款选题热力聚类分析', agent: 'Claude', stageIdx: 1, progress: 64 },
    { id: 'TSK-402', title: '多端支付回调 Webhook 压测', agent: 'Codex', stageIdx: 2, progress: 88 },
    { id: 'TSK-403', title: '4K 黑金动态封面批量渲染', agent: 'Gemini', stageIdx: 1, progress: 42 },
    { id: 'TSK-404', title: '私域高意向线索自动分级', agent: 'DeepSeek', stageIdx: 0, progress: 18 },
    { id: 'TSK-405', title: '公众号长文黑金排版与校对', agent: 'Kimi', stageIdx: 2, progress: 92 },
    { id: 'TSK-406', title: '全网竞品数据增量入库同步', agent: 'Qwen', stageIdx: 3, progress: 100 },
    { id: 'TSK-407', title: '工作台多技能链式编排回归', agent: 'WorkBuddy', stageIdx: 1, progress: 56 }
  ];

  const EXTRA_TASK_TITLES = [
    '自动粗剪口误气口精准剔除',
    'AI 顾问知识库向量索引重建',
    '短视频前 3 秒黄金钩子盲审',
    '自动化财务对账与电子开票',
    '高转化落地页 A/B 变体部署',
    '评论区高频痛点语义提炼',
    '工作台多技能链式编排回归',
    '直播间大屏遥测数据帧同步'
  ];

  const AGENT_NODES = [
    { name: 'Claude',   role: '总控架构', color: '#FF8A4C', load: 86 },
    { name: 'Codex',    role: '代码执行', color: '#2EE6B5', load: 91 },
    { name: 'Gemini',   role: '视觉设计', color: '#5CA9FF', load: 78 },
    { name: 'GPT',      role: '质检验收', color: '#34D399', load: 82 },
    { name: 'DeepSeek', role: '逻辑推理', color: '#6CA8FF', load: 94 },
    { name: 'WorkBuddy',role: '流程编排', color: '#F5C65C', load: 88 },
    { name: 'Cursor',   role: '热修补丁', color: '#E879F9', load: 74 },
    { name: 'Kimi',     role: '长文检索', color: '#38BDF8', load: 69 }
  ];

  const KERNEL_LOGS = [
    ['[DISPATCH]', 'ok',    '任务 #402 已路由至 Codex-Worker-03 (延迟 11ms)'],
    ['[SCHED]',    'amber', '并发槽位扩容 24 -> 28 AGENTS，吞吐提升 18.4%'],
    ['[MESH]',     'gold',  '广播上下文快照至 8 个子集群节点 · CRC 校验通过'],
    ['[VERIFY]',   'ok',    'GPT-Reviewer 签署验收证书: 质量评分 98.2/100'],
    ['[SYNC]',     'amber', '向量记忆库增量合并 +412 chunks，零冲突'],
    ['[GATEWAY]',  'gold',  '支付回调通道健康检查 PASS (SLA 99.98%)'],
    ['[DISPATCH]', 'ok',    'WorkBuddy 触发全自动发布流水线 stage=PROD'],
    ['[ORCH]',     'gold',  '自动重平衡算力配额: DeepSeek +14% / Gemini +8%']
  ];

  const RUNTIME_LOGS = [
    ['patch.apply', 'gold',  'await swarm.commit({ branch: "main", verified: true })'],
    ['ast.merge',   'ok',    'diff +128 -14 lines in pipeline/orchestrator.ts'],
    ['cuda.alloc',  'amber', 'tensor_pool[12] throttle=0.84 mem_free=62.4GB'],
    ['test.e2e',    'ok',    '48/48 assertions passed in 1.42s (zero regression)'],
    ['rpc.call',    'gold',  'POST /v2/agents/broadcast -> 200 OK (9.4ms)'],
    ['cache.warm',  'amber', 'prefetched 16 prompt graphs into L1 obsidian cache'],
    ['render.job',  'ok',    '4K frame buffer locked @ 60.00fps · dropped=0'],
    ['deploy.edge', 'gold',  'artifact hash 9f4c2a promoted to studio-live']
  ];

  class Scene2CommandOS {
    constructor() {
      this.elTaskList = document.getElementById('os-task-list');
      this.elAgentTree = document.getElementById('os-agent-tree');
      this.elTermLeft = document.getElementById('os-term-left');
      this.elTermRight = document.getElementById('os-term-right');
      this.elSlidersWrap = document.getElementById('os-sliders-wrap');
      this.elPing = document.getElementById('os-ping-val');
      this.elLoadPct = document.getElementById('os-load-pct');
      this.elStageTabs = document.getElementById('os-stage-tabs');

      this.topoCanvas = document.getElementById('os-topology-canvas');
      this.topoCtx = this.topoCanvas.getContext('2d');
      this.radarCanvas = document.getElementById('os-radar-canvas');
      this.radarCtx = this.radarCanvas.getContext('2d');
      this.metersCanvas = document.getElementById('os-meters-canvas');
      this.metersCtx = this.metersCanvas.getContext('2d');
      this.ringsCanvas = document.getElementById('os-rings-canvas');
      this.ringsCtx = this.ringsCanvas.getContext('2d');

      this.tasks = INITIAL_TASKS.map((t) => ({ ...t }));
      this.nextTaskNum = 407;
      this.publishedCount = 12;

      this.sliders = [
        { name: '并发调度上限', value: 0.78, unit: ' 路', max: 36 },
        { name: '推理思考深度', value: 0.86, unit: '%', max: 100 },
        { name: '质检置信阈值', value: 0.92, unit: '%', max: 100 },
        { name: 'Token 节流阀值', value: 0.68, unit: 'k/s', max: 80 }
      ];

      this.meters = new Array(12).fill(0).map((_, i) => ({
        val: 0.45 + Math.random() * 0.4,
        target: 0.55 + Math.random() * 0.35,
        peak: 0.75,
        phase: i * 0.55
      }));

      this.topoNodes = [];
      this.topoPackets = [];
      this.topoWaves = [];
      this.radarAngle = 0;
      this.radarBlips = new Array(9).fill(0).map((_, i) => ({
        a: (i / 9) * Math.PI * 2 + 0.3,
        r: 0.32 + (i % 3) * 0.22,
        glow: 0.5
      }));

      this.logTimer = 0;
      this.logIdxL = 0;
      this.logIdxR = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.buildDOM();
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    buildDOM() {
      // Build task cards
      this.renderTaskCards();

      // Build Agent cluster tree
      this.elAgentTree.innerHTML = AGENT_NODES.slice(0, 6).map((a, idx) => `
        <div class="agent-tree-node" data-agent-idx="${idx}">
          <span class="agent-tree-name"><i class="agent-dot" style="background:${a.color}"></i>${a.name}</span>
          <span class="agent-load">${a.load}%</span>
        </div>
      `).join('');

      // Build Sliders
      this.elSlidersWrap.innerHTML = this.sliders.map((s, idx) => `
        <div class="os-slider-row" data-slider-idx="${idx}">
          <div class="os-slider-head">
            <span>${s.name}</span>
            <b id="os-sval-${idx}">${Math.round(s.value * s.max)}${s.unit}</b>
          </div>
          <div class="os-slider-bar">
            <div class="os-slider-fill" id="os-sfill-${idx}" style="width:${s.value * 100}%"></div>
            <div class="os-slider-thumb" id="os-sthumb-${idx}" style="left:${s.value * 100}%"></div>
          </div>
        </div>
      `).join('');

      // Pre-populate terminals so both fill cleanly from frame 1
      for (let i = 0; i < 14; i++) {
        this.pushLog(this.elTermLeft, KERNEL_LOGS[i % KERNEL_LOGS.length]);
        this.pushLog(this.elTermRight, RUNTIME_LOGS[i % RUNTIME_LOGS.length]);
      }
    }

    renderTaskCards() {
      this.elTaskList.innerHTML = this.tasks.map((t, idx) => `
        <div class="os-task-card" data-task-idx="${idx}">
          <div class="os-task-top">
            <span class="os-task-title">${t.title}</span>
            <span class="os-task-stage ${t.stageIdx === 3 ? 'done' : ''}">${STAGES[t.stageIdx]}</span>
          </div>
          <div class="os-task-meta">
            <span>${t.id}</span>
            <span class="os-task-agent">@${t.agent}</span>
          </div>
          <div class="os-progress-track">
            <div class="os-progress-fill" style="width:${t.progress}%"></div>
          </div>
        </div>
      `).join('');

      // Update stage counts
      const counts = [0, 0, 0, this.publishedCount];
      this.tasks.forEach((t) => { if (t.stageIdx < 3) counts[t.stageIdx]++; });
      for (let i = 0; i < 4; i++) {
        const el = document.getElementById(`os-cnt-${i}`);
        if (el) el.textContent = counts[i];
      }
    }

    pushLog(container, entry) {
      const div = document.createElement('div');
      div.className = 'term-line';
      div.innerHTML = `<span class="term-tag ${entry[1]}">${entry[0]}</span>${entry[2]}`;
      container.appendChild(div);
      while (container.children.length > 14) {
        container.removeChild(container.firstChild);
      }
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
      this.topoSize = this.resizeCanvas(this.topoCanvas, this.topoCtx);
      this.radarSize = this.resizeCanvas(this.radarCanvas, this.radarCtx);
      this.metersSize = this.resizeCanvas(this.metersCanvas, this.metersCtx);
      this.ringsSize = this.resizeCanvas(this.ringsCanvas, this.ringsCtx);
      this.layoutTopology();
    }

    layoutTopology() {
      const { w, h } = this.topoSize;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rx = w * 0.36;
      const ry = h * 0.36;

      this.topoNodes = [
        { name: 'ORCHESTRATOR', role: '总控内核', color: '#F5C65C', x: cx, y: cy, core: true, glow: 1 }
      ];
      AGENT_NODES.forEach((a, i) => {
        const angle = (i / AGENT_NODES.length) * Math.PI * 2 - Math.PI * 0.5;
        this.topoNodes.push({
          ...a,
          x: cx + Math.cos(angle) * rx,
          y: cy + Math.sin(angle) * ry,
          core: false,
          glow: 0.25
        });
      });
    }

    setSliderValue(idx, val) {
      const s = this.sliders[idx];
      if (!s) return;
      s.value = Math.max(0.18, Math.min(0.98, val));
      const vEl = document.getElementById(`os-sval-${idx}`);
      const fEl = document.getElementById(`os-sfill-${idx}`);
      const tEl = document.getElementById(`os-sthumb-${idx}`);
      if (vEl) vEl.textContent = `${Math.round(s.value * s.max)}${s.unit}`;
      if (fEl) fEl.style.width = `${s.value * 100}%`;
      if (tEl) tEl.style.left = `${s.value * 100}%`;
    }

    getActionForCursor(cursor) {
      const r = Math.random();

      // 1. Click / trigger topology node pulse broadcast (32%)
      if (r < 0.32 && this.topoNodes.length > 0) {
        const rect = this.topoCanvas.getBoundingClientRect();
        if (rect.width > 50) {
          const idx = Math.floor(Math.random() * this.topoNodes.length);
          const node = this.topoNodes[idx];
          return {
            type: 'click',
            x: rect.left + node.x,
            y: rect.top + node.y,
            label: node.core ? '全局广播' : '触发节点',
            rippleScale: 1.3,
            workDuration: 0.5,
            onArrive: () => {
              node.glow = 1.3;
              this.topoWaves.push({ x: node.x, y: node.y, r: 12, maxR: 155, alpha: 0.8 });
              for (let k = 0; k < 4; k++) {
                const other = 1 + Math.floor(Math.random() * (this.topoNodes.length - 1));
                this.topoPackets.push({ from: idx, to: idx === 0 ? other : 0, t: 0, speed: 1.1 + Math.random() * 0.6, color: cursor.color });
              }
            }
          };
        }
      }

      // 2. Drag selection marquee inside left/right terminal (24%)
      if (r < 0.56) {
        const term = Math.random() < 0.5 ? this.elTermLeft : this.elTermRight;
        const rect = term.getBoundingClientRect();
        if (rect.width > 50) {
          const x1 = rect.left + 16 + Math.random() * (rect.width * 0.25);
          const y1 = rect.top + 18 + Math.random() * (rect.height * 0.45);
          const x2 = x1 + Math.min(rect.width * 0.55, 130 + Math.random() * 90);
          const y2 = y1 + 26 + Math.random() * 36;
          return {
            type: 'select',
            x: x1,
            y: y1,
            endX: x2,
            endY: y2,
            label: '圈选指令',
            dragDuration: 0.68,
            onArrive: () => {
              const lines = term.querySelectorAll('.term-line');
              lines.forEach((l) => l.classList.remove('selected'));
              const pick = Math.floor(Math.random() * Math.max(1, lines.length - 2));
              if (lines[pick]) lines[pick].classList.add('selected');
              if (lines[pick + 1]) lines[pick + 1].classList.add('selected');
            },
            onComplete: () => {
              const lines = term.querySelectorAll('.term-line');
              lines.forEach((l) => l.classList.remove('selected'));
            }
          };
        }
      }

      // 3. Drag right-side parameter slider (22%)
      if (r < 0.78) {
        const sIdx = Math.floor(Math.random() * this.sliders.length);
        const row = this.elSlidersWrap.querySelector(`[data-slider-idx="${sIdx}"]`);
        const bar = row && row.querySelector('.os-slider-bar');
        if (bar) {
          const bRect = bar.getBoundingClientRect();
          const curVal = this.sliders[sIdx].value;
          const targetVal = Math.max(0.28, Math.min(0.96, curVal + (Math.random() - 0.5) * 0.42));
          return {
            type: 'drag',
            x: bRect.left + bRect.width * curVal,
            y: bRect.top + bRect.height * 0.5,
            endX: bRect.left + bRect.width * targetVal,
            endY: bRect.top + bRect.height * 0.5,
            label: '调参节流',
            dragDuration: 0.62,
            onArrive: () => row.classList.add('active'),
            onProgress: (p) => {
              this.setSliderValue(sIdx, curVal + (targetVal - curVal) * p);
            },
            onComplete: () => row.classList.remove('active')
          };
        }
      }

      // 4. Drag task card onto Agent node to assign & advance stage (22%)
      const cards = this.elTaskList.querySelectorAll('.os-task-card');
      const agents = this.elAgentTree.querySelectorAll('.agent-tree-node');
      if (cards.length > 0 && agents.length > 0) {
        const tIdx = Math.floor(Math.random() * cards.length);
        const aIdx = Math.floor(Math.random() * agents.length);
        const cRect = cards[tIdx].getBoundingClientRect();
        const aRect = agents[aIdx].getBoundingClientRect();
        return {
          type: 'drag',
          x: cRect.left + cRect.width * 0.55,
          y: cRect.top + cRect.height * 0.5,
          endX: aRect.left + aRect.width * 0.5,
          endY: aRect.top + aRect.height * 0.5,
          label: '派单调度',
          dragDuration: 0.72,
          onArrive: () => {
            cards[tIdx].classList.add('highlight');
          },
          onComplete: () => {
            agents[aIdx].classList.add('active');
            setTimeout(() => agents[aIdx] && agents[aIdx].classList.remove('active'), 450);
            const task = this.tasks[tIdx];
            if (task) {
              task.agent = AGENT_NODES[aIdx].name;
              task.progress = Math.min(100, task.progress + 28);
              if (task.progress >= 100) {
                task.stageIdx++;
                if (task.stageIdx > 3) {
                  this.publishedCount++;
                  task.id = `TSK-${this.nextTaskNum++}`;
                  task.title = EXTRA_TASK_TITLES[this.nextTaskNum % EXTRA_TASK_TITLES.length];
                  task.stageIdx = 0;
                  task.progress = 15;
                } else if (task.stageIdx < 3) {
                  task.progress = 32;
                }
              }
              this.renderTaskCards();
            }
          }
        };
      }

      return null;
    }

    update(dt, now, speedMult) {
      const effDt = dt * speedMult;

      // Stream terminal logs
      this.logTimer += effDt;
      if (this.logTimer > 1.15) {
        this.logTimer = 0;
        this.pushLog(this.elTermLeft, KERNEL_LOGS[this.logIdxL++ % KERNEL_LOGS.length]);
        this.pushLog(this.elTermRight, RUNTIME_LOGS[this.logIdxR++ % RUNTIME_LOGS.length]);
        if (this.elPing) this.elPing.textContent = `${11 + Math.floor(Math.sin(now * 2) * 3 + 3)}ms`;
      }

      // Topology packets & waves
      if (this.topoPackets.length < 24 && this.topoNodes.length > 1 && Math.random() < effDt * 8) {
        const a = Math.floor(Math.random() * this.topoNodes.length);
        const b = a === 0 ? 1 + Math.floor(Math.random() * (this.topoNodes.length - 1)) : 0;
        this.topoPackets.push({ from: a, to: b, t: 0, speed: 0.75 + Math.random() * 0.65, color: '#F5C65C' });
      }
      for (let i = this.topoPackets.length - 1; i >= 0; i--) {
        this.topoPackets[i].t += effDt * this.topoPackets[i].speed;
        if (this.topoPackets[i].t >= 1) this.topoPackets.splice(i, 1);
      }
      for (let i = this.topoWaves.length - 1; i >= 0; i--) {
        const w = this.topoWaves[i];
        w.r += effDt * 140;
        if (w.r >= w.maxR) this.topoWaves.splice(i, 1);
      }
      for (let i = 0; i < this.topoNodes.length; i++) {
        const n = this.topoNodes[i];
        if (!n.core && n.glow > 0.25) n.glow = Math.max(0.25, n.glow - effDt * 0.9);
      }

      // Radar sweep
      this.radarAngle = (this.radarAngle + effDt * 1.45) % (Math.PI * 2);

      // 12-Ch compute meters
      let sum = 0;
      for (let i = 0; i < this.meters.length; i++) {
        const m = this.meters[i];
        m.target = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(now * 2.4 + m.phase)) + 0.14 * Math.sin(now * 6.2 + i);
        m.val += (m.target - m.val) * Math.min(1, effDt * 8);
        if (m.val > m.peak) m.peak = m.val;
        else m.peak = Math.max(m.val, m.peak - effDt * 0.22);
        sum += m.val;
      }
      if (this.elLoadPct && Math.floor(now * 5) !== this._lastPctTick) {
        this._lastPctTick = Math.floor(now * 5);
        this.elLoadPct.textContent = `${(55 + (sum / 12) * 38).toFixed(1)}%`;
      }
    }

    render(now) {
      this.renderTopology(now);
      this.renderRadar(now);
      this.renderMeters();
      this.renderRings(now);
    }

    renderTopology(now) {
      const ctx = this.topoCtx;
      const { w, h } = this.topoSize;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;

      // Subtle concentric golden mesh rings
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 198, 92, 0.09)';
      ctx.lineWidth = 1;
      [0.18, 0.36].forEach((f, idx) => {
        ctx.beginPath();
        ctx.setLineDash(idx === 0 ? [4, 6] : []);
        ctx.ellipse(cx, cy, w * f, h * f, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();

      // Edges from core + perimeter ring
      for (let i = 1; i < this.topoNodes.length; i++) {
        const n = this.topoNodes[i];
        const next = this.topoNodes[i === this.topoNodes.length - 1 ? 1 : i + 1];
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.2)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(216, 156, 60, 0.13)';
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(next.x, next.y);
        ctx.stroke();
      }

      // Waves
      for (let i = 0; i < this.topoWaves.length; i++) {
        const wv = this.topoWaves[i];
        const p = wv.r / wv.maxR;
        ctx.save();
        ctx.globalAlpha = (1 - p) * wv.alpha;
        ctx.strokeStyle = '#F5C65C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Packets
      for (let i = 0; i < this.topoPackets.length; i++) {
        const pk = this.topoPackets[i];
        const a = this.topoNodes[pk.from];
        const b = this.topoNodes[pk.to];
        if (!a || !b) continue;
        const x = a.x + (b.x - a.x) * pk.t;
        const y = a.y + (b.y - a.y) * pk.t;
        ctx.save();
        ctx.fillStyle = pk.color;
        ctx.shadowColor = pk.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Nodes
      for (let i = 0; i < this.topoNodes.length; i++) {
        const n = this.topoNodes[i];
        const rad = n.core ? 32 : 20;
        ctx.save();
        ctx.beginPath();
        ctx.arc(n.x, n.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = n.core ? '#1F180B' : '#12100C';
        ctx.shadowColor = n.core ? 'rgba(245,198,92,0.5)' : `rgba(245,198,92,${0.35 * n.glow})`;
        ctx.shadowBlur = n.core ? 24 : 14;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = n.core ? 2.4 : 1.5;
        ctx.strokeStyle = n.core ? '#F5C65C' : (n.glow > 0.5 ? '#F5C65C' : 'rgba(245,198,92,0.45)');
        ctx.stroke();

        // Colored mini dot
        if (!n.core) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = n.color;
          ctx.fill();
        } else {
          // Rotating core inner ring
          ctx.strokeStyle = 'rgba(245,198,92,0.6)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 20, now, now + Math.PI * 1.3);
          ctx.stroke();
        }

        ctx.font = `700 ${n.core ? 11 : 11.5}px -apple-system, "PingFang SC", sans-serif`;
        ctx.fillStyle = n.core ? '#F5C65C' : '#F2EAD9';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(n.core ? 'AI OS CORE' : n.name, n.x, n.y + rad + 6);
        ctx.restore();
      }
    }

    renderRadar(now) {
      const ctx = this.radarCtx;
      const { w, h } = this.radarSize;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.34;
      const cy = h * 0.52;
      const r = Math.min(w * 0.28, h * 0.42);

      // Rings & crosshair
      ctx.strokeStyle = 'rgba(245, 198, 92, 0.16)';
      ctx.lineWidth = 1;
      [0.33, 0.66, 1].forEach((f) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r * f, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
      ctx.stroke();

      // Sweep wedge
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.radarAngle);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      grad.addColorStop(0, 'rgba(245, 198, 92, 0.05)');
      grad.addColorStop(1, 'rgba(245, 198, 92, 0.32)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -0.55, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F5C65C';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.restore();

      // Blips
      this.radarBlips.forEach((b) => {
        const diff = ((this.radarAngle - b.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const alpha = diff < 1.2 ? 1 - diff / 1.2 : 0.2;
        const bx = cx + Math.cos(b.a) * r * b.r;
        const by = cy + Math.sin(b.a) * r * b.r;
        ctx.fillStyle = `rgba(245, 198, 92, ${alpha})`;
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Right-side live API metrics text inside radar panel
      const rx = w * 0.66;
      ctx.textAlign = 'left';
      const rows = [
        ['API 响应 P99', `${(18 + Math.sin(now) * 2.4).toFixed(1)} ms`],
        ['并行上下文', '1.28M tok'],
        ['缓存命中率', '96.4 %'],
        ['自动熔断', 'STANDBY']
      ];
      rows.forEach((row, idx) => {
        const y = h * 0.22 + idx * (h * 0.2);
        ctx.font = '600 11px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = '#9C917C';
        ctx.fillText(row[0], rx, y);
        ctx.font = '700 14px "SF Mono", monospace';
        ctx.fillStyle = idx === 3 ? '#3AD29F' : '#F5C65C';
        ctx.fillText(row[1], rx, y + 16);
      });
    }

    renderMeters() {
      const ctx = this.metersCtx;
      const { w, h } = this.metersSize;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const n = this.meters.length;
      const gap = 5;
      const barW = (w - gap * (n - 1)) / n;
      const segs = 10;
      const segGap = 2;
      const segH = (h - segGap * (segs - 1)) / segs;

      for (let i = 0; i < n; i++) {
        const m = this.meters[i];
        const x = i * (barW + gap);
        const lit = Math.round(m.val * segs);
        const peakSeg = Math.min(segs - 1, Math.floor(m.peak * segs));

        for (let s = 0; s < segs; s++) {
          const y = h - (s + 1) * segH - s * segGap;
          if (s < lit) {
            ctx.fillStyle = s >= segs - 2 ? '#FFF0B8' : s >= segs - 4 ? '#F5C65C' : '#C78C32';
          } else if (s === peakSeg) {
            ctx.fillStyle = 'rgba(245, 198, 92, 0.85)';
          } else {
            ctx.fillStyle = 'rgba(245, 198, 92, 0.09)';
          }
          ctx.fillRect(x, y, barW, segH);
        }
      }
    }

    renderRings(now) {
      const ctx = this.ringsCtx;
      const { w, h } = this.ringsSize;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const items = [
        { label: '吞吐闭环', pct: 0.88 + Math.sin(now * 0.7) * 0.03 },
        { label: '验收精度', pct: 0.96 + Math.cos(now * 0.5) * 0.015 },
        { label: '集群 SLA', pct: 0.99 }
      ];

      const r = Math.min(w / 8.2, h * 0.32);
      const cy = h * 0.44;

      items.forEach((it, idx) => {
        const cx = (w / 3) * (idx + 0.5);
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(245, 198, 92, 0.13)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = idx === 1 ? '#F5C65C' : '#D89C3C';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * it.pct);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 13px "SF Mono", monospace';
        ctx.fillStyle = '#F2EAD9';
        ctx.fillText(`${Math.round(it.pct * 100)}%`, cx, cy);

        ctx.font = '600 11px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = '#A59A84';
        ctx.fillText(it.label, cx, cy + r + 15);
      });
    }
  }

  window.Scene2CommandOS = Scene2CommandOS;
})();
