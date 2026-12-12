/* ============ AI 帝国 · 静态数据 ============ */
(function (global) {
  'use strict';
  var D = {};

  /* ---------- 角色 ---------- */
  D.ROLES = {
    algo:  { name: '算法工程师', icon: '🧠', base: 8000, desc: '负责科研攻关、模型训练与产品开发' },
    ops:   { name: '运维工程师', icon: '🛠️', base: 5500, desc: '每 600 算力需 1 名，不足会引发故障' },
    data:  { name: '数据工程师', icon: '🗂️', base: 6500, desc: '每人每周 +5TB 训练数据' },
    sales: { name: '销售专员',   icon: '📈', base: 6500, desc: '提升 B 端获客速度与外包收益' },
    pm:    { name: '产品经理',   icon: '📋', base: 8500, desc: '加速产品开发并提升上线质量' },
    pr:    { name: '公关专员',   icon: '📣', base: 7500, desc: '减缓声望流失、放大营销效果' }
  };
  D.LEVELS = [
    { name: '初级', mult: 1.0, skill: [35, 55] },
    { name: '资深', mult: 1.8, skill: [55, 75] },
    { name: '顶级', mult: 3.0, skill: [75, 92] }
  ];
  D.NAMES = ['林远航','苏晚晴','陈墨白','顾之云','赵听澜','沈知微','唐见鹿','周子谦','许清和','韩星辞','江叙白','方屿深','程翎月','罗映川','姜聿风','秦望舒','孟长风','邵云起','唐栀夏','温叙冬','陆惊蛰','聂听雨','祁白露','柏照野','纪星阑','柳闻莺','左安歌','邱暮声','岑砚秋','傅胜蓝','尹醉山','霍惊堂','陶风眠','戚无月','薛霁青','阮抱琴','麦冬安','贝雨时','杭锦年','蔺初霁','东方既白','南宫寻','司徒暖','独孤樾'];

  /* ---------- 办公室 ---------- */
  D.OFFICES = [
    { name: '车库办公室', cap: 8,  rent: 20000,  cost: 0 },
    { name: '标准办公楼', cap: 16, rent: 45000,  cost: 500000 },
    { name: '科技园区',   cap: 32, rent: 95000,  cost: 1800000 },
    { name: 'AI 大厦',    cap: 64, rent: 180000, cost: 6000000 }
  ];

  /* ---------- 算力 / 数据 ---------- */
  D.GPU = {
    consumer: { name: '消费级显卡',   power: 10,  price: 15000,  elec: 25,  fail: 0.004 },
    dc:       { name: '数据中心级',   power: 80,  price: 220000, elec: 200, fail: 0.002 },
    chip:     { name: '自研推理芯片', power: 320, price: 900000, elec: 700, fail: 0.001, tech: 'x1' }
  };
  D.CLOUD = { unit: 100, price: 50000, max: 12 };
  D.DATA_OPTS = [
    { id: 'crawl',   name: '网络爬取',     desc: '+20TB 普通数据',   cost: 30000,  tb: 20 },
    { id: 'buy',     name: '采购优质语料', desc: '+120TB 高质量数据', cost: 160000, tb: 120 },
    { id: 'license', name: '独家数据授权', desc: '+400TB 顶级数据',   cost: 600000, tb: 400 }
  ];

  /* ---------- 科技树 ---------- */
  D.TECHS = [
    { id: 'ml_basic', cat: '基础', name: '机器学习基础',     cost: 0,        weeks: 0,  needs: [],             desc: '公司的起点，一切梦想由此开始。' },
    { id: 't2',  cat: '基础', name: '深度神经网络',     cost: 400000,    weeks: 3,  needs: ['ml_basic'],   desc: '卷积、循环与注意力机制，现代 AI 的地基。' },
    { id: 't3',  cat: '基础', name: '大规模分布式训练', cost: 1800000,   weeks: 5,  needs: ['t2'],         gpuNeed: 100, desc: '上千张显卡协同工作，需要至少 100 算力支撑。' },
    { id: 't4',  cat: '基础', name: '模型压缩与推理优化', cost: 2800000,  weeks: 5,  needs: ['t2'],         desc: '让大模型跑得又快又省，产品体验的关键。' },
    { id: 'n1',  cat: '语言', name: '预训练语言模型',   cost: 600000,    weeks: 4,  needs: ['t2'],         desc: '海量文本 + 自监督学习，解锁语言模型训练。' },
    { id: 'n2',  cat: '语言', name: 'Transformer 架构', cost: 2000000,   weeks: 5,  needs: ['n1'],         desc: '注意力就是一切。解锁 7B 级模型与代码产品。' },
    { id: 'n3',  cat: '语言', name: 'RLHF 对齐技术',    cost: 4500000,   weeks: 7,  needs: ['n2', 't3'],   desc: '让模型听话、有用、无害。解锁 70B 模型与 B 端 API。' },
    { id: 'n4',  cat: '语言', name: '长上下文与思维链', cost: 10000000,  weeks: 9,  needs: ['n3'],         desc: '百万 token 上下文，深度推理能力，解锁 400B 巨兽。' },
    { id: 'n5',  cat: '语言', name: 'AGI 安全框架',     cost: 28000000,  weeks: 12, needs: ['n4'],         desc: '可控、可解释、可对齐。通向 AGI 的最后一道门。' },
    { id: 'c1',  cat: '视觉', name: '卷积视觉网络',     cost: 600000,    weeks: 3,  needs: ['t2'],         desc: '让机器看懂世界。' },
    { id: 'c2',  cat: '视觉', name: '扩散模型',         cost: 2500000,   weeks: 5,  needs: ['c1'],         desc: '从噪声中生成图像。解锁绘画产品与图像大模型。' },
    { id: 'c3',  cat: '视觉', name: '文生视频',         cost: 12000000,  weeks: 9,  needs: ['c2', 'n2'],   desc: '一句话生成电影级画面。解锁视频产品。' },
    { id: 's1',  cat: '语音', name: '语音识别',         cost: 500000,    weeks: 3,  needs: ['t2'],         desc: '听见人类的声音。' },
    { id: 's2',  cat: '语音', name: '语音合成与情感',   cost: 1800000,   weeks: 4,  needs: ['s1'],         desc: '会哭会笑的 AI 声音。解锁语音产品。' },
    { id: 'a1',  cat: '智能体', name: '工具调用与规划', cost: 3500000,   weeks: 5,  needs: ['n2'],         desc: '让模型学会使用工具。解锁智能体模型与代码产品。' },
    { id: 'a2',  cat: '智能体', name: '多智能体协作',   cost: 9000000,   weeks: 7,  needs: ['a1', 't4'],   desc: '一群 AI 组成团队自我协作。解锁智体平台。' },
    { id: 'x1',  cat: '芯片', name: '自研推理芯片',     cost: 22000000,  weeks: 14, needs: ['t3', 't4'],   desc: '摆脱进口依赖，算力成本大幅优化。解锁自研芯片采购。' }
  ];
  D.TECH_CATS = ['基础', '语言', '视觉', '语音', '智能体', '芯片'];

  /* ---------- 模型训练 ---------- */
  D.MODELS = [
    { id: 'minimind', name: '微光-1.5B',  cat: 'llm',   tech: 'n1', compute: 150,   weeks: 2,  data: 30,   base: 45 },
    { id: 'thunder',  name: '惊雷-7B',    cat: 'llm',   tech: 'n2', compute: 1000,  weeks: 4,  data: 120,  base: 62,  needCompute: 100 },
    { id: 'titan',    name: '泰坦-70B',   cat: 'llm',   tech: 'n3', compute: 5000,  weeks: 7,  data: 400,  base: 78 },
    { id: 'titanx',   name: '泰坦-400B',  cat: 'llm',   tech: 'n4', compute: 16000, weeks: 10, data: 1000, base: 90,  needCompute: 800 },
    { id: 'vision1',  name: '幻视-扩散',  cat: 'image', tech: 'c2', compute: 800,   weeks: 3,  data: 80,   base: 60 },
    { id: 'vision2',  name: '幻视-大模型', cat: 'image', tech: 'c2', compute: 3200,  weeks: 5,  data: 300,  base: 76 },
    { id: 'voice1',   name: '天籁语音',   cat: 'voice', tech: 's2', compute: 500,   weeks: 3,  data: 60,   base: 58 },
    { id: 'video1',   name: '流光视频',   cat: 'video', tech: 'c3', compute: 4500,  weeks: 7,  data: 500,  base: 72 },
    { id: 'agent1',   name: '智工体',     cat: 'agent', tech: 'a1', compute: 1500,  weeks: 4,  data: 150,  base: 65 }
  ];
  D.MODEL_CATS = { llm: '语言模型', image: '图像模型', voice: '语音模型', video: '视频模型', agent: '智能体' };

  /* ---------- 产品 ---------- */
  D.PRODUCTS = [
    { id: 'chat',  name: '智聊助手',     icon: '💬', model: 'llm',   tech: 'n1', minPerf: 40, weeks: 5, team: { algo: 2 },            cap: 8000000, price: 58,   pay: 0.12, mauCost: 0.02, b2b: false, launch: 5000, cb: { comp: 'xingchen', mult: 1 },    desc: '面向大众的 AI 对话产品，流量入口之王。' },
    { id: 'api',   name: '企业大模型 API', icon: '🔌', model: 'llm', tech: 'n3', minPerf: 60, weeks: 6, team: { algo: 2, sales: 1 },  cap: 3000,    price: 8000, pay: 1.0,  mauCost: 15,   b2b: true,  launch: 40,   cb: { comp: 'xingchen', mult: 0.95 }, desc: '把模型能力卖给企业，按客户数收费。' },
    { id: 'image', name: '妙笔绘画',     icon: '🎨', model: 'image', tech: 'c2', minPerf: 50, weeks: 5, team: { algo: 1, pm: 1 },     cap: 5000000, price: 42,   pay: 0.09, mauCost: 0.02, b2b: false, launch: 4000, cb: { comp: 'shenlan', mult: 1 },     desc: 'AI 绘画社区，设计师与二次元的最爱。' },
    { id: 'voice', name: '声动语音',     icon: '🎙️', model: 'voice', tech: 's2', minPerf: 45, weeks: 4, team: { algo: 1 },            cap: 3000000, price: 32,   pay: 0.08, mauCost: 0.02, b2b: false, launch: 3500, cb: { comp: 'guiji', mult: 1 },       desc: '情感语音助手，声入人心。' },
    { id: 'code',  name: '代码伴侣',     icon: '👨‍💻', model: 'llm',  tech: 'a1', minPerf: 60, weeks: 5, team: { algo: 2 },            cap: 2500000, price: 68,   pay: 0.09, mauCost: 0.02, b2b: false, launch: 3000, cb: { comp: 'xingchen', mult: 0.9 },  desc: '程序员的 AI 结对编程伙伴。' },
    { id: 'video', name: '视频梦工厂',   icon: '🎬', model: 'video', tech: 'c3', minPerf: 58, weeks: 7, team: { algo: 2, pm: 1 },     cap: 4000000, price: 75,   pay: 0.07, mauCost: 0.03, b2b: false, launch: 3500, cb: { comp: 'shenlan', mult: 0.92 },  desc: '一句话生成大片，内容创作者的新武器。' },
    { id: 'agent', name: '智体平台',     icon: '🤖', model: 'agent', tech: 'a2', minPerf: 55, weeks: 7, team: { algo: 2, sales: 1 },  cap: 2000,    price: 18000, pay: 1.0, mauCost: 18,   b2b: true,  launch: 20,   cb: { comp: 'guiji', mult: 0.95 },    desc: '企业级多智能体平台，下一个时代的基础设施。' }
  ];
  D.PRICE_TIERS = [
    { name: '低价', mult: 0.6, adj: 0.030 },
    { name: '标准', mult: 1.0, adj: 0 },
    { name: '高端', mult: 1.5, adj: -0.028 }
  ];

  /* ---------- 营销 ---------- */
  D.MKT = [
    { id: 'social', name: '社交媒体营销', icon: '📱', cost: 60000,  power: 1.0, weeks: 3, desc: '热搜话题种草，指定产品增长加速' },
    { id: 'ads',    name: '搜索引擎投放', icon: '🔎', cost: 150000, power: 1.6, weeks: 4, desc: '精准买量，指定产品大幅获客' },
    { id: 'event',  name: '线下品牌活动', icon: '🎪', cost: 400000, power: 0.8, weeks: 2, desc: '声望 +6，全线产品小幅加热' },
    { id: 'devcon', name: '开发者大会',   icon: '🎤', cost: 1000000, power: 2.0, weeks: 3, desc: '声望 +12，全线产品大幅加热，吸引人才' }
  ];

  /* ---------- 竞品 ---------- */
  D.COMPETITORS = [
    { id: 'xingchen', name: '星辰智能', icon: '✨', val: 1500000000, strength: 66, growth: 0.28, focus: 'llm',   relT: 7,  note: '语言模型的领跑者' },
    { id: 'guiji',    name: '硅基纪元', icon: '🧿', val: 1200000000, strength: 60, growth: 0.24, focus: 'agent', relT: 9,  note: '均衡巨头，什么都做' },
    { id: 'shenlan',  name: '深蓝科技', icon: '🌊', val: 800000000,  strength: 58, growth: 0.22, focus: 'image', relT: 8,  note: '视觉生成的王者' },
    { id: 'liangzi',  name: '量子火花', icon: '⚡', val: 400000000,  strength: 50, growth: 0.30, focus: 'llm',   relT: 6,  note: '低价搅局者，烧钱换增长' }
  ];
  D.RELEASE_NAMES = ['「天璇」', '「烛龙」', '「青冥」', '「扶摇」', '「沧海」', '「昆吾」', '「紫微」', '「太一」', '「北冥」', '「烛照」'];
  D.FOCUS_NAME = { llm: '语言', image: '视觉', voice: '语音', agent: '智能体', video: '视频' };

  /* ---------- 融资 ---------- */
  D.ROUNDS = [
    { id: 'seed', name: '种子轮', amount: 3000000,   pct: 12, mult: 8, base: 30000000,  cond: function (G) { return G.week >= 2; },           req: '经营满 2 周' },
    { id: 'a',    name: 'A 轮',   amount: 12000000,  pct: 15, mult: 7, base: 80000000,  cond: function (G) { return G.weeklyRev >= 50000 || G.fame >= 25; },   req: '周收入 ≥ ¥5万 或 声望 ≥ 25' },
    { id: 'b',    name: 'B 轮',   amount: 50000000,  pct: 18, mult: 6, base: 250000000, cond: function (G) { return G.weeklyRev >= 400000 && G.products.length >= 2; }, req: '周收入 ≥ ¥40万 且 已上线 2 款产品' },
    { id: 'c',    name: 'C 轮',   amount: 180000000, pct: 20, mult: 5, base: 700000000, cond: function (G) { return G.weeklyRev >= 1200000 && G.fame >= 55; }, req: '周收入 ≥ ¥120万 且 声望 ≥ 55' },
    { id: 'ipo',  name: 'IPO 上市', amount: 0, pct: 20, mult: 11, base: 0, cond: function (G) { return G.weeklyRev >= 2000000 && G.fame >= 60 && G.equityGiven <= 45 && (G.ipoStreak || 0) >= 6; }, req: '周收入 ≥ ¥200万 连续 6 周 且 声望 ≥ 60 且 股份出让 ≤ 45%' }
  ];
  D.LOAN = { amount: 800000, weekly: 70000, weeks: 12, max: 4 };

  /* ---------- AGI 计划 ---------- */
  D.AGI = { cost: 50000000, weeks: 16, compute: 3000, reqFame: 80 };

  /* ---------- 随机事件 ---------- */
  D.EVENTS = [
    {
      id: 'angel', once: true, weight: 10, cond: function (G) { return G.week >= 3; },
      title: '🔦 天使投资人来访', icon: '💼',
      text: '一位知名天使投资人听闻了你的创业故事，愿意以 6% 股份换取 ¥100 万启动资金。\n「我看好的不是你的产品，是你这群人。」',
      choices: [
        { t: '接受投资（+¥100万，出让 6% 股份）', fx: function (G) { AI.gain(1000000); G.equityGiven += 6; AI.fame(2); return '资金到账，投资人进入董事会。虽然股份变少了，但公司终于能喘口气了。'; } },
        { t: '婉拒（保持股权纯净）', fx: function (G) { AI.morale(-2); return '你选择咬牙自力更生。团队有些失望，但你的坚持赢得了一些人的尊敬。'; } }
      ]
    },
    {
      id: 'poach', weight: 8, cond: function (G) { return G.staff.length >= 6; },
      title: '⚔️ 挖角危机', icon: '🏃',
      text: '星辰智能看中了你的算法骨干，开出两倍薪资挖角。\n办公室气氛突然安静得可怕。',
      choices: [
        { t: '加薪挽留（-¥8万，士气 +4）', fx: function (G) { var ok = AI.spend(80000); if (!ok) return '账上现金不足，只能眼睁睁看着人离开……'; AI.morale(4); return '你拍板加薪留人。员工很感动，但 CFO 的脸都绿了。'; } },
        { t: '放其离开（失去技能最高的算法工程师）', fx: function (G) { AI.removeBestAlgo(); AI.morale(-8); return '核心算法工程师离职了。团队士气受挫，招聘会上要多花心思了。'; } }
      ]
    },
    {
      id: 'leak', weight: 7, cond: function (G) { return G.products.length >= 1; },
      title: '🚨 数据泄露危机', icon: '🕳️',
      text: '安全研究员发现你的产品存在数据泄露漏洞，媒体已经开始小范围讨论。',
      choices: [
        { t: '紧急公关与修复（-¥25万，声望 -3）', fx: function (G) { var ok = AI.spend(250000); if (!ok) { AI.fame(-12); return '没钱修复！事件持续发酵，声望大跌。'; } AI.fame(-3); return '48 小时内完成修复并发布透明公告，损失被控制在最小范围。'; } },
        { t: '冷处理，赌没人发现', fx: function (G) { if (Math.random() < 0.35) { AI.fame(-15); var fine = AI.spend(500000) ? 500000 : 0; return '被监管机构查处！罚款 ¥' + (fine / 10000) + ' 万（现金不足则欠账），声望大跌。'; } return '侥幸没人深究。但你知道，风险只是被推迟了。'; } }
      ]
    },
    {
      id: 'open_source', weight: 7, cond: function (G) { return G.models.length >= 1; },
      title: '🌟 开源社区倡议', icon: '📦',
      text: '研究员们联名提议：把小模型开源回馈社区，赢得开发者口碑。',
      choices: [
        { t: '开源（声望 +12，20% 概率爆红）', fx: function (G) { AI.fame(12); if (Math.random() < 0.2) { AI.bumpAll(1.5, 3); return '开源项目登上 GitHub 热榜第一！开发者蜂拥而至，全线产品用户暴涨！'; } return '开源后社区反响热烈，公司在开发者圈子里名声大振。'; } },
        { t: '保持闭源（声望 -3）', fx: function (G) { AI.fame(-3); return '社区有些失望，认为你「太商业化了」。'; } }
      ]
    },
    {
      id: 'subsidy', weight: 6, cond: function (G) { return G.week >= 10; },
      title: '🏛️ 政府补贴申请', icon: '📜',
      text: '市科创委发布了新一代人工智能专项补贴，你符合申报条件。',
      choices: [
        { t: '提交申请（55% 概率 +¥80万）', fx: function (G) { if (Math.random() < 0.55) { AI.gain(800000); return '申请通过！¥80 万专项补贴到账。'; } return '评审未通过，评委建议「加强应用落地」。白忙一场。'; } },
        { t: '放弃申报', fx: function (G) { return '你把时间花在了产品上。'; } }
      ]
    },
    {
      id: 'interview', weight: 6, cond: function (G) { return G.week >= 6; },
      title: '🎙️ 媒体专访邀约', icon: '📰',
      text: '科技媒体《硅谷之光》想对你做一期深度专访，标题暂定《下一个巨头？》。',
      choices: [
        { t: '接受专访', fx: function (G) { if (Math.random() < 0.6) { AI.fame(8); return '专访刷屏朋友圈，「下一个巨头」的话题登上热搜，声望大涨！'; } AI.fame(-4); return '记者断章取义，标题党让你很被动，声望小跌。'; } },
        { t: '婉拒（声望 -2）', fx: function (G) { AI.fame(-2); return '低调是你的风格，但媒体觉得你「架子大」。'; } }
      ]
    },
    {
      id: 'gpu_fail', weight: 6, cond: function (G) { return AI.computeTotal() >= 200; },
      title: '🔥 算力机房过热', icon: '🌡️',
      text: '机房空调故障，GPU 集群温度飙升，风扇声像直升机一样轰鸣。',
      choices: [
        { t: '紧急抢修（-¥12万）', fx: function (G) { var ok = AI.spend(120000); if (!ok) { AI.loseGpu(2); return '现金不足无法抢修，显卡烧了几张……'; } return '抢修及时，有惊无险。'; } },
        { t: '赌它撑得住（可能烧卡）', fx: function (G) { if (Math.random() < 0.55) { var n = 2 + Math.floor(Math.random() * 3); AI.loseGpu(n); return '还是烧了 ' + n + ' 张显卡。运维小哥欲哭无泪。'; } return '运气不错，温度扛住了，没造成损失。'; } }
      ]
    },
    {
      id: 'viral', weight: 5, cond: function (G) { return G.products.length >= 1; },
      title: '🚀 产品爆红出圈', icon: '🎊',
      text: '一位千万粉丝的博主自发推荐了你的产品，视频一夜之间百万播放！',
      choices: [
        { t: '顺势营销，全力承接', fx: function (G) { var p = AI.randProduct(); if (!p) return '暂无产品，错过了泼天流量……'; var def = AI.pdef(p.defId); var add = Math.floor(def.cap * 0.12 * (0.6 + p.quality / 100)); p.maus = Math.min(def.cap, p.maus + add); return def.name + ' 单周新增 ' + AI.fmtN(add) + ' 用户，服务器都加了三班倒！'; } }
      ]
    },
    {
      id: 'talent', once: true, weight: 6, cond: function (G) { return G.fame >= 25; },
      title: '🌠 天才少年慕名而来', icon: '🧑‍💻',
      text: '一位 17 岁的天才少年在开源社区声名鹊起，他只提了一个要求：加入你的公司。',
      choices: [
        { t: '张开怀抱（免费获得顶级算法工程师）', fx: function (G) { AI.addStaff('algo', 2, 88, 0); AI.fame(3); return '天才入职！全公司都来围观这位「卷王」。薪资全免，因为他只想要期权。'; } }
      ]
    },
    {
      id: 'bigco', weight: 6, cond: function (G) { return G.weeklyRev >= 100000; },
      title: '🤝 巨头合作邀约', icon: '🏢',
      text: '一家互联网巨头希望采购你们的技术授权，报价 ¥120 万，但要求品牌露出。',
      choices: [
        { t: '接受合作', fx: function (G) { if (Math.random() < 0.7) { AI.gain(1200000); AI.fame(4); return '合作愉快，授权费 ¥120 万到账，背书让声望上涨。'; } AI.fame(-3); return '巨头拖了三个月才签，还压了价，圈内笑话你们「跪着接单」。声望小跌。'; } },
        { t: '拒绝（保持独立）', fx: function (G) { AI.fame(-2); return '你拒绝了巨头。有些同事不理解，但你相信长期价值。'; } }
      ]
    },
    {
      id: 'ethics', weight: 6, cond: function (G) { return G.products.length >= 2; },
      title: '⚖️ 模型伦理争议', icon: '🗯️',
      text: '有用户晒出模型输出的有害内容截图，话题迅速发酵，「AI 伦理」冲上热搜。',
      choices: [
        { t: '道歉并加强审核（-¥20万，声望 +2）', fx: function (G) { var ok = AI.spend(200000); if (!ok) { AI.fame(-10); return '没钱整改，舆论持续发酵，声望大跌。'; } AI.fame(2); return '诚恳道歉 + 完善审核机制，反而赢得口碑，声望不降反升。'; } },
        { t: '强硬回应「断章取义」', fx: function (G) { if (Math.random() < 0.4) { AI.fame(-12); return '回应被二次传播，火上浇油，声望大跌。'; } AI.fame(3); return '网友吃这一套，舆论反转，「硬气」上热搜。'; } }
      ]
    },
    {
      id: 'price_war', weight: 6, cond: function (G) { return G.week >= 14; },
      title: '⚡ 量子火花发起价格战', icon: '📉',
      text: '量子火花宣布全线产品降价 50%，舆论哗然，你的用户开始观望。',
      choices: [
        { t: '跟进促销（4 周内收入 -10%，用户 +5%）', fx: function (G) { G.flags.priceWar = 4; AI.bumpAll(1.2, 4); return '价格战打响。短期利润承压，但用户量上升。'; } },
        { t: '按兵不动（用户流失 4%）', fx: function (G) { AI.churnAll(0.04); return '你坚持价值定价。部分价格敏感用户流向对手。'; } }
      ]
    },
    {
      id: 'chip_ban', once: true, weight: 7, cond: function (G) { return G.week >= 18; },
      title: '🚧 芯片供应链紧张', icon: '🚢',
      text: '国际供应链波动，进口 GPU 采购成本上涨 50%，预计持续 8 周。',
      choices: [
        { t: '知晓了（8 周内购卡涨价）', fx: function (G) { G.flags.gpuPriceUp = 8; return '采购部门紧急盘点库存。这段时间买显卡要多花 50% 的钱，是时候考虑自研芯片了。'; } }
      ]
    },
    {
      id: 'paper', weight: 5, cond: function (G) { return AI.bestModelPerf() >= 65; },
      title: '📄 顶会论文录用', icon: '🎓',
      text: '团队的研究成果被国际顶会收录为 oral 论文，全办公室沸腾了。',
      choices: [
        { t: '太棒了（声望 +8，士气 +5）', fx: function (G) { AI.fame(8); AI.morale(5); return '学界认可 + 技术品牌，猎头电话都被打爆了。'; } }
      ]
    },
    {
      id: 'teambuild', weight: 6, cond: function (G) { return G.staff.length >= 8; },
      title: '🎂 团建提议', icon: '🏖️',
      text: 'HR 提议组织一次团建，大家已经连续加班很久了。',
      choices: [
        { t: '批准团建（-¥4万，士气 +10）', fx: function (G) { var ok = AI.spend(40000); if (!ok) { AI.morale(-4); return '预算不够，团建泡汤，员工更累了。'; } AI.morale(10); return '海边烧烤 + 密室逃脱，大家玩得很开心，士气大涨！'; } },
        { t: '项目要紧，取消（士气 -6）', fx: function (G) { AI.morale(-6); return '「等产品上线就去」——这句话大家已经听过八遍了。'; } }
      ]
    },
    {
      id: 'hw_show', weight: 8, cond: function (G) { return !!G.techs.x1; },
      title: '🎪 硬件展会邀请', icon: '🖥️',
      text: '全球 AI 硬件大会邀请你展示自研推理芯片。',
      choices: [
        { t: '惊艳亮相（声望 +10，订单 +¥50万）', fx: function (G) { AI.fame(10); AI.gain(500000); return '现场跑分惊艳四座，三家大厂当场签了意向订单！'; } }
      ]
    },
    {
      id: 'policy', weight: 5, cond: function (G) { return G.week >= 20; },
      title: '🎉 产业政策利好', icon: '📢',
      text: '国家发布人工智能产业促进政策，全民 AI 热情被点燃。',
      choices: [
        { t: '拥抱风口（全线用户 +6%，声望 +4）', fx: function (G) { AI.bumpAll(1.0, 2); AI.churnAll(-0.06); AI.fame(4); return '风口来了！新用户涌入，全线产品热度上升。'; } }
      ]
    },
    {
      id: 'gray_data', weight: 5, cond: function (G) { return G.week >= 12; },
      title: '🕵️ 来路不明的数据包', icon: '💼',
      text: '一个中间人推销 200TB「超低价」训练数据，价格只有市价三分之一，来源可疑。',
      choices: [
        { t: '买！（-¥8万，65% 无事 / 35% 翻车）', fx: function (G) { var ok = AI.spend(80000); if (!ok) return '现金不足，作罢。'; G.dataTB += 200; if (Math.random() < 0.35) { AI.fame(-10); return '数据被爆涉及侵权，舆论危机，声望大跌。这 200TB 也不敢用了。'; } return '数据到手，训练效果显著提升，暂时没人追究来源。'; } },
        { t: '拒绝（声望 +1）', fx: function (G) { AI.fame(1); return '你选择干净的数据管道。法务小姐姐表示赞赏。'; } }
      ]
    },
    {
      id: 'star_break', weight: 5, cond: function (G) { return G.staff.length >= 4; },
      title: '💡 灵感突破', icon: '✨',
      text: '深夜的办公室，一位工程师在白板前兴奋地大喊：「我想到解法了！」',
      choices: [
        { t: '鼓励他深挖', fx: function (G) { var s = AI.bestAlgo(); if (s) { s.skill = Math.min(95, s.skill + 5); return s.name + ' 的技能提升 5 点，提出了新的训练技巧！'; } return '暂时没有算法工程师能消化这个灵感。'; } }
      ]
    },
    {
      id: 'burnout', weight: 8, cond: function (G) { return G.morale < 50; },
      title: '🥱 倦怠蔓延', icon: '😔',
      text: '工位上出现了褪黑素软糖和咖啡空罐，有人开始投简历了。',
      choices: [
        { t: '强制调休（士气 +12）', fx: function (G) { AI.morale(12); return '连休三天 + 取消周报，大家满血复活。'; } },
        { t: '发现金激励（-¥15万，士气 +18）', fx: function (G) { var ok = AI.spend(150000); if (!ok) { AI.morale(-3); return '现金不足，承诺的奖金发不出来，士气更低了。'; } AI.morale(18); return '每人一笔「辛苦费」，士气暴涨！'; } }
      ]
    },
    {
      id: 'rival_defect', weight: 5, cond: function (G) { return G.week >= 16; },
      title: '🐦 对手内讧', icon: '🎭',
      text: '传闻星辰智能的核心研究员出走了，他们的项目可能延期。',
      choices: [
        { t: '吃瓜（星辰智能实力 -3，声望 +3）', fx: function (G) { AI.compMinus('xingchen', 3); AI.fame(3); return '星辰智能的发布推迟了，媒体开始讨论「格局变动」。'; } }
      ]
    },
    {
      id: 'funding_boom', once: true, weight: 6, cond: function (G) { return G.week >= 24; },
      title: '🎈 AI 融资热潮', icon: '🕺',
      text: '「AI 泡沫还是黄金时代？」资本疯狂涌入，你的邮箱被 BP 回复塞满。',
      choices: [
        { t: '顺势路演（声望 +6，老股东跟投 +¥100万）', fx: function (G) { AI.fame(6); AI.gain(1000000); return '老股东追加持有一部分新份额，¥100 万到账。'; } }
      ]
    },
    {
      id: 'security_audit', weight: 6, cond: function (G) { return G.products.length >= 3; },
      title: '🔐 红队安全审计', icon: '🛡️',
      text: '白帽黑客团队向你的产品提交了一批高危漏洞。',
      choices: [
        { t: '全量整改（-¥18万）', fx: function (G) { var ok = AI.spend(180000); if (!ok) { G.flags.vuln = 1; return '没钱整改，漏洞被悬赏公开，下周可能出事。'; } G.flags.vuln = 0; return '漏洞全部修复，安全等级提升，用户更放心了。'; } },
        { t: '先放着（30% 用户流失）', fx: function (G) { G.flags.vuln = 1; if (Math.random() < 0.3) { AI.churnAll(0.08); return '漏洞被公开利用，用户流失 8%。'; } return '暂时风平浪静……但你心里清楚欠了一笔安全债。'; } }
      ]
    },
    {
      id: 'acquire', once: true, weight: 6, cond: function (G) { return G.week >= 30 && G.weeklyRev >= 500000; },
      title: '🗡️ 收购邀约', icon: '🏰',
      text: '硅基纪元董事长亲自到访：「我们愿意出 ¥2 亿现金收购贵公司，这是最好的时代，也是最后的窗口。」',
      choices: [
        { t: '接受收购（达成结局：卖身套现）', fx: function (G) { AI.endGame('acquired'); return ''; } },
        { t: '拒绝「我们要自己书写历史」', fx: function (G) { AI.fame(8); AI.morale(8); return '你的回应被团队传颂。所有人都燃烧了起来。'; } }
      ]
    },
    {
      id: 'cold_wave', weight: 5, cond: function (G) { return AI.computeTotal() >= 500; },
      title: '❄️ 极端天气预警', icon: '🌪️',
      text: '台风过境，电网不稳，数据中心面临断电风险。',
      choices: [
        { t: '启用备用电源（-¥10万）', fx: function (G) { var ok = AI.spend(100000); if (!ok) { AI.loseGpu(2); return '没钱买柴油，断电烧了 2 张卡。'; } return '备用电源顶住了，训练任务无恙。'; } },
        { t: '听天由命', fx: function (G) { if (Math.random() < 0.5) { AI.loseGpu(3); return '断电事故，3 张显卡损坏。'; } return '电网竟然稳住了，虚惊一场。'; } }
      ]
    },
    {
      id: 'user_complaint', weight: 6, cond: function (G) { return G.products.length >= 1 && AI.totalUsers() > 50000; },
      title: '📞 客服爆单', icon: '☎️',
      text: '产品更新后吐槽帖激增，客服后台排起了长队。',
      choices: [
        { t: '紧急回滚 + 全员客服（士气 -4）', fx: function (G) { AI.morale(-4); return '连夜回滚版本，全员接线。用户挽回了，工程师黑眼圈重了。'; } },
        { t: '发补偿券（收入 -5% 两周）', fx: function (G) { G.flags.coupon = 2; return '全员发放补偿券，舆情平息。'; } }
      ]
    }
  ];

  /* ---------- 成就 ---------- */
  D.ACHS = [
    { id: 'first_p',   icon: '🎉', name: '开业大吉', desc: '上线首款产品', cond: function (G) { return G.products.length >= 1; } },
    { id: 'users100k', icon: '🌱', name: '十万用户', desc: '总用户突破 10 万', cond: function (G) { return AI.totalUsers() >= 100000; } },
    { id: 'users1m',   icon: '🌳', name: '百万用户', desc: '总用户突破 100 万', cond: function (G) { return AI.totalUsers() >= 1000000; } },
    { id: 'rev1m',     icon: '💰', name: '周入百万', desc: '单周收入突破 ¥100 万', cond: function (G) { return G.weeklyRev >= 1000000; } },
    { id: 'model70',   icon: '🧠', name: '大模型之力', desc: '训练出 70B 级模型', cond: function (G) { return G.models.some(function (m) { return m.base >= 78; }); } },
    { id: 'rlhf',      icon: '🤝', name: '对齐大师', desc: '掌握 RLHF 对齐技术', cond: function (G) { return !!G.techs.n3; } },
    { id: 'roundB',    icon: '🏦', name: '资本加持', desc: '完成 B 轮融资', cond: function (G) { return G.roundIdx >= 3; } },
    { id: 'gpu1000',   icon: '⚡', name: '千卡集群', desc: '总算力达到 1000', cond: function (G) { return AI.computeTotal() >= 1000; } },
    { id: 'fame90',    icon: '👑', name: '行业顶流', desc: '声望达到 90', cond: function (G) { return G.fame >= 90; } },
    { id: 'staff30',   icon: '🏅', name: '群英荟萃', desc: '团队规模达到 30 人', cond: function (G) { return G.staff.length >= 30; } },
    { id: 'allprod',   icon: '🧩', name: '全家桶', desc: '上线 5 款产品', cond: function (G) { return G.products.length >= 5; } },
    { id: 'agi',       icon: '🌌', name: 'AGI 降临', desc: '完成 AGI 计划', cond: function (G) { return G.ended && G.ended.type === 'agi'; } },
    { id: 'ipo',       icon: '🔔', name: '敲钟时刻', desc: '完成 IPO 上市', cond: function (G) { return !!G.ipo; } },
    { id: 'no1',       icon: '🥇', name: '市值第一', desc: '市值超越所有竞品', cond: function (G) { return G.valuation > 0 && AI.maxCompVal() < G.valuation; } },
    { id: 'rich',      icon: '💎', name: '现金为王', desc: '账上现金突破 ¥2 亿', cond: function (G) { return G.money >= 200000000; } }
  ];

  /* ---------- 教程 ---------- */
  D.TUTORIAL = [
    { t: '👋 欢迎来到 2025', d: '你是「{NAME}」的创始人。账上有 ¥350 万、6 名员工、8 张显卡和一台梦想。\n\n目标：把公司做成 AI 巨头 —— 触发 AGI 或完成 IPO 并登顶市值，即可通关。\n一旦资金连续 6 周为负，公司就会破产。' },
    { t: '🔬 先搞科研', d: '「研发」页是科技树。建议路线：深度神经网络 → 预训练语言模型 → 训练出第一代模型。\n\n科研需要金钱 + 空闲的算法工程师。训练模型还需要算力和数据。' },
    { t: '🚀 再做产品', d: '有了模型就能在「产品」页立项开发。上线后用户自动增长：\n\n· 模型质量 vs 竞品水平 决定增长速度\n· 营销推广可短期加热\n· 对手会不断发布新模型，记得迭代产品！' },
    { t: '💰 钱从哪来', d: '早期：接外包项目 + 种子轮融资。\n中期：C 端订阅 + B 端 API。\n后期：多产品矩阵 + 多轮融资直至 IPO。\n\n每周结算工资、房租、电费，注意现金流！资金为负会收到警告，连续 6 周为负即破产。' },
    { t: '⌨️ 小贴士', d: '· 顶部按钮控制时间流速（暂停/1x/2x/4x）\n· 「运营」页买显卡、租云算力、采数据\n· 「市场」页做品牌营销涨声望\n· 「更多」页查看成就与存档\n\n祝你好运，未来的 AI 帝国之主！' }
  ];
  D.ERR_MSG = '脚本发生错误，已自动拦截：';

  global.D = D;
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
