/* ==========================================================================
   Persistent State Store & Built-in Mindmap Templates
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'hyp_ai_studio_backdrop_v1';

  const MINDMAP_TEMPLATES = {
    monetization: {
      id: 'monetization',
      title: '一人公司 AI 变现与支付链路',
      root: {
        label: '一人公司 AI 变现中枢',
        badge: 'CORE · 自动化营收闭环',
        children: [
          {
            label: '01 公域获客雷达',
            badge: '日均曝光 12W+',
            children: [
              { label: '口播爆款矩阵', badge: '完播 58%' },
              { label: '热点语义捕捉', badge: '24h 监控' },
              { label: '多平台分发路由', badge: '6 端同步' }
            ]
          },
          {
            label: '02 私域沉淀引擎',
            badge: '加微率 14.8%',
            children: [
              { label: 'AI 顾问自动承接', badge: '秒级响应' },
              { label: '标签分层培育', badge: '高意向识别' },
              { label: '案例资产库推送', badge: '信任加速' }
            ]
          },
          {
            label: '03 支付与订单闭环',
            badge: '自动对账 99.9%',
            children: [
              { label: '微信 / 支付宝网关', badge: '实时回调' },
              { label: '会员权益自动开通', badge: 'Webhook' },
              { label: '电子发票与结算', badge: '财务合规' }
            ]
          },
          {
            label: '04 AI 交付与复购',
            badge: 'LTV +320%',
            children: [
              { label: '工作台技能包分发', badge: '一键部署' },
              { label: '陪跑进度追踪', badge: '自动提醒' },
              { label: '高客单升级漏斗', badge: '复购 42%' }
            ]
          }
        ]
      }
    },
    secondBrain: {
      id: 'secondBrain',
      title: '个人第二大脑知识图谱',
      root: {
        label: '何耀澎 · 第二大脑中枢',
        badge: 'KNOWLEDGE OS · 4.8K 节点',
        children: [
          {
            label: '01 信息捕获管道',
            badge: '每日 120+ 条',
            children: [
              { label: '外媒长文精译', badge: '自动入库' },
              { label: '播客语音转写', badge: '要点提炼' },
              { label: '项目复盘日志', badge: '结构化' }
            ]
          },
          {
            label: '02 语义向量索引',
            badge: '毫秒级检索',
            children: [
              { label: '跨主题双向链接', badge: '图谱关联' },
              { label: '模型方法论沉淀', badge: '可复用卡' },
              { label: '冲突观点校准', badge: 'AI 批判审校' }
            ]
          },
          {
            label: '03 商业认知模型',
            badge: '决策护城河',
            children: [
              { label: '流量算法拆解', badge: '持续迭代' },
              { label: '产品定价策略', badge: '阶梯矩阵' },
              { label: '杠杆系统设计', badge: 'AI 替代人力' }
            ]
          },
          {
            label: '04 知识复利输出',
            badge: '1 鱼 8 吃',
            children: [
              { label: '爆款口播脚本', badge: '观点锐利' },
              { label: '黑金公众号长文', badge: '一键排版' },
              { label: '体系化实战课', badge: '资产沉淀' }
            ]
          }
        ]
      }
    },
    mediaFactory: {
      id: 'mediaFactory',
      title: 'AI 自媒体全自动流水线',
      root: {
        label: '全自动内容工厂核心',
        badge: '28 AGENTS · 24H RUN',
        children: [
          {
            label: '01 爆款选题引擎',
            badge: '0-3秒测题',
            children: [
              { label: '行业信号扫描', badge: '全网抓取' },
              { label: '情绪钩子评分', badge: '预测完播' },
              { label: '差异化切角生成', badge: '拒绝同质' }
            ]
          },
          {
            label: '02 口播稿件工场',
            badge: '盲审 92 分+',
            children: [
              { label: '黄金开头重写', badge: '前3秒留人' },
              { label: '观众视角压测', badge: '剔除废话' },
              { label: '提词节奏标注', badge: '气口精准' }
            ]
          },
          {
            label: '03 视觉与剪辑流水线',
            badge: '11 轨全自动',
            children: [
              { label: '粗剪气口清洗', badge: '零口误' },
              { label: '动态图示包装', badge: '黑金美学' },
              { label: '三尺寸封面生成', badge: '高点击率' }
            ]
          },
          {
            label: '04 数据回灌闭环',
            badge: '越跑越准',
            children: [
              { label: '跳出率热力定位', badge: '逐秒复盘' },
              { label: '评论区痛点挖掘', badge: '反哺下期' },
              { label: '模型权重自校准', badge: '持续进化' }
            ]
          }
        ]
      }
    }
  };

  const DEFAULT_STATE = {
    activeScene: 1,
    autoCycle: true,
    cycleDurationSec: 35,
    cursorCount: 28,
    speedPreset: 'standard', // 'calm' | 'standard' | 'turbo'
    avatarDataUrl: null,
    activeMindmapKey: 'monetization',
    customMindmapData: null
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_STATE, ...parsed };
    } catch (_) {
      return { ...DEFAULT_STATE };
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota issues cleanly
    }
  }

  const state = loadState();
  const listeners = new Set();

  const Store = {
    MINDMAP_TEMPLATES,
    get() {
      return state;
    },
    getSpeedMultiplier() {
      if (state.speedPreset === 'calm') return 0.68;
      if (state.speedPreset === 'turbo') return 1.55;
      return 1.0;
    },
    getActiveMindmap() {
      if (state.customMindmapData) return state.customMindmapData;
      return MINDMAP_TEMPLATES[state.activeMindmapKey] || MINDMAP_TEMPLATES.monetization;
    },
    update(patch) {
      Object.assign(state, patch);
      saveState(state);
      listeners.forEach((fn) => fn(state, patch));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

  window.StudioStore = Store;
})();
