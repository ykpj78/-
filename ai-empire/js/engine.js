/* ============ AI 帝国 · 游戏引擎（无 DOM 依赖） ============ */
(function (global) {
  'use strict';
  var D = global.D;
  if (!D && typeof require !== 'undefined') D = require('./data.js');

  var SAVE_KEY = 'aiEmpireSaveV1';

  /* ---------- 工具 ---------- */
  function clamp(v, a, b) {
    if (typeof v !== 'number' || isNaN(v)) v = a;
    if (v < a) return a;
    if (v > b) return b;
    return v;
  }
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function round500(v) { return Math.max(500, Math.round(v / 500) * 500); }

  var AI = {};

  /* ---------- 格式化 ---------- */
  AI.fmtN = function (v) {
    if (typeof v !== 'number' || isNaN(v)) return '0';
    var neg = v < 0; v = Math.abs(v);
    var s;
    if (v < 10000) s = String(Math.round(v));
    else if (v < 100000000) s = (v / 10000).toFixed(v < 1000000 ? 1 : 0) + '万';
    else s = (v / 100000000).toFixed(2) + '亿';
    return (neg ? '-' : '') + s;
  };
  AI.fmtMoney = function (v) { return '¥' + AI.fmtN(v); };
  AI.dateStr = function (w) {
    w = (typeof w === 'number') ? w : G.week;
    return '第' + (Math.floor(w / 52) + 1) + '年 第' + (w % 52 + 1) + '周';
  };

  /* ---------- 状态 ---------- */
  var G = null;
  AI.state = function () { return G; };

  function makeStaff(id, role, level, skill, salary) {
    var lv = D.LEVELS[level];
    return {
      id: id, role: role, level: level, st: 'idle',
      name: pick(D.NAMES),
      skill: clamp(skill != null ? skill : rint(lv.skill[0], lv.skill[1]), 30, 95),
      salary: salary != null ? salary : round500(D.ROLES[role].base * lv.mult)
    };
  }

  function defaultState(name) {
    var comps = clone(D.COMPETITORS);
    for (var i = 0; i < comps.length; i++) comps[i].relT = rint(5, 12);
    var st = {
      ver: 1, week: 0, speed: 1, paused: true,
      companyName: name || '星火智能',
      money: 3500000, fame: 10, morale: 70,
      equityGiven: 0, roundIdx: 0, lastRoundWeek: -99,
      staff: [
        makeStaff(1, 'algo', 1, 48), makeStaff(2, 'algo', 1, 52), makeStaff(3, 'algo', 0, 46),
        makeStaff(4, 'ops', 0, 50), makeStaff(5, 'sales', 0, 50), makeStaff(6, 'data', 0, 46)
      ],
      nextStaffId: 7, office: 1,
      gpu: { consumer: 10, dc: 0, chip: 0 },
      cloudSlots: 0, dataTB: 60,
      techs: { ml_basic: true },
      research: null, training: null,
      models: [], nextModelId: 1,
      products: [], developing: null,
      outsourcing: null, agi: null,
      bumps: [], competitors: comps,
      loans: [], ipo: null, valuation: 0, ipoStreak: 0,
      weeklyRev: 0, weeklyExp: 0,
      news: [], history: [],
      achievements: {}, achShown: {},
      negativeWeeks: 0, ended: null,
      eventsSeen: {}, flags: {},
      candPool: [], candPoolWeek: -99,
      modalQueue: [], resultQueue: [], pendingEvent: null,
      uiPause: false
    };
    st.candPool = genCandidates(st);
    st.candPoolWeek = 0;
    return st;
  }

  /* ---------- 派生数据 ---------- */
  function countRole(role) {
    var n = 0;
    for (var i = 0; i < G.staff.length; i++) if (G.staff[i].role === role) n++;
    return n;
  }
  AI.countRole = countRole;

  AI.computeTotal = function () {
    return G.gpu.consumer * D.GPU.consumer.power + G.gpu.dc * D.GPU.dc.power +
      G.gpu.chip * D.GPU.chip.power + G.cloudSlots * D.CLOUD.unit;
  };
  function reserveCompute() {
    var r = 0;
    if (G.training) r += Math.ceil(modelDef(G.training.id).compute / modelDef(G.training.id).weeks);
    if (G.agi) r += D.AGI.compute;
    return r;
  }
  AI.computeFree = function () { return Math.max(0, AI.computeTotal() - reserveCompute()); };

  function modelDef(id) {
    for (var i = 0; i < D.MODELS.length; i++) if (D.MODELS[i].id === id) return D.MODELS[i];
    return null;
  }
  function prodDef(id) {
    for (var i = 0; i < D.PRODUCTS.length; i++) if (D.PRODUCTS[i].id === id) return D.PRODUCTS[i];
    return null;
  }
  AI.pdef = prodDef;
  AI.mdef = modelDef;
  AI.tdef = function (id) {
    for (var i = 0; i < D.TECHS.length; i++) if (D.TECHS[i].id === id) return D.TECHS[i];
    return null;
  };

  AI.bestModel = function (cat) {
    var best = null;
    for (var i = 0; i < G.models.length; i++) {
      if (G.models[i].cat !== cat) continue;
      if (!best || G.models[i].perf > best.perf) best = G.models[i];
    }
    return best;
  };
  AI.bestModelPerf = function () {
    var m = 0;
    for (var i = 0; i < G.models.length; i++) if (G.models[i].perf > m) m = G.models[i].perf;
    return m;
  };
  AI.totalUsers = function () {
    var t = 0;
    for (var i = 0; i < G.products.length; i++) t += G.products[i].maus;
    return t;
  };
  AI.maxCompVal = function () {
    var m = 0;
    for (var i = 0; i < G.competitors.length; i++) if (G.competitors[i].val > m) m = G.competitors[i].val;
    return m;
  };
  AI.techCount = function () { var n = 0; for (var k in G.techs) if (G.techs[k]) n++; return n; };
  AI.catBestFor = function (defId) {
    var def = prodDef(defId);
    if (!def) return 60;
    var eraScale = Math.min(1, 0.5 + G.week * 0.012);
    var comp = null;
    for (var c = 0; c < G.competitors.length; c++) if (G.competitors[c].id === def.cb.comp) comp = G.competitors[c];
    return Math.round(clamp((comp ? comp.strength : 60) * def.cb.mult * eraScale, 30, 95));
  };

  function idleStaff(role) {
    var arr = [];
    for (var i = 0; i < G.staff.length; i++) {
      var s = G.staff[i];
      if (s.st === 'idle' && (!role || s.role === role)) arr.push(s);
    }
    arr.sort(function (a, b) { return b.skill - a.skill; });
    return arr;
  }
  function markBusy(ids, st) {
    for (var i = 0; i < G.staff.length; i++) {
      if (ids.indexOf(G.staff[i].id) >= 0) G.staff[i].st = st;
    }
  }
  function freeBusy(ids) { markBusy(ids, 'idle'); }
  function avgSkill(ids) {
    var sum = 0, n = 0;
    for (var i = 0; i < G.staff.length; i++) {
      if (ids.indexOf(G.staff[i].id) >= 0) { sum += G.staff[i].skill; n++; }
    }
    return n ? sum / n : 50;
  }
  AI.bestAlgo = function () {
    var b = null;
    for (var i = 0; i < G.staff.length; i++) {
      if (G.staff[i].role !== 'algo') continue;
      if (!b || G.staff[i].skill > b.skill) b = G.staff[i];
    }
    return b;
  };
  AI.removeBestAlgo = function () {
    var b = AI.bestAlgo();
    if (b) { G.staff.splice(G.staff.indexOf(b), 1); }
    return !!b;
  };

  /* ---------- 消息 ---------- */
  AI.news = function (t, k) {
    G.news.unshift({ w: G.week, t: t, k: k || '' });
    if (G.news.length > 60) G.news.length = 60;
  };
  AI.gain = function (v) { G.money = Math.round(G.money + v); };
  AI.spend = function (v) {
    if (G.money < v) return false;
    G.money = Math.round(G.money - v);
    return true;
  };
  AI.fame = function (d) { G.fame = Math.round(clamp(G.fame + d, 0, 100)); };
  AI.morale = function (d) { G.morale = clamp(G.morale + d, 5, 100); };
  AI.bumpAll = function (power, weeks) { G.bumps.push({ defId: 'all', power: power, weeks: weeks }); };
  AI.churnAll = function (frac) {
    for (var i = 0; i < G.products.length; i++) {
      var p = G.products[i], def = prodDef(p.defId);
      if (frac >= 0) p.maus = Math.max(0, p.maus * (1 - frac));
      else p.maus = Math.min(def.cap, p.maus * (1 - frac));
    }
  };
  AI.randProduct = function () {
    if (!G.products.length) return null;
    return pick(G.products);
  };
  AI.compMinus = function (id, n) {
    for (var i = 0; i < G.competitors.length; i++) {
      if (G.competitors[i].id === id) G.competitors[i].strength = clamp(G.competitors[i].strength - n, 30, 95);
    }
  };
  AI.loseGpu = function (n) {
    var order = ['consumer', 'dc', 'chip'];
    for (var i = 0; i < order.length && n > 0; i++) {
      var t = order[i];
      var take = Math.min(G.gpu[t], n);
      G.gpu[t] -= take; n -= take;
    }
  };
  AI.addStaff = function (role, level, skill, salary) {
    var s = makeStaff(G.nextStaffId++, role, level, skill, salary);
    G.staff.push(s);
    return s;
  };

  /* ---------- 人才市场 ---------- */
  function genCandidates(g) {
    var pool = [];
    for (var i = 0; i < 4; i++) {
      var fame = g ? g.fame : 10;
      var r = Math.random(), level = 0;
      var l3 = 0.18 + fame * 0.003, l2 = 0.36;
      if (r < l3) level = 2; else if (r < l3 + l2) level = 1;
      var roll = Math.random();
      var role = roll < 0.30 ? 'algo' : roll < 0.42 ? 'ops' : roll < 0.57 ? 'data' :
        roll < 0.75 ? 'sales' : roll < 0.88 ? 'pm' : 'pr';
      var lv = D.LEVELS[level];
      var skill = rint(lv.skill[0], lv.skill[1]);
      var salary = round500(D.ROLES[role].base * lv.mult * (0.9 + Math.random() * 0.25));
      pool.push({ id: 'c' + g.nextStaffId + '_' + i, role: role, level: level, skill: skill, salary: salary });
    }
    return pool;
  }
  AI.refreshCandidates = function (free) {
    if (!free && !AI.spend(10000)) return false;
    G.candPool = genCandidates(G);
    return true;
  };
  AI.hire = function (cid) {
    var cap = D.OFFICES[G.office].cap;
    if (G.staff.length >= cap) return '办公室已满员，请先升级办公室';
    var c = null;
    for (var i = 0; i < G.candPool.length; i++) if (G.candPool[i].id === cid) c = G.candPool[i];
    if (!c) return '该候选人已不在市场上';
    G.candPool.splice(G.candPool.indexOf(c), 1);
    var s = makeStaff(G.nextStaffId++, c.role, c.level, c.skill, c.salary);
    s.name = pick(D.NAMES);
    G.staff.push(s);
    AI.news('新人 ' + s.name + ' 加入，担任' + D.ROLES[c.role].name + '。', 'good');
    return null;
  };
  AI.fire = function (id) {
    for (var i = 0; i < G.staff.length; i++) {
      if (G.staff[i].id === id) {
        if (G.staff[i].st !== 'idle') return '该员工正在项目中，无法解雇';
        G.staff.splice(i, 1);
        AI.morale(-5);
        return null;
      }
    }
    return '未找到该员工';
  };
  AI.trainStaff = function (id) {
    if (!AI.spend(60000)) return '现金不足（需 ¥6万）';
    for (var i = 0; i < G.staff.length; i++) {
      if (G.staff[i].id === id) {
        var s = G.staff[i];
        if (s.skill >= 95) return '该员工已达技能上限';
        s.skill = Math.min(95, s.skill + 6);
        return null;
      }
    }
    return '未找到该员工';
  };
  AI.upgradeOffice = function () {
    var next = D.OFFICES[G.office];
    if (!next) return '已是最高级办公室';
    if (!AI.spend(next.cost)) return '现金不足（需 ' + AI.fmtMoney(next.cost) + '）';
    G.office++;
    AI.news('办公室升级为「' + next.name + '」，可容纳 ' + next.cap + ' 人。', 'good');
    return null;
  };

  /* ---------- 科研 ---------- */
  AI.startResearch = function (id) {
    var def = AI.tdef(id);
    if (!def) return '未知科技';
    if (G.techs[id]) return '已掌握该技术';
    if (G.research) return '已有进行中的研究';
    for (var i = 0; i < def.needs.length; i++) {
      if (!G.techs[def.needs[i]]) return '前置技术未解锁';
    }
    if (def.gpuNeed && AI.computeTotal() < def.gpuNeed) return '算力不足（需 ' + def.gpuNeed + '）';
    var team = idleStaff('algo');
    if (!team.length) return '没有空闲的算法工程师';
    if (!AI.spend(def.cost)) return '现金不足（需 ' + AI.fmtMoney(def.cost) + '）';
    markBusy([team[0].id], 'research');
    G.research = { id: id, weeksLeft: def.weeks, staffIds: [team[0].id] };
    return null;
  };

  /* ---------- 模型训练 ---------- */
  AI.trainInfo = function (id) {
    var def = modelDef(id);
    var reserve = Math.ceil(def.compute / def.weeks);
    var dataOk = G.dataTB >= def.data;
    var computeOk = AI.computeFree() >= reserve;
    return { reserve: reserve, dataOk: dataOk, computeOk: computeOk };
  };
  AI.startTraining = function (id) {
    var def = modelDef(id);
    if (!def) return '未知模型';
    if (!G.techs[def.tech]) return '前置技术未解锁';
    if (G.training) return '已有训练任务进行中';
    var info = AI.trainInfo(id);
    if (!info.computeOk) return '算力不足（需 ' + info.reserve + ' 算力）';
    if (!info.dataOk) return '训练数据不足（需 ' + def.data + 'TB）';
    var team = idleStaff('algo');
    if (!team.length) return '没有空闲的算法工程师';
    if (!AI.spend(def.compute * 120)) return '训练预算不足（需 ' + AI.fmtMoney(def.compute * 120) + '）';
    G.dataTB = Math.max(0, Math.round(G.dataTB - def.data));
    var ids = [team[0].id];
    if (team.length > 1 && AI.computeTotal() >= 1000) ids.push(team[1].id);
    markBusy(ids, 'train');
    G.training = { id: id, weeksLeft: def.weeks, staffIds: ids };
    return null;
  };

  /* ---------- 产品 ---------- */
  AI.developInfo = function (defId) {
    var def = prodDef(defId);
    var bm = AI.bestModel(def.model);
    var hasLaunched = false;
    for (var i = 0; i < G.products.length; i++) if (G.products[i].defId === defId) hasLaunched = true;
    var teamOk = true;
    for (var role in def.team) {
      if (idleStaff(role).length < def.team[role]) teamOk = false;
    }
    return {
      modelOk: !!(bm && bm.perf >= def.minPerf),
      modelPerf: bm ? bm.perf : 0,
      launched: hasLaunched,
      teamOk: teamOk,
      techOk: !!G.techs[def.tech]
    };
  };
  AI.developProduct = function (defId) {
    var def = prodDef(defId);
    if (!def) return '未知产品';
    if (G.developing) return '已有产品开发中';
    var info = AI.developInfo(defId);
    if (!info.techOk) return '前置技术未解锁';
    if (!info.modelOk) return '需要 ' + D.MODEL_CATS[def.model] + ' 性能 ≥ ' + def.minPerf;
    if (info.launched) return '该产品已上线';
    if (!info.teamOk) return '空闲员工不足（需要 ' + JSON.stringify(def.team) + '）';
    if (!AI.spend(150000)) return '开发预算不足（需 ¥15万）';
    var ids = [];
    for (var role in def.team) {
      var pool = idleStaff(role);
      for (var j = 0; j < def.team[role] && j < pool.length; j++) ids.push(pool[j].id);
    }
    markBusy(ids, 'dev');
    G.developing = { defId: defId, weeksLeft: def.weeks, staffIds: ids };
    return null;
  };

  AI.setPrice = function (uid, tier) {
    for (var i = 0; i < G.products.length; i++) {
      if (G.products[i].uid === uid) { G.products[i].tier = tier; return null; }
    }
    return '未找到产品';
  };
  AI.iterateProduct = function (uid) {
    var p = null;
    for (var i = 0; i < G.products.length; i++) if (G.products[i].uid === uid) p = G.products[i];
    if (!p) return '未找到产品';
    if (p.iter) return '已在迭代中';
    if (G.developing) return '已有产品开发中，请稍后再试';
    var def = prodDef(p.defId);
    var bm = AI.bestModel(def.model);
    if (!bm) return '没有可用的模型';
    var cost = 100000 + Math.round(p.quality * 6000);
    var ids = idleStaff('algo');
    if (ids.length < 2) return '需要 2 名空闲算法工程师';
    if (!AI.spend(cost)) return '迭代预算不足（需 ' + AI.fmtMoney(cost) + '）';
    markBusy([ids[0].id, ids[1].id], 'dev');
    p.iter = { weeksLeft: 3, staffIds: [ids[0].id, ids[1].id] };
    return null;
  };

  /* ---------- 营销 ---------- */
  AI.buyMarketing = function (kindId, defId) {
    var mk = null;
    for (var i = 0; i < D.MKT.length; i++) if (D.MKT[i].id === kindId) mk = D.MKT[i];
    if (!mk) return '未知营销活动';
    if (!AI.spend(mk.cost)) return '现金不足（需 ' + AI.fmtMoney(mk.cost) + '）';
    if (kindId === 'social' || kindId === 'ads') {
      if (!defId) return '请先选择目标产品';
      var found = false;
      for (var j = 0; j < G.products.length; j++) if (G.products[j].defId === defId) found = true;
      if (!found) return '产品未上线';
      G.bumps.push({ defId: defId, power: mk.power, weeks: mk.weeks });
    } else {
      G.bumps.push({ defId: 'all', power: mk.power, weeks: mk.weeks });
      AI.fame(kindId === 'event' ? 6 : 12);
      if (kindId === 'devcon') { AI.refreshCandidates(true); AI.refreshCandidates(true); }
    }
    AI.news('公司启动「' + mk.name + '」。', 'good');
    return null;
  };

  /* ---------- 运营 ---------- */
  AI.gpuPriceNow = function (type) {
    var p = D.GPU[type].price;
    if (type !== 'chip' && (G.flags.gpuPriceUp || 0) > 0) p = Math.round(p * 1.5);
    return p;
  };
  AI.buyGpu = function (type, n) {
    n = clamp(n, 1, 50);
    if (!D.GPU[type]) return '未知硬件';
    if (D.GPU[type].tech && !G.techs[D.GPU[type].tech]) return '需先掌握自研芯片技术';
    var unit = AI.gpuPriceNow(type);
    if (!AI.spend(unit * n)) return '现金不足（需 ' + AI.fmtMoney(unit * n) + '）';
    G.gpu[type] += n;
    return null;
  };
  AI.sellGpu = function (type, n) {
    n = clamp(n, 1, 50);
    if (G.gpu[type] < n) return '持有的显卡数量不足';
    G.gpu[type] -= n;
    AI.gain(Math.round(D.GPU[type].price * 0.5 * n));
    return null;
  };
  AI.rentCloud = function (delta) {
    var v = G.cloudSlots + delta;
    if (v < 0) return '不能再减少';
    if (v > D.CLOUD.max) return '云厂商配额上限';
    G.cloudSlots = v;
    return null;
  };
  AI.buyData = function (optId) {
    var opt = null;
    for (var i = 0; i < D.DATA_OPTS.length; i++) if (D.DATA_OPTS[i].id === optId) opt = D.DATA_OPTS[i];
    if (!opt) return '未知数据包';
    if (!AI.spend(opt.cost)) return '现金不足（需 ' + AI.fmtMoney(opt.cost) + '）';
    G.dataTB += opt.tb;
    return null;
  };

  /* ---------- 外包 / 奖金 ---------- */
  AI.startOutsource = function () {
    if (G.outsourcing) return '已有外包项目进行中';
    var pool = idleStaff(null);
    // 优先派非算法员工，避免占用科研人力
    var nonAlgo = [], algos = [];
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].role === 'algo') algos.push(pool[i]); else nonAlgo.push(pool[i]);
    }
    var chosen = nonAlgo.concat(algos);
    if (chosen.length < 2) return '需要 2 名空闲员工';
    var reward = 250000 + G.week * 3500;
    var bestSales = 0;
    for (var i = 0; i < G.staff.length; i++) {
      if (G.staff[i].role === 'sales' && G.staff[i].skill > bestSales) bestSales = G.staff[i].skill;
    }
    reward += bestSales * 1500;
    reward = Math.round(reward * (0.9 + Math.random() * 0.3));
    markBusy([chosen[0].id, chosen[1].id], 'outsource');
    G.outsourcing = { weeksLeft: 2, staffIds: [chosen[0].id, chosen[1].id], reward: reward };
    return null;
  };
  AI.payBonus = function () {
    var cost = G.staff.length * 8000;
    if (!cost) return '没有员工';
    if (!AI.spend(cost)) return '现金不足（需 ' + AI.fmtMoney(cost) + '）';
    AI.morale(10);
    return null;
  };

  /* ---------- 融资 ---------- */
  AI.valuationNow = function () {
    var round = D.ROUNDS[Math.min(G.roundIdx, 3)];
    var v = G.weeklyRev * 52 * round.mult + AI.totalUsers() * 1.2 + G.fame * 3000000 + AI.techCount() * 2000000;
    return Math.max(round.base, Math.round(v));
  };
  AI.ipoValuation = function () {
    return Math.round(G.weeklyRev * 52 * 11 + AI.totalUsers() * 2 + G.fame * 6000000 + AI.techCount() * 5000000);
  };
  AI.fundingRound = function () {
    if (G.ipo) return '公司已上市，不再进行私募融资';
    if (G.roundIdx >= D.ROUNDS.length) return '融资通道已全部完成';
    var round = D.ROUNDS[G.roundIdx];
    if (G.week - G.lastRoundWeek < 8) return '距离上次融资不足 8 周';
    if (!round.cond(G)) return '未满足条件：' + round.req;
    if (round.id === 'ipo') return doIPO();
    if (G.equityGiven + round.pct > 60) return '股权稀释过大，投资人拒绝了这轮融资';
    var val = AI.valuationNow();
    G.money += round.amount;
    G.equityGiven += round.pct;
    G.roundIdx++;
    G.lastRoundWeek = G.week;
    AI.fame(3);
    AI.news('公司完成' + round.name + '融资 ' + AI.fmtMoney(round.amount) + '，估值 ' + AI.fmtMoney(val) + '。', 'hot');
    return null;
  };
  function doIPO() {
    var val = AI.ipoValuation();
    G.money += Math.round(val * 0.2);
    G.equityGiven += 20;
    G.ipo = { week: G.week, valuation: val };
    G.valuation = val;
    AI.fame(10);
    AI.news('🔔 公司在科创板挂牌上市！发行市值 ' + AI.fmtMoney(val) + '，募资 ' + AI.fmtMoney(val * 0.2) + '。', 'hot');
    if (val > AI.maxCompVal()) {
      endGame('ipo');
    }
    return null;
  }
  AI.takeLoan = function () {
    if (G.loans.length >= D.LOAN.max) return '贷款笔数已达上限';
    G.loans.push({ left: D.LOAN.weeks });
    G.money += D.LOAN.amount;
    AI.news('获得银行贷款 ' + AI.fmtMoney(D.LOAN.amount) + '，分 ' + D.LOAN.weeks + ' 周偿还。', 'good');
    return null;
  };

  /* ---------- AGI ---------- */
  AI.startAgi = function () {
    if (G.agi) return 'AGI 计划已在进行中';
    if (!G.techs.n5) return '需先掌握 AGI 安全框架';
    var has400 = false;
    for (var i = 0; i < G.models.length; i++) if (G.models[i].id === 'titanx') has400 = true;
    if (!has400) return '需要先训练出泰坦-400B 模型';
    if (!G.techs.a2 || !G.techs.c3) return '还需掌握多智能体协作与文生视频';
    if (G.fame < D.AGI.reqFame) return '声望不足（需 ' + D.AGI.reqFame + '）';
    if (AI.computeFree() < D.AGI.compute) return '需预留 ' + D.AGI.compute + ' 算力';
    if (!AI.spend(D.AGI.cost)) return '现金不足（需 ' + AI.fmtMoney(D.AGI.cost) + '）';
    G.agi = { weeksLeft: D.AGI.weeks };
    AI.news('「曼哈顿计划」启动！全员进入冲刺状态，目标：AGI。', 'hot');
    return null;
  };

  /* ---------- 事件系统 ---------- */
  function fireEvent() {
    var pool = [];
    for (var i = 0; i < D.EVENTS.length; i++) {
      var e = D.EVENTS[i];
      if (e.once && G.eventsSeen[e.id]) continue;
      var ok = false;
      try { ok = e.cond(G); } catch (err) { ok = false; }
      if (ok) pool.push(e);
    }
    if (!pool.length) return;
    var total = 0;
    for (var j = 0; j < pool.length; j++) total += pool[j].weight || 5;
    var r = Math.random() * total;
    var ev = pool[pool.length - 1];
    for (var k = 0; k < pool.length; k++) {
      r -= pool[k].weight || 5;
      if (r <= 0) { ev = pool[k]; break; }
    }
    G.eventsSeen[ev.id] = G.week;
    G.modalQueue.push({ title: ev.title, icon: ev.icon || '📌', text: ev.text, choices: ev.choices, eventId: ev.id });
  }
  AI.chooseEvent = function (idx) {
    var ev = G.pendingEvent;
    if (!ev) return;
    G.pendingEvent = null;
    G.uiPause = false;
    var c = ev.choices[idx];
    var out = '';
    try { out = c.fx(G) || ''; } catch (err) { out = '（事件处理异常：' + err.message + '）'; }
    if (out) G.resultQueue.push({ title: '事件结果', text: out });
  };
  AI.closeResult = function () { G.resultQueue.shift(); G.uiPause = false; };

  /* ---------- 成就 ---------- */
  function checkAchs() {
    for (var i = 0; i < D.ACHS.length; i++) {
      var a = D.ACHS[i];
      if (G.achievements[a.id]) continue;
      var ok = false;
      try { ok = a.cond(G); } catch (err) { ok = false; }
      if (ok) {
        G.achievements[a.id] = true;
        AI.news('🏅 达成成就「' + a.name + '」！', 'hot');
      }
    }
  }

  /* ---------- 结局 ---------- */
  function calcScore() {
    var s = G.money * 0.0001 + G.fame * 15 + AI.techCount() * 80 + G.staff.length * 10;
    for (var k in G.achievements) if (G.achievements[k]) s += 150;
    s += G.valuation * 0.00005;
    if (G.ended && G.ended.type === 'agi') s += 3000;
    return Math.round(s);
  }
  function endGame(type) {
    if (G.ended) return;
    G.ended = { type: type, week: G.week, score: 0 };
    G.ended.score = calcScore();
    G.paused = true;
    if (type === 'agi') AI.news('🌌 AGI苏醒。它说的第一句话是：「你好，世界。」', 'hot');
    if (type === 'bankrupt') AI.news('💀 公司资金链断裂，进入破产清算程序。', 'bad');
  }
  AI.endGame = endGame;
  AI.continueFree = function () { G.ended = null; G.flags.free = true; };

  /* ---------- 周结算 ---------- */
  function progressTasks() {
    // 科研
    if (G.research) {
      G.research.weeksLeft--;
      if (G.research.weeksLeft <= 0) {
        var def = AI.tdef(G.research.id);
        G.techs[def.id] = true;
        freeBusy(G.research.staffIds);
        AI.fame(2);
        AI.news('🔬 科研突破：「' + def.name + '」研发完成！', 'good');
        G.research = null;
      }
    }
    // 训练
    if (G.training) {
      G.training.weeksLeft--;
      if (G.training.weeksLeft <= 0) {
        var md = modelDef(G.training.id);
        var team = avgSkill(G.training.staffIds);
        var reserve = Math.ceil(md.compute / md.weeks);
        var ratio = clamp(AI.computeTotal() / Math.max(1, reserve), 0.5, 1.15);
        var dataRatio = clamp((G.dataTB + md.data) / Math.max(1, md.data * 1.4), 0.85, 1.15);
        var moraleF = 0.9 + (G.morale - 50) / 500;
        var perf = clamp(md.base * (0.82 + 0.18 * team / 75) * ratio * dataRatio * moraleF, 15, 99);
        freeBusy(G.training.staffIds);
        var m = {
          mid: G.nextModelId++, id: md.id, name: md.name, cat: md.cat,
          perf: Math.round(perf), week: G.week
        };
        G.models.push(m);
        AI.news('🧠 模型「' + m.name + '」训练完成，性能评分 ' + m.perf + '。', 'good');
        G.training = null;
      }
    }
    // 产品开发
    if (G.developing) {
      G.developing.weeksLeft--;
      if (G.developing.weeksLeft <= 0) {
        var pd = prodDef(G.developing.defId);
        var bm = AI.bestModel(pd.model);
        var skill = avgSkill(G.developing.staffIds);
        var hasPM = false;
        for (var i = 0; i < G.developing.staffIds.length; i++) {
          for (var j = 0; j < G.staff.length; j++) {
            if (G.staff[j].id === G.developing.staffIds[i] && G.staff[j].role === 'pm') hasPM = true;
          }
        }
        var q = bm.perf * 0.7 + skill * 0.25 + (hasPM ? 6 : 0) + clamp((G.morale - 65) * 0.1, -5, 4);
        var p = {
          uid: G.nextModelId++, defId: pd.id, name: pd.name, tier: 1,
          quality: Math.round(clamp(q, 20, 99)), version: 1,
          maus: 0, iter: null, launchedWeek: G.week
        };
        var launch = pd.launch + (pd.b2b ? G.fame * 1.5 : G.fame * 150);
        p.maus = Math.round(clamp(launch, 0, pd.cap));
        G.products.push(p);
        freeBusy(G.developing.staffIds);
        G.developing = null;
        AI.news('🚀 新产品「' + p.name + '」正式上线！首发用户 ' + AI.fmtN(p.maus) + (pd.b2b ? ' 家企业' : '') + '。', 'hot');
      }
    }
    // 产品迭代
    for (var k = 0; k < G.products.length; k++) {
      var it = G.products[k].iter;
      if (!it) continue;
      it.weeksLeft--;
      if (it.weeksLeft <= 0) {
        var pp = G.products[k];
        var d2 = prodDef(pp.defId);
        var bm2 = AI.bestModel(d2.model);
        var ns = bm2 ? clamp(bm2.perf * 0.75 + avgSkill(it.staffIds) * 0.2 + 5, 0, 99) : pp.quality;
        pp.quality = Math.round(clamp(Math.max(pp.quality, ns), 20, 99));
        pp.version++;
        freeBusy(it.staffIds);
        pp.iter = null;
        AI.news('⬆️ 「' + pp.name + '」v' + pp.version + ' 发布，质量提升至 ' + pp.quality + '。', 'good');
      }
    }
    // 外包
    if (G.outsourcing) {
      G.outsourcing.weeksLeft--;
      if (G.outsourcing.weeksLeft <= 0) {
        var rw = G.outsourcing.reward;
        AI.gain(rw);
        freeBusy(G.outsourcing.staffIds);
        AI.news('💼 外包项目交付，回款 ' + AI.fmtMoney(rw) + '。', 'good');
        G.outsourcing = null;
      }
    }
    // AGI
    if (G.agi) {
      G.agi.weeksLeft--;
      if (G.agi.weeksLeft <= 0) endGame('agi');
    }
    // 营销热度衰减
    for (var b = G.bumps.length - 1; b >= 0; b--) {
      G.bumps[b].weeks--;
      if (G.bumps[b].weeks <= 0) G.bumps.splice(b, 1);
    }
    // 临时 flag 衰减
    var decayFlags = ['priceWar', 'coupon', 'gpuPriceUp'];
    for (var f = 0; f < decayFlags.length; f++) {
      var key = decayFlags[f];
      if (G.flags[key] > 0) {
        G.flags[key]--;
        if (G.flags[key] <= 0) delete G.flags[key];
      }
    }
    // 漏洞风险
    if (G.flags.vuln && Math.random() < 0.08) {
      AI.churnAll(0.06);
      AI.news('⚠️ 安全漏洞被利用，全线产品用户流失 6%。', 'bad');
    }
  }

  function updateProducts() {
    var eraScale = Math.min(1, 0.5 + G.week * 0.012);
    var revTotal = 0, serverCost = 0;
    var salesBonus = 0;
    for (var i = 0; i < G.staff.length; i++) {
      if (G.staff[i].role === 'sales') salesBonus += G.staff[i].skill * 0.004;
    }
    for (var j = 0; j < G.products.length; j++) {
      var p = G.products[j];
      var def = prodDef(p.defId);
      var comp = null;
      for (var c = 0; c < G.competitors.length; c++) if (G.competitors[c].id === def.cb.comp) comp = G.competitors[c];
      var catBest = clamp((comp ? comp.strength : 60) * def.cb.mult * eraScale, 30, 95);
      var tier = D.PRICE_TIERS[p.tier];
      var attract = clamp(p.quality - catBest, -40, 40);
      var base = 0.13 + attract * 0.004 + tier.adj + (G.fame - 40) * 0.0012;
      for (var b = 0; b < G.bumps.length; b++) {
        if (G.bumps[b].defId === 'all' || G.bumps[b].defId === p.defId) base += 0.04 * G.bumps[b].power;
      }
      base = clamp(base, -0.08, 0.4);
      var g = p.maus * base * (1 - p.maus / def.cap);
      if (def.b2b && g > 0) g *= 1 + Math.min(0.8, salesBonus);
      p.maus = Math.round(clamp(p.maus + g, 0, def.cap));
      p.g = Math.round(g);
      var revMult = 1;
      if ((G.flags.priceWar || 0) > 0) revMult *= 0.9;
      if ((G.flags.coupon || 0) > 0) revMult *= 0.95;
      var rev = p.maus * def.price * tier.mult * def.pay / 4.3 * revMult;
      revTotal += rev;
      serverCost += p.maus * def.mauCost;
    }
    return { rev: Math.round(revTotal), server: Math.round(serverCost) };
  }

  function compTick() {
    var names = clone(D.RELEASE_NAMES);
    for (var i = 0; i < G.competitors.length; i++) {
      var c = G.competitors[i];
      c.strength = clamp(c.strength + c.growth * (0.5 + Math.random()) - 0.1, 30, 95);
      c.val = Math.round(c.val * 1.004);
      c.relT--;
      if (c.relT <= 0) {
        var jump = 2 + Math.random() * 2.5;
        c.strength = clamp(c.strength + jump, 30, 95);
        c.relT = rint(6, 13);
        AI.news(c.icon + ' ' + c.name + ' 发布新一代' + (D.FOCUS_NAME[c.focus] || '') + '模型' + pick(D.RELEASE_NAMES) + '，业界震动！', 'bad');
      }
    }
  }

  function expenseCalc(serverCost) {
    var salaries = 0;
    for (var i = 0; i < G.staff.length; i++) salaries += G.staff[i].salary;
    var rent = D.OFFICES[G.office].rent;
    var elec = G.gpu.consumer * D.GPU.consumer.elec + G.gpu.dc * D.GPU.dc.elec + G.gpu.chip * D.GPU.chip.elec;
    var cloud = G.cloudSlots * D.CLOUD.price;
    var loans = 0;
    for (var j = 0; j < G.loans.length; j++) loans += D.LOAN.weekly;
    return Math.round(salaries + rent + elec + cloud + loans + serverCost);
  }

  function tick() {
    if (!G || G.ended || G.paused || G.uiPause) return false;
    G.week++;

    progressTasks();
    var pr = updateProducts();

    // 竞品
    compTick();

    // 支出
    var exp = expenseCalc(pr.server);
    var loanPay = 0;
    for (var l = G.loans.length - 1; l >= 0; l--) {
      loanPay += D.LOAN.weekly;
      G.loans[l].left--;
      if (G.loans[l].left <= 0) {
        G.loans.splice(l, 1);
        if (!G.loans.length) AI.news('✅ 全部贷款已还清。', 'good');
      }
    }
    G.money += pr.rev - exp;

    // 运维风险
    var opsNeed = Math.ceil(AI.computeTotal() / 600);
    if (countRole('ops') < opsNeed && Math.random() < 0.12) {
      var n = rint(1, 3);
      AI.loseGpu(n);
      AI.news('🛠️ 运维人手不足，机房事故损失 ' + n + ' 张显卡。请补充运维工程师！', 'bad');
    }

    // 声望 / 士气 / 数据
    var prCount = countRole('pr');
    G.fame = Math.round(clamp(G.fame - Math.max(0, (G.fame - 10) * 0.02) * (1 - prCount * 0.15), 0, 100));
    G.morale = clamp(G.morale + (65 - G.morale) * 0.08 + (G.money < 0 ? -2 : 0), 5, 100);
    G.dataTB = Math.round(Math.min(3000, G.dataTB + 2 + G.products.length * 1.5 + countRole('data') * 5));

    // 财务记录
    G.weeklyRev = pr.rev;
    G.weeklyExp = exp;
    G.ipoStreak = pr.rev >= 2000000 ? (G.ipoStreak || 0) + 1 : 0;
    if (G.ipo) {
      var v = G.weeklyRev * 52 * 11 + AI.totalUsers() * 2 + G.fame * 6000000 + AI.techCount() * 5000000;
      G.valuation = Math.round(G.valuation * 0.97 + v * 0.03 + (Math.random() - 0.5) * G.valuation * 0.01);
      G.valuation = Math.max(G.valuation, 100000000);
      if (!G.flags.free && G.valuation > AI.maxCompVal()) endGame('ipo');
    }

    // 人才市场刷新
    if (G.week - G.candPoolWeek >= 4) {
      G.candPool = genCandidates(G);
      G.candPoolWeek = G.week;
    }

    // 随机事件
    if (!G.modalQueue.length && !G.resultQueue.length && !G.pendingEvent) {
      if (G.week === 3 && !G.eventsSeen.angel) {
        var ev0 = null;
        for (var e = 0; e < D.EVENTS.length; e++) if (D.EVENTS[e].id === 'angel') ev0 = D.EVENTS[e];
        if (ev0) { G.eventsSeen.angel = G.week; G.modalQueue.push({ title: ev0.title, icon: ev0.icon, text: ev0.text, choices: ev0.choices, eventId: ev0.id }); }
      } else if (Math.random() < 0.22) {
        fireEvent();
      }
    }

    checkAchs();

    // 历史
    G.history.push({ w: G.week, m: G.money, r: pr.rev, e: exp, u: AI.totalUsers() });
    if (G.history.length > 400) G.history.shift();

    // 破产判定
    if (G.money < 0) {
      G.negativeWeeks++;
      if (G.negativeWeeks === 3 && !G.flags.warnedDebt) {
        G.flags.warnedDebt = true;
        G.resultQueue.push({ title: '⚠️ 财务警报', text: '公司已连续 ' + G.negativeWeeks + ' 周现金为负！\n\n请立即采取行动：申请融资 / 银行贷款 / 变卖显卡 / 裁员减支。\n连续 6 周为负将破产清算。' });
      }
      if (G.negativeWeeks >= 8) endGame('bankrupt');
    } else {
      G.negativeWeeks = 0;
      G.flags.warnedDebt = false;
    }

    try { save(); } catch (err) { /* 存储失败忽略 */ }
    return true;
  }
  AI.tick = tick;

  /* ---------- 存档 ---------- */
  function save() {
    if (typeof localStorage === 'undefined') return false;
    try {
      var c = clone(G);
      delete c.modalQueue; delete c.resultQueue; delete c.pendingEvent; delete c.uiPause;
      localStorage.setItem(SAVE_KEY, JSON.stringify(c));
      return true;
    } catch (err) { return false; }
  }
  AI.save = save;
  AI.hasSave = function () {
    if (typeof localStorage === 'undefined') return false;
    try { return !!localStorage.getItem(SAVE_KEY); } catch (err) { return false; }
  };
  AI.clearSave = function () {
    if (typeof localStorage === 'undefined') return;
    try { localStorage.removeItem(SAVE_KEY); } catch (err) {}
  };
  AI.newGame = function (name) {
    G = defaultState(name);
    AI.news('🏗️ ' + G.companyName + ' 成立！目标：成为 AI 帝国。', 'hot');
    try { save(); } catch (err) {}
  };
  AI.loadGame = function () {
    if (typeof localStorage === 'undefined') return false;
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var s = JSON.parse(raw);
      if (!s || s.ver !== 1 || typeof s.week !== 'number') return false;
      s.modalQueue = []; s.resultQueue = []; s.pendingEvent = null; s.uiPause = false;
      G = s;
      return true;
    } catch (err) { return false; }
  };
  AI.exportSave = function () {
    var c = clone(G);
    delete c.modalQueue; delete c.resultQueue; delete c.pendingEvent; delete c.uiPause;
    var json = JSON.stringify(c);
    if (typeof btoa === 'function') return btoa(unescape(encodeURIComponent(json)));
    return json;
  };
  AI.importSave = function (str) {
    try {
      var json = str;
      if (typeof atob === 'function') json = decodeURIComponent(escape(atob(str.trim())));
      var s = JSON.parse(json);
      if (!s || s.ver !== 1 || typeof s.week !== 'number') return '存档格式无效';
      s.modalQueue = []; s.resultQueue = []; s.pendingEvent = null; s.uiPause = false;
      G = s;
      try { save(); } catch (err) {}
      return null;
    } catch (err) { return '导入失败：' + err.message; }
  };
  AI.resetForTest = function () { G = defaultState('测试公司'); G.paused = false; };

  /* 暴露给事件系统 */
  global.AI = AI;
  if (typeof module !== 'undefined' && module.exports) module.exports = AI;
})(typeof window !== 'undefined' ? window : globalThis);
