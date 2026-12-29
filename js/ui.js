// 无尽之海·深渊纪元 - 微信 H5 触控交互与面板渲染层
(function () {
  let currentTab = 'tab-story';
  let currentCraftCat = 'all';
  let currentSocialSub = 'channel';
  let showRawFormat = false;
  let busy = false;

  const MERCHANT_GOODS = {
    '浮岛商店': [
      { name: '纯净淡水', price: 18 },
      { name: '烤鱼', price: 22 },
      { name: '基础医疗包', price: 50 },
      { name: '撬锁工具组', price: 85 },
      { name: '浓缩燃料', price: 80 },
      { name: '基础属性药剂', price: 240 }
    ],
    '盐风商会': [
      { name: '纯净淡水', price: 14 },
      { name: '海盐', price: 12 },
      { name: '漂流罐头', price: 32 },
      { name: '盐风麦酒', price: 42 },
      { name: '基础医疗包', price: 42 }
    ],
    '拾荒者联盟': [
      { name: '废弃金属零件', price: 13 },
      { name: '撬锁工具组', price: 72 },
      { name: '密封补给箱', price: 88 },
      { name: '密码片段', price: 95 },
      { name: '居民证', price: 250 }
    ],
    '深渊商会': [
      { name: '抗毒血清', price: 115 },
      { name: '海妖之泪', price: 280 },
      { name: '深渊战刃', price: 520 },
      { name: '属性精华', price: 2600 },
      { name: '复活币', price: 4800 }
    ]
  };

  function el(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const box = el('toast-container');
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = msg;
    box.appendChild(div);
    setTimeout(() => {
      div.remove();
    }, 2400);
  }

  function openModal(title, htmlContent) {
    el('modal-title').textContent = title;
    el('modal-body').innerHTML = htmlContent;
    el('modal-overlay').classList.remove('hidden');
  }

  function closeModal() {
    el('modal-overlay').classList.add('hidden');
  }

  function switchTab(tabId) {
    currentTab = tabId;
    document.querySelectorAll('.tab-pane').forEach(p => {
      p.classList.toggle('active', p.id === tabId);
    });
    document.querySelectorAll('#bottom-nav .nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    renderAll();
  }

  // 主渲染入口
  function renderAll() {
    const st = window.GameEngine.getState();
    renderTopAndSurvival(st);
    renderSeaHud(st);
    if (currentTab === 'tab-story') renderStoryTab(st);
    else if (currentTab === 'tab-status') renderStatusTab(st);
    else if (currentTab === 'tab-craft') renderCraftTab(st);
    else if (currentTab === 'tab-world') renderWorldTab(st);
    else if (currentTab === 'tab-social') renderSocialTab(st);
  }

  function renderTopAndSurvival(st) {
    const p = st.player;
    const maxStam = window.GameEngine.getMaxStamina();
    const wIcon = window.GAME_DATA.WEATHERS[st.weather]?.icon || '⛅';

    el('zone-badge').textContent = `${st.zone} · ${window.GameEngine.getEraLabel()}`;
    el('time-weather').textContent = `${window.GameEngine.getTimeLabel()} · ${wIcon}${st.weather}`;

    const protectEl = el('protect-pill');
    if (st.protectHoursLeft > 0) {
      protectEl.textContent = `保护期 ${st.protectHoursLeft}h`;
      protectEl.classList.remove('hidden');
    } else {
      protectEl.classList.add('hidden');
    }

    const disEl = el('disaster-pill');
    if (st.activeRift) {
      disEl.textContent = `裂隙 ${st.activeRift.hoursLeft}h`;
    } else if (st.activeDisaster) {
      disEl.textContent = `${st.activeDisaster.name} ${st.activeDisaster.hoursLeft}h`;
    } else {
      disEl.textContent = `天灾 ${window.GameEngine.getDisasterCountdownDays()}天`;
    }

    // 生存六维条
    el('val-hp').textContent = `${p.hp}/${p.maxHp}`;
    el('bar-hp').style.width = `${Math.min(100, (p.hp / p.maxHp) * 100)}%`;

    el('val-hunger').textContent = `${p.hunger}/100`;
    el('bar-hunger').style.width = `${p.hunger}%`;

    el('val-thirst').textContent = `${p.thirst}/100`;
    el('bar-thirst').style.width = `${p.thirst}%`;

    el('val-stamina').textContent = `${p.stamina}/${maxStam}`;
    el('bar-stamina').style.width = `${Math.min(100, (p.stamina / maxStam) * 100)}%`;

    el('val-sanity').textContent = `${p.sanity}/100`;
    el('bar-sanity').style.width = `${p.sanity}%`;

    const tempWarn = p.temp !== '正常' ? `⚠️${p.temp}` : '正常';
    el('val-temp').textContent = `🌡 体温: ${tempWarn}`;
    el('val-coins').textContent = `🪙 ${p.coins} 海洋币`;
    el('val-credit').textContent = `⚖ 信誉: ${p.credit}/100`;

    // 红点提醒
    el('dot-world').classList.toggle('hidden', !st.currentEncounter);
  }

  function renderSeaHud(st) {
    const v = st.vehicle;
    el('raft-hud').textContent = `Lv.${v.lv} ${v.name} · 耐久 ${v.dur}/${v.maxDur} · 防御 ${v.def}/${v.maxDef}`;
    const aiOn = window.AbyssAI.isReady();
    const modeEl = el('engine-hud');
    modeEl.textContent = aiOn ? '✦ AI深海意志' : '本地引擎';
    modeEl.classList.toggle('ai-on', aiOn);

    let locTxt = `📍 ${st.seaZone}`;
    if (st.currentEncounter) {
      const eName = st.currentEncounter.data?.name || st.currentEncounter.data?.family || '特殊遭遇';
      locTxt += ` · 【${eName}】`;
    }
    el('loc-hud').textContent = locTxt;

    // 海面快捷交互浮标
    const targetBox = el('sea-quick-targets');
    if (st.isDead) {
      targetBox.innerHTML = '';
      return;
    }
    const btns = [];
    if (st.currentEncounter?.type === 'dolphin') {
      btns.push(`<button type="button" class="sea-target-btn" data-quick="befriend_dolphin">🐬 抚摸海豚</button>`);
    } else if (st.currentEncounter?.type === 'monster') {
      btns.push(`<button type="button" class="sea-target-btn" data-quick="fight_monster">⚔️ 迎战${esc(st.currentEncounter.data.name)}</button>`);
    } else {
      for (const t of (st.seaTargets || [])) {
        const act = t.id === 'fish' ? 'spear_fish' : (t.id === 'dolphin' ? 'observe' : 'scavenge');
        btns.push(`<button type="button" class="sea-target-btn" data-quick="${act}">${esc(t.label)}</button>`);
      }
    }
    targetBox.innerHTML = btns.join('');
  }

  function renderStoryTab(st) {
    const rawBox = el('raw-format-box');
    const toggleBtn = el('btn-raw-toggle');
    toggleBtn.textContent = showRawFormat ? '图形卡片视图' : '标准文本格式';
    if (showRawFormat) {
      rawBox.textContent = window.GameEngine.buildRawPromptFormatText();
      rawBox.classList.remove('hidden');
    } else {
      rawBox.classList.add('hidden');
    }

    // 渲染最近5条剧情日志（最新在最下方方便阅读，或倒序？按时间顺序展示最近4条最符合模拟器阅读直觉）
    const recentLogs = st.logs.slice(-4);
    el('story-feed').innerHTML = recentLogs.map(item => {
      const pills = (item.deltas || []).map(d => {
        const isLoss = /-|扣|损|消耗|中毒|伤|死/.test(d) && !/\+/.test(d);
        const isGain = /\+|获得|解锁|觉醒|回满|晋升/.test(d);
        return `<span class="delta-pill ${isGain ? 'gain' : (isLoss ? 'loss' : '')}">${esc(d)}</span>`;
      }).join('');
      return `<article class="story-entry ${esc(item.style || '')}">
        <div class="entry-meta">
          <span class="entry-tag">【${esc(item.tag)}】</span>
          <span>${esc(item.time)}</span>
        </div>
        <div class="entry-body">${esc(item.text)}</div>
        ${pills ? `<div class="entry-deltas">${pills}</div>` : ''}
      </article>`;
    }).join('');

    el('rank-alert-box').textContent = `【排行变动】：${st.rankAlert}`;

    // 行动选项
    const optBox = el('options-list');
    if (st.isDead) {
      optBox.innerHTML = `<button type="button" class="danger-btn" id="btn-dead-restart" style="width:100%;padding:11px;">☠ 灵魂已消散 · 点击重新开启无尽之海轮回</button>`;
      const rb = el('btn-dead-restart');
      if (rb) rb.onclick = () => { window.GameEngine.resetGame(); renderAll(); showToast('已开启新轮回'); };
    } else {
      optBox.innerHTML = st.options.map((o, idx) => `
        <button type="button" class="opt-btn" data-opt-idx="${idx}" ${busy ? 'disabled' : ''}>
          <span class="opt-key">[${esc(o.key)}]</span>
          <span>${esc(o.text)}</span>
        </button>
      `).join('');
    }

    // 频道迷你列表（最新6条）
    el('channel-mini-list').innerHTML = st.channel.slice(-6).map(renderChatLine).join('');
  }

  function renderChatLine(c) {
    const cls = c.type === '世界' ? 'chat-world' : (c.type === '区域' ? 'chat-region' : (c.realName ? 'chat-realname' : ''));
    return `<div class="chat-line ${cls}"><span class="chat-tag">【${esc(c.type)}】</span>${esc(c.text)}</div>`;
  }

  function renderStatusTab(st) {
    const p = st.player;
    const creditTier = p.credit >= 90 ? '信用优秀（手续费减免10%）'
      : p.credit >= 70 ? '信用良好'
      : p.credit >= 50 ? '信用一般（售价+10%）'
      : p.credit >= 30 ? '信用较差（售价+30%）'
      : '严重失信（红名驱逐）';

    const statusTags = [];
    if (st.protectHoursLeft > 0) statusTags.push(`新手保护期(${st.protectHoursLeft}h)`);
    if (p.isAnomaly) statusTags.push('⚠️异常体(突破种族上限)');
    if (p.disguise) statusTags.push(`伪装:${p.disguise.name}(${p.disguise.hoursLeft}h)`);
    if (p.injuries.length) statusTags.push(...p.injuries.map(i => `🩸${i}`));
    if (!statusTags.length) statusTags.push('健康存活');

    el('character-detail-box').innerHTML = `
      <div class="panel-card">
        <div class="card-head">
          <span>角色状态面板 · ${esc(p.name)}（${esc(p.gender)}）</span>
          <span class="hint-text">${esc(p.activeTitle || '暂无称号')}</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);display:flex;flex-direction:column;gap:4px;">
          <div><strong style="color:var(--text-main);">天赋：</strong>${esc(p.talent)}</div>
          <div><strong style="color:var(--text-main);">职业：</strong>${p.profession ? `<span style="color:var(--accent-teal);font-weight:700;">${esc(p.profession)}</span> · 技能【${esc(p.skill)}（${esc(p.skillLevel)}）】` : '未觉醒（第3天自动触发）'}</div>
          <div><strong style="color:var(--text-main);">潜水极限：</strong>${window.GameEngine.getDiveSeconds()} 秒 | <strong style="color:var(--text-main);">信用评级：</strong>${creditTier}</div>
          <div><strong style="color:var(--text-main);">当前状态：</strong>${esc(statusTags.join(' | '))}</div>
        </div>

        <div style="margin-top:10px;font-size:12px;color:var(--accent-cyan);font-weight:700;">四大战斗属性（可突破至15，途径自行探索）</div>
        <div class="attr-grid">
          <div class="attr-item">
            <div class="attr-name"><span>力量</span><span class="attr-val">${p.attrs.str}/${p.attrCap.str}</span></div>
            <div class="attr-note">+${Math.round(p.attrs.str * 5)}%近战伤害 / +${Math.round(p.attrs.str * 3)}%修船</div>
          </div>
          <div class="attr-item">
            <div class="attr-name"><span>敏捷</span><span class="attr-val">${p.attrs.agi}/${p.attrCap.agi}</span></div>
            <div class="attr-note">+${Math.round(p.attrs.agi * 5)}%闪避 / 暴击+${Math.round(5 + p.attrs.agi * 2)}%</div>
          </div>
          <div class="attr-item">
            <div class="attr-name"><span>耐力</span><span class="attr-val">${p.attrs.end}/${p.attrCap.end}</span></div>
            <div class="attr-note">体力上限 ${window.GameEngine.getMaxStamina()} / +${Math.round(p.attrs.end * 3)}%异常抵抗</div>
          </div>
          <div class="attr-item">
            <div class="attr-name"><span>智力</span><span class="attr-val">${p.attrs.int}/${p.attrCap.int}</span></div>
            <div class="attr-note">+${Math.round(p.attrs.int * 5)}%制造速度 / 炮台加成</div>
          </div>
        </div>

        <div style="margin-top:10px;font-size:12px;color:var(--accent-cyan);font-weight:700;">四大抗性 & 社交属性</div>
        <div class="attr-grid">
          <div class="attr-item">
            <div class="attr-name"><span>寒冷 / 毒素抗性</span><span class="attr-val">${p.resists.cold}% / ${p.resists.poison}%</span></div>
            <div class="attr-note">种族上限 ${p.resistCap}%（可突破至75%）</div>
          </div>
          <div class="attr-item">
            <div class="attr-name"><span>污染 / 精神抗性</span><span class="attr-val">${p.resists.pollute}% / ${p.resists.mental}%</span></div>
            <div class="attr-note">种族上限 ${p.resistCap}%（可突破至75%）</div>
          </div>
          <div class="attr-item">
            <div class="attr-name"><span>魅力值</span><span class="attr-val">${p.charm}</span></div>
            <div class="attr-note">种族极限 ±100（无法突破）</div>
          </div>
          <div class="attr-item">
            <div class="attr-name"><span>幸运（运势值）</span><span class="attr-val">${p.luck}</span></div>
            <div class="attr-note">种族极限 ±100（影响宝盒越级与轮盘）</div>
          </div>
        </div>
      </div>
    `;

    // 背包渲染
    const canSell = st.currentEncounter?.type === 'island' || st.currentEncounter?.type === 'merchant';
    if (!st.bag.length) {
      el('bag-list').innerHTML = `<div class="hint-text" style="padding:12px;text-align:center;">背包空空如也，快去打捞漂流物或捕鱼吧。</div>`;
      return;
    }

    el('bag-list').innerHTML = st.bag.map(slot => {
      const meta = window.GAME_DATA.ITEMS[slot.name] || { rarity: 'white', desc: '海上物资', val: 5 };
      const usable = ['food', 'drink', 'med', 'potion', 'box', 'pack', 'special'].includes(meta.cat);
      const actionLabel = meta.cat === 'box' ? '开启' : (meta.cat === 'food' || meta.cat === 'drink' ? '食用' : '使用');
      return `
        <div class="bag-item">
          <div class="bag-info">
            <div class="bag-title">
              <span class="rarity-${meta.rarity || 'white'}">${esc(slot.name)} ×${slot.count}</span>
              ${slot.freshLeft ? `<span class="fresh-tag">⏳ ${slot.freshLeft}h腐败</span>` : ''}
            </div>
            <div class="bag-desc">${esc(meta.desc)}</div>
          </div>
          <div class="bag-actions">
            ${usable ? `<button type="button" class="secondary-btn" data-use-item="${esc(slot.name)}">${actionLabel}</button>` : ''}
            ${canSell ? `<button type="button" class="mini-btn" data-sell-item="${esc(slot.name)}">出售</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderCraftTab(st) {
    const v = st.vehicle;
    const curMeta = window.GAME_DATA.VEHICLES[v.lv];
    const nextMeta = window.GAME_DATA.VEHICLES[v.lv + 1];
    const maxSlots = curMeta.slots + 2;

    let nextHtml = `<div class="hint-text" style="margin-top:8px;">已建成无尽之海终极传奇【Lv.10 永恒方舟】！</div>`;
    if (nextMeta) {
      const discCost = window.GameEngine.getDiscountCost(nextMeta.cost);
      const costParts = Object.entries(discCost).map(([k, n]) => `${k}×${n}(有${window.GameEngine.getItemCount(k)})`);
      if (nextMeta.coins) costParts.push(`海洋币×${nextMeta.coins}`);
      nextHtml = `
        <div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(255,255,255,0.1);">
          <div style="font-size:12.5px;font-weight:600;color:var(--accent-gold);">下一级：Lv.${nextMeta.lv} ${esc(nextMeta.name)}（${nextMeta.size} · 设施槽 ${nextMeta.slots}）</div>
          <div style="font-size:11.5px;color:var(--text-muted);margin:3px 0;">解锁：${esc(nextMeta.unlock)}</div>
          <div style="font-size:11.5px;color:var(--accent-teal);margin-bottom:8px;">所需材料：${esc(costParts.join('、'))}</div>
          <div class="btn-row">
            <button type="button" class="primary-btn" id="btn-upgrade-vehicle">升级载具</button>
            <button type="button" class="secondary-btn" id="btn-repair-vehicle">木材×2 修补耐久</button>
          </div>
        </div>
      `;
    }

    el('vehicle-detail-box').innerHTML = `
      <div class="panel-card">
        <div class="card-head">
          <span>Lv.${v.lv} ${esc(v.name)}（平台 ${curMeta.size}）</span>
          <span class="hint-text">动力：${esc(v.energyMode)}</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);display:flex;flex-direction:column;gap:4px;">
          <div>船体耐久：<strong style="color:var(--text-main);">${v.dur}/${v.maxDur}</strong> | 领地力场防御：<strong style="color:var(--accent-cyan);">${v.def}/${v.maxDef}</strong></div>
          <div>已装设施（${v.facilities.length}/${maxSlots}，含2个边缘挂载位）：<strong style="color:var(--text-main);">${v.facilities.length ? esc(v.facilities.join('、')) : '暂无设施'}</strong></div>
        </div>
        ${nextHtml}
      </div>
    `;

    const upBtn = el('btn-upgrade-vehicle');
    if (upBtn) upBtn.onclick = () => {
      const res = window.GameEngine.upgradeVehicle();
      showToast(res.msg);
      renderAll();
    };
    const repBtn = el('btn-repair-vehicle');
    if (repBtn) repBtn.onclick = () => {
      const res = window.GameEngine.repairVehicle();
      showToast(res.msg);
      renderAll();
    };

    // 蓝图配方列表
    const recipes = window.GAME_DATA.RECIPES.filter(r => {
      if (r.hiddenReq && !st.silentPerks.hiddenBlueprintUnlocked) return false;
      if (currentCraftCat !== 'all' && r.cat !== currentCraftCat) return false;
      return true;
    });

    el('craft-list').innerHTML = recipes.map(r => {
      const disc = window.GameEngine.getDiscountCost(r.cost);
      let enough = true;
      const costTxt = Object.entries(disc).map(([k, n]) => {
        const have = window.GameEngine.getItemCount(k);
        if (have < n) enough = false;
        return `${k} ${have}/${n}`;
      }).join(' · ');

      return `
        <div class="craft-card">
          <div style="flex:1;">
            <div style="font-size:13px;font-weight:600;">${esc(r.name)} ${r.minLv ? `<span class="hint-text">(需Lv.${r.minLv})</span>` : ''}</div>
            <div class="bag-desc">${esc(r.desc)}</div>
            <div class="craft-cost ${enough ? '' : 'lack'}">消耗：${esc(costTxt)} · 体力 ${r.stamina}</div>
          </div>
          <button type="button" class="secondary-btn" data-craft-id="${esc(r.id)}">制造</button>
        </div>
      `;
    }).join('');
  }

  function renderWorldTab(st) {
    const zInfo = window.GAME_DATA.SEA_ZONES[st.seaZone];
    el('world-current-box').innerHTML = `
      <div class="panel-card">
        <div class="card-head">
          <span>当前海域 · ${esc(st.seaZone)}</span>
          <span class="hint-text">区服存活率 ${st.zoneAlivePct}%</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);">${esc(zInfo?.desc || '')}</div>
        <div class="btn-row" style="margin-top:9px;">
          <button type="button" class="primary-btn" id="btn-world-sail">扬帆远航探索 (2h)</button>
          ${st.discoveredIslands.length && st.currentEncounter?.type !== 'island'
            ? `<button type="button" class="secondary-btn" id="btn-dock-island">驶入【${esc(st.discoveredIslands[0])}】</button>`
            : ''}
        </div>
      </div>
    `;

    const sailBtn = el('btn-world-sail');
    if (sailBtn) sailBtn.onclick = () => {
      const res = window.GameEngine.performAction('sail_explore');
      if (!res.ok) showToast(res.msg);
      else showToast('已完成海域航行探索');
      renderAll();
    };
    const dockBtn = el('btn-dock-island');
    if (dockBtn) dockBtn.onclick = () => {
      const res = window.GameEngine.dockFloatingIsland();
      showToast(res.msg);
      renderAll();
    };

    // 据点 / 商人 / 命运之船 / 深渊灯塔 深度交互区
    const enc = st.currentEncounter;
    const sBox = el('station-interact-box');
    if (!enc) {
      sBox.innerHTML = '';
    } else if (enc.type === 'island') {
      const goods = MERCHANT_GOODS['浮岛商店'];
      sBox.innerHTML = `
        <div class="panel-card" style="border-color:var(--border-glow);">
          <div class="card-head">
            <span>🏝 ${esc(enc.data.name)}（绝对安全区）</span>
            <span class="hint-text">已停泊 ${st.islandDockHours}h (10币/h)</span>
          </div>
          <div class="btn-row" style="margin-bottom:10px;">
            <button type="button" class="secondary-btn" id="btn-isl-board">查看天灾公告板</button>
            <button type="button" class="secondary-btn" id="btn-isl-work">凭伪装卡打工(2h)</button>
            <button type="button" class="secondary-btn" id="btn-isl-repair">请求船坞免费维修</button>
            <button type="button" class="danger-btn" data-steal="浮岛商店">顺手牵羊(30%)</button>
            <button type="button" class="mini-btn" id="btn-isl-corner">角落货架:临时工卡(50币)</button>
          </div>
          <div style="font-size:12px;color:var(--accent-cyan);margin-bottom:6px;font-weight:600;">浮岛系统商店（背包内可出售物资变现）</div>
          <div class="craft-list">
            ${goods.map(g => `
              <div class="craft-card">
                <div>
                  <div style="font-weight:600;">${esc(g.name)}</div>
                  <div class="bag-desc">${esc(window.GAME_DATA.ITEMS[g.name]?.desc || '')}</div>
                </div>
                <button type="button" class="secondary-btn" data-buy-vendor="浮岛商店" data-buy-item="${esc(g.name)}" data-buy-price="${g.price}">${g.price} 币购买</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      el('btn-isl-board').onclick = () => { window.GameEngine.performAction('island_walk'); renderAll(); showToast('已查阅浮岛公告板'); };
      el('btn-isl-work').onclick = () => { const r = window.GameEngine.doIslandWork(); showToast(r.msg); renderAll(); };
      el('btn-isl-repair').onclick = () => { const r = window.GameEngine.performAction('free_local', '请求免费维修'); if (r.msg) showToast(r.msg); else showToast('已向船坞提交维修请求'); renderAll(); };
      el('btn-isl-corner').onclick = () => { const r = window.GameEngine.tradeBuy('浮岛商店', '临时工卡', 50); showToast(r.msg); renderAll(); };
    } else if (enc.type === 'merchant') {
      const fam = enc.data.family;
      const fav = st.merchants[fam] || 0;
      const tier = fav >= 100 ? '挚友' : fav >= 81 ? '信任' : fav >= 61 ? '友善' : fav >= 41 ? '中立' : fav >= 21 ? '冷淡' : '陌生人';
      const stealPct = fam === '深渊商会' ? '0%' : (fam === '盐风商会' ? '40%' : '50%');
      const goods = MERCHANT_GOODS[fam] || MERCHANT_GOODS['盐风商会'];
      sBox.innerHTML = `
        <div class="panel-card" style="border-color:var(--accent-gold);">
          <div class="card-head">
            <span>⛵ 流浪商船 · ${esc(fam)}</span>
            <span class="hint-text">家族好感：${fav}（${tier}）</span>
          </div>
          <div class="bag-desc" style="margin-bottom:8px;">
            ${fam === '深渊商会' ? '主营违禁品与神兵，海洋币不足时自动触发“以命抵债”（扣10点生命上限）！与盐风商会好感互相抵消。' : '支持购买稀有补给（你也可切换到「角色/背包」向商船出售物资）。'}
          </div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button type="button" class="danger-btn" data-steal="${esc(fam)}">冒险行窃（成功率 ${stealPct}）</button>
            <button type="button" class="mini-btn" id="btn-leave-merch">驶离商船</button>
          </div>
          <div class="craft-list">
            ${goods.map(g => `
              <div class="craft-card">
                <div>
                  <div style="font-weight:600;">${esc(g.name)}</div>
                  <div class="bag-desc">${esc(window.GAME_DATA.ITEMS[g.name]?.desc || '')}</div>
                </div>
                <button type="button" class="secondary-btn" data-buy-vendor="${esc(fam)}" data-buy-item="${esc(g.name)}" data-buy-price="${g.price}">${g.price} 币</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      el('btn-leave-merch').onclick = () => { window.GameEngine.performAction('leave_station'); renderAll(); };
    } else if (enc.type === 'fateship') {
      sBox.innerHTML = `
        <div class="panel-card" style="border-color:var(--accent-purple);">
          <div class="card-head"><span>🎰 独立奇遇 · 命运之船</span><span class="hint-text">当前运势：${st.player.luck}</span></div>
          <div class="bag-desc" style="margin-bottom:10px;">船长立于黄金轮盘旁：“运气面前，人人平等。”转动命运轮盘将消耗8点运势值，可能直接赢取金色【利维坦胃石】，也可能遭受厄运反噬。</div>
          <div class="btn-row">
            <button type="button" class="primary-btn" id="btn-spin-fate">转动命运轮盘</button>
            <button type="button" class="secondary-btn" id="btn-leave-fate">礼貌退船离开</button>
          </div>
        </div>
      `;
      el('btn-spin-fate').onclick = () => { window.GameEngine.playFateRoulette(); renderAll(); showToast('命运轮盘已落定！请回航志查看'); };
      el('btn-leave-fate').onclick = () => { window.GameEngine.performAction('leave_station'); renderAll(); };
    } else if (enc.type === 'lighthouse') {
      sBox.innerHTML = `
        <div class="panel-card" style="border-color:var(--accent-teal);">
          <div class="card-head"><span>🗼 古老禁地 · 深渊灯塔</span><span class="hint-text">已进入 ${st.stats.lighthouseVisits}/3 次</span></div>
          <div class="bag-desc" style="margin-bottom:10px;">比深海意志更古老的绝对安全区。踏入即可获得24小时绝对安全并回满生命/体力/精神、清除全部伤病，但灯塔会动态拿走你珍贵的事物（注意：第4次踏入将被永久拿走“名字”）。</div>
          <div class="btn-row">
            <button type="button" class="primary-btn" id="btn-enter-lh">支付代价踏入灯塔</button>
            <button type="button" class="secondary-btn" id="btn-leave-lh">转身驶离</button>
          </div>
        </div>
      `;
      el('btn-enter-lh').onclick = () => { window.GameEngine.enterAbyssLighthouse(); renderAll(); showToast('已在深渊灯塔度过24小时绝对安全'); };
      el('btn-leave-lh').onclick = () => { window.GameEngine.performAction('leave_station'); renderAll(); };
    } else {
      sBox.innerHTML = '';
    }

    // 特殊海域导航列表
    const zones = Object.entries(window.GAME_DATA.SEA_ZONES);
    el('world-locations-box').innerHTML = `
      <div class="panel-card">
        <div class="card-head"><span>特殊海域海图</span><span class="hint-text">航行切换消耗体力与2小时</span></div>
        <div class="craft-list">
          ${zones.map(([zName, zMeta]) => `
            <div class="craft-card">
              <div>
                <div style="font-weight:600;">${esc(zName)} <span class="hint-text">危险度 ${'★'.repeat(zMeta.risk)}</span></div>
                <div class="bag-desc">${esc(zMeta.desc)}</div>
              </div>
              <button type="button" class="secondary-btn" data-travel-zone="${esc(zName)}" ${st.seaZone === zName ? 'disabled' : ''}>${st.seaZone === zName ? '当前所在' : '前往'}</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderSocialTab(st) {
    el('social-channel-view').classList.toggle('hidden', currentSocialSub !== 'channel');
    el('social-ranks-view').classList.toggle('hidden', currentSocialSub !== 'ranks');
    el('social-system-view').classList.toggle('hidden', currentSocialSub !== 'system');

    if (currentSocialSub === 'channel') {
      el('chat-quota-hint').textContent = `今日免费: ${st.chatFreeLeft}/3（超出10币/条）`;
      el('channel-full-list').innerHTML = st.channel.slice().reverse().map(renderChatLine).join('');
    } else if (currentSocialSub === 'ranks') {
      const boards = window.GameEngine.getLeaderboards();
      if (st.protectHoursLeft > 0) {
        el('social-ranks-view').innerHTML = `
          <div class="panel-card">
            <div class="card-head"><span>全服七大排行榜 · 观测中</span><span class="hint-text">剩余 ${st.protectHoursLeft}h 首次结算</span></div>
            <div class="rank-alert-card" style="margin-bottom:10px;">
              第0-72小时新手保护期内，所有排行榜对外显示“观测中，暂无数据”，后台实时记录你的行为积分。72小时结束瞬间将发放【新手领航者】专属奖励！
            </div>
            <div class="craft-list">
              ${boards.map(b => `
                <div class="craft-card">
                  <div>
                    <div style="font-weight:600;">${esc(b.name)}（榜首称号 ${esc(b.title1)}）</div>
                    <div class="bag-desc">状态：观测中，暂无公开排名数据</div>
                  </div>
                  <span class="badge badge-zone">后台估值 ${b.myScore}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      } else {
        el('social-ranks-view').innerHTML = boards.map(b => `
          <div class="panel-card" style="margin-bottom:8px;">
            <div class="card-head">
              <span>🏆 ${esc(b.name)} · 榜首 ${esc(b.title1)}</span>
              <span class="hint-text">你的排名：第 ${b.myRank} 名</span>
            </div>
            <div class="channel-list">
              ${b.list.map((row, i) => `
                <div class="chat-line ${row.isMe ? 'chat-realname' : ''}" style="display:flex;justify-content:space-between;">
                  <span>#${i + 1} ${esc(row.name)}</span>
                  <strong>${row.score} 分</strong>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('');
      }
    } else if (currentSocialSub === 'system') {
      const mult = st.activeDisaster ? 2 : 1;
      el('social-system-view').innerHTML = `
        <div class="panel-card">
          <div class="card-head"><span>深海意志 · 有偿服务终端</span><span class="hint-text">“所有服务明码标价，暗箱回扣概不退还”</span></div>
          <div class="bag-desc" style="margin-bottom:10px;">天灾危险期所有服务费自动翻倍。深海意志从不否认吃回扣，只会告诉你：“规则如此。”</div>
          <div class="craft-list">
            <div class="craft-card">
              <div>
                <div style="font-weight:600;">🔮 月度天灾模糊预言</div>
                <div class="bag-desc">提前感知下一次月度天灾的大致类型（精确攻略需另购，系统拆单收费）。</div>
              </div>
              <button type="button" class="secondary-btn" data-sys-srv="prophecy">${60 * mult} 币呼叫</button>
            </div>
            <div class="craft-card">
              <div>
                <div style="font-weight:600;">🔍 背包海藻/食材毒性鉴定</div>
                <div class="bag-desc">剔除潜在毒性并+3%毒素抗性（若扫出高稀有度物资会自动加扣回扣差价）。</div>
              </div>
              <button type="button" class="secondary-btn" data-sys-srv="appraise">${25 * mult} 币起</button>
            </div>
            <div class="craft-card">
              <div>
                <div style="font-weight:600;">🌀 紧急空间脱离</div>
                <div class="bag-desc">立刻强制脱离当前海怪或危险据点（传送颠簸会随机丢失1件背包物品）。</div>
              </div>
              <button type="button" class="danger-btn" data-sys-srv="escape">${100 * mult} 币脱离</button>
            </div>
          </div>
        </div>
      `;
    }
  }

  // 处理玩家点击选项 A/B/C 或自由行动 D（自动衔接 AI 或本地规则引擎）
  async function triggerPlayerChoice(actionType, labelText) {
    if (busy) return;
    const aiCfg = window.AbyssAI.getConfig();
    const useAi = window.AbyssAI.isReady() && (actionType === 'free' || actionType === 'ai_choice' || aiCfg.driveAllActions);

    if (useAi) {
      busy = true;
      renderAll();
      showToast('深海意志正在推演你的命运...');
      try {
        const outcome = await window.AbyssAI.runInference(labelText);
        window.GameEngine.applyAiOutcome(outcome);
        busy = false;
        renderAll();
        el('main-view').scrollTop = 0;
        return;
      } catch (err) {
        busy = false;
        showToast(`AI接口未响应(${err.message.slice(0, 28)})，已无缝切换本地规则引擎结算`);
      }
    }

    const res = actionType === 'free' || actionType === 'ai_choice'
      ? window.GameEngine.performAction('free_local', labelText)
      : window.GameEngine.performAction(actionType, labelText);

    if (!res.ok && res.msg) {
      showToast(res.msg);
    }
    renderAll();
  }

  // 设置、存档导出导入与 AI 配置弹窗
  function openSettingsModal() {
    const cfg = window.AbyssAI.getConfig();
    openModal('⚙ 系统设置 · 存档 · AI深海意志', `
      <div class="form-group">
        <label style="color:var(--accent-cyan);font-weight:700;">一、可选 AI 大模型实时推演（不填也可离线畅玩完整规则）</label>
        <div class="btn-row" style="margin:4px 0;">
          <button type="button" class="chip-btn" data-preset="deepseek">DeepSeek</button>
          <button type="button" class="chip-btn" data-preset="siliconflow">硅基流动</button>
          <button type="button" class="chip-btn" data-preset="gemini">Gemini</button>
          <button type="button" class="chip-btn" data-preset="openai">OpenAI</button>
        </div>
      </div>
      <div class="form-group">
        <label><input type="checkbox" id="cfg-ai-enable" ${cfg.enabled ? 'checked' : ''} /> 启用 AI 大模型扮演“深海意志”</label>
        <label><input type="checkbox" id="cfg-ai-all" ${cfg.driveAllActions ? 'checked' : ''} /> 所有选项均由 AI 推演（不勾选则仅 [D]自由行动 走 AI）</label>
      </div>
      <div class="form-group">
        <label>API 接口地址 (Chat Completions URL)</label>
        <input type="text" id="cfg-ai-url" value="${esc(cfg.endpoint)}" />
      </div>
      <div class="form-group">
        <label>API Key（仅保存在你的手机微信本地浏览器，不上传任何第三方）</label>
        <input type="password" id="cfg-ai-key" value="${esc(cfg.apiKey)}" placeholder="sk-..." />
      </div>
      <div class="form-group">
        <label>模型名称 (Model)</label>
        <input type="text" id="cfg-ai-model" value="${esc(cfg.model)}" />
      </div>
      <button type="button" class="primary-btn" id="btn-save-ai" style="padding:8px;">保存 AI 配置</button>

      <div style="border-top:1px dashed rgba(255,255,255,0.12);padding-top:10px;margin-top:4px;" class="form-group">
        <label style="color:var(--accent-cyan);font-weight:700;">二、微信本地存档备份与迁移（游戏每次操作已自动存档）</label>
        <div class="btn-row">
          <button type="button" class="secondary-btn" id="btn-export-save">复制存档码到剪贴板</button>
          <button type="button" class="secondary-btn" id="btn-import-save">导入存档码</button>
          <button type="button" class="danger-btn" id="btn-reset-game">重开新局</button>
        </div>
        <textarea id="save-code-area" rows="3" placeholder="点击导出获取存档码，或粘贴存档码后点击导入..." style="margin-top:6px;"></textarea>
      </div>
    `);

    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.onclick = () => {
        const p = window.AbyssAI.PRESETS[btn.dataset.preset];
        if (p) {
          el('cfg-ai-url').value = p.endpoint;
          el('cfg-ai-model').value = p.model;
          showToast(`已填入 ${p.name} 接口模板`);
        }
      };
    });

    el('btn-save-ai').onclick = () => {
      window.AbyssAI.saveConfig({
        enabled: el('cfg-ai-enable').checked,
        driveAllActions: el('cfg-ai-all').checked,
        endpoint: el('cfg-ai-url').value.trim(),
        apiKey: el('cfg-ai-key').value.trim(),
        model: el('cfg-ai-model').value.trim()
      });
      renderAll();
      closeModal();
      showToast('AI 引擎配置已保存');
    };

    el('btn-export-save').onclick = () => {
      const code = window.GameEngine.exportSaveCode();
      el('save-code-area').value = code;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(code).then(() => showToast('存档码已复制，可粘贴到微信收藏备份！'));
      } else {
        el('save-code-area').select();
        document.execCommand('copy');
        showToast('存档码已生成并复制！');
      }
    };

    el('btn-import-save').onclick = () => {
      const code = el('save-code-area').value;
      const res = window.GameEngine.importSaveCode(code);
      if (res.ok) {
        closeModal();
        renderAll();
        showToast('存档恢复成功！');
      } else {
        showToast(res.msg);
      }
    };

    el('btn-reset-game').onclick = () => {
      window.GameEngine.resetGame();
      closeModal();
      renderAll();
      showToast('已重置回大灾变第1天起点');
    };
  }

  // 微信分享生存战报卡片
  function openSharePoster() {
    const st = window.GameEngine.getState();
    const p = st.player;
    const v = st.vehicle;
    const summary = `【无尽之海·深渊纪元】生存战报
区服：${st.zone}（${window.GameEngine.getEraLabel()} · 第${st.day}天）
幸存者：${p.name} ${p.activeTitle || ''}
职业：${p.profession || '未觉醒'} | 天赋：海洋眷顾
载具：Lv.${v.lv} ${v.name}（设施 ${v.facilities.length} 座）
生存：生命 ${p.hp}/${p.maxHp} | 精神 ${p.sanity}/100
资产：${p.coins} 海洋币 | 信誉分 ${p.credit}/100
“在这里，没有任何声音值得无条件信任。现在，活下去。”`;

    openModal('📋 微信生存战报卡片', `
      <pre class="raw-code-block">${esc(summary)}</pre>
      <button type="button" class="primary-btn" id="btn-copy-poster" style="padding:9px;">一键复制战报发给微信好友</button>
    `);
    el('btn-copy-poster').onclick = () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(summary).then(() => showToast('战报已复制，快去微信粘贴分享吧！'));
      } else {
        showToast('请长按上方卡片文本复制分享');
      }
    };
  }

  function bindEvents() {
    // 底部导航切换
    document.querySelectorAll('#bottom-nav .nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    el('btn-settings').addEventListener('click', openSettingsModal);
    el('btn-share-card').addEventListener('click', openSharePoster);
    el('modal-close').addEventListener('click', closeModal);
    el('modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') closeModal();
    });

    el('btn-raw-toggle').addEventListener('click', () => {
      showRawFormat = !showRawFormat;
      renderStoryTab(window.GameEngine.getState());
    });

    el('btn-goto-channel').addEventListener('click', () => {
      currentSocialSub = 'channel';
      switchTab('tab-social');
    });

    // 行动选项点击委托
    el('options-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-opt-idx]');
      if (!btn) return;
      const st = window.GameEngine.getState();
      const opt = st.options[Number(btn.dataset.optIdx)];
      if (!opt) return;
      triggerPlayerChoice(opt.action, opt.rawChoice || opt.text);
    });

    // 海面快捷气泡点击委托
    el('sea-quick-targets').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quick]');
      if (!btn) return;
      triggerPlayerChoice(btn.dataset.quick, btn.textContent);
    });

    // 自由行动快捷词与发送
    el('free-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-cmd]');
      if (!chip) return;
      el('free-input').value = chip.dataset.cmd;
      triggerPlayerChoice('free', chip.dataset.cmd);
      el('free-input').value = '';
    });

    el('btn-free-act').addEventListener('click', () => {
      const val = el('free-input').value.trim();
      if (!val) { showToast('请先输入自由行动内容'); return; }
      el('free-input').value = '';
      triggerPlayerChoice('free', val);
    });
    el('free-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') el('btn-free-act').click();
    });

    // 背包物品使用与出售
    el('bag-list').addEventListener('click', (e) => {
      const useBtn = e.target.closest('[data-use-item]');
      if (useBtn) {
        const res = window.GameEngine.useItem(useBtn.dataset.useItem);
        if (res.msg) showToast(res.msg);
        renderAll();
        return;
      }
      const sellBtn = e.target.closest('[data-sell-item]');
      if (sellBtn) {
        const res = window.GameEngine.tradeSell(sellBtn.dataset.sellItem, 1);
        showToast(res.msg);
        renderAll();
      }
    });

    // 建造分类与制作点击
    el('craft-categories').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-cat]');
      if (!tab) return;
      currentCraftCat = tab.dataset.cat;
      document.querySelectorAll('#craft-categories .sub-tab').forEach(b => b.classList.toggle('active', b === tab));
      renderCraftTab(window.GameEngine.getState());
    });

    el('craft-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-craft-id]');
      if (!btn) return;
      const res = window.GameEngine.craftRecipe(btn.dataset.craftId);
      showToast(res.msg);
      renderAll();
    });

    // 海域导航、商店购买、偷窃事件委托
    el('tab-world').addEventListener('click', (e) => {
      const travelBtn = e.target.closest('[data-travel-zone]');
      if (travelBtn) {
        const res = window.GameEngine.travelSeaZone(travelBtn.dataset.travelZone);
        showToast(res.msg);
        renderAll();
        return;
      }
      const buyBtn = e.target.closest('[data-buy-item]');
      if (buyBtn) {
        const res = window.GameEngine.tradeBuy(
          buyBtn.dataset.buyVendor,
          buyBtn.dataset.buyItem,
          Number(buyBtn.dataset.buyPrice)
        );
        showToast(res.msg);
        renderAll();
        return;
      }
      const stealBtn = e.target.closest('[data-steal]');
      if (stealBtn) {
        const res = window.GameEngine.attemptSteal(stealBtn.dataset.steal);
        showToast(res.msg);
        renderAll();
      }
    });

    // 社交二级标签、频道发言与系统有偿服务
    el('social-subtabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sub]');
      if (!btn) return;
      currentSocialSub = btn.dataset.sub;
      document.querySelectorAll('#social-subtabs .sub-tab').forEach(b => b.classList.toggle('active', b === btn));
      renderSocialTab(window.GameEngine.getState());
    });

    el('btn-send-chat').addEventListener('click', () => {
      const txt = el('channel-input').value.trim();
      const mode = el('chat-privacy-select').value;
      const res = window.GameEngine.sendChannelMessage(txt, mode);
      if (!res.ok) {
        showToast(res.msg);
      } else {
        el('channel-input').value = '';
        showToast('消息已发送至全区公共频道');
        renderAll();
      }
    });
    el('channel-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') el('btn-send-chat').click();
    });

    el('social-system-view').addEventListener('click', (e) => {
      const srvBtn = e.target.closest('[data-sys-srv]');
      if (!srvBtn) return;
      const res = window.GameEngine.callSystemService(srvBtn.dataset.sysSrv);
      if (!res.ok) showToast(res.msg);
      else showToast('深海意志已执行服务（详情见航志）');
      renderAll();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    window.SeaCanvas.initCanvas();
    renderAll();
  });
})();
