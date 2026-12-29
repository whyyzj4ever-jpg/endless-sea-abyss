// 无尽之海·深渊纪元 - 核心世界观与41章规则数据库
window.GAME_DATA = {
  OPENING_BROADCAST: `【无尽之海·深渊纪元】
全域同步播报·灵魂绑定完成。
所有幸存者已接入无尽之海。你们在同一时刻醒来，散落在同一片海域的不同坐标。
没有例外，没有优待，没有预设身份。每个人脚下都只有一艘拼接木筏。
海域公共频道已全域开启。你可以发言，可以求助，可以沉默。
记住：在这里，没有任何声音值得无条件信任。
本月天灾倒计时：14天。
新手保护期剩余：72小时。保护期内存在未公示福利，需自行探索。
保护期结束后，系统将先进行新手期专属排名结算，结算完成后开启首个月度结算周期。
全服排行榜当前处于观测状态，72小时后首次结算。
我是深海意志。
规则的执行者，代价的收取者，以及这片海的旁观者。
需要系统服务可随时呼叫，所有服务均有对应价格。
现在。
活下去。`,

  INITIAL_CHANNEL: [
    { type: '频道', text: '“有人吗？！有没有人能听到？这到底是什么地方？！”' },
    { type: '频道', text: '“我一睁眼就在两块破木板上……周围全是海，连个人影都没有”' },
    { type: '频道', text: '“我记得洪水冲过来了……我不是死了吗？这是地狱还是什么？”' },
    { type: '频道', text: '“有没有人知道怎么回事？有没有官方的人出来解释一下？”' },
    { type: '频道', text: '“有人看见陆地吗？我划了快半小时了，什么都没有，全是海”' },
    { type: '频道', text: '“我包里有根鱼叉……有没有人知道这东西能不能用？”' },
    { type: '频道', text: '“我老婆和我一起被淹的……她会不会也在这里？有人见过叫陈敏的吗？”' }
  ],

  VEHICLES: [
    null,
    { lv: 1, name: '拼接木筏', size: '1×1', maxDur: 100, maxDef: 100, slots: 0, unlock: '基础平台（可边缘挂载1件简易求生装置）', cost: null },
    { lv: 2, name: '加固木筏', size: '2×2', maxDur: 200, maxDef: 200, slots: 2, unlock: '基础防御，开放2个核心设施槽', cost: { '木材': 12, '绳索': 4 } },
    { lv: 3, name: '小型帆船', size: '3×3', maxDur: 350, maxDef: 350, slots: 4, unlock: '船帆系统、创建舰队权限、伪装涂装', cost: { '木材': 28, '绳索': 10, '废弃金属零件': 8 } },
    { lv: 4, name: '中型帆船', size: '4×4', maxDur: 500, maxDef: 500, slots: 6, unlock: '船舱遮蔽（防酸雨/寒潮）+ 炮台基础', cost: { '木材': 50, '绳索': 18, '废弃金属零件': 22 }, coins: 300 },
    { lv: 5, name: '铁甲舰', size: '5×5', maxDur: 800, maxDef: 800, slots: 8, unlock: '蒸汽引擎/燃料发动机、载具灵魂印记、跨服资格', cost: { '木材': 60, '废弃金属零件': 45, '强化合金板': 10 }, coins: 1200 },
    { lv: 6, name: '驱逐舰', size: '6×6', maxDur: 1200, maxDef: 1000, slots: 10, unlock: '雷达 + 鱼雷系统、自建补给站资格', cost: { '强化合金板': 25, '废弃金属零件': 60, '活性金属': 5 }, coins: 3500 },
    { lv: 7, name: '传奇旗舰', size: '8×8', maxDur: 2000, maxDef: 1000, slots: 12, unlock: '专属命名权，舰队旗舰光环', cost: { '强化合金板': 40, '活性金属': 12, '利维坦鳞片': 6 }, coins: 12000 },
    { lv: 8, name: '移动堡垒', size: '10×10', maxDur: 3000, maxDef: 1500, slots: 15, unlock: '领地主权：周围100米为领海，支持深海核心动力', cost: { '深海泰坦的脊骨': 1, '强化合金板': 50 }, coins: 50000 },
    { lv: 9, name: '海上要塞', size: '12×12', maxDur: 4500, maxDef: 2000, slots: 18, unlock: '空间折叠仓：独立20格死亡不掉落', cost: { '空间裂隙核心': 1, '陨钢': 30 }, coins: 100000 },
    { lv: 10, name: '永恒方舟', size: '16×16', maxDur: 6000, maxDef: 3000, slots: 24, unlock: '方舟意志：载具获得初级自我意识', cost: { '世界之心碎片': 1, '方舟龙骨': 1 }, coins: 500000 }
  ],

  WEATHERS: {
    '晴天': { icon: '☀️', waterMult: 1.4, windMult: 1.0, thirstDrain: 4, tempEffect: 0, desc: '烈日悬空，海面波光刺眼，淡水收集器效率提升。' },
    '多云': { icon: '⛅', waterMult: 1.0, windMult: 1.1, thirstDrain: 3, tempEffect: 0, desc: '云层遮蔽直射阳光，海风平稳，适合劳作与航行。' },
    '小雨': { icon: '🌦️', waterMult: 1.8, windMult: 0.9, thirstDrain: 2, tempEffect: -1, desc: '细密雨水落下，可直接补充少量饮水，体感微凉。' },
    '暴雨': { icon: '⛈️', waterMult: 3.0, windMult: 1.3, thirstDrain: 2, tempEffect: -2, raftDmg: 4, desc: '狂风暴雨拍打木筏，雨水收集极快，但船体耐久持续受损且易失温。' },
    '狂风': { icon: '🌬️', waterMult: 0.7, windMult: 1.8, thirstDrain: 3, tempEffect: -1, raftDmg: 2, desc: '海浪翻涌如墙，顺风船帆速度暴增，漂流物刷新加快。' },
    '海雾': { icon: '🌫️', waterMult: 0.8, windMult: 0.6, thirstDrain: 2, tempEffect: -1, sanityDrain: 3, desc: '灰白浓雾笼罩海面，能见度骤降，寂静中仿佛有回音低语。' },
    '闷热无风': { icon: '🥵', waterMult: 1.2, windMult: 0.1, thirstDrain: 6, tempEffect: 1, desc: '海面死寂如油，船帆几乎失效，饮水消耗大幅加快。' }
  },

  ITEMS: {
    // 初始物品与武器工具
    '木矛': { cat: 'weapon', rarity: 'white', dmg: 12, val: 15, desc: '简陋削尖长矛，基础近战武器（伤害12）。' },
    '鱼叉': { cat: 'weapon', rarity: 'white', dmg: 14, val: 20, desc: '带倒刺鱼叉，适合海面叉鱼与近战防身（伤害14）。' },
    '精铁鱼叉': { cat: 'weapon', rarity: 'blue', dmg: 26, val: 95, desc: '金属锻造鱼叉，捕捞率与穿刺伤害大幅提升（伤害26）。' },
    '钓鱼竿': { cat: 'tool', rarity: 'white', val: 35, desc: '可挂饵被动垂钓，省力且能恢复少许精神。' },
    '复合猎弓': { cat: 'weapon', rarity: 'blue', dmg: 38, ranged: true, val: 160, desc: '远程猎弓，可射杀变异海鸟与远处目标（伤害38）。' },
    '深渊战刃': { cat: 'weapon', rarity: 'purple', dmg: 65, val: 520, desc: '以活性金属锻造的利刃，对海怪极具威慑（伤害65）。' },
    '撬锁工具组': { cat: 'tool', rarity: 'blue', val: 80, desc: '用于开启史诗级【深渊黑匣子】或沉船保险箱。' },
    '基础蓝图集': { cat: 'special', rarity: 'white', val: 10, desc: '记载无尽之海基础求生设施与工具配方，阅读可巩固制造知识。' },
    '淡水收集器材料包': { cat: 'pack', rarity: 'white', val: 40, desc: '新手初始材料包，可直接在木筏边缘部署【淡水收集器】。' },
    '空白日记本': { cat: 'special', rarity: 'white', val: 10, desc: '纸页微潮的日记本。写日记可平复孤独，恢复精神值。' },

    // 基础与进阶材料
    '木材': { cat: 'mat', rarity: 'white', val: 5, desc: '海上最基础的建造、修船与燃料物资。' },
    '塑料碎片': { cat: 'mat', rarity: 'white', val: 4, desc: '旧世界漂流垃圾，制作集水膜与容器的必需品。' },
    '棕榈纤维': { cat: 'mat', rarity: 'white', val: 3, desc: '坚韧植物纤维，可搓制绳索或织网。' },
    '绳索': { cat: 'mat', rarity: 'white', val: 10, desc: '捆扎木筏、船帆与渔网的关键耗材。' },
    '废弃金属零件': { cat: 'mat', rarity: 'white', val: 14, desc: '锈蚀但可用的金属件，用于进阶建造与武器。' },
    '海盐': { cat: 'mat', rarity: 'white', val: 12, desc: '重要防腐资源，可将生鲜腌制延长保鲜至72小时。' },
    '燃料残渣': { cat: 'mat', rarity: 'blue', val: 28, desc: '黑稠油状燃料，可用于蒸馏器、发动机或合成浓缩燃料。' },
    '浓缩燃料': { cat: 'mat', rarity: 'blue', val: 75, desc: '高热值标准燃料，深渊裂隙月度副本唯一动力来源。' },
    '海怪油脂': { cat: 'mat', rarity: 'blue', val: 45, desc: '高燃点生物油脂，可作燃料或制作防水涂装。' },
    '强化合金板': { cat: 'mat', rarity: 'purple', val: 150, desc: '军工级高强度舰体板材，中高级舰船升级核心。' },
    '活性金属': { cat: 'mat', rarity: 'purple', val: 240, desc: '酸雨风暴浸泡矿石异变而成的稀有金属。' },
    '基础强化石': { cat: 'mat', rarity: 'blue', val: 30, desc: '强化载具耐久上限或打磨武器的矿石。' },
    '记忆结晶': { cat: 'mat', rarity: 'purple', val: 260, desc: '海雾之潮凝聚的幽蓝晶体，使用可大幅恢复精神并提升精神抗性。' },
    '血色核心': { cat: 'mat', rarity: 'purple', val: 380, desc: '血色洋流狂暴海怪掉落，可炼制永久属性药剂。' },
    '利维坦鳞片': { cat: 'mat', rarity: 'purple', val: 320, desc: '坚不可摧的深海巨兽鳞甲。' },
    '利维坦幼体核心': { cat: 'mat', rarity: 'gold', val: 900, desc: '蕴含恐怖深海能量的核心。' },
    '密码片段': { cat: 'mat', rarity: 'blue', val: 90, desc: '集齐3枚可解锁沉船船长保险箱。' },
    '深渊硬币': { cat: 'mat', rarity: 'gold', val: 200, desc: '深渊裂隙与顶级榜单硬通货，可在深渊商会兑换禁忌物品。' },
    '深海泰坦的脊骨': { cat: 'mat', rarity: 'gold', val: 8000, desc: '升级 Lv.8 移动堡垒的传说主龙骨材料。' },
    '空间裂隙核心': { cat: 'mat', rarity: 'gold', val: 15000, desc: '升级 Lv.9 海上要塞的传说空间材料。' },
    '陨钢': { cat: 'mat', rarity: 'gold', val: 1200, desc: '天外坠海神铁，Lv.9 海上要塞装甲材料。' },
    '世界之心碎片': { cat: 'mat', rarity: 'gold', val: 50000, desc: '升级 Lv.10 永恒方舟的终极传说核心。' },
    '方舟龙骨': { cat: 'mat', rarity: 'gold', val: 40000, desc: '世界树枝干雕琢的永恒方舟龙骨。' },

    // 食物与饮水（含保鲜时长 freshHours）
    '生海鱼': { cat: 'food', rarity: 'white', val: 8, freshHours: 24, hunger: 14, rawRisk: 0.25, desc: '刚捕捞的海鱼（24h腐败），建议烤熟或腌制后食用。' },
    '生鲨鱼肉': { cat: 'food', rarity: 'blue', val: 18, freshHours: 24, hunger: 22, rawRisk: 0.3, desc: '紧实的鲨鱼肉（24h腐败），蕴含充沛热量。' },
    '海怪肉': { cat: 'food', rarity: 'blue', val: 25, freshHours: 24, mutate: true, hunger: 25, rawRisk: 0.65, desc: '腥气刺鼻的海怪肉块（24h不处理将自动变异！）。' },
    '海藻': { cat: 'food', rarity: 'white', val: 5, hunger: 10, thirst: 4, rawRisk: 0.2, desc: '漂浮海藻，未经鉴定直接食用有轻微中毒风险。' },
    '烤鱼': { cat: 'food', rarity: 'white', val: 16, freshHours: 48, hunger: 28, sanity: 3, desc: '外焦里嫩的烤海鱼（48h保鲜），饱腹+28，精神+3。' },
    '烤鲨鱼排': { cat: 'food', rarity: 'blue', val: 32, freshHours: 48, hunger: 42, sanity: 6, desc: '香气四溢的鲨鱼排（48h保鲜），饱腹+42，精神+6。' },
    '腌制鱼干': { cat: 'food', rarity: 'white', val: 24, freshHours: 72, hunger: 32, desc: '海盐腌制风干鱼肉（72h长效保鲜），饱腹+32。' },
    '漂流罐头': { cat: 'food', rarity: 'blue', val: 35, hunger: 38, sanity: 5, rawRisk: 0.08, desc: '旧世界密封肉罐头（永久保鲜，极小概率锈蚀变质）。' },
    '椰子': { cat: 'food', rarity: 'white', val: 20, hunger: 15, thirst: 26, sanity: 4, desc: '清甜椰汁与果肉，一次性补充饱腹+15、饮水+26。' },
    '纯净淡水': { cat: 'drink', rarity: 'white', val: 15, thirst: 32, desc: '珍贵的生命之源，饮水+32。' },
    '盐风麦酒': { cat: 'drink', rarity: 'blue', val: 45, thirst: 15, sanity: 20, desc: '盐风商会特酿麦酒，饮水+15，精神+20。' },

    // 医疗、药剂与成瘾品
    '基础医疗包': { cat: 'med', rarity: 'white', val: 45, hp: 35, cure: ['割伤感染', '轻度中毒'], desc: '恢复35点生命，可处理割伤感染与轻度中毒。' },
    '高级医疗包': { cat: 'med', rarity: 'blue', val: 120, hp: 75, cure: ['割伤感染', '食物中毒', '生物中毒', '骨折', '低温症'], desc: '恢复75点生命，解除大部分常规伤病。' },
    '抗毒血清': { cat: 'med', rarity: 'blue', val: 110, hp: 15, cure: ['食物中毒', '生物中毒'], resistAdd: { poison: 5 }, desc: '深渊商会专供，清除毒素并永久提升5%毒素抗性。' },
    '基础属性药剂': { cat: 'potion', rarity: 'blue', val: 220, attrAdd: 0.5, breakCap: false, desc: '随机提升0.5点战斗属性（不突破种族上限10）。' },
    '稀有属性药剂': { cat: 'potion', rarity: 'purple', val: 600, attrAdd: 1.0, breakCap: false, desc: '随机提升1点战斗属性（不突破种族上限10）。' },
    '属性精华': { cat: 'potion', rarity: 'gold', val: 2800, attrAdd: 1.0, breakCap: true, desc: '传说精华！提升1点最高战斗属性且可突破种族上限10（最高15）！' },
    '泰坦之血': { cat: 'potion', rarity: 'gold', val: 3500, maxHpAdd: 25, desc: '突破人类生命上限+25（最高可突破至150）！' },
    '海妖之泪': { cat: 'med', rarity: 'purple', val: 300, sanity: 50, addictive: true, desc: '迷幻蔚蓝液滴，瞬间恢复50精神，但具有强烈成瘾与戒断代价。' },

    // 宝盒系统
    '漂流木桶': { cat: 'box', rarity: 'white', boxTier: 1, val: 25, desc: '普通白色宝盒，内含基础生存物资，1%-5%概率越级产出。' },
    '密封补给箱': { cat: 'box', rarity: 'blue', boxTier: 2, val: 90, desc: '稀有蓝色宝盒，内含精良物资、海洋币或稀有图纸材料。' },
    '深渊黑匣子': { cat: 'box', rarity: 'purple', boxTier: 3, needTool: '撬锁工具组', val: 320, desc: '史诗紫色宝盒，需【撬锁工具组】或【拆解大师】开启，强撬有损坏风险。' },
    '利维坦胃石': { cat: 'box', rarity: 'gold', boxTier: 4, val: 1500, desc: '传说金色宝盒，必出传说级材料、药剂或巨额财富。' },
    '世界树之种': { cat: 'box', rarity: 'special', boxTier: 5, val: 9999, desc: '尤克特拉希尔遗落之种，蕴含改变深渊规则的奇迹生机。' },

    // 隐私、伪装与特殊道具
    '匿名卡': { cat: 'special', rarity: 'blue', val: 60, desc: '在公共频道实现【完全匿名（未知来源）】发言一次。' },
    '临时工卡': { cat: 'special', rarity: 'white', val: 50, desc: '普通伪装卡（持续4小时），解锁安全浮岛基础打工权限。' },
    '居民证': { cat: 'special', rarity: 'blue', val: 260, desc: '稀有伪装卡（持续24小时），解锁浮岛高级打工与原住民区。' },
    '幸运的残片': { cat: 'special', rarity: 'purple', val: 500, luckAdd: 20, desc: '凝聚命运气息的残片，使用后运势（幸运值）+20。' },
    '复活币': { cat: 'special', rarity: 'gold', val: 5000, desc: '死亡瞬间自动触发原地重塑肉身，免除死亡抹杀。' },
    '新手纪念徽章': { cat: 'special', rarity: 'blue', val: 100, desc: '熬过72小时新手保护期的见证，携带时每日精神恢复+2。' },
    '深渊之心': { cat: 'special', rarity: 'gold', val: 20000, desc: '首领讨伐唯一奖励，许愿可突破生命值种族上限+25并全属性+1。' }
  },

  RECIPES: [
    { id: 'collector_pack', name: '部署淡水收集器（材料包）', cat: 'facility', facility: '淡水收集器', edgeOk: true, cost: { '淡水收集器材料包': 1 }, stamina: 8, desc: '使用初始材料包直接挂载于木筏边缘，晴天/雨天自动收集淡水。' },
    { id: 'collector', name: '淡水收集器', cat: 'facility', facility: '淡水收集器', edgeOk: true, cost: { '木材': 4, '塑料碎片': 4 }, stamina: 12, desc: '利用阳光蒸发凝结或收集雨水，稳定产出纯净淡水。' },
    { id: 'grill', name: '简易烤架', cat: 'facility', facility: '简易烤架', edgeOk: false, cost: { '木材': 5, '废弃金属零件': 2 }, stamina: 12, desc: '安装于载具设施槽（Lv.2+），可将生鱼生肉烤熟延长保鲜至48h。' },
    { id: 'campfire', name: '篝火台', cat: 'facility', facility: '篝火台', edgeOk: true, cost: { '木材': 6, '塑料碎片': 1 }, stamina: 10, desc: '边缘可挂载小型火盆，驱散寒意恢复正常体温，也可应急烤鱼。' },
    { id: 'sail', name: '简易船帆', cat: 'facility', facility: '简易船帆', edgeOk: false, minLv: 2, cost: { '木材': 6, '绳索': 4, '棕榈纤维': 6 }, stamina: 15, desc: '解锁【风力船帆】航行模式，大幅降低远航体力消耗。' },
    { id: 'net', name: '捕捞渔网', cat: 'facility', facility: '渔网', edgeOk: false, minLv: 2, cost: { '绳索': 5, '棕榈纤维': 6 }, stamina: 14, desc: '随波自动拦网捕鱼，每隔数小时被动收获海鱼或漂流物。' },
    { id: 'fence', name: '木刺护栏', cat: 'facility', facility: '木刺护栏', edgeOk: false, minLv: 2, cost: { '木材': 10, '绳索': 3 }, stamina: 15, defBonus: 60, desc: '载具最大防御值+60，抵御海怪撞击与海盗登筏。' },
    { id: 'distiller', name: '海水蒸馏器', cat: 'facility', facility: '蒸馏器', edgeOk: false, minLv: 3, cost: { '废弃金属零件': 8, '木材': 6, '塑料碎片': 4 }, stamina: 18, desc: '消耗燃料全天候蒸馏淡水，并副产防腐必需品【海盐】。' },
    { id: 'ballista', name: '弩炮台', cat: 'facility', facility: '弩炮台', edgeOk: false, minLv: 4, cost: { '木材': 18, '废弃金属零件': 14, '绳索': 6 }, stamina: 22, desc: '载具重型炮台（基础伤害45，享受智力×3%加成）。' },

    // 工具武器制造
    { id: 'rope', name: '搓制绳索×2', cat: 'tool', out: { '绳索': 2 }, cost: { '棕榈纤维': 4 }, stamina: 6, desc: '将棕榈纤维搓成结实绳索。' },
    { id: 'rod', name: '钓鱼竿', cat: 'tool', out: { '钓鱼竿': 1 }, cost: { '木材': 3, '绳索': 2 }, stamina: 8, desc: '制作垂钓工具，悠闲钓鱼并平复精神。' },
    { id: 'iron_harpoon', name: '精铁鱼叉', cat: 'tool', out: { '精铁鱼叉': 1 }, cost: { '木材': 3, '废弃金属零件': 5, '绳索': 1 }, stamina: 14, desc: '高伤害捕捞利器（近战伤害26）。' },
    { id: 'lockpick', name: '撬锁工具组', cat: 'tool', out: { '撬锁工具组': 1 }, cost: { '废弃金属零件': 4 }, stamina: 10, desc: '用于安全开启紫色【深渊黑匣子】与沉船密码箱。' },
    { id: 'bow', name: '复合猎弓', cat: 'tool', out: { '复合猎弓': 1 }, cost: { '木材': 6, '绳索': 4, '废弃金属零件': 4 }, stamina: 16, hiddenReq: true, desc: '【隐藏蓝图】连续制造不同物品领悟的强力远程武器（伤害38）。' },
    { id: 'fuel_refine', name: '提炼浓缩燃料', cat: 'tool', out: { '浓缩燃料': 1 }, cost: { '燃料残渣': 2, '海怪油脂': 1 }, stamina: 10, desc: '提炼高纯度浓缩燃料，备战月度深渊裂隙。' },

    // 食物加工与防腐
    { id: 'cook_fish', name: '烤制海鱼', cat: 'food', needAnyFacility: ['简易烤架', '篝火台'], out: { '烤鱼': 1 }, cost: { '生海鱼': 1, '木材': 1 }, stamina: 4, desc: '需要烤架或篝火台。生鱼变熟食（48h保鲜，饱腹+28）。' },
    { id: 'cook_shark', name: '烤制鲨鱼排', cat: 'food', needAnyFacility: ['简易烤架', '篝火台'], out: { '烤鲨鱼排': 1 }, cost: { '生鲨鱼肉': 1, '木材': 1 }, stamina: 5, desc: '需要烤架或篝火台。鲨鱼肉烤排（48h保鲜，饱腹+42）。' },
    { id: 'salt_fish', name: '腌制风干鱼干', cat: 'food', out: { '腌制鱼干': 1 }, cost: { '生海鱼': 1, '海盐': 1 }, stamina: 4, desc: '海盐防腐处理，保鲜延长至72小时。' },
    { id: 'distill_water', name: '蒸馏海水（淡水+海盐）', cat: 'food', needAnyFacility: ['蒸馏器', '篝火台'], out: { '纯净淡水': 1, '海盐': 1 }, cost: { '木材': 2 }, stamina: 6, desc: '利用火源蒸发海水，获取纯净淡水×1与海盐×1。' }
  ],

  PROFESSIONS: {
    '航海家': { passive: '载具航行速度+15%，航行体力消耗降低', skill: '破浪前行', desc: '无视逆风影响高速航行，逃离险境成功率大幅提升。' },
    '猎潮者': { passive: '对海怪伤害+20%，强行登筏伤害+50%', skill: '精准投掷', desc: '掷出鱼叉或武器造成160%暴击穿刺伤害。' },
    '拾荒客': { passive: '漂流物打捞产量+25%，垃圾山寻宝加成', skill: '拆解大师', desc: '无损拆解残骸与免费开启深渊黑匣子，额外回收稀有零件。' },
    '锻造师': { passive: '所有制造与升级材料消耗-15%（最少为1），修船提速', skill: '精工锻造', desc: '强化载具耐久与武器品质。' },
    '驯海师': { passive: '友善海洋生物主动提供物资与预警', skill: '安抚', desc: '平息普通海怪敌意，甚至呼唤海豚或巨鲸协助。' },
    '医师': { passive: '日常饱腹与饮水自然消耗降低20%', skill: '急救', desc: '消耗少量体力立刻恢复生命值并抑制感染。' }
  },

  SEA_ZONES: {
    '初始孤立海域': { risk: 1, flotsam: 1.2, fish: 1.0, desc: '开局随机投放的辽阔公海，方圆数百里无其他幸存者，漂浮着旧世界残骸。' },
    '浅海珊瑚渔场': { risk: 1, flotsam: 0.9, fish: 1.5, desc: '海水澄澈偏浅，巨翼鳐与鱼群密集，偶有稀有海龟出没。' },
    '荧光海域': { risk: 2, flotsam: 1.0, fish: 2.0, desc: '夜晚绽放幽蓝生物荧光，捕鱼产量翻倍，但也更容易吸引掠食者目光。' },
    '死水区': { risk: 2, flotsam: 1.6, fish: 0.5, noWind: true, desc: '无风无洋流的诡异静海，风帆失效，但沉船与漂流箱极其密集。' },
    '暗礁带': { risk: 3, flotsam: 1.7, fish: 1.1, hullRisk: true, desc: '犬牙交错的黑色礁石卡满漂浮宝盒，航行稍有不慎便会刮伤船底。' },
    '迷雾之角': { risk: 3, flotsam: 1.3, fish: 0.9, sanityRisk: true, desc: '终年不散的浓雾海域，盛产稀有材料与奇遇，极易迷失方向。' },
    '镜面海': { risk: 3, flotsam: 1.1, fish: 0.8, mirror: true, desc: '海面如镜倒映苍穹，凝视水中偶尔会看见“未来的自己”，久留易染镜像病。' }
  },

  MONSTERS: [
    { id: 'shark', name: '变异鲨群', tier: '普通', hp: 55, atk: 14, minRisk: 1, drops: [{ item: '生鲨鱼肉', n: 2 }, { item: '海怪油脂', n: 1 }], coins: 25 },
    { id: 'ray', name: '巨翼鳐', tier: '普通', hp: 42, atk: 9, minRisk: 1, drops: [{ item: '棕榈纤维', n: 3 }, { item: '生海鱼', n: 2 }], coins: 18 },
    { id: 'squid', name: '深渊乌贼', tier: '精英', hp: 120, atk: 24, minRisk: 2, drops: [{ item: '海怪油脂', n: 2 }, { item: '海怪肉', n: 2 }, { item: '深渊黑匣子', n: 1, chance: 0.45 }], coins: 85 },
    { id: 'leviathan_cub', name: '利维坦幼体', tier: '精英', hp: 240, atk: 38, minRisk: 3, drops: [{ item: '利维坦鳞片', n: 2 }, { item: '利维坦幼体核心', n: 1, chance: 0.4 }], coins: 220 }
  ],

  DISASTERS: [
    { name: '酸雨风暴', hours: 36, desc: '墨绿酸雨腐蚀露天木筏（无船舱每回合掉耐久），但浸泡矿石可异变为【活性金属】！', bonusItem: '活性金属' },
    { name: '海雾之潮', hours: 48, desc: '能见度不足10米，逝者记忆幻象冲击精神，雾中凝结【记忆结晶】并浮现神秘孤岛。', bonusItem: '记忆结晶' },
    { name: '深渊寒潮', hours: 36, desc: '海面迅速封冻，体温骤降易患低温症，但可步行踏冰搜刮冰封沉船！', bonusItem: '密封补给箱' },
    { name: '血色洋流', hours: 24, desc: '海水化作猩红，海怪狂暴追踪血腥味，击杀必掉炼药圣品【血色核心】！', bonusItem: '血色核心' },
    { name: '重力反转', hours: 24, desc: '海面化作倒悬天幕，深海沉船与稀有矿藏翻涌至表层！', bonusItem: '强化合金板' },
    { name: '死者行军', hours: 36, desc: '幽灵舰队与亡者浮出海面围攻活人，击败可获死者遗物与深渊硬币。', bonusItem: '深渊硬币' }
  ],

  RIFTS: [
    { type: '生存竞速', title: '【疾风领航者】', desc: '狂暴漩涡带72小时极限冲刺，风力与人力禁用，唯靠燃料与船体强度突围！' },
    { type: '资源争夺', title: '【资源掌控者】', desc: '破碎资源群岛限时搜刮，采集积分越高排名越前！' },
    { type: '首领讨伐', title: '【弑君者】', desc: '讨伐深渊裂隙霸主投影，按伤害贡献结算排名，榜首独享唯一道具【深渊之心】！' },
    { type: '绝境逃杀', title: '【最后一人】', desc: '安全海域每小时坍缩，活到最后的幸存者加冕绝境王者！' }
  ],

  CHANNEL_POOL: {
    early: [
      '“刚捞上来一个漂流木桶，开出两块木头和半瓶淡水，总算不用渴死了！”',
      '“救命！有鲨鱼背鳍一直在围着我的小木筏转，不敢下水啊！”',
      '“提醒大家：生鱼放包里24小时就臭了！千万别攒太久！”',
      '“有人研究出怎么升级加固木筏了吗？两块破木板浪一大就晃得心慌。”',
      '“刚才呼叫那个深海意志问天灾是什么，它居然找我要80海洋币？黑心系统！”',
      '“我看到一群海豚游过去了！没攻击我，还顶过来一只木桶！”',
      '“别随便吃海上漂的紫褐色海藻，我刚吃了一口上吐下泻掉血了……”'
    ],
    mid: [
      '“出【绳索】×5换【纯净淡水】×2，同在附近海域的私信报坐标，信誉分100！”',
      '“终于在第3天觉醒【拾荒客】了！打捞漂流物产量直接加25%，爽！”',
      '“刚停靠了一座系统安全浮岛，停泊费10海洋币一小时，里面居然有交易大厅和公告板！”',
      '“避雷那个叫#8841的骗子，虚假描述拿变质罐头充好货，已经被系统扣了30信誉分！”',
      '“遇到了盐风商会的流浪商船，物价挺公道，就是周围刷了两只海盗乌贼差点翻船。”',
      '“有人进过迷雾里的灯塔吗？听说进去能绝对安全24小时，但要付出很诡异的代价……”'
    ],
    disaster: [
      '“天灾来了！！大家快看状态栏，护好木筏耐久和体温！”',
      '“浮岛公告板48小时前果然贴了预警，幸好提前囤了淡水和木材！”',
      '“富贵险中求，天灾海面上刷出紫色稀有材料了，撑住就是暴富！”'
    ]
  },

  LEADERBOARD_NPCS: [
    { name: '秦烈', zone: 'CN-37', power: 165, wealth: 620, vehicle: 300, survival: 180, hunt: 140, life: 95, charm: 18 },
    { name: '沈夜白', zone: 'CN-37', power: 142, wealth: 940, vehicle: 240, survival: 165, hunt: 90, life: 130, charm: 35 },
    { name: '顾长风', zone: 'CN-37', power: 138, wealth: 410, vehicle: 350, survival: 170, hunt: 115, life: 110, charm: 8 },
    { name: '苏晚晴', zone: 'CN-37', power: 115, wealth: 530, vehicle: 210, survival: 195, hunt: 70, life: 210, charm: 52 },
    { name: '血鲨屠夫(红名)', zone: 'CN-37', power: 158, wealth: 480, vehicle: 220, survival: 120, hunt: 175, life: 40, charm: -64 }
  ]
};
