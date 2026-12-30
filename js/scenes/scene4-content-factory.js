/* ==========================================================================
   Scene 4: One-Person Company Full-Stack Content Factory
   5-Stage Horizontal Pipeline Board (选题 → 写稿 → 封面/PPT → 剪辑 → 复盘)
   Dedicated Agent Squads · Live Typing · Approval Checkmarks · Growth Curve · KPI Flip
   ========================================================================== */
(function () {
  'use strict';

  const COLUMNS = [
    { num: '01', title: '选题策划', squad: 'Claude · Kimi', badge: '热点雷达' },
    { num: '02', title: '深度写稿', squad: 'GPT · DeepSeek', badge: '盲审 92+' },
    { num: '03', title: '封面 / PPT', squad: 'Gemini · V0', badge: '3 尺寸出图' },
    { num: '04', title: '智能剪辑', squad: 'Codex · Cursor', badge: '11 轨成片' },
    { num: '05', title: '数据复盘', squad: 'WorkBuddy · Qwen', badge: '回灌校准' }
  ];

  const TOPIC_POOL = [
    '一人公司如何用 28 个 AI 替代整支团队',
    '黑金工作台实录：全自动口播剪辑流水线',
    '普通人搭建个人第二大脑的 3 个跃迁点',
    'Claude + Codex 协同实战：一天跑完一周活',
    'AI 自媒体支付闭环：睡后交付架构拆解',
    '为什么 90% 的人用 AI 越用越累？真相拆解',
    '把口播变成 24 小时印钞机的 4 条黄金链路',
    '零员工年入百万：一人公司的 Agent 编排法',
    '爆款前 3 秒黄金钩子：AI 盲审系统实测',
    '从 0 到 1 打造你的私有 AI 自动化指挥中心',
    '多 Agent 协同写稿：拒绝 AI 味的终极秘籍',
    '高转化知识付费产品矩阵与自动对账实战',
    '一人公司内容工厂：1 条原稿裂变 8 端资产',
    '实拍大屏黑金背景：如何拉满专业信任感'
  ];

  class Scene4ContentFactory {
    constructor() {
      this.elBoard = document.getElementById('factory-board');
      this.elHours = document.getElementById('kpi-hours');
      this.elOutputs = document.getElementById('kpi-outputs');
      this.elLeverage = document.getElementById('kpi-leverage');
      this.elBoost = document.getElementById('kpi-boost');

      this.chartCanvas = document.getElementById('factory-chart-canvas');
      this.chartCtx = this.chartCanvas.getContext('2d');
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.nextCardId = 101;
      this.topicCursor = 0;
      this.hoursSaved = 148.5;
      this.outputsCount = 68;
      this.leverageMult = 18.6;
      this.boostPct = 940;

      // 5 columns, each holding 3 cards
      this.columns = COLUMNS.map((c, idx) => ({
        ...c,
        idx,
        cards: []
      }));

      // Growth curve data series (28 points)
      this.seriesA = [];
      this.seriesB = [];
      for (let i = 0; i < 28; i++) {
        this.seriesA.push(0.24 + (i / 28) * 0.56 + Math.sin(i * 0.55) * 0.06);
        this.seriesB.push(0.16 + (i / 28) * 0.44 + Math.cos(i * 0.48) * 0.05);
      }
      this.chartTimer = 0;

      this.seedInitialCards();
      this.buildBoardDOM();
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    createCard(colIdx) {
      const fullTitle = TOPIC_POOL[this.topicCursor++ % TOPIC_POOL.length];
      return {
        uid: `CF-${this.nextCardId++}`,
        colIdx,
        fullTitle,
        displayTitle: fullTitle,
        progress: 28 + Math.floor(Math.random() * 58),
        verified: false,
        active: false,
        bars: [0.4, 0.72, 0.55, 0.9, 0.65].map((v) => Math.max(0.25, Math.min(1, v + (Math.random() - 0.5) * 0.35)))
      };
    }

    seedInitialCards() {
      for (let c = 0; c < 5; c++) {
        for (let k = 0; k < 3; k++) {
          const card = this.createCard(c);
          if (k === 0 && c > 0) {
            card.progress = 85;
          }
          this.columns[c].cards.push(card);
        }
      }
    }

    buildBoardDOM() {
      this.elBoard.innerHTML = this.columns.map((col, idx) => `
        <div class="factory-col" data-col-idx="${idx}">
          <div class="factory-col-head">
            <div class="col-head-left">
              <span class="col-step-num">${col.num}</span>
              <span class="col-step-title">${col.title}</span>
            </div>
            <span class="col-squad-tag">${col.squad}</span>
          </div>
          <div class="factory-col-cards" id="factory-col-cards-${idx}"></div>
        </div>
      `).join('');

      for (let c = 0; c < 5; c++) {
        this.renderColumn(c);
      }
    }

    renderColumn(colIdx) {
      const container = document.getElementById(`factory-col-cards-${colIdx}`);
      if (!container) return;
      const col = this.columns[colIdx];
      container.innerHTML = col.cards.map((card) => `
        <div class="factory-card ${card.active ? 'active' : ''} ${card.verified ? 'verified' : ''}" data-card-uid="${card.uid}">
          <div class="fc-top">
            <span class="fc-id">${card.uid}</span>
            <span class="fc-status ${card.verified ? 'ok' : ''}">
              <i class="fc-status-dot"></i>${card.verified ? '已验收' : 'AI 作业中'}
            </span>
          </div>
          <div class="fc-title">${card.displayTitle}</div>
          <div class="fc-preview">
            <div class="fc-preview-bars">
              ${card.bars.map((b) => `<i style="height:${Math.round(b * 100)}%"></i>`).join('')}
            </div>
            <span class="fc-preview-badge">${col.badge}</span>
          </div>
          <div class="fc-footer">
            <div class="fc-progress"><div class="fc-progress-bar" style="width:${card.progress}%"></div></div>
            <div class="fc-check">✓</div>
          </div>
        </div>
      `).join('');
    }

    bumpKPIs() {
      this.hoursSaved += 1.5;
      this.outputsCount += 1;
      this.leverageMult = Math.min(28.0, this.leverageMult + 0.1);
      this.boostPct += 4;

      if (this.elHours) {
        this.elHours.innerHTML = `${this.hoursSaved.toFixed(1)}<small>h</small>`;
        this.pulseEl(this.elHours);
      }
      if (this.elOutputs) {
        this.elOutputs.innerHTML = `${String(this.outputsCount).padStart(3, '0')}<small>件</small>`;
        this.pulseEl(this.elOutputs);
      }
      if (this.elLeverage) {
        this.elLeverage.innerHTML = `${this.leverageMult.toFixed(1)}<small>×</small>`;
      }
      if (this.elBoost) {
        this.elBoost.innerHTML = `+${this.boostPct}<small>%</small>`;
      }
    }

    pulseEl(el) {
      el.classList.add('pulse');
      setTimeout(() => el.classList.remove('pulse'), 320);
    }

    advanceCard(colIdx, cardUid) {
      const col = this.columns[colIdx];
      const idx = col.cards.findIndex((c) => c.uid === cardUid);
      if (idx === -1) return;
      const [card] = col.cards.splice(idx, 1);

      // Keep column filled with 3 cards
      if (colIdx === 0) {
        col.cards.push(this.createCard(0));
      } else {
        col.cards.push(this.createCard(colIdx));
      }

      if (colIdx < 4) {
        const nextCol = this.columns[colIdx + 1];
        card.colIdx = colIdx + 1;
        card.progress = 26;
        card.verified = false;
        card.active = true;
        nextCol.cards.unshift(card);
        if (nextCol.cards.length > 3) nextCol.cards.pop();
        this.renderColumn(colIdx);
        this.renderColumn(colIdx + 1);
      } else {
        // Completed final stage! Celebrate in KPIs & chart
        this.bumpKPIs();
        this.seriesA.shift();
        this.seriesA.push(Math.min(0.95, 0.72 + Math.random() * 0.2));
        this.seriesB.shift();
        this.seriesB.push(Math.min(0.84, 0.56 + Math.random() * 0.2));
        this.renderColumn(colIdx);
      }
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.chartCanvas.getBoundingClientRect();
      const w = Math.max(200, rect.width);
      const h = Math.max(90, rect.height);
      this.chartCanvas.width = Math.round(w * this.dpr);
      this.chartCanvas.height = Math.round(h * this.dpr);
      this.chartCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.chartSize = { w, h };
    }

    getActionForCursor(cursor) {
      // Assign each cursor primarily to its dedicated squad column (cursor.id % 5)
      const colIdx = Math.random() < 0.78 ? (cursor.id % 5) : Math.floor(Math.random() * 5);
      const col = this.columns[colIdx];
      const container = document.getElementById(`factory-col-cards-${colIdx}`);
      if (!container || col.cards.length === 0) return null;

      const card = col.cards[Math.floor(Math.random() * col.cards.length)];
      const cardEl = container.querySelector(`[data-card-uid="${card.uid}"]`);
      if (!cardEl) return null;
      const rect = cardEl.getBoundingClientRect();
      if (rect.width < 40) return null;

      // Action A: Card is verified -> Drag it smoothly to the next column (or KPI panel if Stage 5)
      if (card.verified) {
        let destX, destY;
        if (colIdx < 4) {
          const nextEl = document.getElementById(`factory-col-cards-${colIdx + 1}`);
          const nRect = nextEl.getBoundingClientRect();
          destX = nRect.left + nRect.width * 0.5;
          destY = nRect.top + 68;
        } else {
          const kpiRect = this.elOutputs.getBoundingClientRect();
          destX = kpiRect.left + kpiRect.width * 0.5;
          destY = kpiRect.top + kpiRect.height * 0.5;
        }
        return {
          type: 'drag',
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.5,
          endX: destX,
          endY: destY,
          label: colIdx < 4 ? '推入下阶段' : '归档入库',
          dragDuration: 0.78,
          onArrive: () => {
            card.active = true;
            cardEl.classList.add('active');
          },
          onComplete: () => {
            this.advanceCard(colIdx, card.uid);
          }
        };
      }

      // Action B: Card progress >= 85 -> Click approval checkmark
      if (card.progress >= 85) {
        const checkEl = cardEl.querySelector('.fc-check');
        const cRect = checkEl ? checkEl.getBoundingClientRect() : rect;
        return {
          type: 'click',
          x: cRect.left + cRect.width * 0.5,
          y: cRect.top + cRect.height * 0.5,
          label: '验收通过',
          rippleScale: 1.25,
          workDuration: 0.4,
          onArrive: () => {
            card.progress = 100;
            card.verified = true;
            card.active = false;
            this.renderColumn(colIdx);
          }
        };
      }

      // Action C: Rewrite headline with live typewriter effect (35%)
      if (Math.random() < 0.35) {
        const newTitle = TOPIC_POOL[(this.topicCursor + cursor.id) % TOPIC_POOL.length];
        card.fullTitle = newTitle;
        return {
          type: 'type',
          x: rect.left + rect.width * 0.45,
          y: rect.top + rect.height * 0.38,
          label: '优化标题',
          workDuration: 0.9,
          onArrive: () => {
            card.active = true;
            cardEl.classList.add('active');
          },
          onProgress: (p) => {
            const chars = Math.max(4, Math.ceil(newTitle.length * p));
            card.displayTitle = newTitle.slice(0, chars) + (p < 0.96 ? '▍' : '');
            const tEl = cardEl.querySelector('.fc-title');
            if (tEl) tEl.textContent = card.displayTitle;
          },
          onComplete: () => {
            card.displayTitle = newTitle;
            card.progress = Math.min(100, card.progress + 26);
            card.active = false;
            this.renderColumn(colIdx);
          }
        };
      }

      // Action D: Work on card preview / boost progress
      return {
        type: 'click',
        x: rect.left + rect.width * (0.3 + Math.random() * 0.45),
        y: rect.top + rect.height * 0.62,
        label: colIdx === 2 ? '微调排版' : '推进进度',
        workDuration: 0.5,
        onArrive: () => {
          card.active = true;
          card.progress = Math.min(95, card.progress + 24 + Math.floor(Math.random() * 14));
          card.bars = card.bars.map(() => 0.3 + Math.random() * 0.68);
          this.renderColumn(colIdx);
        },
        onComplete: () => {
          card.active = false;
          this.renderColumn(colIdx);
        }
      };
    }

    update(dt, now, speedMult) {
      const effDt = dt * speedMult;
      this.chartTimer += effDt;
      if (this.chartTimer > 1.8) {
        this.chartTimer = 0;
        const lastA = this.seriesA[this.seriesA.length - 1];
        const nextA = Math.max(0.42, Math.min(0.92, lastA + (Math.random() - 0.44) * 0.09));
        this.seriesA.shift();
        this.seriesA.push(nextA);

        const lastB = this.seriesB[this.seriesB.length - 1];
        const nextB = Math.max(0.28, Math.min(0.78, lastB + (Math.random() - 0.45) * 0.08));
        this.seriesB.shift();
        this.seriesB.push(nextB);
      }
    }

    render(now) {
      const ctx = this.chartCtx;
      const { w, h } = this.chartSize || { w: 0, h: 0 };
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const padL = 18;
      const padR = 22;
      const padT = 16;
      const padB = 22;
      const gw = w - padL - padR;
      const gh = h - padT - padB;

      // Subtle horizontal gridlines
      ctx.strokeStyle = 'rgba(245, 198, 92, 0.09)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = padT + (gh / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
      }

      const drawSeries = (data, strokeColor, fillTop, fillBot) => {
        const pts = data.map((v, idx) => ({
          x: padL + (idx / (data.length - 1)) * gw,
          y: padT + (1 - v) * gh
        }));

        // Area gradient fill
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, padT + gh);
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.lineTo(pts[i].x, pts[i].y);
          else {
            const mx = (pts[i - 1].x + pts[i].x) * 0.5;
            ctx.quadraticCurveTo(pts[i - 1].x, pts[i - 1].y, mx, (pts[i - 1].y + pts[i].y) * 0.5);
          }
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.lineTo(last.x, padT + gh);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, padT, 0, padT + gh);
        grad.addColorStop(0, fillTop);
        grad.addColorStop(1, fillBot);
        ctx.fillStyle = grad;
        ctx.fill();

        // Smooth stroke
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
          else {
            const mx = (pts[i - 1].x + pts[i].x) * 0.5;
            ctx.quadraticCurveTo(pts[i - 1].x, pts[i - 1].y, mx, (pts[i - 1].y + pts[i].y) * 0.5);
          }
        }
        ctx.lineTo(last.x, last.y);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2.4;
        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Live pulsing end beacon
        const pulseR = 4 + Math.sin(now * 4) * 1.4;
        ctx.beginPath();
        ctx.arc(last.x, last.y, pulseR, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF2C2';
        ctx.fill();
        ctx.restore();
      };

      drawSeries(this.seriesB, '#D89C3C', 'rgba(216, 156, 60, 0.16)', 'rgba(216, 156, 60, 0.0)');
      drawSeries(this.seriesA, '#F5C65C', 'rgba(245, 198, 92, 0.28)', 'rgba(245, 198, 92, 0.0)');

      // X-axis subtle week labels
      ctx.font = '600 10px "SF Mono", monospace';
      ctx.fillStyle = '#7E7462';
      ctx.textAlign = 'center';
      ['W-04', 'W-03', 'W-02', 'W-01', 'NOW'].forEach((lbl, idx) => {
        ctx.fillText(lbl, padL + (idx / 4) * gw, h - 6);
      });
    }
  }

  window.Scene4ContentFactory = Scene4ContentFactory;
})();
