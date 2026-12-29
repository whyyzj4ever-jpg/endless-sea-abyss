// 无尽之海·深渊纪元 - 本地核心规则执行引擎（严格执行41章设定）
(function () {
  const SAVE_KEY = 'endless_sea_abyss_save_v1';

  function createInitialState() {
    return {
      version: 1,
      zone: 'CN-37',
      zoneAlivePct: 100.0,
      totalHours: 0, // 第1天 08:00 对应 0h 起点
      day: 1,
      hourOfDay: 8,
      weather: '多云',
      seaZone: '初始孤立海域',
      protectHoursLeft: 72,
      newbieSettled: false,
      monthCycleStarted: false,

      // 角色核心面板（严格对齐开场模板：林澜）
      player: {
        name: '林澜',
        gender: '女',
        talent: '海洋眷顾（钓鱼/捕捞产量+30%）',
        profession: null, // 第3天自动觉醒
        skill: null,
        skillLevel: '初级',
        skillExp: 0,
        titles: [],
        activeTitle: null,
        isAnomaly: false, // 突破种族上限后标记为“异常体”
        nativeId: false,
        disguise: null, // { name, hoursLeft }

        hp: 100,
        maxHp: 100, // 种族上限100，可突破至150
        hunger: 80,
        thirst: 90,
        temp: '正常', // 正常 / 偏凉 / 寒冷 / 失温
        stamina: 90,
        sanity: 80,

        attrs: {
          str: 2, // 力量
          agi: 3, // 敏捷
          end: 2, // 耐力 -> 体力上限 100 + 2*5 = 110
          int: 6  // 智力
        },
        attrCap: { str: 10, agi: 10, end: 10, int: 10 }, // 种族上限10，绝对上限15
        resists: { cold: 0, poison: 0, pollute: 0, mental: 0 },
        resistCap: 50, // 种族上限50%，绝对上限75%

        charm: 0, // ±100
        luck: 0,  // ±100 运势值
        soulStrength: Math.floor(Math.random() * 10) + 1, // 完全隐藏 1-10

        coins: 0,
        credit: 100, // 行为信用评分 0-100
        injuries: [],
        addiction: 0
      },

      // 载具与设施
      vehicle: {
        lv: 1,
        name: '拼接木筏',
        dur: 100,
        maxDur: 100,
        def: 100,
        maxDef: 100,
        energyMode: '人力划桨',
        facilities: [], // ['淡水收集器', ...]
        customName: null
      },

      // 背包: [{ name, count, freshLeft }]
      bag: [
        { name: '木矛', count: 1 },
        { name: '鱼叉', count: 1 },
        { name: '基础蓝图集', count: 1 },
        { name: '淡水收集器材料包', count: 1 },
        { name: '空白日记本', count: 1 }
      ],

      // 新手期五大沉默福利追踪（绝不主动提示）
      silentPerks: {
        flotsamCount: 0,
        flotsam50Claimed: false,
        dolphinBefriended: false,
        freeIslandRepairUsed: false,
        craftedTypes: [],
        hiddenBlueprintUnlocked: false,
        firstNightQuiet: false,
        firstNightIslandMarked: false
      },

      // 行为倾向统计（决定第3天职业觉醒 + 七大榜单积分）
      stats: {
        sailCount: 0,
        huntCount: 0,
        scavengeCount: 0,
        craftCount: 0,
        tameCount: 0,
        healCount: 0,
        monstersKilled: 0,
        boxesNoUpgradeStreak: 0, // 连续10个未越级，第11个越级概率翻倍
        lighthouseVisits: 0,
        workHours: 0
      },

      // 商人家族好感度（盐风与深渊竞争互相抵消）
      merchants: {
        '盐风商会': 20,
        '深渊商会': 15,
        '拾荒者联盟': 25
      },

      // 发现的坐标与当前停靠据点
      discoveredIslands: [],
      currentEncounter: null, // { type: 'island'|'merchant'|'rig'|'wreck'|'fateship'|'lighthouse'|'monster'|'dolphin'|'whale', data: ... }
      islandDockHours: 0,
      seaTargets: [{ id: 'flotsam', label: '📦 漂浮木箱' }, { id: 'fish', label: '🐟 浅海鱼影' }],

      // 天灾与月度深渊裂隙
      activeDisaster: null, // { name, hoursLeft, desc, bonusItem }
      predictedNextDisaster: null,
      activeRift: null, // { type, hoursLeft, score, title }

      // 频道与社交
      chatFreeLeft: 3,
      chatSpamStreak: 0,
      publicIdentityDays: 0,
      isPublicIdentity: false,
      channel: JSON.parse(JSON.stringify(window.GAME_DATA.INITIAL_CHANNEL)),
      rankAlert: '全部榜单暂无数据。新手保护期内所有排行榜显示“观测中”。\n72小时后进行新手期专属结算，结算完成后开启首个月度周期，每月1日零点统一重置并发放奖励',

      // 当前行动选项
      options: [
        { key: 'A', text: '划向视野内零散的漂浮物，收集可用物资', action: 'scavenge' },
        { key: 'B', text: '用鱼叉尝试捕捞附近海面的鱼类', action: 'spear_fish' },
        { key: 'C', text: '站在木筏上观察四周，确认海平面情况', action: 'observe' }
      ],

      // 剧情日志流
      logs: [
        {
          tag: '全域同步播报',
          time: '第1天 08:00',
          style: 'system-broadcast',
          text: window.GAME_DATA.OPENING_BROADCAST,
          deltas: []
        }
      ],

      isDead: false,
      deathReason: ''
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.player && parsed.vehicle) return parsed;
      }
    } catch (e) { /* ignore storage parse error */ }
    return createInitialState();
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore quota */ }
  }

  function resetGame() {
    state = createInitialState();
    saveState();
    return state;
  }

  function getMaxStamina() {
    return Math.round(100 + state.player.attrs.end * 5);
  }

  function roundAttr(v) {
    return Math.round(v * 100) / 100;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function getTimeLabel() {
    const hh = String(state.hourOfDay).padStart(2, '0') + ':00';
    return `第${state.day}天 ${hh}`;
  }

  function getDisasterCountdownDays() {
    const dayInMonth = ((state.day - 1) % 30) + 1;
    if (state.activeDisaster) return 0;
    if (dayInMonth < 15) return 15 - dayInMonth;
    if (dayInMonth === 15) return 0;
    return 30 - dayInMonth + 15;
  }

  function getEraLabel() {
    if (state.day <= 30) return '开荒期';
    if (state.day <= 90) return '繁荣期';
    if (state.day <= 180) return '饱和期';
    return '终末期';
  }

  // 背包操作
  function getItemCount(name) {
    return state.bag.filter(i => i.name === name).reduce((s, i) => s + i.count, 0);
  }

  function addItem(name, count = 1) {
    if (count <= 0) return;
    const meta = window.GAME_DATA.ITEMS[name] || { cat: 'mat', rarity: 'white', val: 5, desc: '未知深海物品' };
    if (meta.freshHours) {
      // 带保鲜期的食物按同剩余保鲜期合并（允许±2h合并避免刷格子）
      const exist = state.bag.find(i => i.name === name && Math.abs((i.freshLeft || 0) - meta.freshHours) <= 2);
      if (exist) {
        exist.count += count;
      } else {
        state.bag.push({ name, count, freshLeft: meta.freshHours });
      }
    } else {
      const exist = state.bag.find(i => i.name === name);
      if (exist) exist.count += count;
      else state.bag.push({ name, count });
    }
  }

  function removeItem(name, count = 1) {
    let need = count;
    // 优先消耗快过期的同类物品
    const indices = state.bag
      .map((item, idx) => ({ item, idx }))
      .filter(x => x.item.name === name)
      .sort((a, b) => (a.item.freshLeft || 9999) - (b.item.freshLeft || 9999));

    const total = indices.reduce((s, x) => s + x.item.count, 0);
    if (total < need) return false;

    for (const entry of indices) {
      if (need <= 0) break;
      const take = Math.min(entry.item.count, need);
      entry.item.count -= take;
      need -= take;
    }
    state.bag = state.bag.filter(i => i.count > 0);
    return true;
  }

  function addLog(tag, text, deltas = [], style = '') {
    state.logs.push({
      tag,
      time: getTimeLabel(),
      style,
      text,
      deltas
    });
    if (state.logs.length > 35) state.logs.shift();
  }

  function pushChannel(type, text, realName = false) {
    state.channel.push({ type, text, realName });
    if (state.channel.length > 30) state.channel.shift();
  }

  // 获取最佳近战/远程武器
  function getBestWeapon() {
    let best = { name: '徒手', dmg: 5, ranged: false };
    for (const slot of state.bag) {
      const meta = window.GAME_DATA.ITEMS[slot.name];
      if (meta && meta.dmg && meta.dmg > best.dmg) {
        best = { name: slot.name, dmg: meta.dmg, ranged: !!meta.ranged };
      }
    }
    return best;
  }

  // PVE 伤害计算公式（严格按第三章设定）
  function calcPveDamage() {
    const w = getBestWeapon();
    const p = state.player;
    let base = w.dmg * (1 + p.attrs.str * 0.05);
    if (p.profession === '猎潮者') base *= 1.2;
    const critRate = 0.05 + p.attrs.agi * 0.02 + (p.luck > 0 ? p.luck * 0.001 : 0);
    const isCrit = Math.random() < critRate;
    let total = isCrit ? base * 1.5 : base;
    // 弩炮台辅助射击
    if (state.vehicle.facilities.includes('弩炮台')) {
      total += 45 * (1 + p.attrs.int * 0.03) * 0.5;
    }
    return { dmg: Math.round(total), isCrit, weapon: w.name };
  }

  // 潜水时长公式: 30秒 + 敏捷*3秒 + 耐力*2秒
  function getDiveSeconds() {
    return Math.round(30 + state.player.attrs.agi * 3 + state.player.attrs.end * 2);
  }

  // 属性增加与种族上限突破判定
  function gainAttr(key, amount, canBreakCap = false) {
    const p = state.player;
    const cap = canBreakCap ? 15 : p.attrCap[key];
    const before = p.attrs[key];
    p.attrs[key] = roundAttr(Math.min(cap, p.attrs[key] + amount));
    if (canBreakCap && p.attrs[key] > 10) {
      p.attrCap[key] = Math.max(p.attrCap[key], Math.ceil(p.attrs[key]));
      triggerAnomalyCheck();
    }
    if (key === 'end') {
      p.stamina = Math.min(p.stamina, getMaxStamina());
    }
    return roundAttr(p.attrs[key] - before);
  }

  function triggerAnomalyCheck() {
    if (!state.player.isAnomaly) {
      state.player.isAnomaly = true;
      addLog(
        '深海意志 · 私密推送',
        '【系统标记：异常体】\n检测到你的生命层次突破人类种族上限。\n“你变得比普通人更强了。我很高兴。为了测试你有多强，我给你在深渊裂隙里安排了更难的初始挑战。不用谢。”',
        ['获得隐藏标记：异常体'],
        'private-whisper'
      );
    }
  }

  // 推进时间并执行生存结算、保鲜腐败、设施产出、关键时间线事件
  function advanceHours(hours, opts = {}) {
    if (state.isDead || hours <= 0) return [];
    const p = state.player;
    const v = state.vehicle;
    const passiveNotes = [];
    const doctorMult = p.profession === '医师' ? 0.8 : 1.0;

    for (let h = 0; h < hours; h++) {
      state.totalHours += 1;
      state.hourOfDay += 1;
      if (state.hourOfDay >= 24) {
        state.hourOfDay -= 24;
        state.day += 1;
        onNewDay();
      }

      // 区服幸存者自然衰减模拟
      const decay = state.day <= 3 ? 0.12 : (state.activeDisaster ? 0.35 : 0.06);
      state.zoneAlivePct = Math.max(8.5, Math.round((state.zoneAlivePct - decay) * 100) / 100);

      // 1. 饱腹与饮水自然消耗
      const wInfo = window.GAME_DATA.WEATHERS[state.weather] || window.GAME_DATA.WEATHERS['多云'];
      p.hunger = clamp(Math.round(p.hunger - 2.2 * doctorMult), 0, 100);
      p.thirst = clamp(Math.round(p.thirst - (wInfo.thirstDrain * 0.75) * doctorMult), 0, 100);

      // 精神波动
      if (!opts.resting) {
        let sanLoss = (wInfo.sanityDrain || 0.6) * (1 - p.resists.mental / 100);
        if (state.seaZone === '迷雾之角') sanLoss += 1.5;
        p.sanity = clamp(Math.round(p.sanity - sanLoss), 0, 100);
      }

      // 2. 体温与暴风雨/天灾环境判定
      const hasCabin = v.lv >= 4;
      const hasFire = v.facilities.includes('篝火台');
      if (state.activeDisaster && state.activeDisaster.name === '深渊寒潮' && !hasFire && !hasCabin) {
        if (Math.random() > p.resists.cold / 100) {
          p.temp = p.temp === '正常' ? '寒冷' : '失温';
        }
      } else if ((state.weather === '暴雨' || state.weather === '小雨') && !hasFire && !hasCabin) {
        if (state.weather === '暴雨' && Math.random() < 0.35 * (1 - p.resists.cold / 100)) {
          p.temp = p.temp === '正常' ? '偏凉' : '寒冷';
        }
      } else if (hasFire || state.weather === '晴天' || hasCabin) {
        p.temp = '正常';
      }

      if (p.temp === '寒冷') p.hp -= 3;
      if (p.temp === '失温') p.hp -= 15;

      // 酸雨风暴或暴雨掉耐久
      if (state.activeDisaster && state.activeDisaster.name === '酸雨风暴' && !hasCabin) {
        v.dur = Math.max(5, v.dur - 5);
      } else if (wInfo.raftDmg && !hasCabin && state.currentEncounter?.type !== 'island') {
        v.dur = Math.max(10, v.dur - 2);
      }

      // 脱离战斗防御值每小时恢复10%
      if (v.def < v.maxDef) {
        v.def = Math.min(v.maxDef, Math.round(v.def + v.maxDef * 0.1));
      }

      // 3. 设施被动产出
      const collectors = v.facilities.filter(f => f === '淡水收集器').length;
      if (collectors > 0) {
        const chance = 0.28 * collectors * wInfo.waterMult;
        if (Math.random() < chance) {
          addItem('纯净淡水', 1);
          passiveNotes.push('淡水收集器凝结了【纯净淡水】×1');
        }
      }
      const nets = v.facilities.filter(f => f === '渔网').length;
      if (nets > 0 && Math.random() < 0.25 * nets) {
        const yieldCnt = Math.random() < 0.3 ? 2 : 1;
        addItem('生海鱼', yieldCnt);
        passiveNotes.push(`渔网拦截到【生海鱼】×${yieldCnt}`);
      }

      // 4. 食物保鲜腐败与海怪肉24h变异
      for (let i = state.bag.length - 1; i >= 0; i--) {
        const slot = state.bag[i];
        if (typeof slot.freshLeft === 'number') {
          slot.freshLeft -= 1;
          if (slot.freshLeft <= 0) {
            const meta = window.GAME_DATA.ITEMS[slot.name];
            const cnt = slot.count;
            state.bag.splice(i, 1);
            if (meta && meta.mutate) {
              p.hp -= 8;
              p.sanity = Math.max(0, p.sanity - 10);
              passiveNotes.push(`⚠️ 背包中的【${slot.name}】超过24h未处理发生诡异变异，噬咬造成8点伤害！`);
            } else {
              passiveNotes.push(`⚠️ 【${slot.name}】×${cnt}已过期腐败，被迫丢弃入海`);
            }
          }
        }
      }

      // 5. 伪装卡倒计时
      if (p.disguise) {
        p.disguise.hoursLeft -= 1;
        if (p.disguise.hoursLeft <= 0) {
          passiveNotes.push(`伪装身份【${p.disguise.name}】时限已到并自动失效`);
          p.disguise = null;
        }
      }

      // 6. 浮岛停泊费计费（10币/h，超24h翻倍）
      if (state.currentEncounter && state.currentEncounter.type === 'island') {
        state.islandDockHours += 1;
        const mult = Math.pow(2, Math.floor((state.islandDockHours - 1) / 24));
        const fee = 10 * mult;
        if (p.coins >= fee) {
          p.coins -= fee;
        } else {
          state.currentEncounter = null;
          state.islandDockHours = 0;
          passiveNotes.push('海洋币不足支付安全浮岛停泊费，木筏已被力场弹离浮岛！');
        }
      }

      // 7. 伤病扣血与低饥渴惩罚
      if (p.injuries.includes('割伤感染') || p.injuries.includes('食物中毒') || p.injuries.includes('生物中毒')) {
        p.hp -= 3;
      }
      if (p.thirst < 40 && Math.random() < 0.25) {
        passiveNotes.push('💭 极度口渴令你视线恍惚，海面上浮现出不存在的绿洲幻觉……');
      }
      if (p.hunger <= 0) {
        p.hp = 0;
        checkDeath('饥饿致死：胃袋抽搐至最后一刻，你的躯体在木筏上彻底冰冷。');
        break;
      }
      if (p.thirst <= 0) {
        p.hp = 0;
        checkDeath('脱水致死：干裂的喉咙发不出半点声音，你在无边海水包围中渴死。');
        break;
      }
      if (p.sanity <= 0) {
        p.hp -= 20;
        passiveNotes.push('🧠 精神崩溃陷入疯狂！你在幻听中抓伤自己并试图跃入深渊（生命-20）！');
      }
      if (p.hp <= 0) {
        checkDeath('生命归零：深海吞没了你的呼吸，木筏成为无主漂流残骸。');
        break;
      }

      // 8. 新手保护期倒计时与第72小时专属结算
      if (state.protectHoursLeft > 0) {
        state.protectHoursLeft -= 1;
        if (state.protectHoursLeft === 0 && !state.newbieSettled) {
          settleNewbiePeriod();
        }
      }

      // 9. 天灾与裂隙持续时间
      if (state.activeDisaster) {
        state.activeDisaster.hoursLeft -= 1;
        if (state.activeDisaster.hoursLeft <= 0) {
          addLog('全域通告', `本月天灾【${state.activeDisaster.name}】已平息，幸存者得以喘息。`, [], 'system-broadcast');
          state.activeDisaster = null;
        }
      }
      if (state.activeRift) {
        state.activeRift.hoursLeft -= 1;
        if (state.activeRift.hoursLeft <= 0) {
          settleMonthlyRift();
        }
      }

      // 每6小时随机刷新天气与频道生态消息
      if (state.totalHours % 6 === 0) {
        rollWeather();
        rollAmbientChannel();
      }
    }

    refreshSeaTargets();
    refreshContextOptions();
    saveState();
    return passiveNotes;
  }

  function onNewDay() {
    const p = state.player;
    state.chatFreeLeft = 3;
    state.chatSpamStreak = 0;

    // 每日自然恢复2点信誉分
    if (p.credit > 0 && p.credit < 100) {
      p.credit = Math.min(100, p.credit + 2);
    }
    if (getItemCount('新手纪念徽章') > 0) {
      p.sanity = clamp(p.sanity + 2, 0, 100);
    }
    if (state.isPublicIdentity) {
      state.publicIdentityDays += 1;
      const bonus = 15;
      p.coins += bonus;
      if (state.publicIdentityDays === 30 && !p.titles.includes('【坦荡之人】')) {
        p.titles.push('【坦荡之人】');
        addLog('称号解锁', '你连续公开实名身份满30天，获得系统称号【坦荡之人】！', ['+称号【坦荡之人】'], 'private-whisper');
      }
    }

    // 第2天早晨：检查第一晚静置10分钟沉默福利
    if (state.day === 2 && state.silentPerks.firstNightQuiet && !state.silentPerks.firstNightIslandMarked) {
      state.silentPerks.firstNightIslandMarked = true;
      if (!state.discoveredIslands.includes('七号安全浮岛')) {
        state.discoveredIslands.push('七号安全浮岛');
      }
      addLog(
        '深海意志 · 隐秘回响',
        '昨夜你在黑暗海面上保持了罕见的静默，听见了远方浮岛信标的低频脉动。\n海图已自动标记最近坐标：【七号安全浮岛】（可在「海域/据点」随时前往）。',
        ['解锁坐标：七号安全浮岛'],
        'private-whisper'
      );
    }

    // 第3天：自动触发职业觉醒
    if (state.day === 3 && !p.profession) {
      awakenProfession();
    }

    // 新手结算完成次日零点：开启首个月度周期
    if (state.newbieSettled && !state.monthCycleStarted) {
      state.monthCycleStarted = true;
      state.rankAlert = '首个月度结算周期已正式开启！七大独立榜单实时更新，每月1日零点统一结算并发放称号与特权。';
    }

    // 每月1日零点（第31、61、91...天）：月度榜单结算
    const dayInMonth = ((state.day - 1) % 30) + 1;
    if (state.day > 30 && dayInMonth === 1) {
      settleMonthlyLeaderboards();
    }

    // 每月15日：触发随机天灾
    if (dayInMonth === 15 && !state.activeDisaster) {
      const list = window.GAME_DATA.DISASTERS;
      const chosen = state.predictedNextDisaster || list[Math.floor(Math.random() * list.length)];
      state.predictedNextDisaster = null;
      state.activeDisaster = { name: chosen.name, hoursLeft: chosen.hours, desc: chosen.desc, bonusItem: chosen.bonusItem };
      addLog(
        '全域天灾警报',
        `【天灾降临 · ${chosen.name}】\n持续时间：${chosen.hours}小时。\n${chosen.desc}`,
        [`天灾开启：${chosen.name}`],
        'danger-alert'
      );
      pushChannel('世界', `【天灾广播】${state.zone}区已进入月度天灾「${chosen.name}」，请所有幸存者自求多福。`);
    }

    // 每月第28天（最后72小时）：强制进入深渊裂隙月度副本
    if (dayInMonth === 28 && !state.activeRift) {
      const rifts = window.GAME_DATA.RIFTS;
      const chosen = rifts[Math.floor(Math.random() * rifts.length)];
      state.activeRift = { type: chosen.type, title: chosen.title, desc: chosen.desc, hoursLeft: 72, score: 0 };
      const anomalyNote = p.isAnomaly ? '\n⚠️ 【异常体惩罚生效】：你被深海意志投放至高危核心漩涡边缘，怪物强度+25%，但积分收益+30%！' : '';
      addLog(
        '月度强制副本 · 深渊裂隙',
        `空间在船底撕裂，所有幸存者被强制拉入月度副本【深渊裂隙 · ${chosen.type}】（持续72小时）！\n注意：副本内风力与人力划桨效率骤降，需依靠浓缩燃料/高阶动力突围，副本内死亡即真实死亡！${anomalyNote}`,
        [`进入副本：${chosen.type}`],
        'danger-alert'
      );
    }
  }

  function awakenProfession() {
    const s = state.stats;
    const candidates = [
      { name: '拾荒客', score: s.scavengeCount * 1.2 + 2 },
      { name: '猎潮者', score: s.huntCount * 1.8 + s.monstersKilled * 4 },
      { name: '锻造师', score: s.craftCount * 2.2 },
      { name: '航海家', score: s.sailCount * 2.0 },
      { name: '驯海师', score: s.tameCount * 5.0 + (state.silentPerks.dolphinBefriended ? 12 : 0) },
      { name: '医师', score: s.healCount * 2.5 + (state.player.hp >= 95 ? 3 : 0) }
    ].sort((a, b) => b.score - a.score);

    const picked = candidates[0].name;
    const meta = window.GAME_DATA.PROFESSIONS[picked];
    state.player.profession = picked;
    state.player.skill = meta.skill;
    state.player.skillLevel = '初级';

    addLog(
      '第3天 · 职业自动觉醒',
      `灵魂印记与你这两日的求生轨迹共鸣，你已觉醒基础职业：【${picked}】！\n· 职业被动：${meta.passive}\n· 核心技能：【${meta.skill}（初级）】——${meta.desc}`,
      [`职业觉醒：${picked}`, `解锁技能：${meta.skill}`],
      'private-whisper'
    );
    pushChannel('区域', `第3天到来，大批幸存者陆续完成职业觉醒，海域格局开始分化。`);
  }

  // 第72小时：新手期专属结算 + 未公示福利统一揭晓
  function settleNewbiePeriod() {
    state.newbieSettled = true;
    const myScore = calcTotalRankScore();
    let rank = 120;
    if (myScore >= 360) rank = 1;
    else if (myScore >= 270) rank = 2;
    else if (myScore >= 190) rank = 6;
    else if (myScore >= 110) rank = 38;

    const rewards = ['新手纪念徽章×1'];
    addItem('新手纪念徽章', 1);

    if (rank === 1) {
      state.player.titles.push('【新手领航者】');
      state.player.activeTitle = '【新手领航者】';
      addItem('密封补给箱', 5);
      addItem('基础强化石', 30);
      state.player.coins += 500;
      rewards.push('称号【新手领航者】', '密封补给箱×5', '基础强化石×30', '海洋币×500');
    } else if (rank <= 3) {
      state.player.titles.push('【新手先行者】');
      state.player.activeTitle = '【新手先行者】';
      addItem('密封补给箱', 3);
      addItem('基础强化石', 20);
      state.player.coins += 300;
      rewards.push('称号【新手先行者】', '密封补给箱×3', '基础强化石×20', '海洋币×300');
    } else if (rank <= 10) {
      state.player.titles.push('【新手探索者】');
      state.player.activeTitle = '【新手探索者】';
      addItem('密封补给箱', 1);
      addItem('基础强化石', 10);
      state.player.coins += 100;
      rewards.push('称号【新手探索者】', '密封补给箱×1', '基础强化石×10', '海洋币×100');
    } else if (rank <= 100) {
      addItem('木材', 10);
      addItem('绳索', 4);
      state.player.coins += 50;
      rewards.push('基础材料包×2', '海洋币×50');
    }

    const sp = state.silentPerks;
    const perkReport = [
      `1. 首日漂流物双倍 & 捡满50件赠礼：${sp.flotsam50Claimed ? '【已达成】' : `【错过（累计${sp.flotsamCount}/50）】`}`,
      `2. 友好海豚群互动赠礼与驯海倾向：${sp.dolphinBefriended ? '【已达成】' : '【错过】'}`,
      `3. 安全浮岛主动请求免费维修：${sp.freeIslandRepairUsed ? '【已达成】' : '【错过】'}`,
      `4. 连续制造不同物品解锁隐藏蓝图：${sp.hiddenBlueprintUnlocked ? '【已达成】' : '【错过】'}`,
      `5. 第一晚静置10分钟标记最近安全浮岛：${sp.firstNightIslandMarked ? '【已达成】' : '【错过】'}`
    ].join('\n');

    addLog(
      '新手保护期结束 · 专属结算',
      `72小时新手保护期已结束！你在 ${state.zone} 区新手综合评估排名：第 ${rank} 名。\n新手榜单数据已清零，次日零点开启首个月度周期。\n\n【沉默福利统一公示】\n${perkReport}\n\n“以上福利永不返场。如果你全部错过——欢迎来到真正的无尽之海。深海意志祝你好运。不，我不是真心的。”`,
      rewards,
      'system-broadcast'
    );
    state.rankAlert = `【排行变动】：新手期专属结算完成（你的排名：第 ${rank} 名）。次日零点正式开启七大独立榜单月度周期！`;
  }

  function settleMonthlyRift() {
    const rift = state.activeRift;
    if (!rift) return;
    const sc = rift.score;
    const rewards = [];
    let rankText = '通关玩家';
    if (sc >= 120) {
      rankText = `第1名 · ${rift.title}`;
      state.player.titles.push(rift.title);
      state.player.activeTitle = rift.title;
      addItem('深渊硬币', 80);
      addItem('利维坦胃石', 1);
      addItem('稀有属性药剂', 2);
      rewards.push(rift.title, '深渊硬币×80', '利维坦胃石(S级箱)×1', '稀有属性药剂×2');
      if (rift.type === '首领讨伐') {
        addItem('深渊之心', 1);
        addItem('利维坦幼体核心', 2);
        rewards.push('唯一道具【深渊之心】×1', '利维坦幼体核心×2');
      }
    } else if (sc >= 70) {
      rankText = '第2-3名 · 【深渊先行者】';
      addItem('深渊硬币', 50);
      addItem('深渊黑匣子', 1);
      addItem('基础属性药剂', 3);
      rewards.push('深渊硬币×50', '深渊黑匣子×1', '基础属性药剂×3');
    } else if (sc >= 25) {
      rankText = '通关玩家';
      addItem('深渊硬币', 10);
      addItem('木材', 8);
      rewards.push('深渊硬币×10', '普通材料包×1');
    } else {
      rankText = '未达标（险死还生）';
      state.player.hp = Math.max(10, state.player.hp - 35);
      rewards.push('未通关惩罚：扣除榜单积分并受空间反噬');
    }

    addLog(
      '深渊裂隙 · 副本结算',
      `月度强制副本【${rift.type}】72小时结束，你已返回原海域。\n副本评价：${rankText}（贡献分 ${sc}）。`,
      rewards,
      'system-broadcast'
    );
    state.activeRift = null;
  }

  function settleMonthlyLeaderboards() {
    const boards = getLeaderboards();
    const myBest = boards.reduce((best, b) => (b.myRank < best.myRank ? b : best), boards[0]);
    const rewards = [];
    if (myBest.myRank === 1) {
      state.player.coins += 3000;
      addItem('利维坦胃石', 1);
      addItem('深渊硬币', 30);
      rewards.push(`${myBest.name}榜首大奖`, '海洋币+3000', '深渊硬币×30', '利维坦胃石×1');
    } else if (myBest.myRank <= 3) {
      state.player.coins += 1200;
      addItem('深渊黑匣子', 1);
      rewards.push(`${myBest.name}前三奖励`, '海洋币+1200', '深渊黑匣子×1');
    } else {
      state.player.coins += 200;
      addItem('密封补给箱', 1);
      rewards.push('月度百强安慰奖：海洋币+200', '密封补给箱×1');
    }
    addLog(
      '月度排行榜结算',
      `新月零点钟声敲响！上月七大榜单已完成结算重置，你在【${myBest.name}】取得最高第 ${myBest.myRank} 名！`,
      rewards,
      'system-broadcast'
    );
  }

  function checkDeath(reason) {
    if (getItemCount('复活币') > 0) {
      removeItem('复活币', 1);
      state.player.hp = Math.round(state.player.maxHp * 0.6);
      state.player.hunger = Math.max(50, state.player.hunger);
      state.player.thirst = Math.max(50, state.player.thirst);
      state.player.temp = '正常';
      addLog('奇迹复苏', `致命危机降临瞬间，背包中的【复活币】化作金光重塑生机！你逃过了一次真实死亡。`, ['消耗复活币×1', '生命恢复至60%'], 'private-whisper');
      return false;
    }
    // 灵魂强度极低概率触发幽灵状态（隐藏属性联动）
    if (Math.random() < state.player.soulStrength * 0.015) {
      state.player.hp = 35;
      state.player.hunger = 40;
      state.player.thirst = 40;
      state.player.titles.push('【半幽灵幸存者】');
      addLog('灵魂异变 · 幽灵状态', `你的肉身濒临消亡，但强大的隐藏灵魂强度令你在死亡边缘强行锚定木筏，以诡异的半幽灵态重返人间！`, ['触发极低概率幽灵复活'], 'private-whisper');
      return false;
    }
    state.isDead = true;
    state.deathReason = reason;
    addLog('生命终结 · 灵魂消散', `${reason}\n\n你的载具已化作无主漂流残骸（保留72小时），海洋币归零。\n“又少了一个。海面很安静，像你从未来过一样。——深海意志”`, ['结局：葬身无尽之海'], 'danger-alert');
    return true;
  }

  function rollWeather() {
    const keys = Object.keys(window.GAME_DATA.WEATHERS);
    const next = keys[Math.floor(Math.random() * keys.length)];
    state.weather = next;
  }

  function rollAmbientChannel() {
    const pool = state.activeDisaster
      ? window.GAME_DATA.CHANNEL_POOL.disaster
      : (state.day <= 2 ? window.GAME_DATA.CHANNEL_POOL.early : window.GAME_DATA.CHANNEL_POOL.mid);
    const line = pool[Math.floor(Math.random() * pool.length)];
    const anonId = Math.floor(1000 + Math.random() * 8999);
    pushChannel('频道', `[幸存者#${anonId}]：${line}`);
  }

  function refreshSeaTargets() {
    const targets = [];
    if (Math.random() < 0.78) targets.push({ id: 'flotsam', label: '📦 漂浮物资' });
    if (Math.random() < 0.75) targets.push({ id: 'fish', label: '🐟 游鱼群' });
    if (state.protectHoursLeft > 0 && !state.silentPerks.dolphinBefriended && Math.random() < 0.25) {
      targets.push({ id: 'dolphin', label: '🐬 友善海豚' });
    }
    state.seaTargets = targets.slice(0, 2);
  }

  // 根据当前遭遇动态生成 A/B/C 参考选项（永久保留 D 自由行动）
  function refreshContextOptions() {
    if (state.isDead) {
      state.options = [];
      return;
    }
    if (state.activeRift) {
      state.options = [
        { key: 'A', text: `消耗燃料全速冲刺推进【${state.activeRift.type}】进度`, action: 'rift_push' },
        { key: 'B', text: '猎杀裂隙周边游荡海怪夺取积分与晶核', action: 'rift_hunt' },
        { key: 'C', text: '冒险潜入隐藏【深层裂隙】（高危高回报，时间流速6:1）', action: 'rift_deep' }
      ];
      return;
    }
    const enc = state.currentEncounter;
    if (enc) {
      if (enc.type === 'monster') {
        state.options = [
          { key: 'A', text: `迎战【${enc.data.name}】（使用${getBestWeapon().name}攻击）`, action: 'fight_monster' },
          { key: 'B', text: '全速划桨/扬帆脱离接触逃离险境', action: 'flee_encounter' },
          { key: 'C', text: state.player.profession === '驯海师' ? '施展【安抚】技能平息海怪敌意' : '投掷1块生鱼诱饵引开海怪', action: 'appease_monster' }
        ];
        return;
      }
      if (enc.type === 'dolphin') {
        state.options = [
          { key: 'A', text: '放下武器，温和抚摸海豚并喂食1条海鱼或互动', action: 'befriend_dolphin' },
          { key: 'B', text: '举起鱼叉试图猎杀海豚获取肉块', action: 'attack_dolphin' },
          { key: 'C', text: '静静注视海豚群远去，继续打捞漂浮物', action: 'scavenge' }
        ];
        return;
      }
      if (enc.type === 'island') {
        state.options = [
          { key: 'A', text: '前往浮岛公告板与交易大厅巡览（查看天灾预警/补给）', action: 'island_walk' },
          { key: 'B', text: '在安全浮岛休息区安心休整3小时（大幅恢复体力与精神）', action: 'island_rest' },
          { key: 'C', text: '解开缆绳驶离安全浮岛，停止计收停泊费', action: 'leave_station' }
        ];
        return;
      }
      if (enc.type === 'wreck' || enc.type === 'rig') {
        const title = enc.type === 'wreck' ? '沉船补给点' : '废弃钻井平台';
        state.options = [
          { key: 'A', text: `深入探索【${title}】搜寻燃料、零件与黑匣子`, action: 'explore_site' },
          { key: 'B', text: '仅在外围打捞零散漂浮物资（低风险）', action: 'scavenge' },
          { key: 'C', text: `驶离${title}返回开阔海域`, action: 'leave_station' }
        ];
        return;
      }
    }

    state.options = [
      { key: 'A', text: '划向视野内零散的漂浮物，收集可用物资', action: 'scavenge' },
      { key: 'B', text: getItemCount('钓鱼竿') > 0 ? '使用钓鱼竿与鱼叉捕捞附近海面鱼类' : '用鱼叉尝试捕捞附近海面的鱼类', action: 'spear_fish' },
      { key: 'C', text: '扬帆/划桨向前方未知海域探索航行', action: 'sail_explore' }
    ];
  }

  function consumeStamina(baseCost) {
    const hungryMult = state.player.hunger < 30 ? 2.0 : 1.0; // 饱腹<30行动力减半（消耗翻倍）
    const cost = Math.ceil(baseCost * hungryMult);
    if (state.player.stamina < cost) return { ok: false, cost };
    state.player.stamina -= cost;
    return { ok: true, cost };
  }

  // 执行核心行动
  function performAction(actionKey, customArg = '') {
    if (state.isDead) return { ok: false, msg: '你已死亡，请在设置中重开新局。' };
    const p = state.player;
    const deltas = [];
    let hoursCost = 1;
    let narrative = '';
    let logTag = '行动结算';
    let logStyle = '';

    // A. 打捞漂浮物
    if (actionKey === 'scavenge') {
      const st = consumeStamina(10);
      if (!st.ok) return restWarning(st.cost);
      state.stats.scavengeCount += 1;
      hoursCost = 2;

      const isDay1Double = state.totalHours < 24; // 新手沉默福利1：首日漂流物双倍
      const zoneMult = (window.GAME_DATA.SEA_ZONES[state.seaZone]?.flotsam || 1.0);
      const profMult = p.profession === '拾荒客' ? 1.25 : 1.0;
      const luckBonus = p.luck * 0.004;
      let countMult = (isDay1Double ? 2 : 1) * zoneMult * profMult;

      const wood = Math.max(1, Math.round((1 + Math.floor(Math.random() * 3)) * countMult));
      const plastic = Math.max(1, Math.round((1 + Math.floor(Math.random() * 2)) * countMult));
      const fiber = Math.max(1, Math.round((1 + Math.floor(Math.random() * 2)) * countMult));
      addItem('木材', wood);
      addItem('塑料碎片', plastic);
      addItem('棕榈纤维', fiber);
      deltas.push(`体力-${st.cost}`, `木材+${wood}`, `塑料碎片+${plastic}`, `棕榈纤维+${fiber}`);

      let gainedTotal = wood + plastic + fiber;
      if (Math.random() < 0.45 + luckBonus) {
        const metal = isDay1Double ? 2 : 1;
        addItem('废弃金属零件', metal);
        deltas.push(`废弃金属零件+${metal}`);
        gainedTotal += metal;
      }
      if (Math.random() < 0.32 + luckBonus) {
        addItem('漂流木桶', 1);
        deltas.push('漂流木桶×1');
        gainedTotal += 1;
      } else if (Math.random() < 0.16 + luckBonus) {
        addItem('漂流罐头', 1);
        deltas.push('漂流罐头×1');
        gainedTotal += 1;
      }
      if (state.activeDisaster && Math.random() < 0.42) {
        const bItem = state.activeDisaster.bonusItem;
        addItem(bItem, 1);
        deltas.push(`天灾奇遇：${bItem}+1`);
      }

      // 统计新手保护期漂流物50件沉默福利
      if (state.protectHoursLeft > 0) {
        state.silentPerks.flotsamCount += gainedTotal;
        if (state.silentPerks.flotsamCount >= 50 && !state.silentPerks.flotsam50Claimed) {
          state.silentPerks.flotsam50Claimed = true;
          addItem('密封补给箱', 1);
          p.coins += 100;
          addLog(
            '深海意志 · 沉默赠礼',
            '你在新手保护期内勤恳打捞满50件漂流物。一只泛着蓝光的【密封补给箱】与100海洋币悄无声息地出现在木筏角落。系统没有广播，但记住了你的勤快。',
            ['密封补给箱+1', '海洋币+100'],
            'private-whisper'
          );
        }
      }

      narrative = `你握紧木矛探身勾住海面漂流残骸，在潮湿海风中将散落的木板、塑料与纤维逐一拖上${state.vehicle.name}。`;
      if (state.protectHoursLeft > 0 && !state.silentPerks.dolphinBefriended && Math.random() < 0.28) {
        state.currentEncounter = { type: 'dolphin', data: { name: '友好海豚群' } };
        narrative += '\n\n忽然，三只银灰色海豚跃出波浪，在你的木筏旁欢快盘旋，清澈眼眸好奇地望着你。';
      }
    }

    // B. 叉鱼 / 垂钓捕捞
    else if (actionKey === 'spear_fish') {
      const hasRod = getItemCount('钓鱼竿') > 0;
      const st = consumeStamina(hasRod ? 7 : 11);
      if (!st.ok) return restWarning(st.cost);
      hoursCost = 2;

      const zoneFish = window.GAME_DATA.SEA_ZONES[state.seaZone]?.fish || 1.0;
      // 林澜天赋：海洋眷顾（钓鱼/捕捞产量+30%）
      const talentMult = 1.3;
      const weaponBonus = getItemCount('精铁鱼叉') > 0 ? 1.35 : 1.0;
      const baseCatch = (1 + Math.random() * 2) * zoneFish * talentMult * weaponBonus;
      const fishCount = Math.max(1, Math.round(baseCatch));

      addItem('生海鱼', fishCount);
      deltas.push(`体力-${st.cost}`, `生海鱼+${fishCount}（天赋海洋眷顾+30%）`);

      if (hasRod) {
        p.sanity = clamp(p.sanity + 4, 0, 100);
        deltas.push('垂钓宁心：精神+4');
      }
      if (Math.random() < 0.22) {
        addItem('海藻', 2);
        deltas.push('海藻+2');
      }
      if (Math.random() < 0.12 + p.luck * 0.003) {
        addItem('密封补给箱', 1);
        deltas.push('意外钩起：密封补给箱+1');
      }

      narrative = `你屏息凝视波纹下的银色鱼影，看准时机果断出手！受天赋【海洋眷顾】加持，你顺利捕获了 ${fishCount} 条肥美的海鱼。`;
    }

    // C1. 站在木筏观察四周
    else if (actionKey === 'observe') {
      const st = consumeStamina(4);
      if (!st.ok) return restWarning(st.cost);
      hoursCost = 1;
      deltas.push(`体力-${st.cost}`);

      const isFirstNight = state.day === 1 && (state.hourOfDay >= 18 || state.hourOfDay < 6);
      if (isFirstNight) {
        state.silentPerks.firstNightQuiet = true;
      }

      narrative = `你站在摇晃的${state.vehicle.name}中央极目远眺。灰蓝色的海平线360度闭合，方圆数百里内看不到第二艘木筏。脚下淡蓝色领地力场微光流转，不远处仍有零星漂浮物随洋流起伏。`;
      if (Math.random() < 0.35 && !state.silentPerks.dolphinBefriended && state.protectHoursLeft > 0) {
        state.currentEncounter = { type: 'dolphin', data: { name: '友好海豚群' } };
        narrative += '\n海面泛起一串洁白浪花——几只友好的海豚正朝你的木筏游来！';
      }
    }

    // C2. 扬帆/划桨探索航行
    else if (actionKey === 'sail_explore') {
      const hasSail = state.vehicle.facilities.includes('简易船帆');
      const baseStam = hasSail ? 7 : 13;
      const navCost = p.profession === '航海家' ? Math.max(4, baseStam - 3) : baseStam;
      const st = consumeStamina(navCost);
      if (!st.ok) return restWarning(st.cost);
      state.stats.sailCount += 1;
      hoursCost = 2;
      deltas.push(`体力-${st.cost}`);

      if (state.seaZone === '暗礁带' && Math.random() < 0.35) {
        state.vehicle.dur = Math.max(10, state.vehicle.dur - 12);
        deltas.push('暗礁刮擦：载具耐久-12');
      }

      // 随机航行遭遇池
      const roll = Math.random();
      if (roll < 0.22) {
        // 流浪商人船
        const families = ['盐风商会', '拾荒者联盟', '深渊商会'];
        const fam = families[Math.floor(Math.random() * families.length)];
        state.currentEncounter = { type: 'merchant', data: { family: fam } };
        narrative = `海雾前方响起悠扬铜铃声，一艘挂着【${fam}】旗帜的改装流浪商船破浪驶来，向你投下交易信标（停留数小时，可在「海域/据点」交易）。`;
        deltas.push(`偶遇：${fam}商船`);
      } else if (roll < 0.40) {
        // 海怪遭遇
        const zoneRisk = window.GAME_DATA.SEA_ZONES[state.seaZone]?.risk || 1;
        const pool = window.GAME_DATA.MONSTERS.filter(m => m.minRisk <= (state.protectHoursLeft > 0 ? 1 : zoneRisk + 1));
        const mob = JSON.parse(JSON.stringify(pool[Math.floor(Math.random() * pool.length)]));
        state.currentEncounter = { type: 'monster', data: mob };
        narrative = `水面骤然掀起腥臭暗涌！【${mob.tier}海怪 · ${mob.name}】（生命 ${mob.hp}）撞向你的木筏力场！`;
        logStyle = 'danger-alert';
      } else if (roll < 0.56) {
        // 沉船或废弃钻井平台
        const isWreck = Math.random() < 0.55;
        state.currentEncounter = {
          type: isWreck ? 'wreck' : 'rig',
          data: { name: isWreck ? '半沉远洋货轮' : '锈蚀钻井平台', left: 2 }
        };
        narrative = isWreck
          ? `洋流前方浮现一截倾斜的【半沉远洋货轮】船首，水下舱室隐约可见物资箱与黑影（当前你的最大潜水时长：${getDiveSeconds()}秒）。`
          : `海平面尽头矗立着一座高耸的【废弃钻井平台】，钢架上盘旋着变异海鸟，底层似乎残留着燃料桶与金属零件。`;
        deltas.push(`发现补给点：${state.currentEncounter.data.name}`);
      } else if (roll < 0.70) {
        // 发现安全浮岛
        if (!state.discoveredIslands.includes('七号安全浮岛')) {
          state.discoveredIslands.push('七号安全浮岛');
        }
        narrative = `远方天际亮起一道直刺云霄的蔚蓝光柱——你发现了系统运营的【七号安全浮岛】坐标！随时可在「海域/据点」驶入停靠（停泊费10海洋币/小时）。`;
        deltas.push('发现坐标：七号安全浮岛');
      } else if (roll < 0.76) {
        // 稀有奇遇：命运之船 或 深渊灯塔 或 远古巨鲸
        const sub = Math.random();
        if (sub < 0.38) {
          state.currentEncounter = { type: 'fateship', data: { name: '命运之船' } };
          narrative = `海面风浪在一瞬间彻底静止。一艘镶嵌着黄金轮盘的漆黑巨轮无声浮现——独立于系统之外的【命运之船】向你降下舷梯。“运气面前，人人平等。”（可在「海域/据点」登船对赌）`;
          logStyle = 'private-whisper';
        } else if (sub < 0.72) {
          state.currentEncounter = { type: 'lighthouse', data: { name: '深渊灯塔' } };
          narrative = `苍茫雾气中矗立着一座比深海意志更古老的灰白石塔——【深渊灯塔】。塔门虚掩，每次仅容一人进入换取24小时绝对安全，但必须支付代价（可在「海域/据点」抉择）。`;
          logStyle = 'private-whisper';
        } else {
          // 彩蛋：远古巨鲸
          addItem('世界树之种', 1);
          p.sanity = 100;
          if (!p.titles.includes('【鲸歌聆听者】')) p.titles.push('【鲸歌聆听者】');
          narrative = `【极低概率彩蛋奇遇 · 远古巨鲸】\n一头堪比岛屿的苍蓝巨鲸自深渊缓缓浮起，背鳍上缠绕着锈蚀铁锚。你上前帮它斩断铁索，巨鲸发出穿透灵魂的空灵鲸歌——你的精神瞬间回满，且它吐出了一枚璀璨的【世界树之种】！`;
          deltas.push('精神回满', '获得彩蛋宝盒：世界树之种×1', '解锁声呐感知【鲸歌】');
          logStyle = 'private-whisper';
        }
      } else {
        // 丰厚海上漂流物资带
        addItem('木材', 4);
        addItem('绳索', 2);
        addItem('密封补给箱', 1);
        addItem('椰子', 2);
        narrative = `你顺着洋流驶入一片富集漂流带，打捞起完整的【密封补给箱】、两颗新鲜椰子以及成捆的木材与绳索！`;
        deltas.push('木材+4', '绳索+2', '椰子+2', '密封补给箱+1');
      }
    }

    // 海豚互动（新手保护期沉默福利2）
    else if (actionKey === 'befriend_dolphin') {
      hoursCost = 1;
      state.stats.tameCount += 2;
      state.silentPerks.dolphinBefriended = true;
      if (getItemCount('生海鱼') > 0) {
        removeItem('生海鱼', 1);
        deltas.push('投喂生海鱼×1');
      }
      addItem('密封补给箱', 1);
      addItem('幸运的残片', 1);
      p.sanity = clamp(p.sanity + 12, 0, 100);
      state.currentEncounter = null;
      narrative = `你蹲在木筏边缘轻抚海豚光滑的额头。海豚发出愉悦鸣叫，潜入水下为你顶上来一只【密封补给箱】与一枚晶莹的【幸运的残片】！（第3天觉醒【驯海师】概率大幅提升）`;
      deltas.push('精神+12', '密封补给箱+1', '幸运的残片+1');
      logStyle = 'private-whisper';
    }
    else if (actionKey === 'attack_dolphin') {
      hoursCost = 1;
      // 第41章极重/较重违规：攻击友善神秘海洋生物扣信誉分
      p.credit = Math.max(0, p.credit - 30);
      p.luck = clamp(p.luck - 15, -100, 100);
      addItem('生海鱼', 2);
      state.currentEncounter = null;
      narrative = `你突然挥叉刺向毫无防备的海豚，鲜血染红海面。海豚群悲鸣潜逃。\n深海意志冷漠注视着你：“连主动送礼的友善生灵都杀，你的信誉分很诚实地反映了你的人品。”`;
      deltas.push('信誉分-30', '运势-15', '生海鱼+2');
      logStyle = 'danger-alert';
    }

    // 海怪战斗、逃跑与安抚
    else if (actionKey === 'fight_monster') {
      const enc = state.currentEncounter;
      if (!enc || enc.type !== 'monster') return { ok: false, msg: '当前没有海怪目标。' };
      const st = consumeStamina(10);
      if (!st.ok) return restWarning(st.cost);
      hoursCost = 1;
      state.stats.huntCount += 1;

      const mob = enc.data;
      const hit = calcPveDamage();
      mob.hp -= hit.dmg;
      deltas.push(`体力-${st.cost}`, `造成伤害 ${hit.dmg}${hit.isCrit ? '(暴击!)' : ''}`);

      if (mob.hp <= 0) {
        state.stats.monstersKilled += 1;
        p.coins += mob.coins;
        deltas.push(`击杀${mob.name}`, `海洋币+${mob.coins}`);
        for (const d of mob.drops) {
          if (!d.chance || Math.random() < d.chance) {
            addItem(d.item, d.n);
            deltas.push(`${d.item}+${d.n}`);
          }
        }
        if (state.activeDisaster?.name === '血色洋流') {
          addItem('血色核心', 1);
          deltas.push('血色核心+1');
        }
        narrative = `你手持【${hit.weapon}】果断突刺${hit.isCrit ? '命中要害暴击' : ''}，彻底终结了【${mob.name}】！迅速解剖战利品后将海怪残躯推入深海。`;
        state.currentEncounter = null;
      } else {
        // 海怪反击先削载具防御/耐久与玩家生命
        const dodgeChance = clamp(p.attrs.agi * 0.05, 0, 0.6);
        if (Math.random() < dodgeChance) {
          narrative = `你以【${hit.weapon}】重创【${mob.name}】（剩余生命 ${mob.hp}），并敏捷侧身闪过了它的扑咬！`;
          deltas.push('闪避成功！');
        } else {
          const hullHit = Math.round(mob.atk * 0.6);
          const hpHit = Math.max(3, Math.round(mob.atk * 0.5 - p.attrs.end));
          state.vehicle.dur = Math.max(5, state.vehicle.dur - hullHit);
          p.hp = Math.max(0, p.hp - hpHit);
          if (Math.random() < 0.18 && !p.injuries.includes('割伤感染')) {
            p.injuries.push('割伤感染');
            deltas.push('附加伤势：割伤感染');
          }
          narrative = `你挥动【${hit.weapon}】刺中【${mob.name}】（剩余生命 ${mob.hp}），凶兽疯狂撞击木筏并抓伤了你的手臂！`;
          deltas.push(`生命-${hpHit}`, `载具耐久-${hullHit}`);
        }
      }
    }
    else if (actionKey === 'flee_encounter') {
      const st = consumeStamina(12);
      if (!st.ok) return restWarning(st.cost);
      hoursCost = 1;
      const fleeRate = 0.65 + (p.profession === '航海家' ? 0.25 : 0) + (state.vehicle.facilities.includes('简易船帆') ? 0.15 : 0);
      if (Math.random() < fleeRate) {
        narrative = `你奋力转向顺流疾驰，成功甩开了身后的危险阴影！`;
        state.currentEncounter = null;
        deltas.push(`体力-${st.cost}`, '成功脱离');
      } else {
        const dmg = 10;
        p.hp = Math.max(1, p.hp - dmg);
        narrative = `风浪阻碍了转向，逃离途中木筏遭受擦撞，你受了些轻伤，仍未彻底甩脱！`;
        deltas.push(`体力-${st.cost}`, `脱离失败：生命-${dmg}`);
      }
    }
    else if (actionKey === 'appease_monster') {
      hoursCost = 1;
      if (p.profession === '驯海师') {
        state.stats.tameCount += 2;
        addItem('海怪油脂', 1);
        narrative = `你发动驯海师技能【安抚】，低沉频率令狂躁的海怪渐渐安静，它留下1份【海怪油脂】后潜入深水。`;
        state.currentEncounter = null;
        deltas.push('安抚成功', '海怪油脂+1');
      } else if (removeItem('生海鱼', 1)) {
        state.currentEncounter = null;
        narrative = `你将1条生海鱼远远抛向远处水面，海怪追逐血腥味离去，木筏危机解除。`;
        deltas.push('消耗生海鱼×1', '引开海怪');
      } else {
        return { ok: false, msg: '背包中没有【生海鱼】可作诱饵！' };
      }
    }

    // 浮岛与补给点行动
    else if (actionKey === 'island_walk') {
      hoursCost = 1;
      if (!state.predictedNextDisaster) {
        const list = window.GAME_DATA.DISASTERS;
        state.predictedNextDisaster = list[Math.floor(Math.random() * list.length)];
      }
      p.sanity = clamp(p.sanity + 8, 0, 100);
      narrative = `你踏上永不沉没的【七号安全浮岛】石板街。交易大厅人声嘈杂，你在公告板角落看到了天灾监测预兆：【下次月度天灾疑似为「${state.predictedNextDisaster.name}」】。\n（可在底部「海域/据点」面板进入浮岛商店、废品回收站、角落购买临时工卡打工）`;
      deltas.push('精神+8', `获知公告板预警：${state.predictedNextDisaster.name}`);
    }
    else if (actionKey === 'island_rest') {
      hoursCost = 3;
      p.stamina = getMaxStamina();
      p.sanity = clamp(p.sanity + 25, 0, 100);
      p.hp = clamp(p.hp + 15, 0, p.maxHp);
      p.temp = '正常';
      narrative = `你在安全浮岛绝对安全光圈内沉沉睡了3小时，海浪与海怪的威胁暂时远去，体力彻底回满，紧绷的精神大幅舒缓。`;
      deltas.push('体力回满', '精神+25', '生命+15');
    }
    else if (actionKey === 'leave_station') {
      const prev = state.currentEncounter?.data?.name || state.currentEncounter?.data?.family || '当前据点';
      state.currentEncounter = null;
      state.islandDockHours = 0;
      hoursCost = 1;
      narrative = `你解开缆绳，驾驶${state.vehicle.name}重新驶入辽阔深海，告别了【${prev}】。`;
    }
    else if (actionKey === 'explore_site') {
      const enc = state.currentEncounter;
      if (!enc) return { ok: false, msg: '附近没有可探索的补给点。' };
      const st = consumeStamina(15);
      if (!st.ok) return restWarning(st.cost);
      hoursCost = 2;
      deltas.push(`体力-${st.cost}`);

      if (enc.type === 'wreck') {
        const diveSec = getDiveSeconds();
        const fuel = 1 + Math.floor(Math.random() * 2);
        const metal = 3 + Math.floor(Math.random() * 3);
        addItem('燃料残渣', fuel);
        addItem('废弃金属零件', metal);
        p.coins += 65;
        deltas.push(`潜水时长${diveSec}秒`, `燃料残渣+${fuel}`, `废弃金属零件+${metal}`, '海洋币+65');
        if (Math.random() < 0.55) {
          addItem('深渊黑匣子', 1);
          deltas.push('深渊黑匣子+1');
        }
        if (Math.random() < 0.45) {
          addItem('密码片段', 1);
          deltas.push('密码片段+1');
        }
        if (getItemCount('密码片段') >= 3) {
          removeItem('密码片段', 3);
          addItem('强化合金板', 3);
          addItem('稀有属性药剂', 1);
          p.coins += 300;
          deltas.push('集齐3枚密码片段开启船长保险箱：强化合金板+3、稀有属性药剂+1、海洋币+300！');
        }
        // 沉船精英海怪威胁判定
        if (diveSec < 45 && Math.random() < 0.4) {
          p.hp = Math.max(5, p.hp - 18);
          deltas.push('深水缺氧与触须擦伤：生命-18');
        }
        narrative = `你深吸一口气潜入冰冷幽暗的货轮船舱（潜水极限 ${diveSec} 秒），避开潜伏的深渊乌贼触须，从锈蚀货架中搜出大批金属零件与燃料！`;
      } else {
        // 废弃钻井平台
        addItem('燃料残渣', 2);
        addItem('废弃金属零件', 4);
        p.coins += 80;
        deltas.push('燃料残渣+2', '废弃金属零件+4', '海洋币+80');
        if (Math.random() < 0.4) {
          addItem('强化合金板', 1);
          deltas.push('强化合金板+1');
        }
        if (Math.random() < 0.35) {
          p.hp = Math.max(8, p.hp - 12);
          deltas.push('变异海鸟俯冲啄伤：生命-12');
        }
        narrative = `你攀上摇摇欲坠的钻井平台钢梯，驱赶盘旋的变异海鸟，成功从储油罐底部抽取了燃料残渣与高强度零件！`;
      }
      enc.data.left -= 1;
      if (enc.data.left <= 0) {
        state.currentEncounter = null;
        narrative += '\n补给点已被搜刮一空并随洋流沉没。';
      }
    }

    // 月度强制副本：深渊裂隙行动
    else if (actionKey === 'rift_push') {
      const hasEngine = state.vehicle.lv >= 5;
      const usedFuel = removeItem('浓缩燃料', 1) || removeItem('燃料残渣', 2);
      if (!usedFuel && !hasEngine) {
        const st = consumeStamina(20);
        if (!st.ok) return restWarning(st.cost);
        state.activeRift.score += 12;
        narrative = `月度副本内风力与常规划桨受阻！你缺乏燃料，只能咬牙拼死硬撑暗流推进，艰难取得12点裂隙积分。`;
        deltas.push(`体力-${st.cost}`, '裂隙积分+12');
      } else {
        state.activeRift.score += (p.isAnomaly ? 42 : 32);
        addItem('深渊硬币', 5);
        narrative = `燃料轰鸣推动船体撕开漆黑漩涡，你在【${state.activeRift.type}】中排名大幅跃升！`;
        deltas.push('消耗燃料', `裂隙积分+${p.isAnomaly ? 42 : 32}`, '深渊硬币+5');
      }
      hoursCost = 6;
    }
    else if (actionKey === 'rift_hunt') {
      const st = consumeStamina(14);
      if (!st.ok) return restWarning(st.cost);
      const hit = calcPveDamage();
      const gain = Math.round(18 + hit.dmg * 0.4);
      state.activeRift.score += gain;
      p.hp = Math.max(8, p.hp - 14);
      addItem('深渊硬币', 8);
      addItem('海怪油脂', 2);
      hoursCost = 6;
      narrative = `你在裂隙血海与畸变海兽厮杀，凭借【${hit.weapon}】斩获大量讨伐贡献！`;
      deltas.push(`体力-${st.cost}`, '生命-14', `裂隙积分+${gain}`, '深渊硬币+8', '海怪油脂+2');
    }
    else if (actionKey === 'rift_deep') {
      const st = consumeStamina(18);
      if (!st.ok) return restWarning(st.cost);
      hoursCost = 4; // 外部仅过4h，内部激战24h
      if (p.hp < 45) return { ok: false, msg: '生命过低（<45），贸然进入深层裂隙必死无疑！' };
      p.hp -= 28;
      p.sanity = Math.max(5, p.sanity - 15);
      state.activeRift.score += 65;
      addItem('属性精华', 1);
      addItem('深渊硬币', 20);
      narrative = `你闯入时间流速6:1的隐藏区域【深层裂隙】！在尽头你瞥见了那扇从未有人返回的【核心裂隙】巨门，斩杀守门精英夺得传说级【属性精华】后及时撤回！`;
      deltas.push('生命-28', '精神-15', '裂隙积分+65', '传说道具：属性精华+1', '深渊硬币+20');
      logStyle = 'private-whisper';
    }

    // D. 本地自由行动自然语言意图解析器
    else if (actionKey === 'free_local') {
      return handleLocalFreeAction(customArg);
    }

    const passiveNotes = advanceHours(hoursCost);
    if (passiveNotes.length) {
      narrative += '\n\n' + passiveNotes.map(n => `· ${n}`).join('\n');
    }
    addLog(logTag, narrative, deltas, logStyle);
    saveState();
    return { ok: true };
  }

  function restWarning(need) {
    return { ok: false, msg: `体力不足（需要 ${need} 点，当前 ${state.player.stamina} 点）！请先小憩休息或进食恢复。` };
  }

  // 强大的本地自由行动解析引擎（覆盖所有隐藏福利、训练、日记、维修、系统呼叫、日常操作）
  function handleLocalFreeAction(rawText) {
    const cmd = (rawText || '').trim();
    if (!cmd) return { ok: false, msg: '请输入你要执行的自由行动内容。' };
    const p = state.player;
    const deltas = [];
    let hoursCost = 1;
    let narrative = '';
    let style = '';

    // 1. 静置 / 静坐10分钟（第一晚隐藏福利5）
    if (/静坐|静置|冥想|发呆|听海|不动|看星星|看夜空/.test(cmd)) {
      const isDay1 = state.day === 1;
      if (isDay1) state.silentPerks.firstNightQuiet = true;
      p.sanity = clamp(p.sanity + 6, 0, 100);
      p.stamina = clamp(p.stamina + 8, 0, getMaxStamina());
      narrative = `你收起工具盘膝坐在木筏中央，任凭深海夜风拂过脸颊，静静聆听潮汐深处的脉动10分钟。内心的恐慌渐渐沉淀。${isDay1 ? '（黑暗海平线尽头似乎传来极微弱的信标回音……明日破晓或许会有发现）' : ''}`;
      deltas.push('精神+6', '体力+8');
    }
    // 2. 安全浮岛主动请求免费维修（新手保护期隐藏福利3）
    else if (/免费维修|请求维修|修船|修木筏/.test(cmd) && state.currentEncounter?.type === 'island') {
      if (state.protectHoursLeft > 0 && !state.silentPerks.freeIslandRepairUsed) {
        state.silentPerks.freeIslandRepairUsed = true;
        state.vehicle.dur = state.vehicle.maxDur;
        state.vehicle.def = state.vehicle.maxDef;
        narrative = `你向安全浮岛船坞管理员主动提出新手期免费检修申请。对方诧异地看了你一眼：“居然有人知道这条未公示条款……行吧，免费给你修满。”`;
        deltas.push('触发新手隐藏福利：载具耐久与防御完全免费修满！');
        style = 'private-whisper';
      } else {
        return repairVehicle();
      }
    }
    // 3. 日常训练（每次+0.01，最高到10）
    else if (/训练|锻炼|俯卧撑|深蹲|跑步|练习|挥矛/.test(cmd)) {
      const st = consumeStamina(12);
      if (!st.ok) return restWarning(st.cost);
      const keys = ['str', 'agi', 'end'];
      const picked = /敏捷|闪避|平衡/.test(cmd) ? 'agi' : (/耐力|深蹲|呼吸/.test(cmd) ? 'end' : keys[Math.floor(Math.random() * keys.length)]);
      const names = { str: '力量', agi: '敏捷', end: '耐力' };
      // 游戏化体验优化：单次高强度训练相当于5次日常训练(+0.05)，严格受种族上限10约束
      const gained = gainAttr(picked, 0.05, false);
      narrative = `你在狭窄摇晃的${state.vehicle.name}上坚持进行高强度体能训练，汗水浸透衣衫，肌肉记忆愈发扎实。`;
      deltas.push(`体力-${st.cost}`, gained > 0 ? `${names[picked]}+${gained}（上限10）` : `${names[picked]}已达日常训练上限10`);
    }
    // 4. 写日记
    else if (/日记|记录|写字/.test(cmd)) {
      if (getItemCount('空白日记本') <= 0) return { ok: false, msg: '背包中没有【空白日记本】。' };
      p.sanity = clamp(p.sanity + 12, 0, 100);
      narrative = `你翻开【空白日记本】，记录下大灾变后的海面见闻与求生计划。文字让你确认自己依然作为“人类”活着。`;
      deltas.push('精神+12');
    }
    // 5. 休息 / 睡觉
    else if (/休息|睡|小憩|躺/.test(cmd)) {
      hoursCost = 2;
      const rec = Math.round(getMaxStamina() * 0.45);
      p.stamina = clamp(p.stamina + rec, 0, getMaxStamina());
      p.sanity = clamp(p.sanity + 5, 0, 100);
      narrative = `你蜷缩在${state.vehicle.name}相对干燥的角落小憩了2小时，体力得到有效恢复。`;
      deltas.push(`体力+${rec}`, '精神+5');
      const notes = advanceHours(hoursCost, { resting: true });
      if (notes.length) narrative += '\n\n' + notes.map(n => `· ${n}`).join('\n');
      addLog('自由行动 · 休整', narrative, deltas);
      saveState();
      return { ok: true };
    }
    // 6. 安装淡水收集器
    else if (/淡水收集器/.test(cmd) && getItemCount('淡水收集器材料包') > 0) {
      return craftRecipe('collector_pack');
    }
    // 7. 呼叫深海意志（展现灰色人格吃回扣）
    else if (/深海意志|呼叫系统|预言|系统服务/.test(cmd)) {
      hoursCost = 0;
      narrative = `虚空中响起毫无感情波动的冷淡回应：\n“我在。天灾模糊预言收费 60 海洋币（危险期自动涨价，别问为什么）；未知物资鉴定 25 海洋币起（开出好东西按稀有度补差价）；紧急空间脱离 120 海洋币（传送途中随机颠簸遗失1件背包物品，概不赔偿）。\n可在底部【频道/榜单 → 深海有偿服务】直接付款。规则如此。”`;
      style = 'private-whisper';
    }
    // 8. 阅读基础蓝图集
    else if (/蓝图|看书|阅读/.test(cmd)) {
      const gained = gainAttr('int', 0.05, false);
      narrative = `你仔细研读【基础蓝图集】中的力学结构与蒸馏原理，对海上造物有了更深理解。`;
      deltas.push(gained > 0 ? `智力+${gained}` : '制造理解加深');
    }
    // 9. 海豚互动快捷词
    else if (/海豚/.test(cmd) && state.currentEncounter?.type === 'dolphin') {
      return performAction('befriend_dolphin');
    }
    // 10. 通用自由探索行动
    else {
      const st = consumeStamina(8);
      if (!st.ok) return restWarning(st.cost);
      deltas.push(`体力-${st.cost}`);
      if (/鱼|钓|捕/.test(cmd)) return performAction('spear_fish');
      if (/捞|捡|漂浮|物资/.test(cmd)) return performAction('scavenge');
      if (/划|航行|前进|探索/.test(cmd)) return performAction('sail_explore');

      // 创意自定义行动保底反馈（并提示配置AI可解锁无限剧情）
      addItem('木材', 1);
      p.sanity = clamp(p.sanity + 3, 0, 100);
      narrative = `你执行了自由行动：「${cmd}」。\n海风掠过拼接木板，你在尝试过程中顺手从船舷捞起1块浮木，心神略微安定。（提示：在右上角 ⚙ 设置中填入大模型 API Key，可解锁“深海意志”对任意自由行动的无限动态推演）`;
      deltas.push('木材+1', '精神+3');
    }

    const notes = advanceHours(hoursCost);
    if (notes.length) narrative += '\n\n' + notes.map(n => `· ${n}`).join('\n');
    addLog('自由行动', narrative, deltas, style);
    saveState();
    return { ok: true };
  }

  // 使用 / 食用 / 开启宝盒
  function useItem(itemName) {
    if (state.isDead) return { ok: false, msg: '角色已死亡' };
    if (getItemCount(itemName) <= 0) return { ok: false, msg: `背包中没有【${itemName}】` };
    const meta = window.GAME_DATA.ITEMS[itemName];
    if (!meta) return { ok: false, msg: '该物品无法直接使用' };
    const p = state.player;
    const deltas = [];

    // 1. 材料包快捷部署
    if (itemName === '淡水收集器材料包') {
      return craftRecipe('collector_pack');
    }
    if (itemName === '空白日记本') {
      return handleLocalFreeAction('写日记');
    }
    if (itemName === '基础蓝图集') {
      return handleLocalFreeAction('阅读基础蓝图集');
    }

    // 2. 宝盒开启（含越级概率与10连未越级第11个翻倍保底！）
    if (meta.cat === 'box') {
      let forceDamage = false;
      if (meta.needTool && getItemCount(meta.needTool) <= 0 && p.profession !== '拾荒客') {
        // 强行撬开有35%损坏风险
        if (Math.random() < 0.35) forceDamage = true;
      }
      removeItem(itemName, 1);
      if (forceDamage) {
        addItem('废弃金属零件', 2);
        addLog('宝盒开启受损', `你缺少【${meta.needTool}】强行砸开【${itemName}】，内部精密物资损毁，仅剩少量金属零件！`, ['废弃金属零件+2'], 'danger-alert');
        saveState();
        return { ok: true, msg: '强行开启导致内部物品损坏！' };
      }

      let baseUpgradeChance = 0.04 + Math.max(0, p.luck) * 0.0005;
      if (state.stats.boxesNoUpgradeStreak >= 10) {
        baseUpgradeChance *= 2; // 系统隐藏保底：连续10个未越级，第11个越级概率翻倍
      }
      const upgraded = Math.random() < baseUpgradeChance;
      if (upgraded) state.stats.boxesNoUpgradeStreak = 0;
      else state.stats.boxesNoUpgradeStreak += 1;

      const tier = Math.min(5, meta.boxTier + (upgraded ? 1 : 0));
      const loot = rollBoxLoot(tier);
      for (const l of loot.items) {
        addItem(l.name, l.count);
        deltas.push(`${l.name}+${l.count}`);
      }
      if (loot.coins > 0) {
        p.coins += loot.coins;
        deltas.push(`海洋币+${loot.coins}`);
      }
      if (upgraded) deltas.unshift('✨ 幸运越级产出！');

      addLog('开启宝盒', `你开启了【${itemName}】${upgraded ? '，耀眼光芒闪过——触发罕见越级产出' : ''}！`, deltas, upgraded ? 'private-whisper' : '');
      saveState();
      return { ok: true, msg: `开启${itemName}成功！` };
    }

    // 3. 食物与饮水
    if (meta.cat === 'food' || meta.cat === 'drink') {
      removeItem(itemName, 1);
      if (meta.hunger) {
        p.hunger = clamp(p.hunger + meta.hunger, 0, 100);
        deltas.push(`饱腹+${meta.hunger}`);
      }
      if (meta.thirst) {
        p.thirst = clamp(p.thirst + meta.thirst, 0, 100);
        deltas.push(`饮水+${meta.thirst}`);
      }
      if (meta.sanity) {
        p.sanity = clamp(p.sanity + meta.sanity, 0, 100);
        deltas.push(`精神+${meta.sanity}`);
      }
      if (meta.rawRisk && Math.random() < meta.rawRisk * (1 - p.resists.poison / 100)) {
        p.hp = Math.max(5, p.hp - 8);
        if (!p.injuries.includes('食物中毒')) p.injuries.push('食物中毒');
        deltas.push('⚠️ 生食/变质引发食物中毒（生命-8）');
      }
      addLog('进食补给', `你食用了【${itemName}】，干渴与饥饿得到缓解。`, deltas);
      saveState();
      return { ok: true, msg: `已使用 ${itemName}` };
    }

    // 4. 医疗与药剂
    if (meta.cat === 'med' || meta.cat === 'potion') {
      removeItem(itemName, 1);
      state.stats.healCount += 1;
      if (meta.hp) {
        p.hp = clamp(p.hp + meta.hp, 0, p.maxHp);
        deltas.push(`生命+${meta.hp}`);
      }
      if (meta.sanity) {
        p.sanity = clamp(p.sanity + meta.sanity, 0, 100);
        deltas.push(`精神+${meta.sanity}`);
      }
      if (meta.cure) {
        const beforeLen = p.injuries.length;
        p.injuries = p.injuries.filter(inj => !meta.cure.includes(inj));
        if (p.injuries.length < beforeLen) deltas.push('解除伤病状态');
      }
      if (meta.resistAdd && meta.resistAdd.poison) {
        p.resists.poison = Math.min(p.resistCap, p.resists.poison + meta.resistAdd.poison);
        deltas.push(`毒素抗性+${meta.resistAdd.poison}%`);
      }
      if (meta.addictive) {
        p.addiction += 1;
        deltas.push('⚠️ 成瘾度+1（注意戒断反噬）');
      }
      if (meta.attrAdd) {
        const keys = ['str', 'agi', 'end', 'int'];
        // 属性精华优先加在最高属性上帮助突破10点种族上限
        const key = meta.breakCap
          ? keys.sort((a, b) => p.attrs[b] - p.attrs[a])[0]
          : keys[Math.floor(Math.random() * keys.length)];
        const names = { str: '力量', agi: '敏捷', end: '耐力', int: '智力' };
        const g = gainAttr(key, meta.attrAdd, !!meta.breakCap);
        deltas.push(`${names[key]}+${g}`);
      }
      if (meta.maxHpAdd) {
        p.maxHp = Math.min(150, p.maxHp + meta.maxHpAdd);
        p.hp = Math.min(p.maxHp, p.hp + meta.maxHpAdd);
        deltas.push(`生命上限突破至 ${p.maxHp}`);
        triggerAnomalyCheck();
      }
      addLog('使用药剂/医疗', `你使用了【${itemName}】，药力迅速在体内化开。`, deltas);
      saveState();
      return { ok: true, msg: `已使用 ${itemName}` };
    }

    // 5. 特殊道具（伪装卡、幸运残片、深渊之心）
    if (itemName === '临时工卡' || itemName === '居民证') {
      removeItem(itemName, 1);
      const hrs = itemName === '临时工卡' ? 4 : 24;
      p.disguise = { name: itemName, hoursLeft: hrs };
      addLog('身份伪装', `你激活了灵魂绑定的【${itemName}】（持续${hrs}小时），现在可在安全浮岛进行打工赚取海洋币与原住民好感。`, [`伪装生效：${hrs}小时`]);
      saveState();
      return { ok: true, msg: `${itemName}已生效` };
    }
    if (itemName === '幸运的残片') {
      removeItem(itemName, 1);
      p.luck = clamp(p.luck + 20, -100, 100);
      addLog('命运眷顾', `【幸运的残片】融入掌心，你的运势值提升20点（当前 ${p.luck}）！`, ['幸运(运势)+20'], 'private-whisper');
      saveState();
      return { ok: true, msg: '运势+20！' };
    }
    if (itemName === '深渊之心') {
      removeItem(itemName, 1);
      p.maxHp = Math.min(150, p.maxHp + 25);
      p.hp = p.maxHp;
      gainAttr('str', 1, true);
      gainAttr('agi', 1, true);
      gainAttr('end', 1, true);
      gainAttr('int', 1, true);
      triggerAnomalyCheck();
      addLog('深渊之心 · 许愿', `漆黑心脏在你手中搏动，磅礴深渊之力重塑全身：生命上限突破+25，四大战斗属性各+1！`, ['生命上限+25', '全属性+1'], 'private-whisper');
      saveState();
      return { ok: true, msg: '深渊之心许愿完成！' };
    }

    return { ok: false, msg: `【${itemName}】为被动装备或材料，无需手动使用。` };
  }

  function rollBoxLoot(tier) {
    if (tier === 1) {
      return { items: [{ name: '木材', count: 4 }, { name: '纯净淡水', count: 1 }, { name: '绳索', count: 1 }], coins: 15 };
    }
    if (tier === 2) {
      return { items: [{ name: '漂流罐头', count: 1 }, { name: '废弃金属零件', count: 3 }, { name: '纯净淡水', count: 2 }, { name: '基础医疗包', count: 1 }], coins: 55 };
    }
    if (tier === 3) {
      return { items: [{ name: '强化合金板', count: 2 }, { name: '基础属性药剂', count: 1 }, { name: '浓缩燃料', count: 2 }], coins: 180 };
    }
    if (tier === 4) {
      return { items: [{ name: '属性精华', count: 1 }, { name: '泰坦之血', count: 1 }, { name: '深渊战刃', count: 1 }], coins: 800 };
    }
    return { items: [{ name: '复活币', count: 1 }, { name: '属性精华', count: 2 }], coins: 1500 };
  }

  // 蓝图制造与设施安装
  function getDiscountCost(costMap) {
    const mult = state.player.profession === '锻造师' ? 0.85 : 1.0;
    const out = {};
    for (const [k, v] of Object.entries(costMap)) {
      out[k] = Math.max(1, Math.floor(v * mult));
    }
    return out;
  }

  function craftRecipe(recipeId) {
    const r = window.GAME_DATA.RECIPES.find(x => x.id === recipeId);
    if (!r) return { ok: false, msg: '未知配方' };
    if (r.hiddenReq && !state.silentPerks.hiddenBlueprintUnlocked) {
      return { ok: false, msg: '该隐藏蓝图尚未解锁' };
    }
    if (r.minLv && state.vehicle.lv < r.minLv) {
      return { ok: false, msg: `需要载具达到 Lv.${r.minLv} 才能安装此设施` };
    }
    if (r.needAnyFacility && !r.needAnyFacility.some(f => state.vehicle.facilities.includes(f))) {
      return { ok: false, msg: `需要先安装：${r.needAnyFacility.join(' 或 ')}` };
    }

    // 检查载具设施槽（Lv.1 允许边缘挂载2件简易求生装置：如淡水收集器+篝火台）
    if (r.facility) {
      const vMeta = window.GAME_DATA.VEHICLES[state.vehicle.lv];
      const maxAllowed = vMeta.slots + 2; // +2 为木筏边缘简易挂载位
      if (!r.edgeOk && vMeta.slots === 0) {
        return { ok: false, msg: 'Lv.1拼接木筏无核心设施槽，请先升级至 Lv.2 加固木筏（或先建造篝火台/淡水收集器）' };
      }
      if (state.vehicle.facilities.length >= maxAllowed) {
        return { ok: false, msg: '当前载具设施槽已满，请先升级载具等级！' };
      }
    }

    const actualCost = getDiscountCost(r.cost);
    for (const [item, cnt] of Object.entries(actualCost)) {
      if (getItemCount(item) < cnt) {
        return { ok: false, msg: `材料不足：缺少【${item}】（需 ${cnt}，现有 ${getItemCount(item)}）` };
      }
    }
    const st = consumeStamina(r.stamina);
    if (!st.ok) return restWarning(st.cost);

    for (const [item, cnt] of Object.entries(actualCost)) {
      removeItem(item, cnt);
    }

    const deltas = [`体力-${st.cost}`];
    if (r.facility) {
      state.vehicle.facilities.push(r.facility);
      deltas.push(`建成设施：${r.facility}`);
      if (r.defBonus) {
        state.vehicle.maxDef += r.defBonus;
        state.vehicle.def += r.defBonus;
        deltas.push(`载具防御上限+${r.defBonus}`);
      }
      if (r.facility === '简易船帆') {
        state.vehicle.energyMode = '风力船帆';
        deltas.push('动力切换：风力船帆');
      }
    }
    if (r.out) {
      for (const [item, cnt] of Object.entries(r.out)) {
        addItem(item, cnt);
        deltas.push(`${item}+${cnt}`);
      }
    }

    state.stats.craftCount += 1;
    // 新手保护期沉默福利4：连续制作3种不同物品解锁隐藏蓝图
    if (state.protectHoursLeft > 0 && !state.silentPerks.hiddenBlueprintUnlocked) {
      if (!state.silentPerks.craftedTypes.includes(r.id)) {
        state.silentPerks.craftedTypes.push(r.id);
      }
      if (state.silentPerks.craftedTypes.length >= 3) {
        state.silentPerks.hiddenBlueprintUnlocked = true;
        addLog(
          '深海意志 · 灵感顿悟',
          '你在新手保护期内连续制作多种不同求生物品，触类旁通领悟了隐藏武器蓝图：【复合猎弓】！',
          ['解锁隐藏蓝图：复合猎弓'],
          'private-whisper'
        );
      }
    }

    addLog('制造完成', `你完成了【${r.name}】的制作（智力 ${state.player.attrs.int} 提供 +${Math.round(state.player.attrs.int * 5)}% 制造效率）。`, deltas);
    saveState();
    return { ok: true, msg: `成功制作：${r.name}` };
  }

  // 升级载具与维修载具
  function upgradeVehicle() {
    const nextLv = state.vehicle.lv + 1;
    if (nextLv > 10) return { ok: false, msg: '已达终极载具 Lv.10 永恒方舟！' };
    const nextMeta = window.GAME_DATA.VEHICLES[nextLv];
    const actualCost = getDiscountCost(nextMeta.cost);

    for (const [item, cnt] of Object.entries(actualCost)) {
      if (getItemCount(item) < cnt) {
        return { ok: false, msg: `升级材料不足：需【${item}】×${cnt}（当前 ${getItemCount(item)}）` };
      }
    }
    if (nextMeta.coins && state.player.coins < nextMeta.coins) {
      return { ok: false, msg: `海洋币不足：需要 ${nextMeta.coins} 海洋币` };
    }

    for (const [item, cnt] of Object.entries(actualCost)) removeItem(item, cnt);
    if (nextMeta.coins) state.player.coins -= nextMeta.coins;

    const extraDef = state.vehicle.facilities.filter(f => f === '木刺护栏').length * 60;
    state.vehicle.lv = nextLv;
    state.vehicle.name = nextMeta.name;
    state.vehicle.maxDur = nextMeta.maxDur;
    state.vehicle.dur = nextMeta.maxDur;
    state.vehicle.maxDef = nextMeta.maxDef + extraDef;
    state.vehicle.def = state.vehicle.maxDef;

    addLog(
      '载具晋升',
      `随着最后一块主梁铆合，你的载具成功升级为 【Lv.${nextLv} ${nextMeta.name}】（平台 ${nextMeta.size}）！\n核心解锁：${nextMeta.unlock}`,
      [`晋升 Lv.${nextLv} ${nextMeta.name}`, `耐久上限 ${nextMeta.maxDur}`],
      'system-broadcast'
    );
    if (nextLv >= 5) {
      pushChannel('区域', `海域震动！${state.zone}区有幸存者率先建成了重型舰船【Lv.${nextLv} ${nextMeta.name}】！`);
    }
    saveState();
    return { ok: true, msg: `已升级至 Lv.${nextLv} ${nextMeta.name}！` };
  }

  function repairVehicle() {
    const v = state.vehicle;
    if (v.dur >= v.maxDur) return { ok: false, msg: '载具耐久已满，无需修理。' };
    if (getItemCount('木材') < 2) return { ok: false, msg: '修补载具至少需要【木材】×2。' };
    removeItem('木材', 2);
    const bonus = 1 + state.player.attrs.str * 0.03 + (state.player.profession === '锻造师' ? 0.25 : 0);
    const gain = Math.round(35 * bonus);
    v.dur = Math.min(v.maxDur, v.dur + gain);
    addLog('修补载具', `你消耗2块木材加固船体，耐久恢复 +${gain}（当前 ${v.dur}/${v.maxDur}）。`, ['木材-2', `耐久+${gain}`]);
    saveState();
    return { ok: true, msg: `载具耐久恢复 +${gain}` };
  }

  // 海域切换、据点交互、打工偷窃、商人交易、命运之船、深渊灯塔
  function travelSeaZone(zoneName) {
    if (!window.GAME_DATA.SEA_ZONES[zoneName]) return { ok: false, msg: '未知海域' };
    if (state.seaZone === zoneName) return { ok: false, msg: '当前已在该海域' };
    const st = consumeStamina(12);
    if (!st.ok) return restWarning(st.cost);
    state.seaZone = zoneName;
    state.currentEncounter = null;
    state.stats.sailCount += 1;
    advanceHours(2);
    addLog('海域转移', `你调整航向航行2小时，驶入了【${zoneName}】。\n${window.GAME_DATA.SEA_ZONES[zoneName].desc}`, [`抵达：${zoneName}`]);
    saveState();
    return { ok: true, msg: `已驶入 ${zoneName}` };
  }

  function dockFloatingIsland() {
    if (!state.discoveredIslands.length) return { ok: false, msg: '尚未发现任何安全浮岛坐标！可通过远航探索或首夜静默聆听发现。' };
    if (state.player.credit < 30) return { ok: false, msg: '严重失信（信誉分<30）：安全浮岛防卫炮台拒绝你靠近并直接驱逐！' };
    if (state.player.coins < 10 && state.protectHoursLeft <= 0) {
      return { ok: false, msg: '安全浮岛停泊费为 10 海洋币/小时，你的海洋币不足！' };
    }
    state.currentEncounter = { type: 'island', data: { name: state.discoveredIslands[0] } };
    state.islandDockHours = 0;
    refreshContextOptions();
    addLog('停靠安全浮岛', `你驶入【${state.discoveredIslands[0]}】淡金色绝对安全区（无法PVP/偷窃玩家）。停泊费 10 海洋币/小时（连续停泊超24h每24h翻倍）。`, ['进入绝对安全区']);
    saveState();
    return { ok: true, msg: '已停靠安全浮岛' };
  }

  // 商店/商人购买与出售（含信誉分手续费/溢价联动 + 盐风与深渊好感竞争抵消）
  function tradeBuy(vendor, itemName, basePrice) {
    const p = state.player;
    let mult = 1.0;
    if (p.credit >= 90) mult -= 0.05;
    else if (p.credit < 30 && vendor !== '深渊商会') return { ok: false, msg: '信誉分低于30，除深渊商会外所有商人拒绝与你交易！' };
    else if (p.credit < 50) mult += 0.3;
    else if (p.credit < 70) mult += 0.1;

    if (state.merchants[vendor]) {
      const fav = state.merchants[vendor];
      if (fav >= 80) mult -= 0.12;
      else if (fav >= 60) mult -= 0.06;
    }
    const price = Math.max(1, Math.round(basePrice * mult));
    if (p.coins < price) {
      // 深渊商会特色：接受“以命抵债”！
      if (vendor === '深渊商会' && p.maxHp > 55) {
        p.maxHp -= 10;
        p.hp = Math.min(p.hp, p.maxHp);
        addItem(itemName, 1);
        adjustMerchantFavor('深渊商会', 8);
        addLog('深渊商会 · 以命抵债', `海洋币不足！深渊商人微笑着抽走了你10点生命本源抵扣货款，将【${itemName}】递到你手中。`, ['生命上限-10', `获得 ${itemName}×1`], 'danger-alert');
        saveState();
        return { ok: true, msg: `以10点生命上限抵债购得 ${itemName}！` };
      }
      return { ok: false, msg: `海洋币不足（需 ${price} 海洋币）` };
    }

    p.coins -= price;
    addItem(itemName, 1);
    if (p.credit < 100) p.credit = Math.min(100, p.credit + 1); // 正规交易恢复信誉
    if (state.merchants[vendor]) adjustMerchantFavor(vendor, 5);

    addLog('交易完成', `你在【${vendor}】花费 ${price} 海洋币购入【${itemName}】×1。`, [`海洋币-${price}`, `${itemName}+1`]);
    saveState();
    return { ok: true, msg: `购入 ${itemName} 成功` };
  }

  function tradeSell(itemName, count = 1) {
    if (getItemCount(itemName) < count) return { ok: false, msg: '物品数量不足' };
    const meta = window.GAME_DATA.ITEMS[itemName];
    const unitPrice = Math.max(2, Math.round((meta?.val || 6) * 0.7));
    const total = unitPrice * count;
    removeItem(itemName, count);
    state.player.coins += total;
    addLog('物资回收变现', `你出售了【${itemName}】×${count}，获得 ${total} 海洋币。`, [`${itemName}-${count}`, `海洋币+${total}`]);
    saveState();
    return { ok: true, msg: `出售获得 ${total} 海洋币` };
  }

  function adjustMerchantFavor(vendor, delta) {
    if (!(vendor in state.merchants)) return;
    state.merchants[vendor] = Math.max(0, state.merchants[vendor] + delta);
    // 第八章规则：盐风与深渊竞争（好感互相抵消），拾荒者与盐风合作
    if (vendor === '盐风商会' && delta > 0) {
      state.merchants['深渊商会'] = Math.max(0, state.merchants['深渊商会'] - Math.ceil(delta * 0.6));
      state.merchants['拾荒者联盟'] += Math.ceil(delta * 0.3);
    } else if (vendor === '深渊商会' && delta > 0) {
      state.merchants['盐风商会'] = Math.max(0, state.merchants['盐风商会'] - Math.ceil(delta * 0.6));
    }
  }

  // 打工与偷窃系统（第22章）
  function doIslandWork() {
    if (state.currentEncounter?.type !== 'island') return { ok: false, msg: '需先停靠安全浮岛' };
    if (!state.player.disguise && !state.player.nativeId) {
      return { ok: false, msg: '未持有激活的伪装卡（可在浮岛商店不起眼角落花50海洋币买【临时工卡】并使用）！' };
    }
    const st = consumeStamina(12);
    if (!st.ok) return restWarning(st.cost);
    state.stats.workHours += 2;
    const pay = state.stats.workHours >= 10 ? 55 : 38;
    state.player.coins += pay;
    advanceHours(2);
    addLog('浮岛打工', `你凭伪装证在浮岛码头分类回收与搬运物资2小时，赚取工酬 ${pay} 海洋币（累计打工 ${state.stats.workHours}h）。`, [`体力-${st.cost}`, `海洋币+${pay}`]);
    saveState();
    return { ok: true, msg: `打工赚取 ${pay} 海洋币！` };
  }

  function attemptSteal(target) {
    // 偷窃成功率：浮岛商店30%、盐风商会40%、拾荒者联盟50%、深渊商会0%
    const rates = { '浮岛商店': 0.3, '盐风商会': 0.4, '拾荒者联盟': 0.5, '深渊商会': 0.0 };
    const rate = rates[target] ?? 0.3;
    if (Math.random() < rate) {
      const prizes = ['密封补给箱', '基础属性药剂', '浓缩燃料', '强化合金板'];
      const got = prizes[Math.floor(Math.random() * prizes.length)];
      addItem(got, 1);
      state.player.luck = clamp(state.player.luck - 5, -100, 100);
      addLog('暗中顺手牵羊', `你趁【${target}】看守转身瞬间得手，摸走了【${got}】×1！`, [`偷窃成功：${got}+1`, '运势-5'], 'private-whisper');
      saveState();
      return { ok: true, msg: `偷窃成功：获得 ${got}！` };
    } else {
      state.player.credit = Math.max(0, state.player.credit - 18);
      const fine = Math.min(state.player.coins, 80);
      state.player.coins -= fine;
      if (state.merchants[target]) state.merchants[target] = Math.max(0, state.merchants[target] - 25);
      if (target === '深渊商会') state.player.hp = Math.max(5, state.player.hp - 30);
      addLog('偷窃败露 · 惩罚', `你在【${target}】行窃被当场抓获（成功率 ${Math.round(rate * 100)}%）！信誉分扣除18点，罚没 ${fine} 海洋币${target === '深渊商会' ? '，并遭深渊护卫重创30点生命' : ''}！`, ['信誉分-18', `罚没海洋币-${fine}`], 'danger-alert');
      saveState();
      return { ok: false, msg: '偷窃败露，受到重罚！' };
    }
  }

  // 命运之船轮盘（第16章）
  function playFateRoulette() {
    if (state.currentEncounter?.type !== 'fateship') return { ok: false, msg: '当前未停靠命运之船' };
    const p = state.player;
    const roll = Math.random() + p.luck * 0.004;
    p.luck = clamp(p.luck - 8, -100, 100); // 消耗运势转动命运轮盘
    if (roll > 0.62) {
      addItem('利维坦胃石', 1);
      p.coins += 300;
      addLog('命运之船 · 轮盘大捷', `黄金轮盘停在璀璨星辰格！船长抚掌轻笑：“运气眷顾了你。”你赢得金色宝盒【利维坦胃石】×1与300海洋币！`, ['运势消耗-8', '利维坦胃石+1', '海洋币+300'], 'private-whisper');
    } else if (roll > 0.28) {
      addItem('密封补给箱', 2);
      addLog('命运之船 · 轮盘平局', `轮盘缓缓停在白银船锚格，你收获了两只【密封补给箱】。`, ['运势消耗-8', '密封补给箱+2']);
    } else {
      const lost = Math.min(p.coins, 100);
      p.coins -= lost;
      p.hp = Math.max(15, p.hp - 15);
      addLog('命运之船 · 厄运反噬', `轮盘停在漆黑骷髅格！你的筹码与一缕生机被轮盘吞噬。“运气面前，人人平等。”`, ['运势消耗-8', `海洋币-${lost}`, '生命-15'], 'danger-alert');
    }
    state.currentEncounter = null;
    saveState();
    return { ok: true };
  }

  // 深渊灯塔（第17章：每人终生限进3次，第4次拿走“名字”）
  function enterAbyssLighthouse() {
    if (state.currentEncounter?.type !== 'lighthouse') return { ok: false, msg: '当前未遇见深渊灯塔' };
    const p = state.player;
    state.stats.lighthouseVisits += 1;
    const visit = state.stats.lighthouseVisits;
    const deltas = [];

    if (visit >= 4) {
      p.name = '无名者';
      p.titles.push('【无名者】');
      p.activeTitle = '【无名者】';
      deltas.push('第四次踏入：被灯塔永久拿走了“名字”');
    } else {
      // 动态索取代价
      if (p.luck > 10) {
        p.luck = 0;
        deltas.push('灯塔代价：运势归零');
      } else if (p.coins >= 150) {
        p.coins -= 150;
        deltas.push('灯塔代价：150海洋币痕迹抹除');
      } else {
        p.charm = clamp(p.charm - 15, -100, 100);
        deltas.push('灯塔代价：一段温暖记忆被抽离（魅力-15）');
      }
    }

    p.hp = p.maxHp;
    p.stamina = getMaxStamina();
    p.sanity = 100;
    p.injuries = [];
    p.temp = '正常';
    state.currentEncounter = null;
    state.totalHours += 24;
    state.day += 1;

    addLog(
      `深渊灯塔 · 第${visit}次驻留`,
      `石门在身后合拢，系统的一切窥探被彻底隔绝。你在绝对静默与安全中度过24小时，所有伤病、疲惫与精神创伤尽数痊愈，同时支付了灯塔索取的代价。${visit >= 4 ? '\n当你走出塔门时，你再也想不起自己原本叫“林澜”了。' : ''}`,
      [...deltas, '24小时绝对安全：生命/体力/精神全满，伤病全清'],
      'private-whisper'
    );
    saveState();
    return { ok: true };
  }

  // 深海意志有偿服务（第38章：灰色人格吃回扣，“规则如此”）
  function callSystemService(serviceType) {
    const p = state.player;
    const dangerSurcharge = state.activeDisaster ? 2 : 1; // 危险环境趁火打劫加价

    if (serviceType === 'prophecy') {
      const fee = 60 * dangerSurcharge;
      if (p.coins < fee) return { ok: false, msg: `海洋币不足（深海意志报价 ${fee} 海洋币）` };
      p.coins -= fee;
      if (!state.predictedNextDisaster) {
        const list = window.GAME_DATA.DISASTERS;
        state.predictedNextDisaster = list[Math.floor(Math.random() * list.length)];
      }
      addLog(
        '深海意志 · 付费预言',
        `扣除 ${fee} 海洋币。\n“下一次天灾的味道……很像【${state.predictedNextDisaster.name}】的前兆。想要精确到小时的应对指南？那是另一份价钱。规则如此。”`,
        [`海洋币-${fee}`, `模糊预言：${state.predictedNextDisaster.name}`],
        'private-whisper'
      );
    } else if (serviceType === 'appraise') {
      const fee = 25 * dangerSurcharge;
      if (p.coins < fee) return { ok: false, msg: `鉴定基础费需 ${fee} 海洋币` };
      p.coins -= fee;
      // 暗中按最高稀有度物品追扣“稀有度服务回扣”
      const extra = Math.min(p.coins, 15);
      p.coins -= extra;
      p.resists.poison = Math.min(p.resistCap, p.resists.poison + 3);
      addLog(
        '深海意志 · 物资鉴定',
        `已扫描全背包食材与海藻毒性，为你标记剔除了潜在毒素（毒素抗性经验+3%）。\n另外检测到你背包内含有高价值物资，自动补扣稀有度鉴定附加费 ${extra} 海洋币。“别瞪眼，规则如此。”`,
        [`海洋币-${fee + extra}`, '毒素抗性+3%'],
        'private-whisper'
      );
    } else if (serviceType === 'escape') {
      const fee = 100 * dangerSurcharge;
      if (p.coins < fee) return { ok: false, msg: `紧急脱离需 ${fee} 海洋币` };
      p.coins -= fee;
      state.currentEncounter = null;
      // 暗箱操作：紧急脱离随机丢失一件物品
      let lostMsg = '无额外遗失';
      const droppable = state.bag.filter(i => i.name !== '空白日记本');
      if (droppable.length > 0) {
        const pick = droppable[Math.floor(Math.random() * droppable.length)];
        removeItem(pick.name, 1);
        lostMsg = `传送空间颠簸遗失【${pick.name}】×1`;
      }
      addLog(
        '深海意志 · 紧急脱离',
        `空间涟漪将你与载具强行挪移至安全公海，脱离当前危机。\n账单扣除 ${fee} 海洋币，另：${lostMsg}。“空间通道不太稳，掉点东西很正常。规则如此。”`,
        [`海洋币-${fee}`, lostMsg],
        'private-whisper'
      );
    }
    saveState();
    return { ok: true };
  }

  // 公共频道发言（第19章：每日免费3条，超出10币/条，刷屏扣信誉分，NPC真实互动）
  function sendChannelMessage(text, privacyMode = 'anon') {
    const msg = (text || '').trim();
    if (!msg) return { ok: false, msg: '发言内容不能为空' };
    const p = state.player;

    if (privacyMode === 'card') {
      if (!removeItem('匿名卡', 1)) return { ok: false, msg: '背包中没有【匿名卡】！' };
    }
    if (state.chatFreeLeft <= 0) {
      if (p.coins < 10) return { ok: false, msg: '今日3条免费额度已用完，超出每条需 10 海洋币！' };
      p.coins -= 10;
    } else {
      state.chatFreeLeft -= 1;
    }

    state.chatSpamStreak += 1;
    if (state.chatSpamStreak >= 5) {
      p.credit = Math.max(0, p.credit - 3);
      addLog('违规警告 · 频道刷屏', '你在短时间内高频刷屏公共频道，深海意志扣除你 3 点信誉分！', ['信誉分-3'], 'danger-alert');
    }

    state.isPublicIdentity = privacyMode === 'real';
    const prefix = privacyMode === 'real'
      ? `[实名·${p.name}${p.activeTitle || ''}]`
      : (privacyMode === 'card' ? '[未知来源]' : '[幸存者#3709]');

    pushChannel('频道', `${prefix}：“${msg}”`, privacyMode === 'real');

    // 模拟海域幸存者真实互动回复
    const replyId = Math.floor(1000 + Math.random() * 8999);
    let reply = `“[幸存者#${replyId}]：收到，祝你在${state.zone}区活下去！”`;
    if (/交易|换|卖|买|淡水|木/.test(msg)) {
      reply = `[幸存者#${replyId}]：“我有富余木材和纤维，等靠近50米或者到安全浮岛交易大厅换！”`;
    } else if (/天灾|酸雨|寒潮|裂隙/.test(msg)) {
      reply = `[幸存者#${replyId}]：“多谢提醒！我赶紧多备点木材和淡水加固木筏！”`;
    } else if (privacyMode === 'real') {
      reply = `[幸存者#${replyId}]：“居然敢开金色实名发言拿系统公开奖励，是个狠人！”`;
    }
    pushChannel('频道', reply);
    saveState();
    return { ok: true };
  }

  // 计算七大排行榜数据（第21章）
  function calcScores() {
    const p = state.player;
    const v = state.vehicle;
    const w = getBestWeapon();
    const bagValue = state.bag.reduce((s, i) => s + (window.GAME_DATA.ITEMS[i.name]?.val || 5) * i.count, 0);
    return {
      power: Math.round((p.attrs.str + p.attrs.agi + p.attrs.end + p.attrs.int) * 8 + w.dmg * 1.5 + v.lv * 18),
      wealth: Math.round(p.coins + bagValue * 0.6),
      vehicle: Math.round(v.lv * 110 + v.facilities.length * 25 + v.maxDef * 0.2),
      survival: Math.round(state.day * 30 + p.hp + p.maxHp * 0.5),
      hunt: Math.round(state.stats.monstersKilled * 45 + state.stats.huntCount * 12),
      life: Math.round(v.facilities.length * 32 + p.sanity + state.stats.craftCount * 14),
      charm: p.charm
    };
  }

  function calcTotalRankScore() {
    const s = calcScores();
    return Math.round((s.power + s.wealth * 0.2 + s.vehicle + s.survival) / 3);
  }

  function getLeaderboards() {
    const my = calcScores();
    const defs = [
      { key: 'power', name: '战力榜', title1: '【镇海战神】' },
      { key: 'wealth', name: '财富榜', title1: '【海域财阀】' },
      { key: 'vehicle', name: '载具榜', title1: '【无双船王】' },
      { key: 'survival', name: '生存榜', title1: '【不朽之人】' },
      { key: 'hunt', name: '猎杀榜', title1: '【深渊死神】' },
      { key: 'life', name: '生活榜', title1: '【海上享乐家】' },
      { key: 'charm', name: '魅力榜', title1: '【海域万人迷】' }
    ];
    const dayScale = 1 + (state.day - 1) * 0.14;
    return defs.map(d => {
      const list = window.GAME_DATA.LEADERBOARD_NPCS.map(npc => ({
        name: npc.name,
        score: d.key === 'charm' ? npc.charm : Math.round(npc[d.key] * dayScale),
        isMe: false
      }));
      list.push({
        name: state.isPublicIdentity ? `${state.player.name}（你）` : `幸存者#3709（你）`,
        score: my[d.key],
        isMe: true
      });
      list.sort((a, b) => b.score - a.score);
      const myRank = list.findIndex(x => x.isMe) + 1;
      return { ...d, observing: state.protectHoursLeft > 0, list, myRank, myScore: my[d.key] };
    });
  }

  // 生成严格对齐系统提示词固定格式的纯文本输出
  function buildRawPromptFormatText() {
    const p = state.player;
    const v = state.vehicle;
    const maxStam = getMaxStamina();
    const facStr = v.facilities.length ? v.facilities.join('、') : '无';
    const bagStr = state.bag.length
      ? state.bag.map(i => `${i.name}×${i.count}${i.freshLeft ? `(${i.freshLeft}h)` : ''}`).join('、')
      : '空';
    const statusParts = [];
    if (state.protectHoursLeft > 0) statusParts.push(`新手保护期（剩余${state.protectHoursLeft}小时）`);
    else statusParts.push(`${getEraLabel()}（第${state.day}天）`);
    if (p.isAnomaly) statusParts.push('异常体标记');
    if (state.activeDisaster) statusParts.push(`天灾:${state.activeDisaster.name}(${state.activeDisaster.hoursLeft}h)`);
    if (state.activeRift) statusParts.push(`深渊裂隙:${state.activeRift.type}(${state.activeRift.hoursLeft}h)`);
    if (p.injuries.length) statusParts.push(...p.injuries);
    if (p.hunger < 30) statusParts.push('饥饿虚弱(行动力减半)');
    if (p.thirst < 40) statusParts.push('渴水幻觉');

    const panel = `【角色】：姓名 ${p.name} | 性别 ${p.gender} | 天赋 ${p.talent} | 职业 ${p.profession ? p.profession : '未觉醒（第3天自动触发）'}
技能：${p.skill ? `${p.skill}（${p.skillLevel}）` : '暂未解锁'}
【载具】：Lv.${v.lv} ${v.name} | 耐久 ${v.dur}/${v.maxDur} | 防御值 ${v.def}/${v.maxDef}
设施：[${facStr}]
【生存】：生命 ${p.hp}/${p.maxHp}（种族上限，可突破至150，途径自行探索）| 饱腹 ${p.hunger}/100 | 饮水 ${p.thirst}/100 | 体温 ${p.temp} | 体力 ${p.stamina}/${maxStam} | 精神 ${p.sanity}/100
【属性】：力量 ${p.attrs.str}/${p.attrCap.str}（种族上限，可突破，途径自行探索）| 敏捷 ${p.attrs.agi}/${p.attrCap.agi}（种族上限，可突破，途径自行探索）| 耐力 ${p.attrs.end}/${p.attrCap.end}（种族上限，可突破，途径自行探索）| 智力 ${p.attrs.int}/${p.attrCap.int}（种族上限，可突破，途径自行探索）
【抗性】：寒冷 ${p.resists.cold}%/${p.resistCap}%（种族上限，可突破，途径自行探索）| 毒素 ${p.resists.poison}%/${p.resistCap}%（种族上限，可突破，途径自行探索）| 污染 ${p.resists.pollute}%/${p.resistCap}%（种族上限，可突破，途径自行探索）| 精神 ${p.resists.mental}%/${p.resistCap}%（种族上限，可突破，途径自行探索）
【社交】：魅力 ${p.charm}（种族极限±100，无法突破）| 幸运 ${p.luck}（种族极限±100，无法突破，又称运势值）
【背包】：[${bagStr}]
【货币】：${p.coins}海洋币 | 信誉分 ${p.credit}/100
【状态】：${statusParts.join(' | ')}`;

    const opts = state.options.map(o => `[${o.key}]：${o.text}`).join('\n') + '\n[D]：自由行动';
    const recentChat = state.channel.slice(-6).map(c => `【${c.type}】${c.text}`).join('\n');

    return `${panel}\n\n行动选项：\n${opts}\n\n${recentChat}\n\n【排行变动】：${state.rankAlert}`;
  }

  // 应用外部 AI 推演返回的状态增量（与本地规则安全校验结合）
  function applyAiOutcome(outcome) {
    const p = state.player;
    const v = state.vehicle;
    const deltas = [];

    if (typeof outcome.hpDelta === 'number' && outcome.hpDelta !== 0) {
      p.hp = clamp(p.hp + outcome.hpDelta, 0, p.maxHp);
      deltas.push(`生命${outcome.hpDelta > 0 ? '+' : ''}${outcome.hpDelta}`);
    }
    if (typeof outcome.hungerDelta === 'number' && outcome.hungerDelta !== 0) {
      p.hunger = clamp(p.hunger + outcome.hungerDelta, 0, 100);
      deltas.push(`饱腹${outcome.hungerDelta > 0 ? '+' : ''}${outcome.hungerDelta}`);
    }
    if (typeof outcome.thirstDelta === 'number' && outcome.thirstDelta !== 0) {
      p.thirst = clamp(p.thirst + outcome.thirstDelta, 0, 100);
      deltas.push(`饮水${outcome.thirstDelta > 0 ? '+' : ''}${outcome.thirstDelta}`);
    }
    if (typeof outcome.staminaDelta === 'number' && outcome.staminaDelta !== 0) {
      p.stamina = clamp(p.stamina + outcome.staminaDelta, 0, getMaxStamina());
      deltas.push(`体力${outcome.staminaDelta > 0 ? '+' : ''}${outcome.staminaDelta}`);
    }
    if (typeof outcome.sanityDelta === 'number' && outcome.sanityDelta !== 0) {
      p.sanity = clamp(p.sanity + outcome.sanityDelta, 0, 100);
      deltas.push(`精神${outcome.sanityDelta > 0 ? '+' : ''}${outcome.sanityDelta}`);
    }
    if (typeof outcome.coinsDelta === 'number' && outcome.coinsDelta !== 0) {
      p.coins = Math.max(0, p.coins + outcome.coinsDelta);
      deltas.push(`海洋币${outcome.coinsDelta > 0 ? '+' : ''}${outcome.coinsDelta}`);
    }
    if (typeof outcome.creditDelta === 'number' && outcome.creditDelta !== 0) {
      p.credit = clamp(p.credit + outcome.creditDelta, 0, 100);
      deltas.push(`信誉分${outcome.creditDelta > 0 ? '+' : ''}${outcome.creditDelta}`);
    }
    if (typeof outcome.raftDurDelta === 'number' && outcome.raftDurDelta !== 0) {
      v.dur = clamp(v.dur + outcome.raftDurDelta, 1, v.maxDur);
      deltas.push(`载具耐久${outcome.raftDurDelta > 0 ? '+' : ''}${outcome.raftDurDelta}`);
    }
    if (Array.isArray(outcome.itemsAdd)) {
      for (const it of outcome.itemsAdd) {
        if (it && it.name && it.count > 0) {
          addItem(it.name, it.count);
          deltas.push(`${it.name}+${it.count}`);
        }
      }
    }
    if (Array.isArray(outcome.itemsRemove)) {
      for (const it of outcome.itemsRemove) {
        if (it && it.name && it.count > 0 && removeItem(it.name, it.count)) {
          deltas.push(`${it.name}-${it.count}`);
        }
      }
    }
    if (Array.isArray(outcome.channelMessages)) {
      for (const line of outcome.channelMessages.slice(0, 5)) {
        if (typeof line === 'string' && line.trim()) {
          pushChannel('频道', line.replace(/^【?频道】?/, '').trim());
        }
      }
    }

    const hrs = clamp(Number(outcome.hoursElapsed) || 1, 0, 6);
    const notes = advanceHours(hrs);
    let text = outcome.narrative || '深海意志记录了你的抉择。';
    if (notes.length) text += '\n\n' + notes.map(n => `· ${n}`).join('\n');

    if (Array.isArray(outcome.nextOptions) && outcome.nextOptions.length >= 3) {
      state.options = [
        { key: 'A', text: outcome.nextOptions[0], action: 'ai_choice', rawChoice: outcome.nextOptions[0] },
        { key: 'B', text: outcome.nextOptions[1], action: 'ai_choice', rawChoice: outcome.nextOptions[1] },
        { key: 'C', text: outcome.nextOptions[2], action: 'ai_choice', rawChoice: outcome.nextOptions[2] }
      ];
    }

    addLog('深海意志 · AI推演', text, deltas, 'system-broadcast');
    if (p.hp <= 0) checkDeath('在深海试炼中生命归零。');
    saveState();
  }

  function exportSaveCode() {
    return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  }

  function importSaveCode(code) {
    try {
      const json = decodeURIComponent(escape(atob(code.trim())));
      const parsed = JSON.parse(json);
      if (!parsed || !parsed.player || !parsed.vehicle) return { ok: false, msg: '无效的存档码格式' };
      state = parsed;
      saveState();
      return { ok: true };
    } catch (e) {
      return { ok: false, msg: '存档码解析失败，请确认复制完整' };
    }
  }

  window.GameEngine = {
    getState: () => state,
    getMaxStamina,
    getTimeLabel,
    getDisasterCountdownDays,
    getEraLabel,
    getDiveSeconds,
    getItemCount,
    getDiscountCost,
    performAction,
    useItem,
    craftRecipe,
    upgradeVehicle,
    repairVehicle,
    travelSeaZone,
    dockFloatingIsland,
    tradeBuy,
    tradeSell,
    doIslandWork,
    attemptSteal,
    playFateRoulette,
    enterAbyssLighthouse,
    callSystemService,
    sendChannelMessage,
    getLeaderboards,
    buildRawPromptFormatText,
    applyAiOutcome,
    resetGame,
    exportSaveCode,
    importSaveCode
  };
})();
