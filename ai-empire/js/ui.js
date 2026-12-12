/* ============ AI 帝国 · UI 层 ============ */
(function () {
  'use strict';
  var AI = window.AI, D = window.D;
  var curTab = 'overview';
  var G = null;
  var timer = null, pumpTimer = null;
  var endingShown = false;
  var closingResult = false;
  var tutorialPage = 0;
  var tutorialActive = false;

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- Toast ---------- */
  function toast(msg, kind) {
    var root = el('toast-root');
    var d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.textContent = msg;
    root.appendChild(d);
    setTimeout(function () {
      if (d.parentNode) d.parentNode.removeChild(d);
    }, 2600);
    while (root.children.length > 4 && root.firstChild) root.removeChild(root.firstChild);
  }

  /* ---------- 弹窗 ---------- */
  function showModal(opt) {
    var root = el('modal-root');
    var btns = '';
    for (var i = 0; i < (opt.buttons || []).length; i++) {
      var b = opt.buttons[i];
      btns += '<button class="btn ' + (b.cls || '') + '" data-act="' + b.act + '" data-arg="' + (b.arg != null ? b.arg : '') + '">' + b.t + '</button>';
    }
    root.innerHTML = '<div class="modal">' +
      '<h3>' + (opt.icon || '📌') + ' ' + esc(opt.title) + '</h3>' +
      '<div class="body">' + opt.html + '</div>' +
      '<div class="acts">' + btns + '</div></div>';
  }
  function closeModal() {
    el('modal-root').innerHTML = '';
  }
  function infoModal(title, html) {
    if (G) G.uiPause = true;
    closingResult = false;
    showModal({
      title: title, html: html,
      buttons: [{ t: '我知道了', act: 'modal-close', cls: 'primary ctr' }]
    });
  }
  function showEventModal(ev) {
    closingResult = false;
    var btns = [];
    for (var i = 0; i < ev.choices.length; i++) {
      btns.push({ t: ev.choices[i].t, act: 'modal-choice', arg: String(i), cls: i === 0 ? 'primary' : '' });
    }
    showModal({ title: ev.title, icon: ev.icon || '📌', html: esc(ev.text), buttons: btns });
  }
  function showResult(r) {
    closingResult = true;
    showModal({
      title: r.title, icon: '📜', html: esc(r.text),
      buttons: [{ t: '继续', act: 'modal-close', cls: 'primary ctr' }]
    });
  }
  function pumpModals() {
    G = AI.state();
    var root = el('modal-root');
    if (root.firstChild) return;
    if (!G) return;
    if (G.ended) { showEnding(); return; }
    if (G.pendingEvent) { showEventModal(G.pendingEvent); return; }
    if (G.modalQueue.length) {
      G.pendingEvent = G.modalQueue.shift();
      G.uiPause = true;
      showEventModal(G.pendingEvent);
      return;
    }
    if (G.resultQueue.length) {
      G.uiPause = true;
      showResult(G.resultQueue[0]);
      return;
    }
  }

  /* ---------- 教程 ---------- */
  function showTutorial() {
    tutorialActive = true;
    tutorialPage = 0;
    renderTutorialPage();
  }
  function renderTutorialPage() {
    var pg = D.TUTORIAL[tutorialPage];
    var isLast = tutorialPage >= D.TUTORIAL.length - 1;
    var text = pg.d.replace('{NAME}', G.companyName);
    G.uiPause = true;
    showModal({
      title: '新手指引 ' + (tutorialPage + 1) + '/' + D.TUTORIAL.length,
      icon: '📖',
      html: '<b style="color:#fff">' + esc(pg.t) + '</b>\n\n' + esc(text),
      buttons: [{
        t: isLast ? '🎬 开始经营' : '下一页 ▶',
        act: 'tutorial-next', cls: 'primary ctr'
      }]
    });
  }

  /* ---------- 图表 ---------- */
  function setupCanvas(cv, h) {
    var dpr = window.devicePixelRatio || 1;
    var w = cv.parentNode.clientWidth || 300;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round((h || 170) * dpr);
    cv.style.height = (h || 170) + 'px';
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h || 170 };
  }
  function drawLineChart(cv) {
    var c = setupCanvas(cv, 175);
    var ctx = c.ctx, W = c.w, H = c.h;
    ctx.clearRect(0, 0, W, H);
    var hist = G.history.slice(-52);
    ctx.font = '10px sans-serif';
    if (hist.length < 2) {
      ctx.fillStyle = '#5b6a96';
      ctx.textAlign = 'center';
      ctx.fillText('经营数据将在几周后生成…', W / 2, H / 2);
      return;
    }
    var maxM = 0, minM = Infinity, maxR = 0;
    for (var i = 0; i < hist.length; i++) {
      if (hist[i].m > maxM) maxM = hist[i].m;
      if (hist[i].m < minM) minM = hist[i].m;
      if (hist[i].r > maxR) maxR = hist[i].r;
    }
    maxM = Math.max(maxM, minM + 1);
    var pad = 8;
    function px(i) { return pad + (W - pad * 2) * i / (hist.length - 1); }
    function pyM(v) { return H - pad - (H - pad * 2) * (v - minM) / (maxM - minM); }
    function pyR(v) { return H - pad - (H - pad * 2) * v / Math.max(1, maxR); }
    // 网格
    ctx.strokeStyle = 'rgba(124,140,255,.12)';
    ctx.lineWidth = 1;
    for (var g = 0; g <= 3; g++) {
      var gy = pad + (H - pad * 2) * g / 3;
      ctx.beginPath(); ctx.moveTo(pad, gy); ctx.lineTo(W - pad, gy); ctx.stroke();
    }
    // 资金面积
    ctx.beginPath();
    for (var j = 0; j < hist.length; j++) {
      var x = px(j), y = pyM(hist[j].m);
      if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#6c7bff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.lineTo(px(hist.length - 1), H - pad); ctx.lineTo(px(0), H - pad); ctx.closePath();
    ctx.fillStyle = 'rgba(108,123,255,.16)'; ctx.fill();
    // 收入折线
    ctx.beginPath();
    for (var k = 0; k < hist.length; k++) {
      var x2 = px(k), y2 = pyR(hist[k].r);
      if (k === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
    }
    ctx.strokeStyle = '#22d3a7'; ctx.lineWidth = 2; ctx.stroke();
    // 图例
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6c7bff';
    ctx.fillText('💰 ' + AI.fmtMoney(G.money), pad + 2, pad + 8);
    ctx.fillStyle = '#22d3a7';
    ctx.fillText('📈 周收入 ' + AI.fmtMoney(G.weeklyRev), pad + 2, pad + 20);
  }
  function drawShareChart(cv) {
    var c = setupCanvas(cv, 150);
    var ctx = c.ctx, W = c.w, H = c.h;
    ctx.clearRect(0, 0, W, H);
    ctx.font = '11px sans-serif';
    var rows = [{ name: '🏠 ' + G.companyName, v: Math.max(G.weeklyRev, 1), color: '#6c7bff' }];
    for (var i = 0; i < G.competitors.length; i++) {
      var comp = G.competitors[i];
      rows.push({ name: comp.icon + ' ' + comp.name, v: Math.round(comp.strength * 25000), color: '#3d4a7a' });
    }
    var max = 0;
    for (var j = 0; j < rows.length; j++) if (rows[j].v > max) max = rows[j].v;
    var bh = 20, gap = 8;
    for (var k = 0; k < rows.length; k++) {
      var y = k * (bh + gap) + 4;
      ctx.fillStyle = '#aab6dd';
      ctx.textAlign = 'left';
      ctx.fillText(rows[k].name, 4, y + 13);
      var bw = (W - 150) * rows[k].v / Math.max(1, max);
      ctx.fillStyle = 'rgba(124,140,255,.12)';
      ctx.fillRect(108, y + 3, W - 150 - 46, 13);
      ctx.fillStyle = rows[k].color;
      ctx.fillRect(108, y + 3, Math.max(2, bw), 13);
      ctx.fillStyle = '#dfe6ff';
      ctx.textAlign = 'right';
      ctx.fillText(AI.fmtMoney(rows[k].v), W - 4, y + 13);
    }
  }

  /* ---------- 渲染 ---------- */
  function renderHeader() {
    el('companyName').textContent = G.companyName;
    el('dateLabel').textContent = AI.dateStr();
    var m = el('statMoney');
    m.textContent = AI.fmtMoney(G.money);
    m.style.color = G.money < 0 ? '#ff5c7a' : '#fff';
    var flow = G.weeklyRev - G.weeklyExp;
    var f = el('statFlow');
    f.textContent = (flow >= 0 ? '+' : '') + AI.fmtMoney(flow) + '/周';
    f.style.color = flow >= 0 ? '#4fe3bb' : '#ff8ba1';
    el('statFame').textContent = G.fame;
    el('statStaff').textContent = G.staff.length;
    el('statUsers').textContent = AI.fmtN(AI.totalUsers());
    var pb = el('btnPause');
    pb.textContent = G.paused ? '▶' : '⏸';
    pb.classList.toggle('on', G.paused);
    var spds = document.querySelectorAll('.spd');
    for (var i = 0; i < spds.length; i++) spds[i].classList.toggle('on', +spds[i].getAttribute('data-speed') === G.speed);
  }

  function progress(weeksLeft, total) {
    var pct = clampPct((1 - weeksLeft / Math.max(1, total)) * 100);
    return '<div class="bar"><i style="width:' + pct + '%"></i></div><small class="muted">剩余 ' + weeksLeft + ' 周</small>';
  }
  function clampPct(v) { v = Math.round(v); if (v < 0) v = 0; if (v > 100) v = 100; return v; }

  function busyProjectsHtml() {
    var rows = [];
    if (G.research) {
      var t = AI.tdef(G.research.id);
      rows.push('<div class="card"><div class="ttl">🔬 研究中：' + t.name + '<span class="tag">' + AI.dateStr() + '</span></div>' + progress(G.research.weeksLeft, t.weeks) + '</div>');
    }
    if (G.training) {
      var m = AI.mdef(G.training.id);
      rows.push('<div class="card"><div class="ttl">🧠 训练中：' + m.name + '（' + D.MODEL_CATS[m.cat] + '）</div>' + progress(G.training.weeksLeft, m.weeks) + '</div>');
    }
    if (G.developing) {
      var p = AI.pdef(G.developing.defId);
      rows.push('<div class="card"><div class="ttl">🛠️ 开发中：' + p.name + '</div>' + progress(G.developing.weeksLeft, p.weeks) + '</div>');
    }
    if (G.outsourcing) {
      rows.push('<div class="card"><div class="ttl">💼 外包交付中（预计回款 ' + AI.fmtMoney(G.outsourcing.reward) + '）</div>' + progress(G.outsourcing.weeksLeft, 2) + '</div>');
    }
    if (G.agi) {
      rows.push('<div class="card hl"><div class="ttl">🌌 AGI 曼哈顿计划进行中</div>' + progress(G.agi.weeksLeft, D.AGI.weeks) + '</div>');
    }
    return rows.join('');
  }

  /* ---------- 各页面 ---------- */
  function pageOverview() {
    var flow = G.weeklyRev - G.weeklyExp;
    var html = '';
    html += busyProjectsHtml();
    html += '<div class="grid3">' +
      statCard('💰 周收入', AI.fmtMoney(G.weeklyRev)) +
      statCard('💸 周支出', AI.fmtMoney(G.weeklyExp)) +
      statCard('📊 周净流', (flow >= 0 ? '+' : '') + AI.fmtMoney(flow), flow >= 0 ? 'ok' : 'bad') +
      statCard('🌏 总用户', AI.fmtN(AI.totalUsers())) +
      statCard('⚡ 算力', AI.computeTotal() + '（空闲 ' + AI.computeFree() + '）') +
      statCard('🗂️ 数据', G.dataTB + ' TB') +
      statCard('😊 士气', Math.round(G.morale) + '/100', G.morale < 40 ? 'bad' : (G.morale > 70 ? 'ok' : '')) +
      statCard('⭐ 声望', G.fame + '/100') +
      statCard('🏢 团队', G.staff.length + '/' + D.OFFICES[G.office].cap + ' 人') +
      '</div>';
    html += '<div class="card"><div class="ttl">📈 经营曲线 <span class="hint muted">最近 52 周 · 蓝为资金 绿为周收入</span></div><div class="chart-box"><canvas id="chartMoney"></canvas></div></div>';
    html += '<div class="row" style="margin:2px 0 10px">' +
      '<button class="btn ' + (G.outsourcing ? '' : 'primary') + '" data-act="outsource" ' + (G.outsourcing ? 'disabled' : '') + '>💼 接外包项目</button>' +
      '<button class="btn" data-act="bonus">🎁 发奖金（' + AI.fmtMoney(G.staff.length * 8000) + '）</button>' +
      '</div>';
    html += '<h2 class="pt">📰 行业动态</h2><div class="card">';
    var n = Math.min(8, G.news.length);
    if (!n) html += '<div class="muted">暂无消息，开始经营吧！</div>';
    for (var i = 0; i < n; i++) {
      var item = G.news[i];
      html += '<div class="news-item ' + item.k + '"><span class="wk">W' + (item.w + 1) + '</span><span>' + esc(item.t) + '</span></div>';
    }
    html += '</div>';
    return html;
  }
  function statCard(t, v, cls) {
    return '<div class="card"><div class="muted" style="font-size:11px">' + t + '</div><b style="font-size:16px;color:' + (cls === 'bad' ? '#ff8ba1' : cls === 'ok' ? '#4fe3bb' : '#fff') + '">' + v + '</b></div>';
  }

  function pageResearch() {
    var html = '<h2 class="pt">🔬 科技树 <span class="hint">研究需 1 名空闲算法工程师，资金一次性支付</span></h2>';
    if (G.research) {
      var t = AI.tdef(G.research.id);
      html += '<div class="card hl"><div class="ttl">当前研究：' + t.name + '</div>' + progress(G.research.weeksLeft, t.weeks) + '</div>';
    }
    for (var c = 0; c < D.TECH_CATS.length; c++) {
      var cat = D.TECH_CATS[c];
      html += '<h2 class="pt">' + ({ '基础': '🧱', '语言': '💬', '视觉': '🎨', '语音': '🎙️', '智能体': '🤖', '芯片': '💾' }[cat] || '') + ' ' + cat + '科技</h2>';
      for (var i = 0; i < D.TECHS.length; i++) {
        var tech = D.TECHS[i];
        if (tech.cat !== cat) continue;
        var owned = !!G.techs[tech.id];
        var needsOk = true;
        for (var j = 0; j < tech.needs.length; j++) if (!G.techs[tech.needs[j]]) needsOk = false;
        var busy = !!G.research;
        var gpuTag = tech.gpuNeed && AI.computeTotal() < tech.gpuNeed ? '<span class="badge r">算力不足</span>' : '';
        html += '<div class="item"><div class="em">' + (owned ? '✅' : needsOk ? '🔓' : '🔒') + '</div><div class="inf">' +
          '<b>' + tech.name + (tech.cost ? ' <span class="muted">· ' + AI.fmtMoney(tech.cost) + ' · ' + tech.weeks + ' 周</span>' : ' <span class="tag ok">初始已掌握</span>') + '</b>' +
          '<small>' + esc(tech.desc) + (tech.needs.length && !owned ? '<br>前置：' + needsNames(tech.needs) : '') + '</small></div>';
        if (owned) {
          html += '<div class="act"><span class="tag ok">已掌握</span></div>';
        } else if (needsOk) {
          html += '<div class="act"><button class="btn small ' + (busy || gpuTag ? '' : 'primary') + '" data-act="research" data-arg="' + tech.id + '" ' + (busy || gpuTag ? 'disabled' : '') + '>' + (busy ? '研究中…' : '开始研究') + '</button></div>';
        } else {
          html += '<div class="act"><span class="tag">未解锁</span></div>';
        }
        html += '</div>';
      }
    }
    // AGI
    html += '<h2 class="pt">🌌 终局计划</h2>';
    if (G.agi) {
      html += '<div class="card hl"><div class="ttl">AGI 曼哈顿计划</div>' + progress(G.agi.weeksLeft, D.AGI.weeks) + '</div>';
    } else {
      var miss = [];
      if (!G.techs.n5) miss.push('AGI 安全框架');
      var has400 = false;
      for (var m = 0; m < G.models.length; m++) if (G.models[m].id === 'titanx') has400 = true;
      if (!has400) miss.push('泰坦-400B 模型');
      if (!G.techs.a2) miss.push('多智能体协作');
      if (!G.techs.c3) miss.push('文生视频');
      if (G.fame < D.AGI.reqFame) miss.push('声望 ≥ ' + D.AGI.reqFame);
      if (AI.computeFree() < D.AGI.compute) miss.push('空闲算力 ≥ ' + D.AGI.compute);
      html += '<div class="card"><div class="ttl">AGI 曼哈顿计划 <span class="tag warn">' + AI.fmtMoney(D.AGI.cost) + ' · ' + D.AGI.weeks + ' 周</span></div>' +
        '<div class="muted">集全公司之力冲击 AGI。完成即达成科技胜利结局。</div>' +
        '<div class="muted" style="margin-top:6px">' + (miss.length ? '❌ 未满足：' + miss.join('、') : '✅ 所有条件已满足，可以启动！') + '</div>' +
        '<div style="margin-top:8px"><button class="btn primary" data-act="agi" ' + (miss.length ? 'disabled' : '') + '>🚀 启动计划</button></div></div>';
    }
    return html;
  }
  function needsNames(ids) {
    var arr = [];
    for (var i = 0; i < ids.length; i++) {
      var t = AI.tdef(ids[i]);
      if (t) arr.push(t.name);
    }
    return arr.join('、');
  }

  function pageProducts() {
    var html = '<h2 class="pt">🚀 产品矩阵 <span class="hint">质量对比竞品决定用户增长</span></h2>';
    if (G.training) {
      var m = AI.mdef(G.training.id);
      html += '<div class="card hl"><div class="ttl">🧠 训练中：' + m.name + '</div>' + progress(G.training.weeksLeft, m.weeks) + '</div>';
    }
    // 已上线产品
    if (G.products.length) {
      for (var i = 0; i < G.products.length; i++) {
        var p = G.products[i];
        var def = AI.pdef(p.defId);
        var tier = D.PRICE_TIERS[p.tier];
        var catBest = AI.catBestFor(p.defId);
        var growth = p.g || 0;
        var rev = Math.round(p.maus * def.price * tier.mult * def.pay / 4.3);
        var iterCost = 100000 + Math.round(p.quality * 6000);
        html += '<div class="card' + (p.iter ? ' hl' : '') + '"><div class="ttl">' + def.icon + ' ' + p.name + ' <span class="tag">v' + p.version + '</span>' +
          '<span class="tag ' + (p.quality >= catBest ? 'ok' : 'warn') + '">质量 ' + p.quality + ' / 竞品 ' + catBest + '</span>' +
          (p.iter ? '<span class="tag warn">迭代中</span>' : '') + '</div>' +
          (p.iter ? progress(p.iter.weeksLeft, 3) : '') +
          '<div class="grid3 t3s" style="margin:8px 0">' +
          statCard((def.b2b ? '企业客户' : '月活用户'), AI.fmtN(p.maus)) +
          statCard('周收入', AI.fmtMoney(rev)) +
          statCard('周增长', (growth >= 0 ? '+' : '') + AI.fmtN(growth), growth >= 0 ? 'ok' : 'bad') +
          '</div>' +
          '<div class="row">' +
          '<span class="muted">定价：</span>';
        for (var t2 = 0; t2 < D.PRICE_TIERS.length; t2++) {
          html += '<button class="btn small ' + (p.tier === t2 ? 'primary' : '') + '" data-act="price" data-arg="' + p.uid + ':' + t2 + '">' + D.PRICE_TIERS[t2].name + '</button>';
        }
        html += '<button class="btn small" data-act="mkt" data-arg="social">📱 推广</button>' +
          '<button class="btn small" data-act="mkt" data-arg="ads">🔎 投放</button>' +
          '<button class="btn small ' + (p.iter ? '' : '') + '" data-act="iterate" data-arg="' + p.uid + '" ' + (p.iter ? 'disabled' : '') + '>⬆️ 迭代（' + AI.fmtMoney(iterCost) + '）</button>' +
          '</div></div>';
      }
    } else {
      html += '<div class="card"><div class="muted">还没有产品。先在「研发」页攻关科技，再训练模型，就能立项开发产品。</div></div>';
    }
    // 新产品立项
    html += '<h2 class="pt">🛠️ 立项新产品 <span class="hint">开发预算 ¥15万 · 需满足技术/模型/人力</span></h2><div class="grid2">';
    for (var k = 0; k < D.PRODUCTS.length; k++) {
      var d2 = D.PRODUCTS[k];
      var launched = false;
      for (var q = 0; q < G.products.length; q++) if (G.products[q].defId === d2.id) launched = true;
      var info = AI.developInfo(d2.id);
      var teamStr = [];
      for (var role in d2.team) teamStr.push(D.ROLES[role].name + '×' + d2.team[role]);
      var miss = [];
      if (!info.techOk) miss.push('缺技术：' + (AI.tdef(d2.tech) || {}).name);
      if (!info.modelOk) miss.push('需' + D.MODEL_CATS[d2.model] + '性能≥' + d2.minPerf + '（当前 ' + info.modelPerf + '）');
      if (info.launched) miss.push('已上线');
      if (!info.teamOk) miss.push('空闲人力不足');
      html += '<div class="card"><div class="ttl">' + d2.icon + ' ' + d2.name + (launched ? ' <span class="tag ok">已上线</span>' : '') + '</div>' +
        '<div class="muted">' + esc(d2.desc) + '</div>' +
        '<div class="muted" style="margin-top:5px">开发 ' + d2.weeks + ' 周 · ' + teamStr.join('、') + '<br>定价 ¥' + AI.fmtN(d2.price) + (d2.b2b ? '/月·客户' : '/月·付费') + ' · 市场容量 ' + AI.fmtN(d2.cap) + '</div>' +
        (launched ? '' : '<div style="margin-top:8px"><button class="btn ' + (miss.length ? '' : 'primary') + '" data-act="develop" data-arg="' + d2.id + '" ' + (miss.length || G.developing ? 'disabled' : '') + '>' +
          (miss.length ? '❌ ' + esc(miss[0]) : '🛠️ 立项开发') + '</button></div>') +
        '</div>';
    }
    html += '</div>';
    // 模型库
    html += '<h2 class="pt">🧠 模型库 <span class="hint">训练 = 科技 + 算力 + 数据 + 算法工程师</span></h2>';
    if (G.models.length) {
      html += '<div class="card">';
      for (var mm = 0; mm < G.models.length; mm++) {
        var mo = G.models[mm];
        html += '<div class="kv"><span><span class="badge">' + D.MODEL_CATS[mo.cat] + '</span>' + mo.name + ' <span class="muted">W' + (mo.week + 1) + '训练</span></span><b>性能 ' + mo.perf + '</b></div>';
      }
      html += '</div>';
    }
    if (G.training) {
      html += '<div class="muted" style="margin:6px 2px">训练进行中，完成后可继续新任务。</div>';
    } else {
      html += '<div class="grid2">';
      for (var mi = 0; mi < D.MODELS.length; mi++) {
        var md = D.MODELS[mi];
        var info2 = AI.trainInfo(md.id);
        var mmiss = [];
        if (!G.techs[md.tech]) mmiss.push('缺技术：' + (AI.tdef(md.tech) || {}).name);
        if (!info2.computeOk) mmiss.push('算力需 ' + info2.reserve);
        if (!info2.dataOk) mmiss.push('数据需 ' + md.data + 'TB');
        html += '<div class="card"><div class="ttl">' + md.name + ' <span class="tag">' + D.MODEL_CATS[md.cat] + '</span></div>' +
          '<div class="muted">基础性能 ' + md.base + ' · 训练 ' + md.weeks + ' 周<br>算力 ' + info2.reserve + ' · 数据 ' + md.data + 'TB · 预算 ' + AI.fmtMoney(md.compute * 120) + '</div>' +
          '<div style="margin-top:8px"><button class="btn ' + (mmiss.length ? '' : 'primary') + '" data-act="train" data-arg="' + md.id + '" ' + (mmiss.length ? 'disabled' : '') + '>' +
          (mmiss.length ? '❌ ' + esc(mmiss[0]) : '🧠 开始训练') + '</button></div></div>';
      }
      html += '</div>';
    }
    return html;
  }

  function pageTeam() {
    var office = D.OFFICES[G.office];
    var next = D.OFFICES[G.office + 1];
    var html = '<h2 class="pt">🏢 办公室</h2><div class="card"><div class="ttl">' + office.name +
      ' <span class="tag">' + G.staff.length + '/' + office.cap + ' 人</span></div>' +
      '<div class="muted">周租金 ' + AI.fmtMoney(office.rent) + '。团队越大需要更大的办公空间。</div>';
    if (next) {
      html += '<div style="margin-top:8px"><button class="btn primary" data-act="office">升级到 ' + next.name + '（' + AI.fmtMoney(next.cost) + '）</button></div>';
    }
    html += '</div>';

    html += '<h2 class="pt">😊 团队士气</h2><div class="card">' +
      '<div class="bar"><i style="width:' + clampPct(G.morale) + '%" class="' + (G.morale < 40 ? 'warn' : '') + '"></i></div>' +
      '<div class="row" style="margin-top:8px"><span class="muted grow">士气影响研发与训练效率，低于 40 会触发倦怠事件。</span>' +
      '<button class="btn" data-act="bonus">🎁 发奖金</button></div></div>';

    html += '<h2 class="pt">🙋 人才市场 <span class="hint">每 4 周自动刷新</span></h2>';
    var canHire = G.staff.length < office.cap;
    html += '<div class="row" style="margin-bottom:8px"><span class="muted grow">声望越高，顶级人才越多。</span><button class="btn small" data-act="refresh-cand">🔄 刷新（¥1万）</button></div>';
    for (var i = 0; i < G.candPool.length; i++) {
      var c = G.candPool[i];
      var lv = D.LEVELS[c.level];
      html += '<div class="item"><div class="em">' + D.ROLES[c.role].icon + '</div><div class="inf">' +
        '<b>' + D.ROLES[c.role].name + ' <span class="badge">' + lv.name + '</span></b>' +
        '<small>技能 ' + c.skill + ' · 周薪 ' + AI.fmtMoney(c.salary) + ' · ' + D.ROLES[c.role].desc + '</small></div>' +
        '<div class="act"><button class="btn small ' + (canHire ? 'green' : '') + '" data-act="hire" data-arg="' + c.id + '" ' + (canHire ? '' : 'disabled') + '>签约</button></div></div>';
    }

    html += '<h2 class="pt">👥 我的团队（' + G.staff.length + ' 人）</h2>';
    for (var j = 0; j < G.staff.length; j++) {
      var s = G.staff[j];
      var stName = { idle: '空闲', research: '科研中', train: '训练中', dev: '开发中', outsource: '外包中' }[s.st] || s.st;
      html += '<div class="item"><div class="em">' + D.ROLES[s.role].icon + '</div><div class="inf">' +
        '<b>' + s.name + ' <span class="badge">' + D.ROLES[s.role].name + '</span><span class="badge ' + (s.level === 2 ? 'g' : '') + '">' + D.LEVELS[s.level].name + '</span></b>' +
        '<small>技能 ' + s.skill + '/95 · 周薪 ' + AI.fmtMoney(s.salary) + ' · ' + stName + '</small></div>' +
        '<div class="act">' +
        '<button class="btn small" data-act="trainstaff" data-arg="' + s.id + '" ' + (s.skill >= 95 ? 'disabled' : '') + '>培训 ¥6万</button>' +
        '<button class="btn small danger" data-act="fire" data-arg="' + s.id + '" ' + (s.st !== 'idle' ? 'disabled' : '') + '>解雇</button>' +
        '</div></div>';
    }
    return html;
  }

  function pageOps() {
    var html = '<h2 class="pt">⚡ 算力中心</h2>';
    var opsNeed = Math.ceil(AI.computeTotal() / 600);
    var opsHave = AI.countRole('ops');
    html += '<div class="grid3 t3s">' +
      statCard('总算力', AI.computeTotal()) +
      statCard('空闲算力', AI.computeFree()) +
      statCard('运维需求', opsHave + '/' + opsNeed + ' 人', opsHave < opsNeed ? 'bad' : 'ok') +
      '</div>';
    if (opsHave < opsNeed) html += '<div class="card" style="border-color:rgba(255,92,122,.4)"><div class="muted" style="color:#ff9fb2">⚠️ 运维人手不足，每周有 12% 概率发生机房事故烧卡！请在「团队」页招聘运维工程师。</div></div>';
    html += '<div class="card"><div class="ttl">☁️ 云算力租用 <span class="tag">' + G.cloudSlots + '/' + D.CLOUD.max + ' 槽</span></div>' +
      '<div class="muted">每槽 = 100 算力，租金 ' + AI.fmtMoney(D.CLOUD.price) + '/周。适合临时扩容训练。</div>' +
      '<div class="row" style="margin-top:8px">' +
      '<button class="btn small" data-act="cloud" data-arg="-1">−1 槽</button>' +
      '<button class="btn small" data-act="cloud" data-arg="1">+1 槽</button>' +
      '<button class="btn small" data-act="cloud" data-arg="5">+5 槽</button>' +
      '<span class="muted">当前周租金 ' + AI.fmtMoney(G.cloudSlots * D.CLOUD.price) + '</span></div></div>';

    html += '<h2 class="pt">🖥️ 硬件采购</h2>';
    var types = ['consumer', 'dc', 'chip'];
    for (var i = 0; i < types.length; i++) {
      var ty = types[i];
      var g = D.GPU[ty];
      var priceNow = AI.gpuPriceNow(ty);
      var locked = g.tech && !G.techs[g.tech];
      html += '<div class="item"><div class="em">' + (ty === 'consumer' ? '🎮' : ty === 'dc' ? '🏢' : '💾') + '</div><div class="inf">' +
        '<b>' + g.name + ' <span class="muted">持有 ' + G.gpu[ty] + ' 张</span>' +
        ((G.flags.gpuPriceUp || 0) > 0 && ty !== 'chip' ? ' <span class="badge r">涨价中</span>' : '') + '</b>' +
        '<small>' + g.power + ' 算力 · 电费 ' + AI.fmtMoney(g.elec) + '/周·张 · 售价 ' + AI.fmtMoney(priceNow) + '</small></div>' +
        '<div class="act">' +
        (locked ? '<span class="tag">需自研芯片技术</span>' :
          '<button class="btn small primary" data-act="buy-gpu" data-arg="' + ty + ':1">买 1 张</button>' +
          '<button class="btn small" data-act="buy-gpu" data-arg="' + ty + ':10">买 10 张</button>') +
        '<button class="btn small danger" data-act="sell-gpu" data-arg="' + ty + ':5" ' + (G.gpu[ty] >= 5 ? '' : 'disabled') + '>卖 5 张</button>' +
        '</div></div>';
    }

    html += '<h2 class="pt">🗂️ 数据资产 <span class="hint">当前 ' + G.dataTB + ' TB · 每周自然增长</span></h2>';
    for (var d = 0; d < D.DATA_OPTS.length; d++) {
      var opt = D.DATA_OPTS[d];
      html += '<div class="item"><div class="em">' + ['🕸️', '📦', '🔑'][d] + '</div><div class="inf">' +
        '<b>' + opt.name + '</b><small>' + opt.desc + ' · ' + AI.fmtMoney(opt.cost) + '</small></div>' +
        '<div class="act"><button class="btn small primary" data-act="data" data-arg="' + opt.id + '">采购</button></div></div>';
    }
    return html;
  }

  function pageMarket() {
    var html = '<h2 class="pt">⭐ 品牌声望</h2><div class="card">' +
      '<div class="bar"><i style="width:' + clampPct(G.fame) + '%"></i></div>' +
      '<div class="muted">声望影响自然增长、人才质量与融资估值。公关专员可减缓流失。当前 ' + G.fame + '/100。</div>' +
      '<div class="row" style="margin-top:8px">' +
      '<button class="btn" data-act="mkt" data-arg="event">🎪 线下品牌活动（' + AI.fmtMoney(400000) + '）</button>' +
      '<button class="btn primary" data-act="mkt" data-arg="devcon">🎤 开发者大会（' + AI.fmtMoney(1000000) + '）</button>' +
      '</div></div>';
    // 进行中的热度
    var heat = 0;
    for (var b = 0; b < G.bumps.length; b++) heat += G.bumps[b].power;
    if (G.bumps.length) {
      html += '<div class="card"><div class="ttl">🔥 营销加热中</div><div class="muted">';
      for (var b2 = 0; b2 < G.bumps.length; b2++) {
        var bb = G.bumps[b2];
        var nm = bb.defId === 'all' ? '全线产品' : (AI.pdef(bb.defId) || {}).name;
        html += nm + ' +营销力度' + bb.power + '（剩 ' + bb.weeks + ' 周）<br>';
      }
      html += '</div></div>';
    }
    html += '<h2 class="pt">🎯 单品推广</h2>';
    if (!G.products.length) html += '<div class="card"><div class="muted">上线产品后可针对单品推广。</div></div>';
    for (var i = 0; i < G.products.length; i++) {
      var p = G.products[i];
      var def = AI.pdef(p.defId);
      html += '<div class="item"><div class="em">' + def.icon + '</div><div class="inf">' +
        '<b>' + p.name + '</b><small>月活 ' + AI.fmtN(p.maus) + ' · 质量 ' + p.quality + '</small></div>' +
        '<div class="act"><button class="btn small" data-act="mkt-target" data-arg="social:' + p.defId + '">📱 社媒 ' + AI.fmtMoney(60000) + '</button>' +
        '<button class="btn small" data-act="mkt-target" data-arg="ads:' + p.defId + '">🔎 投放 ' + AI.fmtMoney(150000) + '</button></div></div>';
    }
    html += '<h2 class="pt">📊 市场格局 <span class="hint">按估算周收入</span></h2>' +
      '<div class="card"><div class="chart-box"><canvas id="chartShare"></canvas></div></div>';
    html += '<h2 class="pt">🏹 竞争对手</h2>';
    for (var c = 0; c < G.competitors.length; c++) {
      var comp = G.competitors[c];
      var mine = AI.bestModelPerf();
      html += '<div class="item"><div class="em">' + comp.icon + '</div><div class="inf">' +
        '<b>' + comp.name + ' <span class="badge ' + (comp.strength > mine + 5 ? 'r' : comp.strength < mine - 5 ? 'g' : 'o') + '">技术 ' + Math.round(comp.strength) + '</span></b>' +
        '<small>' + comp.note + ' · 估值 ' + AI.fmtMoney(comp.val) + ' · 主攻' + (D.FOCUS_NAME[comp.focus] || '') + '</small></div></div>';
    }
    return html;
  }

  function pageFinance() {
    var html = '<h2 class="pt">💰 财务状况</h2><div class="grid3 t3s">' +
      statCard('现金', AI.fmtMoney(G.money), G.money < 0 ? 'bad' : '') +
      statCard('周收入', AI.fmtMoney(G.weeklyRev)) +
      statCard('周支出', AI.fmtMoney(G.weeklyExp)) +
      '</div>';
    var salaries = 0;
    for (var i = 0; i < G.staff.length; i++) salaries += G.staff[i].salary;
    var elec = G.gpu.consumer * D.GPU.consumer.elec + G.gpu.dc * D.GPU.dc.elec + G.gpu.chip * D.GPU.chip.elec;
    var server = 0;
    for (var p = 0; p < G.products.length; p++) {
      server += G.products[p].maus * AI.pdef(G.products[p].defId).mauCost;
    }
    html += '<div class="card"><div class="ttl">周支出构成</div>' +
      kvRow('工资', AI.fmtMoney(salaries)) +
      kvRow('房租', AI.fmtMoney(D.OFFICES[G.office].rent)) +
      kvRow('电费', AI.fmtMoney(elec)) +
      kvRow('云算力租金', AI.fmtMoney(G.cloudSlots * D.CLOUD.price)) +
      kvRow('服务器/带宽', AI.fmtMoney(Math.round(server))) +
      kvRow('贷款还款', AI.fmtMoney(G.loans.length * D.LOAN.weekly)) + '</div>';

    // 融资
    html += '<h2 class="pt">🏦 股权融资</h2>';
    var val = G.ipo ? G.valuation : AI.valuationNow();
    html += '<div class="card"><div class="ttl">公司估值 ' + (G.ipo ? '（上市后市值）' : '') + '</div><b style="font-size:18px;color:#ffb84d">' + AI.fmtMoney(val) + '</b>' +
      '<div class="muted" style="margin-top:4px">已出让股份 ' + G.equityGiven + '%（超过 60% 将无人敢投）</div></div>';
    if (G.roundIdx < D.ROUNDS.length) {
      var round = D.ROUNDS[G.roundIdx];
      var cd = G.week - G.lastRoundWeek < 8;
      var condOk = false;
      try { condOk = round.cond(G); } catch (e) { condOk = false; }
      var dilOk = G.equityGiven + round.pct <= 60;
      if (round.id === 'ipo') {
        html += '<div class="card hl"><div class="ttl">🔔 IPO 上市 <span class="tag warn">终极融资</span></div>' +
          '<div class="muted">条件：' + round.req + '<br>当前连续达标周数：' + (G.ipoStreak || 0) + '/6</div>' +
          '<div style="margin-top:8px"><button class="btn primary" data-act="fund" ' + (condOk && cd === false && dilOk ? '' : 'disabled') + '>敲钟上市（出让 20% 老股募资）</button></div></div>';
      } else {
        html += '<div class="card hl"><div class="ttl">' + round.name + ' <span class="tag">+' + AI.fmtMoney(round.amount) + ' · 出让 ' + round.pct + '%</span></div>' +
          '<div class="muted">条件：' + round.req + (condOk ? ' <span class="tag ok">已达标</span>' : ' <span class="tag warn">未达标</span>') + '</div>' +
          '<div style="margin-top:8px"><button class="btn primary" data-act="fund" ' + (condOk && !cd && dilOk ? '' : 'disabled') + '>' +
          (cd ? '融资冷却中（' + (8 - (G.week - G.lastRoundWeek)) + ' 周后可融）' : '接受本轮融资') + '</button></div></div>';
      }
    } else {
      html += '<div class="card"><div class="muted">所有融资轮次已完成。</div></div>';
    }

    // 贷款
    html += '<h2 class="pt">🏦 银行贷款 <span class="hint">上限 ' + D.LOAN.max + ' 笔</span></h2><div class="card">' +
      '<div class="muted">每笔 ' + AI.fmtMoney(D.LOAN.amount) + '，分 ' + D.LOAN.weeks + ' 周偿还（每周 ' + AI.fmtMoney(D.LOAN.weekly) + '）。</div>' +
      '<div class="row" style="margin-top:8px"><button class="btn" data-act="loan" ' + (G.loans.length >= D.LOAN.max ? 'disabled' : '') + '>申请贷款</button>' +
      (G.loans.length ? '<span class="muted">在还贷款：' + G.loans.map(function (l) { return l.left + ' 周'; }).join('、') + '</span>' : '') +
      '</div></div>';

    // 历史
    html += '<h2 class="pt">📒 近期收支</h2><div class="card"><table class="tb"><tr><th>周</th><th>收入</th><th>支出</th><th>净流</th><th>现金</th></tr>';
    var hist = G.history.slice(-12).reverse();
    for (var h = 0; h < hist.length; h++) {
      var r = hist[h];
      var net = r.r - r.e;
      html += '<tr><td>W' + (r.w + 1) + '</td><td class="pos">' + AI.fmtMoney(r.r) + '</td><td>' + AI.fmtMoney(r.e) + '</td>' +
        '<td class="' + (net >= 0 ? 'pos' : 'neg') + '">' + (net >= 0 ? '+' : '') + AI.fmtMoney(net) + '</td>' +
        '<td class="' + (r.m < 0 ? 'neg' : '') + '">' + AI.fmtMoney(r.m) + '</td></tr>';
    }
    if (!hist.length) html += '<tr><td colspan="5" class="muted">暂无数据</td></tr>';
    html += '</table></div>';
    return html;
  }
  function kvRow(k, v) { return '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>'; }

  function pageMore() {
    var html = '<h2 class="pt">🏅 成就（' + Object.keys(G.achievements).length + '/' + D.ACHS.length + '）</h2><div class="ach-grid">';
    for (var i = 0; i < D.ACHS.length; i++) {
      var a = D.ACHS[i];
      var got = !!G.achievements[a.id];
      html += '<div class="ach ' + (got ? 'got' : '') + '"><div class="em">' + a.icon + '</div><div><b>' + a.name + '</b><small>' + a.desc + '</small></div></div>';
    }
    html += '</div>';
    html += '<h2 class="pt">💾 存档</h2><div class="card">' +
      '<div class="muted">游戏每周自动保存到本机。也可导出文本存档备份。</div>' +
      '<div class="row" style="margin-top:8px">' +
      '<button class="btn" data-act="export">📤 导出存档</button>' +
      '<button class="btn" data-act="import">📥 导入存档</button>' +
      '<button class="btn danger" data-act="restart">🔄 重新开始</button>' +
      '<button class="btn" data-act="help">📖 游戏说明</button>' +
      '</div></div>';
    html += '<h2 class="pt">ℹ️ 关于</h2><div class="card"><div class="muted">《AI 帝国》v1.0 —— 一款模拟经营 AI 厂商的放置经营游戏。\n\n两种胜利：完成 AGI 计划（科技胜利）或 IPO 登顶市值（商业胜利）。资金连续 6 周为负则破产。\n\n全部内容离线运行，无需网络。</div></div>';
    return html;
  }

  /* ---------- 结局 ---------- */
  function showEnding() {
    if (endingShown) return;
    endingShown = true;
    var E = G.ended;
    var map = {
      agi: { em: '🌌', t: 'AGI 降临', d: '第 ' + E.week + ' 周，你的模型通过了所有终极测试。\n\n它开始自主科研、写诗、安慰失眠的人类。\n\n「' + G.companyName + '」这个名字，被写进了历史教科书。' },
      ipo: { em: '🔔', t: '帝国加冕', d: '第 ' + E.week + ' 周，你的公司市值 ' + AI.fmtMoney(G.valuation) + '，超越星辰智能、硅基纪元、深蓝科技和量子火花，登顶行业第一。\n\n交易所大厅的钟声响起，那是一代人的心跳。' },
      bankrupt: { em: '💀', t: '破产清算', d: '第 ' + E.week + ' 周，资金链彻底断裂。\n\n办公室的灯一盏盏熄灭，显卡被贴上了法院的封条。\n\n但你知道，下一个创业故事已经在酝酿。' },
      acquired: { em: '🤝', t: '体面退场', d: '第 ' + E.week + ' 周，你接受了收购。\n\n签约仪式上你笑着说：「这不是终点，是我们技术的胜利。」\n\n账户到账 ¥2 亿，团队成员各奔前程。' }
    };
    var cfg = map[E.type] || map.bankrupt;
    var root = document.createElement('div');
    root.id = 'ending';
    root.innerHTML = '<div class="end-card"><div class="em">' + cfg.em + '</div><h1>' + cfg.t + '</h1>' +
      '<div class="desc">' + esc(cfg.d) + '</div>' +
      '<div class="score">' +
      '<div><b>' + E.score + '</b><small>综合评分</small></div>' +
      '<div><b>' + E.week + '</b><small>经营周数</small></div>' +
      '<div><b>' + Object.keys(G.achievements).length + '</b><small>成就数</small></div>' +
      '</div>' +
      (E.type === 'agi' || E.type === 'ipo' ? '<button class="big-btn primary" data-act="ending-continue">🌠 继续自由经营</button>' : '<button class="big-btn primary" data-act="ending-restart">🔄 再来一局</button>') +
      '<button class="big-btn ghost" data-act="ending-restart">🔄 重新开始</button></div>';
    document.body.appendChild(root);
  }
  function hideEnding() {
    endingShown = false;
    var e2 = el('ending');
    if (e2 && e2.parentNode) e2.parentNode.removeChild(e2);
  }

  /* ---------- 主渲染 ---------- */
  function renderCurrent() {
    G = AI.state();
    if (!G) return;
    renderHeader();
    var wrap = el('wrap-' + curTab);
    if (!wrap) return;
    var html = '';
    if (curTab === 'overview') html = pageOverview();
    else if (curTab === 'research') html = pageResearch();
    else if (curTab === 'products') html = pageProducts();
    else if (curTab === 'team') html = pageTeam();
    else if (curTab === 'ops') html = pageOps();
    else if (curTab === 'market') html = pageMarket();
    else if (curTab === 'finance') html = pageFinance();
    else if (curTab === 'more') html = pageMore();
    wrap.innerHTML = html;
    var cv1 = el('chartMoney');
    if (cv1) drawLineChart(cv1);
    var cv2 = el('chartShare');
    if (cv2) drawShareChart(cv2);
    var pg = el('page-' + curTab);
    if (pg && !pg.classList.contains('on')) {
      pg.classList.add('on');
    }
  }
  function switchTab(tab) {
    curTab = tab;
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-tab') === tab);
    var pages = document.querySelectorAll('.page');
    for (var j = 0; j < pages.length; j++) {
      pages[j].classList.toggle('on', pages[j].id === 'page-' + tab);
    }
    renderCurrent();
  }

  /* ---------- 动作分发 ---------- */
  function act(name, arg) {
    G = AI.state();
    if (!G) return;
    var err;
    switch (name) {
      case 'tab': switchTab(arg); return;
      case 'pause':
        G.paused = !G.paused;
        if (!G.paused) toast('▶ 经营继续');
        else toast('⏸ 已暂停');
        renderHeader();
        return;
      case 'speed':
        G.speed = +arg;
        startTimer();
        renderHeader();
        return;
      case 'research':
        err = AI.startResearch(arg);
        if (err) toast(err, 'bad'); else toast('🔬 研究启动：' + (AI.tdef(arg) || {}).name, 'good');
        break;
      case 'train':
        err = AI.startTraining(arg);
        if (err) toast(err, 'bad'); else toast('🧠 开始训练：' + (AI.mdef(arg) || {}).name, 'good');
        break;
      case 'develop':
        err = AI.developProduct(arg);
        if (err) toast(err, 'bad'); else toast('🛠️ 产品立项：' + (AI.pdef(arg) || {}).name, 'good');
        break;
      case 'price': {
        var parts = String(arg).split(':');
        err = AI.setPrice(+parts[0], +parts[1]);
        if (err) toast(err, 'bad');
        break;
      }
      case 'iterate':
        err = AI.iterateProduct(+arg);
        if (err) toast(err, 'bad'); else toast('⬆️ 迭代启动', 'good');
        break;
      case 'mkt':
        if (arg === 'social' || arg === 'ads') {
          var opts = [];
          for (var i = 0; i < G.products.length; i++) {
            opts.push({ t: (AI.pdef(G.products[i].defId) || {}).icon + ' ' + G.products[i].name, act: 'mkt-target', arg: arg + ':' + G.products[i].defId, cls: '' });
          }
          if (!opts.length) { toast('还没有上线的产品', 'bad'); return; }
          G.uiPause = true;
          showModal({
            title: arg === 'social' ? '📱 社交媒体营销' : '🔎 搜索引擎投放',
            icon: '📣',
            html: '选择要加热的产品：<br><small class="muted">费用 ' + (arg === 'social' ? '¥6万' : '¥15万') + '，效果持续数周</small>',
            buttons: opts.concat([{ t: '取消', act: 'modal-close', cls: 'ctr' }])
          });
          return;
        }
        err = AI.buyMarketing(arg, null);
        if (err) toast(err, 'bad'); else toast('📣 营销启动', 'good');
        break;
      case 'mkt-target': {
        var m2 = String(arg).split(':');
        err = AI.buyMarketing(m2[0], m2[1]);
        if (err) toast(err, 'bad'); else toast('📣 推广已启动', 'good');
        closeModal();
        G.uiPause = false;
        break;
      }
      case 'hire':
        err = AI.hire(arg);
        if (err) toast(err, 'bad'); else toast('🎉 签约成功', 'good');
        break;
      case 'fire':
        err = AI.fire(+arg);
        if (err) toast(err, 'bad'); else toast('员工已离职（士气 -5）');
        break;
      case 'trainstaff':
        err = AI.trainStaff(+arg);
        if (err) toast(err, 'bad'); else toast('📚 培训完成，技能 +6', 'good');
        break;
      case 'refresh-cand':
        err = AI.refreshCandidates(false) ? null : '现金不足（需 ¥1万）';
        if (err) toast(err, 'bad'); else toast('🔄 人才市场已刷新', 'good');
        break;
      case 'office':
        err = AI.upgradeOffice();
        if (err) toast(err, 'bad'); else toast('🏢 办公室已升级', 'good');
        break;
      case 'buy-gpu': {
        var g2 = String(arg).split(':');
        err = AI.buyGpu(g2[0], +g2[1]);
        if (err) toast(err, 'bad'); else toast('🖥️ 硬件已上架', 'good');
        break;
      }
      case 'sell-gpu': {
        var g3 = String(arg).split(':');
        err = AI.sellGpu(g3[0], +g3[1]);
        if (err) toast(err, 'bad'); else toast('已出售硬件（半价回收）');
        break;
      }
      case 'cloud':
        err = AI.rentCloud(+arg);
        if (err) toast(err, 'bad');
        break;
      case 'data':
        err = AI.buyData(arg);
        if (err) toast(err, 'bad'); else toast('🗂️ 数据采购完成', 'good');
        break;
      case 'outsource':
        err = AI.startOutsource();
        if (err) toast(err, 'bad'); else toast('💼 外包项目启动（2 周）', 'good');
        break;
      case 'bonus':
        err = AI.payBonus();
        if (err) toast(err, 'bad'); else toast('🎁 奖金已发，士气 +10', 'good');
        break;
      case 'fund':
        err = AI.fundingRound();
        if (err) toast(err, 'bad');
        break;
      case 'loan':
        err = AI.takeLoan();
        if (err) toast(err, 'bad'); else toast('🏦 贷款到账', 'good');
        break;
      case 'agi':
        err = AI.startAgi();
        if (err) toast(err, 'bad'); else toast('🌌 曼哈顿计划启动！', 'good');
        break;
      case 'modal-choice':
        AI.chooseEvent(+arg);
        closeModal();
        pumpModals();
        renderCurrent();
        return;
      case 'modal-close':
        closeModal();
        G.uiPause = false;
        if (closingResult) AI.closeResult();
        closingResult = false;
        pumpModals();
        renderCurrent();
        return;
      case 'tutorial-next':
        tutorialPage++;
        if (tutorialPage >= D.TUTORIAL.length) {
          tutorialActive = false;
          closeModal();
          G.uiPause = false;
          G.paused = false;
          toast('🎬 经营开始！记得先搞科研', 'good');
          startTimer();
        } else {
          renderTutorialPage();
        }
        renderCurrent();
        return;
      case 'export':
        infoModal('📤 导出存档', '复制以下文本妥善保存：<br><textarea style="width:100%;height:90px;background:#0a1020;color:#9fb4ff;border:1px solid rgba(124,140,255,.3);border-radius:8px;padding:6px;font-size:11px" readonly>' + AI.exportSave() + '</textarea>');
        renderCurrent();
        return;
      case 'import':
        G.uiPause = true;
        showModal({
          title: '📥 导入存档', icon: '📋',
          html: '<textarea id="importBox" style="width:100%;height:110px;background:#0a1020;color:#9fb4ff;border:1px solid rgba(124,140,255,.3);border-radius:8px;padding:6px;font-size:11px" placeholder="粘贴存档文本"></textarea>',
          buttons: [
            { t: '确认导入', act: 'import-confirm', cls: 'primary' },
            { t: '取消', act: 'modal-close', cls: 'ctr' }
          ]
        });
        renderCurrent();
        return;
      case 'import-confirm': {
        var box = el('importBox');
        var str = box ? box.value : '';
        err = AI.importSave(str);
        if (err) { toast(err, 'bad'); }
        else {
          closeModal();
          G.uiPause = false;
          toast('📥 存档已导入', 'good');
          endingShown = false;
          hideEnding();
          switchTab('overview');
          startTimer();
        }
        return;
      }
      case 'restart':
        G.uiPause = true;
        showModal({
          title: '🔄 重新开始', icon: '⚠️',
          html: '确定要放弃当前进度，重新开始吗？',
          buttons: [
            { t: '确认重新开始', act: 'restart-confirm', cls: 'danger' },
            { t: '取消', act: 'modal-close', cls: 'ctr' }
          ]
        });
        return;
      case 'restart-confirm':
        AI.clearSave();
        closeModal();
        G.uiPause = false;
        goSplash();
        return;
      case 'ending-continue':
        hideEnding();
        AI.continueFree();
        G.paused = true;
        toast('自由经营模式：结局已达成，继续书写传奇');
        renderCurrent();
        return;
      case 'ending-restart':
        hideEnding();
        AI.clearSave();
        goSplash();
        return;
      case 'help':
        tutorialPage = 0;
        infoModal('📖 游戏说明',
          '<b style="color:#fff">玩法流程</b>\n\n1️⃣ 研发页攻关科技（深度神经网络 → 预训练语言模型）\n\n2️⃣ 产品页训练模型（需算力+数据）\n\n3️⃣ 用模型立项产品，上线后自动获得用户与收入\n\n4️⃣ 用户增长取决于：产品质量 vs 竞品水准、定价、营销、声望\n\n5️⃣ 对手不断变强，记得迭代产品保持领先\n\n<b style="color:#fff">钱</b>\n早期靠外包+种子轮；中期靠产品收入；注意每周工资房租电费。\n\n<b style="color:#fff">胜利</b>\n· 科技胜利：完成 AGI 曼哈顿计划\n· 商业胜利：IPO 且市值登顶第一\n· 失败：现金连续 6 周为负');
        return;
    }
    renderCurrent();
  }

  /* ---------- 计时器 ---------- */
  function startTimer() {
    if (timer) clearInterval(timer);
    var iv = G.speed === 4 ? 400 : G.speed === 2 ? 800 : 1600;
    timer = setInterval(function () {
      if (!G || G.ended || G.paused || G.uiPause) return;
      var changed = AI.tick();
      if (changed) renderCurrent();
    }, iv);
  }

  /* ---------- 启动 ---------- */
  function goSplash() {
    if (timer) clearInterval(timer);
    el('app').classList.add('hidden');
    el('splash').classList.remove('hidden');
    el('modal-root').innerHTML = '';
    var has = AI.hasSave();
    el('btnContinue').classList.toggle('hidden', !has);
  }
  function enterGame(withTutorial) {
    el('splash').classList.add('hidden');
    el('app').classList.remove('hidden');
    endingShown = false;
    hideEnding();
    switchTab('overview');
    startTimer();
    if (withTutorial) showTutorial();
    pumpModals();
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== document) {
        if (t.getAttribute && t.getAttribute('data-act')) {
          act(t.getAttribute('data-act'), t.getAttribute('data-arg'));
          return;
        }
        t = t.parentNode;
      }
    });
    el('btnPause').addEventListener('click', function () { act('pause'); });
    var spds = document.querySelectorAll('.spd');
    for (var i = 0; i < spds.length; i++) {
      spds[i].addEventListener('click', function () {
        act('speed', this.getAttribute('data-speed'));
      });
    }
    el('btnNew').addEventListener('click', function () {
      var name = (el('companyInput').value || '').trim() || '星火智能';
      AI.newGame(name);
      enterGame(true);
    });
    el('btnContinue').addEventListener('click', function () {
      if (AI.loadGame()) enterGame(false);
      else toast('存档读取失败', 'bad');
    });
    el('btnHelp0').addEventListener('click', function () {
      if (!AI.state()) { infoModal('📖 游戏说明', '这是一款模拟经营 AI 厂商的游戏：攻关科技 → 训练模型 → 发布产品 → 融资扩张 → 冲刺 AGI 或 IPO 登顶。\n\n先开始新游戏，进入后有完整的新手指引！'); return; }
      act('help');
    });
    pumpTimer = setInterval(function () { pumpModals(); }, 250);
    window.addEventListener('error', function (e) {
      try { toast('⚠ 已拦截一个脚本错误，游戏可继续', 'bad'); } catch (err) {}
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  function init() {
    bind();
    goSplash();
  }
})();
