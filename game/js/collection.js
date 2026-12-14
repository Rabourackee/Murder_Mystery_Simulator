/* 事件档案里的“成就”：
   每结一个案（破案、指认错误或放弃），就把这个案件用到的要素记下来：舞台、侦探、诡计（主诡计与副诡计）、凶手的身份、动机、凶器、时代、日程、转折、结局。
   档案页按类别列出生成器里全部可能的要素：经历过的揭晓名字（曾经破案的标红色 ◯），没遇到的盖着显示“？？？”（只露出数量）；顶部是一段简短的介绍和收集进度。
   记录：localStorage mmg.collect = { v: 1, cats: { 类别: { 要素id: { n: 次数, ok: 是否破案过 } } } }。
   以前的档案没有 combo 时，用档案里的舞台、侦探、编号重新生成案件（MMG.makeCase）补上。 */
window.MMG = window.MMG || {};

(function () {
  const KEY = 'mmg.collect', AKEY = 'mmg.archive';
  const T = (k, v) => MMG.T(k, v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CATS = ['loc', 'det', 'trick', 'culprit', 'motive', 'weapon', 'era', 'schedule', 'twist', 'end'];

  /* ---------- 各类别的全部要素（每次现算：生成器与舞台脚本都已载入） ---------- */
  function tricks() {
    const cats = MMG.GAME_CATS || [], bad = MMG.BAD_CORE || new Set();
    const no = MMG.NO_TRICK || new Set();
    return MM.TRICKS.filter(t => cats.includes(t.cat) && !bad.has(t.id) && !no.has(t.id) && t.culprit !== 'detective' && t.culprit !== 'watson');
  }
  // 凶器名去掉开头的量词（“一把”“一尊”……），卡片上短一些
  const shortW = n => String(n).replace(/^一(把|尊|根|支|只|条|种)/, '').replace(/^(a|an|the|some) /i, '');
  // 记录里的 id 一律是中文原文（身份、凶器名），显示时按下标/id 换成当前语言
  function lists() {
    const G = (MM.STR && MM.STR.zh && MM.STR.zh.gen) || {}, ML = MMG.ML(), GL = ((MM.STR[MMG.lang] || MM.STR.zh).gen) || G;
    const tr = tricks(), trL = id => ML.TRICKS.find(x => x.id === id) || {};
    const catName = id => { const c = ML.TRICK_CATS.find(x => x.id === id); return c ? c.name : id; };
    const roles = [...MM.ROLES.map((r, i) => [r.r, ML.ROLES[i].r]), ...(G.childAlts || []).map((a, i) => [a.role, ((GL.childAlts || [])[i] || a).role]), [G.victimRole, GL.victimRole]].filter(r => r[0]); // 调查官员不会是凶手（见 story.js NO_TRICK）
    const wseen = new Set(), weapons = [...MM.WEAPONS.map((w, i) => [w.n, ML.WEAPONS[i].n]), ...tr.filter(t => t.weapon).map(t => [t.weapon, trL(t.id).weapon || t.weapon])].filter(w => !wseen.has(w[0]) && wseen.add(w[0]));
    return {
      loc: (MMG.LOC_ORDER || Object.keys(MMG.LOC)).map(id => ({ id, name: MMG.locName(MMG.LOC[id]) })),
      det: (MMG.DET_ORDER || MM.DETECTIVES.map(d => d.id)).map(id => ({ id, name: MMG.detName(id) })),
      trick: tr.map(t => ({ id: t.id, name: trL(t.id).name || t.name, group: catName(t.cat), desc: trL(t.id).desc || t.desc })),
      culprit: [...roles.map(r => ({ id: r[0], name: r[0] === G.victimRole ? T('collect.victimSelf') : MMG.capFirst(r[1]) })), { id: '*all', name: T('collect.allCulprits') }],
      motive: ML.MOTIVES.map(m => ({ id: m.id, name: m.name })),
      weapon: weapons.map(w => ({ id: w[0], name: MMG.capFirst(shortW(w[1])) })),
      era: Object.values(MMG.ERAS).map(e => ({ id: e.id, name: MMG.eraText(e, 'name') })),
      schedule: ['night', 'day', 'multi'].map(id => ({ id, name: T('collect.schedule.' + id) })),
      twist: ['serial', 'witness', 'frame'].map(id => ({ id, name: T('collect.twist.' + id) })),
      end: ['S', 'A', 'B', 'C', 'D', 'abandon'].map(id => ({ id, name: T('collect.end.' + id) }))
    };
  }

  /* ---------- 一个案件的组合 ---------- */
  function comboOf(C) {
    const g = C.genZh || C.gen, tw = C.twists || {}; // 英文版也用中文原文作 id
    return {
      loc: C.loc.id, det: g.detective.id, trick: [g.core.id, ...(g.subs || []).map(s => s.id)],
      culprit: g.culpritRule === 'all' ? '*all' : (g.culprits[0] && g.culprits[0].role),
      motive: g.motive.id, weapon: g.weapon.n, era: C.era.id, schedule: C.schedule || 'night',
      twist: [g.serial && 'serial', tw.witness && 'witness', tw.frame && 'frame'].filter(Boolean)
    };
  }
  const endOf = rec => rec.abandoned ? 'abandon' : rec.rank;

  /* ---------- 存取 ---------- */
  function load() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.v === 1 ? d : null; } catch (e) { return null; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } }
  function addTo(d, combo, end, ok) {
    const put = (cat, id) => { if (id == null) return; const m = d.cats[cat] = d.cats[cat] || {}; const e = m[id] = m[id] || { n: 0, ok: false }; e.n++; if (ok) e.ok = true; };
    Object.keys(combo).forEach(cat => [].concat(combo[cat]).forEach(id => put(cat, id)));
    put('end', end);
    d.cases = (d.cases || 0) + 1;
  }
  // 第一次打开（或清除过）：从现有档案重建；旧档案缺 combo 的用种子重新生成案件补上
  function ensure() {
    let d = load(); if (d) return d;
    d = { v: 1, cats: {}, cases: 0 };
    const list = MMG.archive.list(); let filled = false;
    list.slice().reverse().forEach(rec => {
      if (!rec.combo && rec.locId && rec.detId && rec.seed && MMG.LOC[rec.locId]) { try { rec.combo = comboOf(MMG.makeCase(rec.locId, rec.detId, rec.seed)); filled = true; } catch (e) { console.warn('[collect] rebuild failed', rec.seed, e); } }
      if (rec.combo) addTo(d, rec.combo, endOf(rec), rec.ok);
    });
    if (filled) try { localStorage.setItem(AKEY, JSON.stringify(list)); } catch (e) { }
    save(d);
    return d;
  }
  // 结案时由 MMG.archive.add 调用
  function record(rec) { if (!rec || !rec.combo) return; const d = ensure(); addTo(d, rec.combo, endOf(rec), rec.ok); save(d); }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) { } }

  /* ---------- 档案页的“成就”一栏 ---------- */
  function render(box) {
    const d = ensure(), L = lists();
    const has = (cat, id) => d.cats[cat] && d.cats[cat][id];
    let got = 0, all = 0;
    CATS.forEach(c => { all += L[c].length; got += L[c].filter(e => has(c, e.id)).length; });
    const pct = all ? Math.floor(got / all * 100) : 0;
    const bar = (a, b) => `<span class="cbar"><span style="width:${b ? Math.round(a / b * 100) : 0}%"></span></span>`;
    // 没遇到的要素不揭晓名字：盖着的“？？？”（只看得出这一类一共有几个）
    const chip = (cat, e) => { const h = has(cat, e.id); if (!h) return `<span class="chip hid">${T('collect.hidden')}</span>`; return `<span class="chip on${h.ok ? ' ok' : ''}"${e.desc ? ` title="${esc(e.desc)}"` : ''}>${h.ok ? '<em>◯</em>' : ''}${esc(e.name)}${h.n > 1 ? `<small>×${h.n}</small>` : ''}</span>`; };
    let html = `<section class="poss">
      <h3>${T('collect.possTitle')}</h3>
      ${T('collect.intro')}
      <div class="poss-mine">${T('collect.mine', { c: d.cases || 0, a: got, b: all, p: pct })}${bar(got, all)}</div>
      <p class="poss-legend">${T('collect.legend')}</p>
    </section>`;
    CATS.forEach(cat => {
      const es = L[cat], n = es.filter(e => has(cat, e.id)).length;
      html += `<section class="ccat"><h3>${T('collect.cat.' + cat)}<small>${n} / ${es.length}</small>${bar(n, es.length)}</h3>`;
      const groups = [...new Set(es.map(e => e.group || ''))];
      groups.forEach(gname => {
        const ge = es.filter(e => (e.group || '') === gname);
        if (gname) html += `<h4>${esc(gname)}<small>${ge.filter(e => has(cat, e.id)).length} / ${ge.length}</small></h4>`;
        html += `<div class="chips">${ge.map(e => chip(cat, e)).join('')}</div>`;
      });
      html += `</section>`;
    });
    box.innerHTML = html;
  }

  MMG.collection = { comboOf, record, ensure, clear, render, lists };
})();
