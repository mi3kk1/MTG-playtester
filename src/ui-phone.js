// ---------- Table layout for phones ----------
// Inserted by the build at /*PHONE*/ in ui.js, after /*TABLE*/. Two layouts for small screens, chosen by how the phone is held:
// upright (.fon.d) one opponent's board above yours and the hand in rows, turned (.fon.q) all boards at once and the buttons
// under the right thumb. Like ui-table.js it only rearranges what render() has drawn and uses the existing handlers (data-a),
// so solo and online play, undo and the rules stay the same. Nothing on the table scrolls: cards shrink, the rest goes behind "+N".
const PHONE = (() => {
  const TURNED = matchMedia('(orientation:landscape) and (max-height:560px)'),
    NARROW = matchMedia('(max-width:899px)');
  // the player's choice (S.pview): legacy keeps the layout from before, the other two fix one of the new ones for both ways to hold the phone
  const VIEWS = [
      ['auto', 'Automatic', 'Duel upright, all boards when turned'],
      ['duel', 'Duel', 'One opponent at a time, large'],
      ['all', 'All boards', 'Every opponent in sight'],
      ['legacy', 'Legacy design', 'The layout from before']
    ],
    view = () => (VIEWS.some(v => v[0] === S.pview) ? S.pview : 'auto'),
    small = () => (TURNED.matches || NARROW.matches) && !TABLE.on();
  // in the game menu and, with small sketches, before the game
  function menu() {
    const e = U.more && small() && $('#pop label');
    if (!e) return;
    const L = VIEWS.map(([k, t]) => `<option value="${k}"${view() === k ? ' selected' : ''}>${t}</option>`).join('');
    e.insertAdjacentHTML('beforebegin', `<label>Table design<select id="pview" data-c="pview">${L}</select></label>`);
  }
  const viewPick = () =>
    small()
      ? `<fieldset class="tvp pvp"><legend>Table design</legend>${VIEWS.map(([k, t, d]) => `<label><input type="radio" name="pview" data-c="pview" value="${k}"${view() === k ? ' checked' : ''}><span class="pvs pvs-${k}" aria-hidden="true"><i></i><i></i><i></i><i class="f"></i><i class="h"></i></span><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</fieldset>`
      : '';
  app.addEventListener('change', e => {
    if (e.target.dataset?.c !== 'pview') return;
    S.pview = e.target.value;
    save();
    if (U.view === 'game') {
      U.more = 0;
      render();
    }
  });
  const on = () => small() && view() !== 'legacy' && U.view === 'game' && !!G;
  const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = {
    menu: svg('M4 6h16M4 12h16M4 18h16'),
    undo: svg('M9 6L4 11l5 5M4 11h10a6 6 0 0 1 0 12'.replace('0 12', '0 9')),
    log: svg('M6 4h12v16H6zM9 9h6M9 13h6'),
    stops: svg('M8 3h8l5 5v8l-5 5H8l-5-5V8zM8 12h8')
  };
  const icon = (k, a, label, x = '') =>
    `<button type="button" class="pib" data-a="${a}" aria-label="${label}" title="${label}" ${x}>${ICON[k]}</button>`;
  const chip = (t, cls = '', tip = '') =>
    `<span class="pch${cls ? ' ' + cls : ''}"${tip ? ` title="${esc(tip)}"` : ''}>${t}</span>`;
  const chipB = (a, t, x = '', cls = '') => `<button type="button" class="pch${cls}" data-a="${a}" ${x}>${t}</button>`;
  const landsOf = p => p.bf.filter(i => card(i).land && !card(i).cr);

  // ---- battlefields
  // your battlefield in the same picture tiles as the others; lands stay behind the "Lands" chip until they matter
  const mine0 = mine;
  mine = p => {
    if (!on()) return mine0(p);
    const C = p.bf.filter(i => card(i).cr).sort((a, b) => val(b) - val(a)),
      tiles = L => groups(L).map(bfCard).join('');
    const zone = z => `<div class="zf" role="group" aria-label="${z.n}"><small>${z.s}</small>${tiles(z.L)}</div>`;
    // whatever is being chosen (a target, a cost, what to keep or to sacrifice): lands that can be taken lie open
    const L = landsOf(p),
      asked = U.mode || (G.prompts[0] && (G.prompts[0].h ?? HU) === HU),
      lands = L.length && (landOpen(p) || (asked && / ok\b/.test(L.map(i => slot(i, 1).match(/class="c [^"]*"/)?.[0]).join()))) ? zone({ n: 'lands', s: 'Lands', L }) : '';
    return `<div class="fc own" data-pl="${p.i}">${tiles(C)}${zones(p).map(zone).join('')}${lands || ''}${p.bf.length ? '' : `<p class="dim">${isMe(p.i) ? 'Your' : esc(p.name) + '’s'} battlefield is empty.</p>`}</div>`;
  };
  // what someone has to keep an eye on: poison, commander damage, monarch and the like
  function markers(p) {
    const R = [];
    for (const x of cdList(p)) R.push(chip(`${esc(x.name)} ${x.n}/21`, 'bad', 'Commander damage from this commander'));
    if (p.pm?.poison) R.push(chip(`☠ ${p.pm.poison}/10`, 'bad', 'Poison counters'));
    if (p.pm?.energy) R.push(chip(`⚡ ${p.pm.energy}`, '', 'Energy'));
    if (p.pm?.experience) R.push(chip(`XP ${p.pm.experience}`, '', 'Experience'));
    if (p.ring) R.push(chip(`Ring ${p.ring}/4`));
    for (const [x, y] of stateMarks(p)) R.push(chip(x, '', cap(y)));
    if (G.mon === p.i) R.push(chip('♛ Monarch'));
    if (G.ini === p.i) R.push(chip('Initiative'));
    if (p.dg) R.push(chip(esc(DGN[p.dg.d].R[p.dg.r][0])));
    for (const i of p.em || []) R.push(chip(esc(card(i).n), '', descr(card(i)).join(' · ')));
    return R.join('');
  }
  const pileChip = (p, z, n) => chipB('zone', `${n} <b>${p[z].length}</b>`, `data-p="${p.i}" data-z="${z}"`);
  const landChip = p => {
    const L = landsOf(p);
    return chipB('lands', `Lands <b>${L.filter(i => !i.tap).length}/${L.length}</b>`, `data-p="${p.i}" title="Untapped lands of all lands"`, landOpen(p) ? ' on' : '');
  };
  function foes(turned, choosing, one) {
    for (const e of document.querySelectorAll('.game .foe[data-pl]')) {
      const p = G.players[+e.dataset.pl],
        hd = e.querySelector('.hd'),
        fc = e.querySelector('.fc');
      e.style.setProperty('--sc', TABLE.colOf(p)[1]);
      hd.querySelector('b').insertAdjacentHTML('afterbegin', TABLE.sym(p));
      if (turned && one && !e.classList.contains('on')) {
        // turned, one opponent at a time: the others are only a name to switch to, marked like the tabs
        hd.dataset.a = 'ft';
        hd.querySelector('.inf').textContent = p.dead ? '' : `Hand ${p.hand.length}`;
        if ($(`.game .tabs .ziel[data-pl="${p.i}"]`)) e.classList.add('zl');
        fc?.remove(); // someone who is out has no board
        continue;
      }
      if (p.dead) continue;
      hd.querySelector('.inf').textContent = turned ? `${p.pm?.poison ? `☠ ${p.pm.poison} · ` : ''}Hand ${p.hand.length} · Mana ${avail(p)}` : '';
      if (!choosing) hd.dataset.a = 'pbd'; // tapping the head opens the whole board; while something is chosen it picks the player
      const cmd = [...fc.querySelectorAll('.ti[data-a="sel"]')];
      fc.querySelector('.ti[data-a="lands"]')?.remove();
      hd.insertAdjacentHTML(
        'afterend',
        `<div class="pfc">${markers(p)}${chip(`Mana <b>${avail(p)}</b>`, 'pm', 'Mana this player can still produce')}${landChip(p)}${pileChip(p, 'gy', 'Grave')}${pileChip(p, 'ex', 'Exile')}${p.ph?.length ? pileChip(p, 'ph', 'Phased out') : ''}</div>`
      );
      for (const b of cmd.reverse()) {
        b.classList.add('pch');
        e.querySelector('.pfc').prepend(b);
      }
      if (!fc.children.length) fc.innerHTML = '<p class="dim">Empty battlefield</p>';
    }
  }

  // ---- hand: picture tiles with cost and name, your commander first
  function handTile(e) {
    const i = byIdAny(+e.dataset.id);
    if (!i) return;
    const c = card(i);
    e.classList.add('kt');
    e.insertAdjacentHTML(
      'beforeend',
      `<span class="ktx"><b lang="en">${esc(c.n)}</b></span>${c.cost && !c.land ? `<span class="pco"><span>${pips(c.cost)}</span><b>${c.cmc}</b></span>` : ''}`
    );
  }
  const byIdAny = id => where(id)?.c;
  function hand(g, turned, start) {
    const h = $('.game .hand'),
      cz = $('.game .cz');
    if (!h) return;
    // the command zone and a playable top card of the library lie with the hand, with what the wide table writes beside them
    for (const c of [...cz.querySelectorAll('.c')].reverse()) {
      const w = document.createElement('span'),
        note = c.nextElementSibling?.tagName === 'SPAN' ? c.nextElementSibling.textContent : '';
      w.className = 'xpk';
      const cmd = ME().cmd.some(i => i.id === +c.dataset.id);
      w.innerHTML = `<small>${cmd ? '★' + (note ? ' ' + esc(note.replace(' mana', '')) : '') : 'Library'}</small>`;
      w.prepend(c);
      h.prepend(w);
    }
    cz.remove();
    if (h.querySelector('.c')) h.querySelector(':scope>.dim')?.remove();
    for (const e of h.querySelectorAll('.c')) handTile(e);
    const n = h.querySelectorAll('.c').length || 1,
      gap = 6,
      W = turned ? innerWidth - 16 - 8 - 128 : innerWidth - 20,
      cap = innerHeight * (start ? (turned ? 0.52 : 0.5) : turned ? 0.25 : 0.24);
    // as few columns as the height allows, so the tiles get as large as possible
    let cols = turned ? (start ? Math.ceil(n / 2) : Math.min(n, 7)) : start ? 2 : 4,
      w,
      th;
    for (; ; cols++) {
      w = Math.min(turned ? 104 : start ? 190 : 120, (W - gap * (cols - 1)) / cols);
      const rows = Math.ceil(n / cols);
      th = w * (w < 62 ? 0.86 : 0.74);
      if (turned && rows === 1) th = Math.min(w * 0.86, cap - gap);
      if (rows * (th + gap) <= cap || cols >= 14) break;
    }
    const rows = Math.ceil(n / cols);
    g.style.setProperty('--hh', Math.ceil(rows * th + (rows - 1) * gap + 6) + 'px');
    h.style.setProperty('--tw', w.toFixed(1) + 'px');
    h.style.setProperty('--th', th.toFixed(1) + 'px');
    h.style.setProperty('--cols', cols);
    h.classList.toggle('small', w < 74);
  }

  // ---- the line between the boards: whose turn, which step, and undo, log and stops
  function rail(turned) {
    const a = G.players[G.active],
      { k, t } = stepNow(),
      x = actor(),
      asked = x && (!isMe(x.p) || G.active !== HU); // on your own turn it is always you, so nothing says so
    const step = PHN[k] ? PHN[k] + (t && k ? ': ' + t.replace(/^(declare|combat) /, '') : '') : '';
    return `<div class="prl${asked ? ' ask' : ''}"${a ? ` style="--sc:${TABLE.colOf(a)[1]}"` : ''}><span class="ptn"><b class="ptt tturn">${a ? TABLE.sym(a) + (isMe(a.i) ? 'Your turn' : esc(a.name) + '’s turn') : 'Start'}</b><span>${esc(step)}${turned || asked ? '' : ` · ${innerWidth < 385 ? 'R' : 'Round '}${G.round || 1}`}</span></span>${
      asked ? `<span class="tpri${isMe(x.p) ? ' me' : ''}" role="status" style="--sc:${TABLE.colOf(G.players[x.p])[1]}">${TABLE.sym(G.players[x.p])}${actorT(x)}</span>` : ''
    }</div>`;
  }
  // your own numbers and piles in one row
  function strip() {
    const p = ME(),
      pool = Object.entries(p.pool || {}).filter(x => x[1] > 0);
    return `<div class="pst">${markers(p)}${chipB('pl', `Mana <b>${avail(p)}</b>${pool.length ? ' + ' + pool.map(([k, n]) => pips(k).repeat(n > 3 ? 1 : n) + (n > 3 ? n : '')).join('') : ''}`, `data-p="${HU}" title="Mana you can still produce, and floating mana"`, ' pm')}${landChip(p)}</div>`;
  }

  // the same for the opponent's row in a low window: short names first, then only the symbol instead of the name (it stands in the tab)
  function fitChips() {
    const f = $('.game .foe.on .pfc');
    if (!f || f.clientHeight < 40 || f.parentElement.clientHeight > 135) return;
    for (const [z, n] of [['gy', 'Gr'], ['ex', 'Ex']]) f.querySelector(`[data-z="${z}"]`).firstChild.data = n + ' ';
    if (f.clientHeight <= 40) return;
    f.parentElement.classList.add('slim');
    // still too much: the mana figure goes (the whole board shows it), and at worst a second row stays
    const cut = () => [...f.children].reduce((w, e) => w + e.scrollWidth + 6, 0) > f.clientWidth;
    if (cut()) f.querySelector('.pm')?.remove();
    if (cut()) f.parentElement.classList.remove('slim');
  }

  // little room: the piles get short names, and if your markers still do not fit, the row becomes two rows high
  function fitStrip(g) {
    const s = $('.game .pst'),
      cut = () => s.scrollWidth > s.clientWidth + 1 || [...s.querySelectorAll('.pch,.pile')].some(e => e.scrollWidth > e.clientWidth + 1);
    if (!cut()) return;
    for (const [z, n] of [['lib', 'Lib'], ['gy', 'Gr'], ['ex', 'Ex']]) s.querySelector(`.z${z} span`).textContent = n;
    if (cut()) g.classList.add('rows2');
  }

  // ---- what the game asks. Where it stands follows from what you need to see: over the hand while you choose on the table,
  // over the boards while you choose from your hand. A plain question without a choice is only one line above the buttons.
  function needsHand() {
    const P = G.prompts[0],
      M = U.mode,
      t = ME().tr[0];
    if (G.over) return false;
    if (M) return (M.k === 'cost' && M.z === 'hand') || (M.k === 'tgt' && ME().hand.some(hOk));
    if (P && (P.h ?? HU) === HU) return ['disc', 'bottom', 'top', 'mull'].includes(P.t);
    return !(t && (U.run || ['ask', 'step'].includes(U.wait)));
  }
  function question(g) {
    const d = $('.game .det'),
      must = g.classList.contains('must'),
      bar = d.querySelector('.mwbar');
    d.querySelector('#ev')?.remove();
    for (const e of d.querySelectorAll('.neu')) if (!e.querySelector('p')) e.remove();
    const h2 = d.querySelector('h2')?.textContent || '',
      hint = d.querySelector('.nxh')?.textContent || '',
      pub = G.prompts[0]?.pub,
      plain = !must || (U.wait === 'stop' && !G.stack.length && !U.mode && !G.prompts.length && !g.classList.contains('hrm'));
    const note = d.querySelector(':scope>.bad')?.textContent;
    let line = note || (plain ? pub || (G.mine && hint) || h2 : '');
    if (plain) {
      const l = !G.mine && !note && !netWatch() && U.wait !== 'stop' && G.log.at(-1);
      if (l && l.k !== 'turn') line = l.s; // someone else acts: the latest line of the log
      d.remove();
    } else {
      d.classList.add(needsHand() ? 'over' : 'under');
      // more answers than fit beside the main button become a list in the question
      const alt = $('.game .act .alt');
      if (alt.children.length > 2) {
        const o = document.createElement('div');
        o.className = 'opt';
        o.append(...alt.children);
        d.append(o);
      }
    }
    g.insertAdjacentHTML('beforeend', `<div class="pln" role="status">${esc(line || '')}</div>`);
    if (plain && bar) $('.game .pln').append(bar);
    g.classList.toggle('asks', !plain);
  }
  // smaller text first, then without what the table shows anyway
  function fitQuestion() {
    const d = $('.game .det');
    if (!d) return;
    const over = () => d.scrollHeight > d.clientHeight + 1;
    const shrink = () => {
      for (const z of [1, 0.93, 0.86, 0.8]) {
        d.style.setProperty('--dz', z);
        if (!over()) return true;
      }
    };
    if (shrink()) return;
    for (const s of ['.neu', '.bls', '.kbx .kr', '.stx']) {
      for (const e of d.querySelectorAll(s)) e.remove();
      if (shrink()) return;
    }
    const rows = [...d.querySelectorAll('.sr')];
    if (rows.length > 1) {
      const more = document.createElement('p');
      more.className = 'dim';
      rows.at(-1).after(more);
      for (let n = 1; n < rows.length; n++) {
        rows[rows.length - n].remove();
        more.textContent = `+${n} more waiting`;
        if (shrink()) return;
      }
    }
    d.classList.add('long');
    if (!shrink()) for (const z of [0.74, 0.68]) if (over()) d.style.setProperty('--dz', z);
  }

  // ---- sheets over the table: a card with what you can do, a whole board, stops, the log
  let shown = null,
    tap = null, // where the last tap was
    openedAt = 0;
  const back = a => `<div class="pbk" data-a="${a}"></div>`;
  const closeB = (a, t = 'Close') => `<button type="button" class="b pcl" data-a="${a}">${t}</button>`;
  function sheets(g) {
    const pin = U.tpin != null && cOf(U.tpin),
      w = U.sel != null && !U.mode && where(U.sel);
    let pop = $('#pop');
    if (U.pbd != null && G.players[U.pbd] && !G.players[U.pbd].dead) {
      const p = G.players[U.pbd];
      app.insertAdjacentHTML(
        'beforeend',
        `${back('pbd')}<section class="tzm pbs" id="tzm" aria-label="Whole board">${TABLE.big(p)}<div class="row pbb">${p.i === HU ? '' : `<button type="button" class="b" data-a="pl" data-p="${p.i}">Life and counters</button>`}${closeB('pbd')}</div></section>`
      );
      fitBoard($('#tzm'));
    }
    if (U.tstops)
      app.insertAdjacentHTML(
        'beforeend',
        `${back('tstops')}<section class="pop psh pss" aria-label="Stops and priority"><div class="psh1"><h3>When the game asks you</h3><button type="button" class="b pcl" data-a="tstops" aria-label="Close">✕</button></div>${TABLE.modes()}</section>`
      );
    if (U.tlog) app.insertAdjacentHTML('beforeend', back('tlog') + TABLE.drawer());
    if (pin || w) {
      const i = pin || w.c;
      if (pin || !pop) {
        pop?.remove();
        app.insertAdjacentHTML('beforeend', '<div id="pop" class="pop" role="dialog" aria-label="Card"></div>');
        pop = $('#pop');
      }
      pop.insertAdjacentHTML('beforebegin', back(pin ? 'tunpin' : 'close'));
      const acts = pop.innerHTML;
      pop.innerHTML = `<div class="psi">${cinfo(i, pin ? {} : { pay: 1 })}</div><div class="psa">${acts}${closeB(pin ? 'tunpin' : 'close', 'Back')}</div>`;
      pop.classList.add('psh', 'psc');
      fitInfo(pop.querySelector('.psi'));
      if (shown !== i.id) openedAt = performance.now();
      shown = i.id;
    } else {
      shown = null;
      if (pop) {
        pop.insertAdjacentHTML('beforebegin', back('close'));
        pop.classList.add('psh');
        if (U.more) pop.querySelector('.row')?.insertAdjacentHTML('afterbegin', `<button type="button" class="b" data-a="tstops">Stops and priority</button>`);
      }
    }
  }
  function fitBoard(e) {
    for (let q = 92; q >= 60; q -= 4) {
      e.style.setProperty('--tw', q + 'px');
      if (e.scrollHeight <= e.clientHeight + 1) return;
    }
    e.classList.add('long'); // hundreds of cards: this list may scroll, the table itself never does
  }
  // a double tap plays the card or taps it for mana, as on the wide table: the second tap lands on the sheet the first one opened
  app.addEventListener(
    'click',
    e => {
      const near = tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 24;
      tap = [e.clientX, e.clientY];
      if (shown == null || !near || !on() || performance.now() - openedAt > 380 || !e.target.closest('.psc,.pbk')) return;
      e.stopPropagation();
      e.preventDefault();
      const id = shown;
      openedAt = 0;
      if (!netWatch() && !quick(id)) render();
    },
    true
  );
  Object.assign(H, {
    pbd(d) {
      const p = d.p == null ? null : +d.p;
      U.pbd = p === U.pbd ? null : p;
      U.sel = U.pl = null;
      U.more = 0;
      render();
    }
  });
  NETVIEW.add('pbd');
  const tbig0 = H.tbig;
  H.tbig = d => (on() ? H.pbd(d) : tbig0(d));
  const ft0 = H.ft;
  H.ft = d => {
    if (on() && !U.mode && !ruleT() && U.ft === +d.p) return H.pbd(d); // the board that is already shown: open it whole
    ft0(d);
  };
  addEventListener(
    'keydown',
    e => {
      if (e.key !== 'Escape' || !on() || !(U.pbd != null || U.tstops || U.tlog || U.tpin != null)) return;
      U.pbd = U.tpin = null;
      U.tstops = U.tlog = false;
      render();
    },
    true
  );

  // ---- arrows: who attacks whom stands on the attacker, like on the wide table. No arrows out of the question box: they would
  // cross its text, and the target itself is outlined and says what happens to it (aimMarks)
  const arrows0 = arrows;
  arrows = function () {
    if (!on()) return arrows0();
    const all = AR.A;
    AR.A = all.filter(r => r.a?.st == null && r.a?.tr == null && r.b?.st == null && !(r.b?.pl != null && r.l === 'attacks'));
    try {
      arrows0();
    } finally {
      AR.A = all;
    }
    for (const e of document.querySelectorAll('.game .tdef')) e.remove();
    const draft = U.mode?.k === 'atk' ? Object.entries(U.mode.atk).map(([id, d]) => ({ id: +id, def: d })) : [];
    for (const a of [...(G.cb?.atks || []).filter(a => strikesNow(a.id)), ...draft]) {
      const c = pq(`.game .fc [data-id="${a.id}"]`),
        pw = typeof a.def === 'string' ? +a.def.slice(1) : a.pw,
        to = pw != null && byId(pw) ? card(byId(pw)).n : a.def === HU ? 'You' : G.players[a.def]?.name;
      if (c && to) (c.closest('.slot') || c).insertAdjacentHTML('beforeend', `<span class="tdef${a.def === HU ? ' you' : ''}">→ ${c.closest('.nn') && pw == null ? TABLE.sym(G.players[a.def]) : esc(to)}</span>`);
    }
  };
  // a cast that already stands in the question needs no floating box on top of it
  const toast0 = fxToast;
  fxToast = it => {
    if (on() && ['stack', 'moment'].includes(U.wait)) return;
    toast0(it);
  };

  function deco() {
    const g = $('.game'),
      turned = TURNED.matches,
      me = ME(),
      P = G.prompts[0],
      start = P?.t === 'mull' && (P.h ?? HU) === HU;
    if (!g) return;
    if (U.pbd != null && (U.mode?.k !== undefined) !== !!U.pbm) U.pbd = null; // another question: back to the table
    U.pbm = U.mode?.k !== undefined;
    const choosing = !!U.mode || !!ruleT();
    const one = view() === 'duel' || (view() === 'auto' && !turned);
    g.classList.add('fon', turned ? 'q' : 'd', one ? 'one' : 'all');
    g.classList.toggle('start', start);
    g.style.setProperty('--msc', TABLE.colOf(me)[1]);
    $('.game>.who')?.remove();
    for (const e of document.querySelectorAll('.game .band>:is(.tmds,.tstp)')) e.remove();
    // the chips of the opponents: name and hand size, life large
    for (const b of document.querySelectorAll('.game .tabs button')) {
      const p = G.players[+b.dataset.pl];
      for (const n of [...b.childNodes]) if (n.nodeType === 3) n.remove();
      b.querySelector('b').insertAdjacentHTML('beforebegin', `<span class="pnm">${esc(p.name)}<small>${p.dead ? 'out' : 'Hand ' + p.hand.length}</small></span>`);
    }
    foes(turned, choosing, one);
    // when all boards are visible, the one that matters gets the room
    const top = G.stack.at(-1),
      focus = U.mode?.k === 'atk' || G.cb?.p > -1 && G.cb.p !== HU || (top && top.p !== HU) || (G.active !== HU && G.active != null);
    if (!one && focus) $('.game .foe.on')?.classList.add('big');
    const head = $('.game>header'),
      undoB = icon('undo', 'undo', 'Undo the last step', undo.length ? '' : 'disabled'),
      logB = icon('log', 'tlog', 'Log'),
      menu = icon('menu', 'more', 'Menu', 'id="menu"');
    head.outerHTML = turned
      ? `<div class="prt">${rail(1)}<div class="pbt">${menu}${undoB}${logB}</div></div>`
      : `${rail(0)}<div class="pbt">${undoB}${logB}${icon('stops', 'tstops', 'Stops and priority', U.tstops ? 'aria-expanded="true"' : '')}</div><div class="pmn">${menu}</div>`;
    g.insertAdjacentHTML('beforeend', strip());
    const piles = $('.game .piles');
    if (piles) {
      piles.querySelector('.zgy span').textContent = 'Grave';
      $('.game .pst').append(piles);
    }
    hand(g, turned, start);
    question(g);
    fitStrip(g); // only now the grid is complete
    if (!turned && one) fitChips();
    TABLE.foeSize({ min: turned ? 38 : one ? 46 : 36, max: turned ? 92 : 112, ratio: 0.74 });
    for (const e of document.querySelectorAll('.game .fc')) {
      e.classList.toggle('nn', parseFloat(e.style.getPropertyValue('--w0')) < 52);
      e.classList.add('fitd');
    }
    fitQuestion();
    sheets(g);
    arrows();
    // lost life is announced on the line between the boards, not over the cards
    document.documentElement.style.setProperty('--lhy', $(turned ? '.game .pst' : '.game .prl').getBoundingClientRect().top + 'px');
  }
  return { on, deco, menu, viewPick };
})();
