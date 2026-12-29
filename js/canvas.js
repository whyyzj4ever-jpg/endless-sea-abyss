// 无尽之海·深渊纪元 - 动态海面、昼夜天气、载具与奇遇可视化引擎
(function () {
  let canvas, ctx;
  let width = 0, height = 0, dpr = 1;
  let tick = 0;
  let stars = [];
  let raindrops = [];

  function initCanvas() {
    canvas = document.getElementById('sea-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);

    stars = Array.from({ length: 38 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.52,
      r: 0.7 + Math.random() * 1.3,
      p: Math.random() * Math.PI * 2
    }));
    raindrops = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 7 + Math.random() * 8,
      spd: 0.025 + Math.random() * 0.02
    }));

    requestAnimationFrame(loop);
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width || 390;
    height = rect.height || 154;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getSkyPalette(st) {
    if (st.activeRift) return ['#140826', '#2b1045', '#130b24'];
    if (st.activeDisaster) {
      const d = st.activeDisaster.name;
      if (d === '酸雨风暴') return ['#0e2419', '#1d402a', '#0c2622'];
      if (d === '血色洋流') return ['#2b0912', '#4f1222', '#260812'];
      if (d === '深渊寒潮') return ['#0d2238', '#274c6e', '#132f4c'];
    }
    const h = st.hourOfDay;
    if (h >= 5 && h <= 7) return ['#172a45', '#4b5578', '#203b54']; // 破晓
    if (h >= 8 && h <= 16) {
      if (st.weather === '暴雨' || st.weather === '狂风') return ['#162432', '#293c4f', '#102536'];
      return ['#0c2c4a', '#1b557a', '#0c3552']; // 白昼
    }
    if (h >= 17 && h <= 19) return ['#1d213c', '#6b3b4e', '#182f45']; // 黄昏
    return ['#040b14', '#0b1c2e', '#061524']; // 深夜
  }

  function getWaveHeight(x, t, amp) {
    return Math.sin(x * 0.022 + t * 0.035) * amp + Math.cos(x * 0.011 - t * 0.02) * (amp * 0.55);
  }

  function loop() {
    tick += 1;
    if (ctx && window.GameEngine) {
      render(window.GameEngine.getState());
    }
    requestAnimationFrame(loop);
  }

  function render(st) {
    const seaBaseY = height * 0.63;
    const [skyTop, skyMid, seaDeep] = getSkyPalette(st);

    // 1. 天空渐变
    const skyGrad = ctx.createLinearGradient(0, 0, 0, seaBaseY);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(1, skyMid);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. 星辰与日月
    const isNight = st.hourOfDay >= 20 || st.hourOfDay <= 4;
    if (isNight && st.weather !== '暴雨') {
      for (const s of stars) {
        const alpha = 0.35 + 0.45 * Math.sin(tick * 0.04 + s.p);
        ctx.fillStyle = `rgba(220, 242, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // 弯月
      ctx.fillStyle = st.activeDisaster?.name === '血色洋流' ? '#f43f5e' : '#e2f1ff';
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.24, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skyTop;
      ctx.beginPath();
      ctx.arc(width * 0.82 + 4, height * 0.24 - 2, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (st.weather === '晴天' || st.weather === '闷热无风') {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.beginPath();
      ctx.arc(width * 0.8, height * 0.25, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(width * 0.8, height * 0.25, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. 远景奇遇剪影（浮岛、灯塔、商船、沉船）
    drawEncounterBackdrop(st, seaBaseY);

    // 4. 远层波浪
    const windy = st.weather === '狂风' || st.weather === '暴雨' || st.activeRift;
    const amp = windy ? 6.5 : (st.weather === '闷热无风' || st.seaZone === '死水区' ? 1.5 : 3.6);

    ctx.fillStyle = st.activeDisaster?.name === '血色洋流' ? 'rgba(115, 18, 38, 0.7)' : 'rgba(14, 58, 88, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 10) {
      const y = seaBaseY - 4 + getWaveHeight(x + 60, tick * 0.8, amp * 0.7);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // 5. 玩家载具与淡蓝领主权防护力场
    const cx = width * 0.5;
    const cy = seaBaseY + getWaveHeight(cx, tick, amp) - 1;
    const slope = (getWaveHeight(cx + 12, tick, amp) - getWaveHeight(cx - 12, tick, amp)) / 24;
    drawVehicle(st, cx, cy, slope);

    // 6. 近景海面波浪与荧光粒子
    const seaGrad = ctx.createLinearGradient(0, seaBaseY, 0, height);
    if (st.activeDisaster?.name === '血色洋流') {
      seaGrad.addColorStop(0, 'rgba(159, 18, 57, 0.78)');
      seaGrad.addColorStop(1, '#1f050d');
    } else if (st.activeDisaster?.name === '深渊寒潮') {
      seaGrad.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
      seaGrad.addColorStop(1, '#0c253b');
    } else {
      seaGrad.addColorStop(0, 'rgba(20, 92, 135, 0.76)');
      seaGrad.addColorStop(1, seaDeep);
    }
    ctx.fillStyle = seaGrad;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 8) {
      const y = seaBaseY + 3 + getWaveHeight(x, tick * 1.15, amp);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // 荧光海域特效
    if (st.seaZone === '荧光海域' || st.activeRift) {
      for (let i = 0; i < 14; i++) {
        const px = ((i * 67 + tick * 0.5) % width);
        const py = seaBaseY + 10 + ((i * 19) % (height - seaBaseY - 14));
        const glow = 0.3 + 0.4 * Math.sin(tick * 0.06 + i);
        ctx.fillStyle = st.activeRift ? `rgba(192, 132, 252, ${glow})` : `rgba(45, 212, 191, ${glow})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7. 雨、酸雨、海雾特效
    if (st.weather === '小雨' || st.weather === '暴雨' || st.activeDisaster?.name === '酸雨风暴') {
      const isAcid = st.activeDisaster?.name === '酸雨风暴';
      const count = st.weather === '暴雨' || isAcid ? raindrops.length : 25;
      ctx.strokeStyle = isAcid ? 'rgba(74, 222, 128, 0.48)' : 'rgba(186, 230, 253, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const r = raindrops[i];
        r.y += r.spd;
        r.x -= r.spd * 0.22;
        if (r.y > 1) { r.y = 0; r.x = Math.random(); }
        if (r.x < 0) r.x = 1;
        const rx = r.x * width;
        const ry = r.y * height;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + r.len);
      }
      ctx.stroke();
    }

    if (st.weather === '海雾' || st.seaZone === '迷雾之角' || st.activeDisaster?.name === '海雾之潮') {
      const fogGrad = ctx.createLinearGradient(0, height * 0.3, 0, height);
      fogGrad.addColorStop(0, 'rgba(203, 213, 225, 0.05)');
      fogGrad.addColorStop(0.6, 'rgba(148, 163, 184, 0.24)');
      fogGrad.addColorStop(1, 'rgba(15, 23, 42, 0.1)');
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function drawVehicle(st, cx, cy, slope) {
    const v = st.vehicle;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(slope * 0.55);

    // 淡蓝色木筏领主权力场光弧（防御值>0时显示）
    if (v.def > 0) {
      const shieldRadius = 28 + v.lv * 4;
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.18 + 0.08 * Math.sin(tick * 0.05)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -2, shieldRadius, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }

    const halfW = Math.min(72, 20 + v.lv * 5.5);

    // 船体绘制（随等级进化）
    if (v.lv <= 2) {
      // Lv.1-2 拼接木筏 / 加固木筏
      ctx.fillStyle = '#784b2a';
      ctx.fillRect(-halfW, -3, halfW * 2, 6);
      ctx.fillStyle = '#9a6338';
      ctx.fillRect(-halfW + 3, -5, halfW * 2 - 6, 3);
    } else if (v.lv <= 4) {
      // Lv.3-4 帆船木质船壳
      ctx.fillStyle = '#6b4226';
      ctx.beginPath();
      ctx.moveTo(-halfW - 4, -8);
      ctx.lineTo(halfW + 6, -8);
      ctx.lineTo(halfW - 4, 4);
      ctx.lineTo(-halfW + 4, 4);
      ctx.closePath();
      ctx.fill();
      if (v.lv >= 4) {
        ctx.fillStyle = '#855331';
        ctx.fillRect(-14, -18, 22, 10); // 船舱
      }
    } else {
      // Lv.5-10 铁甲舰 / 驱逐舰 / 移动堡垒 / 永恒方舟
      ctx.fillStyle = v.lv >= 8 ? '#1e3a5f' : '#334155';
      ctx.beginPath();
      ctx.moveTo(-halfW - 6, -10);
      ctx.lineTo(halfW + 10, -11);
      ctx.lineTo(halfW, 5);
      ctx.lineTo(-halfW + 4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(-18, -22, 28, 12);
      if (v.lv >= 8) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, -15, 4, 0, Math.PI * 2); // 深海核心辉光
        ctx.fill();
      }
    }

    // 设施可视化：船帆
    if (v.facilities.includes('简易船帆') || v.lv >= 3) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2, -6);
      ctx.lineTo(2, -36);
      ctx.stroke();

      ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
      ctx.beginPath();
      ctx.moveTo(3, -35);
      ctx.quadraticCurveTo(20, -23, 3, -11);
      ctx.closePath();
      ctx.fill();
    }

    // 设施可视化：淡水收集器（透明凝水罩）
    if (v.facilities.includes('淡水收集器')) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-halfW + 4, -5);
      ctx.lineTo(-halfW + 11, -13);
      ctx.lineTo(-halfW + 18, -5);
      ctx.closePath();
      ctx.fill();
    }

    // 设施可视化：篝火台/烤架火光
    if (v.facilities.includes('篝火台') || v.facilities.includes('简易烤架')) {
      const flicker = 4 + Math.sin(tick * 0.25) * 1.5;
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(halfW - 10, -8, flicker, 0, Math.PI * 2);
      ctx.fill();
    }

    // 角色林澜剪影（立于木筏上）
    if (!st.isDead) {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(-5, -18, 3, 0, Math.PI * 2); // 头
      ctx.fill();
      ctx.fillRect(-7, -15, 4, 10); // 身躯
      // 手中鱼叉/木矛
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-3, -12);
      ctx.lineTo(7, -23);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawEncounterBackdrop(st, seaBaseY) {
    const enc = st.currentEncounter;
    if (!enc) return;
    const rx = width * 0.82;

    if (enc.type === 'island') {
      // 安全浮岛与蓝色信标光柱
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(rx - 6, 0, 12, seaBaseY);
      ctx.fillStyle = '#1e3a4c';
      ctx.beginPath();
      ctx.arc(rx, seaBaseY + 2, 26, Math.PI, 0);
      ctx.fill();
    } else if (enc.type === 'lighthouse') {
      // 深渊灯塔与探照光束
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx - 6, seaBaseY - 40, 12, 42);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.beginPath();
      ctx.moveTo(rx, seaBaseY - 38);
      ctx.lineTo(rx - 90, seaBaseY - 58);
      ctx.lineTo(rx - 90, seaBaseY - 18);
      ctx.closePath();
      ctx.fill();
    } else if (enc.type === 'monster') {
      // 海怪背鳍迫近
      const mx = width * 0.68 + Math.sin(tick * 0.06) * 8;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(mx, seaBaseY + 2);
      ctx.lineTo(mx + 8, seaBaseY - 11);
      ctx.lineTo(mx + 15, seaBaseY + 2);
      ctx.closePath();
      ctx.fill();
    } else if (enc.type === 'dolphin') {
      // 跃起的海豚弧线
      const dx = width * 0.3 + Math.cos(tick * 0.05) * 6;
      const dy = seaBaseY - 8 - Math.abs(Math.sin(tick * 0.06)) * 10;
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 8, 3.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (enc.type === 'merchant' || enc.type === 'fateship') {
      ctx.fillStyle = enc.type === 'fateship' ? '#3b0764' : '#3f2e21';
      ctx.fillRect(rx - 18, seaBaseY - 12, 34, 12);
      ctx.fillStyle = enc.type === 'fateship' ? '#fbbf24' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(rx, seaBaseY - 18, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  window.SeaCanvas = { initCanvas, resize };
})();
