'use strict';
// ハチの見本（スマレコ v88.16・テンチャク【畜産】0.2.12／番号表 0.2.9 の見本と同じ形）。右上のメニュー（⚙）と、利用ガイドのいちばん下の「ハチの見本を見る」から。
//   この画面で出るハチの場面（開く・ログインの待ち・報告の送信・長い待ち・つながらない・30 秒・一覧の待ち・空・利用ガイドを開くとき）を、
//   本物と同じ関数・同じ置き場・同じ字で、もふ・むぎわら の 16 場面。既定は「自動で進まない」＝1つの場面を出したまま止まる。
//   「次へ ▶」「◀ 前へ」（キーの → ←）で進める。左の「場面の一覧」から見たい場面へ直に飛べる。
//   「自動で流す」を選んだときだけ 1 場面 10 秒（長い待ちは字が替わってから 6 秒）・一時停止できる。長い待ちは本物と同じ 8 秒で字が替わる（あと◯秒）。
//   見るだけ: 窓口を呼ばない・録音・写真・下書き・ログインの札・この端末に覚えた絵の選び（mitsubachi_style）を変えない（絵の案はカードごとに渡す）。
//   カードの釦（もう一度・閉じる・ホームへ戻る）を押しても、次の場面へ進むだけ。
//   上に見本の帯（← 元の画面へ戻る／利用ガイドから来たときは ← 利用ガイドに戻る）。Esc でも戻る。戻ると元の画面のまま。
//   字は全部 textContent（部品も同じ）。外から読む物は無い。
(function () {
  var MB = window.Mitsubachi, App = window.SMARECO_BEE;
  if (!MB || !App) return;   // 部品が読めない端末では、見本を出さない
  var NAME = { B: 'もふ', C: 'むぎわら' };
  var AUTO_MS = 10000, AFTER_SLOW_MS = 6000, SLOW_AT_MS = 8300;   // 自動で流すときの 1 場面・長い待ちで字が替わってから・字が替わる時刻（カードが出る 0.3 秒＋8 秒＝本物と同じ）
  var NARROW = 760;   // これより狭い幅では、場面の一覧は「☰ 場面の一覧」で開け閉め
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = String(text); return e; };

  // 画面の中の待ち・空の場面の置き場（本物の一覧の画面と同じ形の箱）
  function panel(title) {
    var sg = stage('');
    var card = el('div', 'bd-panel');
    card.appendChild(el('div', 'bd-panel-head', title));
    var host = el('div', 'bd-panel-body');
    card.appendChild(host); sg.appendChild(card);
    return { sg: sg, host: host };
  }

  // ---------------------------------------------------------------- 場面（play(絵の案, 次へ) → 止める関数）
  var SCENES = [
    { key: 'open', name: '開く・ログインの待ち', when: 'アプリを開くとき・ログインのあとに 0.3 秒より長くかかったとき、真ん中に出ます。終わるとすぐ消えます。',
      note: '見本では出したままにしています（ハチは出るたびに、8 の字に飛ぶ〈半分〉・花の蜜を吸う〈2 割〉・はちみつを運ぶ〈2 割〉・お昼寝〈1 割〉のどれかで動きます）。「↺ この場面をもう一度」で、0.3 秒たって出る所から見られます。',
      play: function (st) { App.show('ログインしています…', { style: st }); return function () { App.hide(); }; } },
    { key: 'send', name: '報告を送るとき', when: '「本部へ報告」「店内で共有」で送るとき。字が「位置情報取得 & 送信中」→「AI解析・送信中」と進みます。',
      note: '送信は 30 秒たっても止めません（届いたか分からないまま送り直さないため）。録音中・カメラ中にはハチは出ません。',
      play: function (st) { App.show('AI解析・送信中...', { style: st }); return function () { App.hide(); }; } },
    { key: 'long', name: '長い待ち（8 秒を超えた）', when: '8 秒を超えても終わらないとき、下の字が「時間がかかっています」に替わります。', slow: true, note: '',
      play: function (st) { App.show('マップデータ取得中...', { style: st }); return function () { App.hide(); }; } },
    { key: 'offline', name: 'つながらない', when: '通信が切れたとき、困り顔と理由と「もう一度」が出ます。「もう一度」で同じ読み込みをやり直せます（ログインし直さなくてよい）。',
      note: '見本なので、カードの釦を押すと次の場面へ進みます。',
      play: function (st, next) { App.retry({ title: 'Smart Record を開けませんでした', text: App.NET_MSG.offline, retry: next, closeLabel: '閉じる（ログインの画面へ）', close: next, style: st }); return function () { App.hide(); }; } },
    { key: 'timeout', name: '30 秒たっても返事がない', when: '読み込みが 30 秒たっても終わらないとき、待つのをやめて、理由と「もう一度」を出します。',
      note: '見本なので、カードの釦を押すと次の場面へ進みます。',
      play: function (st, next) { App.retry({ title: '天気マップを読み込めませんでした', text: App.NET_MSG.timeout, retry: next, close: next, style: st }); return function () { App.hide(); }; } },
    { key: 'list', name: '一覧・資料を開くとき', when: 'マイレポート・ナレッジ・ミーティング資料などを開いて 0.3 秒より長くかかったとき、本文の場所の真ん中に出ます。', note: '',
      play: function (st) { var p = panel('マイレポート'); p.host.setAttribute('aria-busy', 'true'); var h = MB.wait(p.host, { text: 'マイレポートを読み込んでいます…', style: st }); return function () { h.end(); p.sg.remove(); }; } },
    { key: 'empty', name: '空（まだ報告がない）', when: 'マイレポートに、まだ1件も無いとき。止まったハチと、次の一手の釦が出ます。',
      note: '見本なので、カードの釦を押すと次の場面へ進みます。',
      play: function (st, next) { var p = panel('マイレポート'); App.emptyIn(p.host, { title: 'まだ報告がありません', text: '送った報告と、届いたまとめが、ここに並びます。', actionLabel: 'ホームへ戻る', onAction: next, style: st }); return function () { p.sg.remove(); }; } },
    { key: 'guide', name: '利用ガイドを開くとき', when: '右上のメニューの「スマレコ利用ガイド」を開いて 0.3 秒より長くかかったとき、本文の場所の真ん中に出ます。', note: '',
      play: function (st) { var p = panel('スマレコ利用ガイド'); p.host.setAttribute('aria-busy', 'true'); var h = MB.wait(p.host, { text: '利用ガイドを読み込んでいます…', style: st }); return function () { h.end(); p.sg.remove(); }; } }
  ];
  var STEPS = [];
  ['B', 'C'].forEach(function (st) { SCENES.forEach(function (sc) { STEPS.push({ st: st, sc: sc }); }); });

  // ---------------------------------------------------------------- 見本の帯（上）・左の場面の一覧・場面の上の進める釦と説明・下の画面を押せなくする透明の幕
  var run = null;
  function stage(cls) { var sg = el('div', 'bee-demo-stage' + (cls ? ' ' + cls : '')); sg.style.top = run.top + 'px'; sg.style.left = run.left + 'px'; document.body.appendChild(sg); return sg; }
  function btn(cls, text, title, fn) { var b = el('button', cls, text); b.type = 'button'; if (title) b.title = title; b.addEventListener('click', fn); return b; }
  function build() {
    var bar = el('div', 'bee-demo-bar'); bar.id = 'bee-demo'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'ハチの見本');
    var nav = el('nav', 'sm-nav bd-nav'); nav.setAttribute('aria-label', '戻る');
    var back = btn('sm-nav-btn bd-back', '← 元の画面へ戻る', '見本を終えて、元の画面へ戻ります（Esc でも戻ります）', function () { end(''); });
    back.setAttribute('aria-label', '見本を終えて、元の画面へ戻る');
    var top = btn('sm-nav-btn bd-top', '↑ TOP', '場面の一覧と場面を、いちばん上へ', function () { run.list.scrollTop = 0; document.querySelectorAll('.bee-demo-stage').forEach(function (sg) { sg.scrollTop = 0; }); });
    top.setAttribute('aria-label', 'TOP（いちばん上へ）');
    nav.appendChild(back); nav.appendChild(top);
    bar.appendChild(nav);
    bar.appendChild(el('span', 'bd-badge', 'ハチの見本'));
    bar.appendChild(el('span', 'bd-lead', '待ち・つながらない・空のときのハチを、1場面ずつ見られます（見るだけ）'));
    bar.appendChild(el('span', 'bd-keys', 'キー: → 次へ・← 前へ・Esc 戻る'));
    var list = el('nav', 'bee-demo-list'); list.id = 'bee-demo-list'; list.setAttribute('aria-label', '場面の一覧');
    list.appendChild(el('p', 'bdl-title', '場面の一覧（' + STEPS.length + '）'));
    var items = [];
    ['B', 'C'].forEach(function (st) {
      list.appendChild(el('p', 'bdl-head', '絵: ' + NAME[st]));
      STEPS.forEach(function (s, i) {
        if (s.st !== st) return;
        var b = btn('bdl-item', '', s.sc.when, function () { closeList(); show(i); });
        b.appendChild(el('span', 'bdl-n', String(i + 1))); b.appendChild(el('span', 'bdl-name', s.sc.name));
        b.dataset.step = String(i + 1);
        list.appendChild(b); items.push(b);
      });
    });
    var cap = el('div', 'bee-demo-cap'); cap.id = 'bee-demo-cap';
    var row = el('div', 'bd-row');
    var prev = btn('bd-btn bd-prev', '◀ 前へ', '前の場面（キーの ←）', function () { go(-1); });
    var count = el('strong', 'bd-count');
    var next = btn('bd-btn bd-primary bd-next', '次へ ▶', '次の場面（キーの →）', function () { go(+1); });
    var replay = btn('bd-btn bd-replay', '↺ ', 'いまの場面を、はじめから出し直します', function () { show(run.i); }); replay.appendChild(el('span', 'bd-long', 'この場面を')); replay.appendChild(document.createTextNode('もう一度'));
    var autoBox = el('span', 'bd-autobox');
    var autoBtn = btn('bd-btn bd-auto', '自動で流す', '1 場面 10 秒で次へ進みます（もう一度押すとやめる）', function () { setAuto(!run.auto); }); autoBtn.setAttribute('aria-pressed', 'false');
    var pauseBtn = btn('bd-btn bd-pause', '‖ 一時停止', 'いまの場面のまま止める（もう一度押すと続ける）', function () { setPaused(!run.paused); }); pauseBtn.setAttribute('aria-pressed', 'false'); pauseBtn.hidden = true;
    var leftTxt = el('span', 'bd-left');
    autoBox.appendChild(autoBtn); autoBox.appendChild(pauseBtn); autoBox.appendChild(leftTxt);
    var listBtn = btn('bd-btn bd-listbtn', '☰ 場面の一覧', '見たい場面を選ぶ', function () { toggleList(); }); listBtn.setAttribute('aria-expanded', 'false'); listBtn.setAttribute('aria-controls', 'bee-demo-list');
    [prev, count, next, listBtn, replay, autoBox].forEach(function (x) { row.appendChild(x); });
    var title = el('div', 'bd-title'); title.setAttribute('aria-live', 'polite');
    var style = el('span', 'bd-style'), name = el('strong', 'bd-name'); title.appendChild(style); title.appendChild(name);
    var when = el('p', 'bd-when'), note = el('p', 'bd-note'), still = el('p', 'bd-still', 'この端末は『動きを減らす』の設定なので、ハチは止まって見えます。');
    still.hidden = !MB.deviceReduced();
    [row, title, when, note, still].forEach(function (x) { cap.appendChild(x); });
    var shield = el('div', 'bee-demo-shield'); shield.setAttribute('aria-hidden', 'true');
    [shield, list, cap, bar].forEach(function (x) { document.body.appendChild(x); });
    run.bar = bar; run.list = list; run.cap = cap; run.shield = shield; run.items = items; run.count = count; run.style = style; run.name = name;
    run.when = when; run.note = note; run.prev = prev; run.next = next; run.autoBtn = autoBtn; run.pauseBtn = pauseBtn; run.leftTxt = leftTxt; run.listBtn = listBtn; run.back = back;
  }
  var narrow = function () { return window.innerWidth <= NARROW; };
  // 帯・一覧・説明の大きさに合わせて、場面の置き場（上と左）を決める（場面の説明が替わったとき・幅が替わったときも）
  function place() {
    if (!run) return;
    var nw = narrow();
    run.list.classList.toggle('is-drop', nw);
    run.listBtn.hidden = !nw;
    if (!nw) { run.list.hidden = false; run.listBtn.setAttribute('aria-expanded', 'false'); } else if (!run.listOpen) run.list.hidden = true;
    var barH = run.bar.getBoundingClientRect().height;
    run.left = nw ? 0 : run.list.offsetWidth;
    run.cap.style.top = barH + 'px'; run.cap.style.left = run.left + 'px';
    run.capH = run.cap.getBoundingClientRect().height;
    run.top = barH + run.capH;
    run.list.style.top = (nw ? run.top : barH) + 'px';
    document.querySelectorAll('.bee-demo-stage').forEach(function (sg) { sg.style.top = run.top + 'px'; sg.style.left = run.left + 'px'; });
    // 本物の幕を、場面の置き場の中に（真ん中に寄せる作りはそのまま）
    document.body.style.setProperty('--bd-top', run.top + 'px'); document.body.style.setProperty('--bd-left', run.left + 'px');
  }
  function toggleList(on) {
    if (!run || !narrow()) return;
    run.listOpen = on === undefined ? !run.listOpen : on;
    run.list.hidden = !run.listOpen; run.listBtn.setAttribute('aria-expanded', String(run.listOpen));
    if (run.listOpen && run.items[run.i]) run.items[run.i].focus();
  }
  function closeList() { if (run && run.listOpen) { toggleList(false); run.listBtn.focus(); } }
  function paint(i) {
    var sc = STEPS[i].sc;
    run.count.textContent = (i + 1) + ' / ' + STEPS.length;
    run.style.textContent = '絵: ' + NAME[STEPS[i].st];
    run.name.textContent = sc.name;
    run.when.textContent = sc.when;
    run.note.textContent = sc.slow ? '本物と同じ 8 秒で、カードの下の字が替わります（あと 9 秒）。' : sc.note; run.note.hidden = !sc.note && !sc.slow;
    run.prev.disabled = i === 0;
    run.next.textContent = i === STEPS.length - 1 ? '終える ▶' : '次へ ▶';
    run.next.title = i === STEPS.length - 1 ? '見本を終えて、元の画面へ戻ります' : '次の場面（キーの →）';
    run.items.forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    place();
  }
  function stopScene() { var s = run.stop; run.stop = null; if (s) { try { s(); } catch (_) { /* 片付けの失敗で止めない */ } } }
  function show(i) {
    stopScene();
    run.i = i; paint(i);
    var st = STEPS[i].st, sc = STEPS[i].sc;
    var me = ++run.seq;
    var keep = document.activeElement;   // 本物のエラーのカードは「もう一度」に手を移すので、見本の釦に手を戻す（キーで続けて進められる）
    run.stop = sc.play(st, function () { if (run && run.seq === me) go(+1); });   // カードの釦＝次の場面へ（二度押しで2つ進まない）
    var mine = keep && keep !== document.body && keep.isConnected && (run.bar.contains(keep) || run.cap.contains(keep) || run.list.contains(keep));
    (mine ? keep : run.next).focus({ preventScroll: true });
    run.t0 = Date.now();
    run.ms = sc.slow ? SLOW_AT_MS + AFTER_SLOW_MS : AUTO_MS; run.deadline = run.t0 + run.ms; run.rest = run.ms;
    tick();
  }
  function go(d) { if (!run) return; var j = run.i + d; if (j < 0) return; if (j >= STEPS.length) { end('ハチの見本は、ここまでです（元の画面のままです）'); return; } show(j); }
  // 0.25 秒ごと: 長い待ちの「字が替わるまで あと◯秒」と、自動で流すときの「あと◯秒で次へ」
  function tick() {
    if (!run) return;
    var sc = STEPS[run.i].sc;
    if (sc.slow) {
      var changed = !!document.querySelector('#loading-card .mb-wait.mb-slow');
      var sec = Math.max(1, Math.ceil((SLOW_AT_MS - (Date.now() - run.t0)) / 1000));
      var t = changed ? '✓ カードの下の字が替わりました（本物と同じ、8 秒を超えたとき）。' : '本物と同じ 8 秒で、カードの下の字が替わります（あと ' + sec + ' 秒）。';
      if (run.note.textContent !== t) { run.note.textContent = t; if (run.cap.getBoundingClientRect().height !== run.capH) place(); }
    }
    if (!run.auto) return;
    if (run.paused) { run.leftTxt.textContent = '止めています'; return; }
    if (run.i === STEPS.length - 1) { setAuto(false); run.leftTxt.textContent = '最後の場面です'; return; }
    var rest = run.deadline - Date.now();
    if (rest <= 0) { go(+1); return; }
    var lt = 'あと ' + Math.ceil(rest / 1000) + ' 秒で次へ';
    if (run.leftTxt.textContent !== lt) run.leftTxt.textContent = lt;
  }
  function setAuto(on) {
    run.auto = on; run.paused = false;
    run.autoBtn.setAttribute('aria-pressed', String(on)); run.autoBtn.textContent = on ? '✓ 自動で流す' : '自動で流す';
    run.pauseBtn.hidden = !on; run.pauseBtn.textContent = '‖ 一時停止'; run.pauseBtn.setAttribute('aria-pressed', 'false');
    run.leftTxt.textContent = '';
    if (on) { run.deadline = Date.now() + run.ms; tick(); }
    place();
  }
  function setPaused(on) {
    if (!run.auto) return;
    if (on) run.rest = Math.max(0, run.deadline - Date.now()); else run.deadline = Date.now() + run.rest;
    run.paused = on; run.pauseBtn.textContent = on ? '▶ 続ける' : '‖ 一時停止'; run.pauseBtn.setAttribute('aria-pressed', String(on));
    tick();
  }
  function start(opt) {
    if (run) return;
    opt = opt && typeof opt === 'object' ? opt : {};
    var ov = document.getElementById('loading-overlay');
    if (ov && ov.style.display === 'flex') return;   // 本物の待ちの最中は始めない
    App.closeMenu();
    run = { i: 0, seq: 0, stop: null, auto: false, paused: false, listOpen: false, top: 0, left: 0, t0: 0, ms: AUTO_MS, deadline: 0, rest: 0, ticker: 0, fromGuide: !!opt.fromGuide, opener: document.activeElement };
    build();
    if (run.fromGuide) { run.back.textContent = '← 利用ガイドに戻る'; run.back.title = '見本を終えて、利用ガイドへ戻ります（Esc でも戻ります）'; run.back.setAttribute('aria-label', '見本を終えて、利用ガイドに戻る'); }
    document.body.classList.add('bee-demo-on');   // 本物の幕を場面の置き場へ・元の画面は見えない形（押せない・形は残す）
    run.ticker = setInterval(tick, 250);
    window.addEventListener('resize', place, { passive: true });
    show(0);
  }
  function end(message) {
    if (!run) return;
    clearInterval(run.ticker);
    stopScene(); App.hide();
    [run.bar, run.cap, run.list, run.shield].forEach(function (x) { x.remove(); });
    document.querySelectorAll('.bee-demo-stage').forEach(function (sg) { sg.remove(); });
    document.body.classList.remove('bee-demo-on');
    document.body.style.removeProperty('--bd-top'); document.body.style.removeProperty('--bd-left');
    window.removeEventListener('resize', place);
    var fromGuide = run.fromGuide, opener = run.opener;
    run = null;
    if (fromGuide) {   // 来た所（利用ガイドのハチの節）へ戻る
      var sec = document.getElementById('sec-bee'); if (sec) sec.scrollIntoView({ block: 'start' });
      var gb = document.getElementById('guide-bee-demo'); if (gb) gb.focus({ preventScroll: true });
      return;
    }
    var mb = document.getElementById('btn-admin-menu');
    if (opener && opener.isConnected && opener !== document.body) opener.focus({ preventScroll: true }); else if (mb) mb.focus({ preventScroll: true });
    if (message && App.toast) App.toast(message);
  }
  // キー: Esc＝見本を終える（本物の幕の Esc〈閉じる〉より先に受ける）・→ 次へ・← 前へ
  window.addEventListener('keydown', function (e) {
    if (!run || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(''); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(+1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(-1); }
  }, true);

  window.SMARECO_BEE_DEMO = { start: start, end: end, steps: STEPS.length };
})();
