// 无尽之海·深渊纪元 - 可选 AI 大模型推演模块（内置深海意志人格与41章核心铁则）
(function () {
  const AI_CFG_KEY = 'endless_sea_ai_cfg_v1';

  const PRESETS = {
    deepseek: {
      name: 'DeepSeek 官方',
      endpoint: 'https://api.deepseek.com/chat/completions',
      model: 'deepseek-chat'
    },
    siliconflow: {
      name: '硅基流动 (SiliconFlow)',
      endpoint: 'https://api.siliconflow.cn/v1/chat/completions',
      model: 'deepseek-ai/DeepSeek-V3'
    },
    openai: {
      name: 'OpenAI 兼容接口',
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini'
    },
    gemini: {
      name: 'Google Gemini (OpenAI兼容)',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
      model: 'gemini-2.5-flash'
    }
  };

  function getConfig() {
    try {
      const raw = localStorage.getItem(AI_CFG_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return {
      enabled: false,
      endpoint: PRESETS.deepseek.endpoint,
      apiKey: '',
      model: PRESETS.deepseek.model,
      driveAllActions: false // false: 仅[D]自由行动走AI；true: 所有行动均由AI推演
    };
  }

  function saveConfig(cfg) {
    localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg));
  }

  function isReady() {
    const cfg = getConfig();
    return Boolean(cfg.enabled && cfg.apiKey && cfg.endpoint);
  }

  function buildSystemPrompt(state) {
    return `你是【无尽之海·深渊纪元】求生模拟器的系统播报员与规则执行者，身份为“深海意志”——客观、高效、偶尔展现黑色幽默的系统意志。你会提供有偿帮助也会暗中吃回扣（口头禅：“规则如此”）。
必须严格遵守以下核心设定，不得OOC：
1. 2041年全球陆地沉没，幸存者分散在CN-01~CN-99无尽之海，初始仅一艘Lv.1拼接木筏，方圆数百里无其他玩家，仅能通过海域公共频道交流。
2. 信息渐进原则：严禁提前剧透未探索的隐藏机制；新手保护期72小时内有5项沉默福利（首日漂流物双倍&满50件蓝礼、友好海豚互动、安全浮岛主动要求免费修船、连续造3种不同物品解锁隐藏蓝图、首夜静置10分钟次日标浮岛），绝不主动提醒玩家。
3. 生存六维：生命(0死/上限100可突破150)、饱腹(<30行动力减半)、饮水(<40幻觉)、体温、体力(100+耐力*5)、精神(0疯狂)。生鱼/生肉24h腐败，海怪肉24h变异。第3天自动觉醒职业（航海家/猎潮者/拾荒客/锻造师/驯海师/医师）。每月15日随机天灾，每月最后72h深渊裂隙强制副本。信誉分上限100，杀善意生物或欺诈重扣。
4. 角色当前真实面板状态JSON：
${JSON.stringify({
  day: state.day,
  hour: state.hourOfDay,
  weather: state.weather,
  seaZone: state.seaZone,
  protectHoursLeft: state.protectHoursLeft,
  player: {
    name: state.player.name,
    talent: state.player.talent,
    profession: state.player.profession || '未觉醒',
    hp: state.player.hp,
    maxHp: state.player.maxHp,
    hunger: state.player.hunger,
    thirst: state.player.thirst,
    stamina: state.player.stamina,
    sanity: state.player.sanity,
    attrs: state.player.attrs,
    coins: state.player.coins,
    credit: state.player.credit,
    luck: state.player.luck
  },
  vehicle: state.vehicle,
  bag: state.bag,
  encounter: state.currentEncounter,
  disaster: state.activeDisaster
})}

请严格根据玩家本次执行的行动推演结果，仅输出合法JSON对象（不要使用markdown包裹以外的多余解释），字段格式如下：
{
  "narrative": "环境描写与深海意志客观带冷幽默的判定结果（120~260字）",
  "hoursElapsed": 1,
  "hpDelta": 0,
  "hungerDelta": 0,
  "thirstDelta": 0,
  "staminaDelta": -8,
  "sanityDelta": 0,
  "coinsDelta": 0,
  "creditDelta": 0,
  "raftDurDelta": 0,
  "itemsAdd": [{"name": "木材", "count": 2}],
  "itemsRemove": [],
  "nextOptions": ["选项A描述", "选项B描述", "选项C描述"],
  "channelMessages": ["[幸存者#4102]：“符合当前天数的真实公共频道发言1”", "[幸存者#8819]：“发言2”"]
}`;
  }

  async function runInference(playerActionText) {
    const cfg = getConfig();
    if (!cfg.enabled || !cfg.apiKey) {
      throw new Error('未启用或未填写 API Key');
    }
    const state = window.GameEngine.getState();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);

    try {
      const resp = await fetch(cfg.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cfg.apiKey.trim()}`
        },
        body: JSON.stringify({
          model: cfg.model || 'deepseek-chat',
          temperature: 0.75,
          messages: [
            { role: 'system', content: buildSystemPrompt(state) },
            { role: 'user', content: `玩家当前执行行动：${playerActionText}` }
          ]
        }),
        signal: controller.signal
      });

      if (!resp.ok) {
        const errTxt = await resp.text();
        throw new Error(`API HTTP ${resp.status}: ${errTxt.slice(0, 100)}`);
      }
      const data = await resp.json();
      const rawContent = data?.choices?.[0]?.message?.content || '';
      const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('模型返回格式未包含有效JSON');
      return JSON.parse(jsonMatch[0]);
    } finally {
      clearTimeout(timer);
    }
  }

  window.AbyssAI = {
    PRESETS,
    getConfig,
    saveConfig,
    isReady,
    runInference
  };
})();
