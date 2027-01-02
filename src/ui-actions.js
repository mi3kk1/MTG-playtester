// Part of the interface, inserted by the build into ui.js at /*ACTIONS*/ (order: src/ui-parts.js). Actions on a card: the pop-up with everything the player can do.
// ---------- Actions on the card ----------
function pop() {
  if (U.pl != null) {
    const q = G.players[U.pl],
      me = q.i === HU;
    if (!handOk()) {
      const L = Object.entries({ Poison: 'poison', Energy: 'energy', Experience: 'experience' }).map(
          ([t, k]) => `${t} ${q.pm?.[k] || 0}`
        ),
        M = Object.keys(q.pool).filter(k => q.pool[k] > 0);
      return `<h3>${me ? 'Your stats' : esc(q.name)}</h3><p>${q.life} life · ${L.join(' · ')}</p>${me ? `<p>Mana pool: ${M.map(k => `${q.pool[k]}× ${pips(k)}`).join(' ') || 'empty'}</p>` : `<div class="row">${B('zone', 'Graveyard ' + q.gy.length, `data-p="${q.i}" data-z="gy"`) + B('zone', 'Exile ' + q.ex.length, `data-p="${q.i}" data-z="ex"`)}</div>`}`;
    }
    return `<h3>${me ? 'Your stats' : esc(q.name)}</h3><div class="row">${[-5, -1, 1, 5].map(n => B('life', (n > 0 ? '+' : '−') + Math.abs(n), `data-n="${n}" aria-label="${n} life"`)).join('')}<span class="dim">life</span></div><div class="row">${['poison', 'energy', 'experience'].map(k => `<span class="row">${{ poison: 'Poison', energy: 'Energy', experience: 'Experience' }[k]} ${q.pm?.[k] || 0} ${B('pm', '+1', `data-k="${k}" data-n="1"`)}${q.pm?.[k] ? B('pm', '−1', `data-k="${k}" data-n="-1"`) : ''}</span>`).join('')}</div>${
      me
        ? `<div class="row"><b>Mana pool</b></div><div class="mp">${[
            ...new Set(['W', 'U', 'B', 'R', 'G', 'C', ...Object.keys(q.pool).filter(k => q.pool[k] > 0)])
          ]
            .map(k => {
              const n = q.pool[k] || 0,
                only = manaOnly(k),
                t = only ? `${k[0]}, only for ${only}` : k.length > 1 ? 'color of choice' : k;
              return `<span>${B('pool', '−', `data-k="${k}" data-n="-1" aria-label="decrease ${t} in the pool by 1"${n ? '' : ' disabled'}`)}<span class="mz">${only ? `${pips(k)}<small>${only} only</small>` : k.length > 1 ? `<small>${pips(k)}</small>` : pips(k)}<b>${n}</b></span>${B('pool', '+', `data-k="${k}" data-n="1" aria-label="increase ${t} in the pool by 1"`)}</span>`;
            })
            .join(
              ''
            )}</div>${Object.values(q.pool).some(n => n > 0) ? `<div class="row">${B('pool', 'Empty pool', 'data-k="*"')}</div>` : ''}`
        : `<div class="row">${B('zone', 'Graveyard ' + q.gy.length, `data-p="${q.i}" data-z="gy"`) + B('zone', 'Exile ' + q.ex.length, `data-p="${q.i}" data-z="ex"`)}</div><details><summary>More …</summary><div class="row">${B('zone', 'Reveal hand', `data-p="${q.i}" data-z="hand"`) + B('mill', 'Mills 1') + B('odisc', 'Discards 1') + B('odraw', 'Draws 1')}</div></details>`
    }`;
  }
  if (U.more) {
    const T = (U.tl ??= [
      ...new Map(
        TOK.filter(c => c.cr || /Treasure|Clue|Food|Blood/.test(c.n)).map(c => [
          c.n +
            (c.p ? ` ${c.p}/${c.q}` : '') +
            (c.kw
              ? ' ' +
                [...c.kw]
                  .map(k => KN[k])
                  .filter(Boolean)
                  .join(', ')
              : ''),
          TOK.indexOf(c)
        ])
      ).entries()
    ]);
    return `<h3>Menu</h3><div class="row">${B('showlog', 'Log')}${G.net ? B('setup', 'Leave the table') : B('mHome', 'Main menu')}${B('pHelp', 'Shortcuts <kbd>?</kbd>')}${B('fbOpen', 'Report a bug')}${document.fullscreenEnabled ? B('pFull', document.fullscreenElement ? 'Leave full screen' : 'Full screen') : ''}${matchMedia('(hover:hover)').matches ? B('thov', `Hand card details on hover: <b>${S.hhov ? 'On' : 'Off'}</b> <kbd>H</kbd>`, `aria-pressed="${!!S.hhov}"`) : ''}${G.over || ME().dead || netWatch() ? '' : B('pConc', U.cc ? 'Really concede?' : 'Concede')}</div><label>Advance effects<select id="tempo" data-c="opt">${TEMPO.map(([v, t]) => `<option value="${v}"${S.tempo === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label>Appearance<select id="theme" data-c="opt">${THEMES.map(([v, t]) => `<option value="${v}"${S.theme === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${SOUND.controls()}<label>Hand order<select id="hsort" data-c="opt">${PLUS.HSORT.map(([v, t]) => `<option value="${v}"${(S.hsort || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    ${netWatch() ? '' : !handOk() ? `<div class="row">${B('die', 'Roll a d20')}</div>` : `<details${U.mo ? ' open' : ''}><summary>Intervene by hand</summary><div class="row">${B('draw1', 'Draw a card')}${libFree(ME()) ? B('scry', 'Look at top cards') : ''}${B('mymill', 'Mill 1')}${libFree(ME()) ? B('shuf', 'Shuffle') : ''}${B('die', 'Roll a d20')}${B('untapall', 'Untap all')}</div><label>Create token<input id="tokn" list="tokl" placeholder="e.g. Zombie 2/2"></label><datalist id="tokl">${T.map(x => `<option value="${esc(x[0])}">`).join('')}</datalist><div class="row"><input type="number" id="tokq" value="1" min="1" max="40" aria-label="Number">${B('tok', 'Create')}</div></details>`}<p class="ver">/*VERSION*/</p>`;
  }
  const w = U.sel != null && !U.mode && where(U.sel);
  if (!w || G.over || G.prompts[0]?.t === 'mull') return '';
  const i = w.c,
    c = card(i),
    p = ME(),
    own = w.p.i === HU,
    id = `data-id="${i.id}"`,
    top = G.stack.at(-1),
    m = [],
    x = [];
  let note = '';
  const cyc = () => {
    if (w.z === 'hand')
      for (const f of c.fx.filter(f => f.tr[0] === 'y' && f.tr.length > 1 && (!f.cnd || cond(f.cnd, p, i))))
        m.push(
          B(
            'cycle',
            esc(trT(f) + fxT(f)),
            `${id} data-tr="${esc(f.tr)}"${planPay(p, abilityCost(p, i, f, parseCost(f.tr.slice(1).split('|')[0]))) && exOk(p, extras(f.tr.split('|')[1]), i.id) ? '' : ' disabled'}`
          )
        );
  };
  const castB = () => {
    if (G.prompts[0]?.t === 'block' && !G.stack.length) return;
    if (c.land) {
      if (!myMain()) x.push(B('put', 'Put onto the battlefield', id));
      else {
        const sh = c.fx.find(f => f.op === 't' && f.a[0][0] === '$');
        if (p.land >= landMax(p)) m.push(B('land', 'Land limit reached this turn', id + ' disabled', 1));
        else if (noLandFrom(p, i)) m.push(B('land', 'Can’t be played from there', id + ' disabled', 1));
        else if (sh)
          m.push(
            B('land', `Untapped (${sh.a[0].slice(1) || 2} life)`, id + ' data-pay="1"', 1),
            B('land', 'Tapped', id)
          );
        else m.push(B('land', 'Play land', id, 1));
      }
      return cyc();
    }
    const q = payFor(i),
      cx = c.c.x,
      md = c.fx.some(f => f.m === 1 && f.op !== 'C'), // a modal spell with other modes than "counter": castable without a target spell
      ct = K(c, 'C', 'S').length,
      ctr = ct && !md && counterTargets(c)[0],
      al = c.fx.find(f => f.op === 'al');
    if (ct && !md && !ctr) note = 'There is nothing to counter right now.';
    else {
      m.push(
        B(
          'cast',
          (ctr ? (counterTargets(c).length > 1 ? 'Choose what to counter' : `Counter ${esc(SHORT(ctr.c))}`) : 'Cast') +
            (q.free ? ' (free)' : ` for ${q.n}${q.ab ? '+' : ''} mana`),
          id + (q.ok ? '' : ' disabled'),
          1
        )
      );
      if (!q.ok) note = payText(q);
    }
    {
      const kk = kickOf(c),
        squad = squadOf(c);
      if (kk && !ct)
        for (
          let n = 1;
          n <=
          (squad
            ? kickCost(kk).ex
              ? 20
              : Math.max(1, avail(p))
            : twoKicks(kk)
              ? 3
              : 'msr'.includes(kk.a[1] || '-')
                ? 5
                : 1);
          n++
        ) {
          const z = payFor(i, null, 0, { kick: n });
          if (n > 1 && !z.ok && !twoKicks(kk)) break;
          m.push(
            B(
              'cast',
              `${
                twoKicks(kk)
                  ? 'With kicker ' +
                    [kk.a[0], kk.a[2]]
                      .filter((x, k) => n & (k + 1))
                      .map(x => costT(x, '').replace(/ mana$/, ''))
                      .join(' and ')
                  : squad
                    ? 'Squad ×' + n
                    : kk.a[1] === 's'
                      ? `Strive, ${n + 1} targets`
                      : kk.a[1] === 'm'
                        ? 'kicked ' + n + '×'
                        : kk.a[1] === 'r'
                          ? 'Replicate ×' + n
                          : kk.a[1] === 'w'
                            ? 'With awaken'
                            : c.n === 'Tooth and Nail' || kk.a[1] === 'e'
                              ? 'With entwine'
                              : kk.a[1] === 'g'
                                ? 'With gift'
                                : kk.a[1] === 'f'
                                  ? 'Both halves (fuse)'
                                  : kk.a[1] === 'a'
                                    ? 'With the additional cost'
                                    : kk.a[1] === 'o'
                                      ? 'With offspring'
                                      : kk.a[1] === 'b'
                                        ? 'With buyback'
                                        : 'With kicker'
              }, ${z.n} mana${kickCost(kk).ex ? ', ' + costT('', '|' + kk.a[0].split('|')[1]).replace(/^free/, '') : ''}`,
              `${id} data-kick="${n}"${z.ok ? '' : ' disabled'}`
            )
          );
        }
      const L = addL(c);
      if (L && L.length > 1) {
        m.length = 0;
        L.forEach((x, n) => {
          const z = payFor(i, null, 0, { ac: n });
          m.push(
            B(
              'cast',
              x.m
                ? `${z.n} mana, without the additional cost`
                : `${z.n} mana and ${costT(
                    '',
                    c.fx
                      .find(f => f.op === 'ac')
                      .a[0].split('/|')
                      [n].replace(/^\|/, '')
                  )}`,
              `${id} data-ac="${n}"${z.ok ? '' : ' disabled'}`,
              1
            )
          );
        });
      }
      if (!ct || ctr)
        altOf(c, p, i).forEach((f, n) => {
          // an additional cost stays: one button for each way to pay it
          const adds = L && !f.a[0].split('|')[1] && f.a[1] !== 'fd' && L.every(x => !x.vary),
            part = k =>
              c.fx
                .find(f => f.op === 'ac')
                .a[0].split('/|')
                [k]?.replace(/^\|/, '') || '',
            ways = adds ? L.map((x, k) => k) : [null];
          for (const k of ways) {
            const z = payFor(i, null, 0, { aw: n, ac: k ?? undefined });
            m.push(
              B(
                'cast',
                (KNOWNALT.test(f.a[1] || '')
                  ? {
                      surge: 'Surge: ',
                      prowl: 'Prowl: ',
                      free: 'Freerunning: ',
                      web: 'Web-slinging: ',
                      snk: 'Sneak: ',
                      paid: 'Instead: '
                    }[f.a[1]]
                  : f.a[1] === 'bw'
                    ? 'Bestow (as an Aura): '
                    : f.a[1] === 'fd'
                      ? 'Face down (2/2): '
                      : f.a[1] === 'dash'
                        ? 'Dash (haste, back to hand at end of turn): '
                        : f.a[1] === 'ev'
                          ? 'Evoke: '
                          : f.a[1] === 'warp'
                            ? 'Warp (until end of turn): '
                            : f.a[1] === 'off'
                              ? 'Offering: '
                              : f.a[1] === 'emg'
                                ? 'Emerge: '
                                : f.a[1] === 'fcs'
                                  ? `${esc(f.from)}: `
                                  : f.a[1]
                                    ? `As ${f.a[1]}: `
                                    : 'Instead: ') +
                  costT(...f.a[0].split('|')) +
                  (k == null ? '' : ' + ' + costT(L[k].m, L[k].m ? '' : part(k))),
                `${id} data-aw="${n}"${k == null ? '' : ` data-ac="${k}"`}${z.ok ? '' : ' disabled'}`
              )
            );
            // the kicker comes on top of any other cost
            for (let t = 1; altKick(c, t) && t <= 5; t++) {
              const y = payFor(i, null, 0, { aw: n, ac: k ?? undefined, kick: t });
              if (!y.ok) {
                if (twoKicks(kickOf(c))) continue;
                break;
              }
              m.push(
                B(
                  'cast',
                  `${f.from ? esc(f.from) + ': ' : ''}${costT(...f.a[0].split('|'))}, with kicker ${
                    twoKicks(kickOf(c))
                      ? [kickOf(c).a[0], kickOf(c).a[2]]
                          .filter((_, j) => t & (j + 1))
                          .map(y => costT(y, '').replace(/ mana$/, ''))
                          .join(' and ')
                      : costT(kickOf(c).a[0], '').replace(/ mana$/, '') + (t > 1 ? ` ${t}×` : '')
                  }, ${y.n} mana`,
                  `${id} data-aw="${n}" data-kick="${t}"${k == null ? '' : ` data-ac="${k}"`}`
                )
              );
            }
          }
        });
    }
    if (cx || q.lx)
      m.unshift(
        `<label class="row">X${q.lx ? ' (life)' : ''} <input type="number" id="xv" data-c="xv" value="${q.x}" min="0"></label>`
      );
    if (al) m.push(B('altl', `For ${al.a[0]} life`, `${id} data-n="${al.a[0]}"`));
    if (w.z === 'hand' && c.cr && costHit(c, SEA) && p.bf.some(s => card(s).fx.some(f => f.op === 'E' && f.tr === 'N')))
      m.push(B('emerge', 'With emerge', id));
    for (const a of new Set(c.fx.filter(f => f.tr[0] === 'o').map(f => f.tr.slice(1)))) {
      const z = payFor(i, a);
      m.push(B('cast', `Overload, ${z.n} mana`, `${id} data-alt="${esc(a)}"${z.ok ? '' : ' disabled'}`));
    }
    if (handOk())
      x.push(
        B('free', 'Cast without mana', id),
        `<span class="row">Cost ${B('adj', '−1', 'data-n="-1" aria-label="1 less"')}${B('adj', '+1', 'data-n="1" aria-label="1 more"')}</span>`
      );
    cyc();
  };
  const mkS = () => {
    if (!handOk()) return;
    const h = ctrs(i)
        .map(x => x[0])
        .filter(k => k !== 'lo' && !/[A-Z][a-z]/.test(k)),
      k0 = U.mk || h[0] || (c.loy != null ? 'loy' : 'p1');
    x.push(
      `<span class="row mk"><label>Counter <select id="mk" data-c="mk">${[...new Set([...(c.loy != null ? ['loy'] : []), ...MKL, ...h])].map(k => `<option value="${esc(k)}"${k === k0 ? ' selected' : ''}>${esc(k === 'qc' ? qnm(c) : CL[k] && k !== 'stun' ? CL[k] : ctN(k))}</option>`).join('')}</select></label>${B('ctr', '+1', id + ' data-n="1" aria-label="Add counter"')}${B('ctr', '−1', id + ' data-n="-1" aria-label="Remove counter"')}</span>`
    );
  };
  // power and toughness by hand, for whatever the rules engine does not do by itself
  const ptS = () => {
    if (!c.cr || !handOk()) return;
    const f = (k, v, t) =>
      `<input type="number" id="${k}" value="${Math.max(0, v)}" min="0" max="999" inputmode="numeric" aria-label="${t}">`;
    x.push(
      `<span class="row mk pts">Stats ${f('ptp', pow(i), 'Power')}/${f('ptq', tou(i), 'Toughness')}${B('pt', 'Set', id + ' title="Set power and toughness"')}${i.setPT ? B('pt', 'Reset', id + ' data-off="1" title="Back to the card’s own power and toughness"') : ''}</span>`
    );
  };
  const mv = L => {
    for (const [z, t] of L) x.push(B('mv', t, `${id} data-z="${z}"`));
  };
  if (U.dlg?.sv)
    return `<div class="row">${U.dlg.sv === 'o' ? '' : U.dlg.sv === 'v' ? B('mv', 'To graveyard', id + ' data-z="gy"', 1) : B('mv', 'To bottom of library', id + ' data-z="lib"', 1)}${B('mv', 'To top', id + ' data-z="top"')}</div>`;
  // the buttons for the activated abilities in AB
  const abB = AB => {
    if (AB.some(asksX))
      m.push(
        `<label class="row">X <input type="number" id="xv" data-c="xv" value="${U.x ?? Math.max(0, ...AB.filter(asksX).map(f => abil(p, i, f)?.x || 0))}" min="0"></label>`
      );
    for (const f of AB.filter((f, k) => AB.findIndex(g => g.tr === f.tr) === k))
      m.push(
        B(
          'abil',
          esc(
            trT(f) +
              AB.filter(g => g.tr === f.tr)
                .map(g => cdT(g) + fxT(g))
                .join(', ')
          ),
          `${id} data-tr="${esc(f.tr)}"${abil(p, i, f, { x: U.x ?? undefined }) ? '' : ' disabled'}`,
          1
        )
      );
  };
  const XP = w.z !== 'bf' && w.z !== 'hand' && xpL(p).some(x => x.id === i.id);
  // "Any player may activate this ability"
  if (!own && w.z === 'bf') abB(abilsFor(p, i));
  if (XP && !U.dlg) {
    if (i.preparedBy == null && stat(p, 'wsp').some(({ s }) => s.wst !== G.turns) && w.z === 'ex' && !c.land)
      m.push(B('wsp', 'Free (Warped Space)', id, 1));
    castB();
    if (c.back?.land)
      m.push(B('landb', 'As land ' + esc(c.back.n), id + (myMain() && p.land < landMax(p) ? '' : ' disabled')));
    mv(
      w.p.i === HU && i.preparedBy == null
        ? [
            ['gy', 'To graveyard'],
            ['hand', 'To hand']
          ]
        : []
    );
  } else if (own && w.z === 'bf') {
    const AB = abils(i);
    abB(AB);
    const SQ = sources(p),
      sq = SQ.find(s => s.i === i);
    if (sq?.fee && !i.tap) {
      m.push(
        B(
          'tap',
          `Pay ${sq.fc ? `{${[...sq.fc].join('/')}}` : sq.fee + ' mana'}, tap: ${sq.n}× ${pips(sq.c.length > 4 ? 'C' : sq.c)}`,
          id + (feePlan(p, sq, SQ) ? '' : ' disabled'),
          1
        )
      );
      if (sq.pl) m.push(B('tap', `Just tap: ${sq.pn}× ${pips(sq.pl)}`, id + ' data-pl="1"'));
    }
    const mn = c.mana || !!sq;
    if (!sq?.fee || i.tap)
      (mn || !AB.length ? m : x).push(
        B('tap', i.tap ? 'Untap' : mn && sq ? 'Tap for mana' : 'Tap', id, mn && !AB.length)
      );
    mv([
      ['sac', 'Sacrifice'],
      ['gy', 'Destroyed'],
      ['ex', 'Exile'],
      ['hand', 'To hand'],
      ['top', 'To top of library']
    ]);
    mkS();
    ptS();
    x.push(B('tmp', '+1/+1 until end of turn', id), B('cpy', 'Copy as token', id));
    if (c.mode !== 'Pre' && (c.back || c.front)) x.push(B('flip', 'Transform', id));
    if (handOk() && c.mana?.n && !/^\d+$/.test(c.mana.n)) x.push(B('pl', 'Mana by hand', `data-p="${HU}"`));
  } else if (own && (w.z === 'hand' || w.z === 'cmd')) {
    castB();
    if (c.back && (c.mode === 'Mod' || c.mode === 'Adv' || c.mode === 'Spl' || c.back.land)) {
      if (c.back.land)
        m.push(B('landb', 'As land ' + esc(c.back.n), id + (myMain() && p.land < landMax(p) ? '' : ' disabled')));
      else {
        const q = payFor(i, null, 1);
        m.push(B('castb', `${esc(c.back.n)} for ${q.n} mana`, id + (q.ok ? '' : ' disabled')));
      }
    }
    if (w.z === 'hand')
      mv([
        ['gy', 'Discard'],
        ['ex', 'Exile'],
        ['top', 'To top of library'],
        ['lib', 'To bottom of library']
      ]);
    else x.push(B('mvf', 'To graveyard', id));
    x.push(B('put', 'Straight onto the battlefield', id));
  } else if (
    (own && w.z === 'ex' && (i.im === G.turns || i.imE >= G.turns || i.adv)) ||
    (own && w.z === 'lib' && w.i === 0 && topOk(p, i) && !U.dlg)
  ) {
    castB();
    mv([
      ['gy', 'To graveyard'],
      ['hand', 'To hand']
    ]);
  } else if (own) {
    const g = w.z === 'gy' && gyInfo(p, i);
    if (w.z === 'gy') {
      if (gyLand(p, i) && myMain())
        m.push(B('land', 'Play from graveyard', id + (p.land < landMax(p) ? '' : ' disabled'), 1));
      if (i.gc && !c.land) castB();
      const AB = gyAb(i);
      for (const f of AB.filter((f, k) => AB.findIndex(g => g.tr === f.tr) === k))
        m.push(
          B(
            'abil',
            esc(
              trT(f) +
                AB.filter(g => g.tr === f.tr)
                  .map(fxT)
                  .join(', ')
            ),
            `${id} data-tr="${esc(f.tr)}"${abil(p, i, f, { x: U.x ?? undefined }) ? '' : ' disabled'}`,
            1
          )
        );
    }
    if (g)
      m.push(
        B(
          'gyc',
          ({
            Fl: 'Flashback',
            Ha: 'Harmonize',
            Un: 'Unearth',
            Es: 'Escape',
            Js: 'Jump-start',
            Rt: 'Retrace',
            Di: 'Disturb'
          }[g.k] || 'Cast from graveyard') + (g.cost ? ' (' + esc(costT(...g.cost.split('|'))) + ')' : ''),
          id + (gyCast(p, i) ? '' : ' disabled'),
          1
        )
      );
    m.push(B('put', 'Put onto the battlefield', id), B('mv', 'To hand', id + ' data-z="hand"'));
    const m0 = m.length;
    if (!(w.z === 'gy' && i.gc)) castB();
    x.unshift(...m.splice(m0));
    mv(
      [
        ['gy', 'To graveyard'],
        ['ex', 'Exile'],
        ['top', 'To top of library'],
        ['lib', 'To bottom of library']
      ].filter(a => a[0] !== w.z)
    );
  } else if (w.z === 'bf') {
    mv([
      ['gy', 'Destroy'],
      ['ex', 'Exile'],
      ['hand', 'To hand'],
      ['lib', 'Into library']
    ]);
    mkS();
    ptS();
    x.push(
      B('dmg', '1 damage', id + ' data-n="1"'),
      B('dmg', '3 damage', id + ' data-n="3"'),
      B('tap', i.tap ? 'Untap' : 'Tap', id),
      B('steal', 'Take control', id)
    );
    note = `Belongs to ${w.p.name}.`;
  } else if (w.z !== 'cmd') {
    if (w.z === 'gy' || w.z === 'ex')
      x.push(B('reap', 'Onto the battlefield under your control', id), B('mv', 'Exile', id + ' data-z="ex"'));
    if (w.z === 'hand') x.push(B('mv', 'Make them discard', id + ' data-z="gy"'));
  }
  const sf =
    i.t == null && !i.cu
      ? `<a href="https://scryfall.com/search?q=${encodeURIComponent('!"' + c.n + '"')}" target="_blank" rel="noopener">Card on Scryfall</a>`
      : '';
  return `${note ? `<span class="dim">${esc(note)}</span>` : ''}<div class="row">${m.join('')}${U.mo ? '' : B('mo', 'More …')}</div>${U.mo ? `<div class="row xs">${x.join('')}${sf}</div>` : ''}`;
}
function place() {
  // place the actions right above the card
  const e = $('#pop');
  if (!e) return;
  const a = U.more
    ? $('#menu')
    : U.pl != null
      ? U.pl !== HU
        ? pq(`.foe[data-pl="${U.pl}"]`)
        : $('#life')
      : pq(`${U.dlg ? '.dlg' : '.game'} [data-a=sel][data-id="${U.sel}"]`);
  if (!a) {
    e.style.visibility = 'hidden';
    return;
  }
  const r = a.getBoundingClientRect(),
    w = e.offsetWidth,
    h = e.offsetHeight;
  let x = U.more ? r.right - w : r.left - 4,
    y = r.top - h - 8;
  if (y < 6) {
    y = r.bottom + 8;
    if (y + h > innerHeight - 6) y = Math.max(6, innerHeight - h - 6);
  }
  e.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px';
  e.style.top = y + 'px';
}
// the largest of the sizes a, a-s, a-2s, ... (down to b) at which e has no overflow. A binary search, because
// every try costs a layout of the page: with hundreds of cards on the table, trying each size took seconds.
const FIT = new Map();
function shrinkFit(e, v, a, b, s, unit = '') {
  const K = Math.max(0, Math.ceil((a - b) / s - 1e-9)),
    at = k => +(a - k * s).toFixed(4),
    set = k => e.style.setProperty(v, at(k) + unit),
    fits = k => (set(k), e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1);
  // the same area with the same number of cards at the same window size mostly keeps its size: try that first
  const key =
      v + '|' + e.className + '|' + e.querySelectorAll('.c').length + '|' + innerWidth + 'x' + innerHeight + '|' + a,
    k0 = FIT.get(key);
  if (k0 != null && k0 <= K && (k0 === K || fits(k0)) && (k0 === 0 || !fits(k0 - 1))) {
    set(k0);
    return at(k0);
  }
  if (fits(0)) return (FIT.set(key, 0), at(0));
  let lo = 0,
    hi = K; // fits(lo) is false; hi is the answer when nothing fits
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (fits(m)) hi = m;
    else lo = m;
  }
  set(hi);
  if (FIT.size > 200) FIT.clear();
  FIT.set(key, hi);
  return at(hi);
}
function fitAll() {
  // shrink cards until everything fits
  if (PHONE.on()) return; // ui-phone.js sizes its own table
  const fitE = (e, v, a, b, s) => shrinkFit(e, v, a, b, s, v === '--w0' ? 'px' : '');
  const sm = innerWidth < 900 || innerHeight < 760;
  for (const e of document.querySelectorAll('.foe .fc')) {
    if (innerWidth < 900)
      e.style.setProperty('--w0', '42px'); // one row to swipe through
    else if (e.offsetParent) fitE(e, '--w0', sm ? 58 : 64, 36, 4);
  }
  const f = $('.fld');
  if (f) {
    const m = innerWidth < 900 ? 0.82 : innerHeight < 800 ? 0.92 : 1.05;
    const go = () => {
      f.style.setProperty('--s', m);
      fitE(f, '--z', 1, 0.82, 0.06);
      fitE(f, '--s', m, 0.5, 0.04);
      return parseFloat(f.style.getPropertyValue('--s'));
    };
    if (go() < m - 0.01) {
      f.classList.add('eng');
      go();
    }
  } // shrink the side areas first, then the creatures
  const h = $('.hand');
  if (h && innerWidth >= 900) fitE(h, '--s', 1, 0.62, 0.04);
}
function dlg() {
  const PK =
    U.mode?.k === 'pk' && U.mode.sp.z === 'dlg' ? U.mode : U.mode?.k === 'cost' && U.mode.z === 'gy' ? U.mode : null;
  if (PK) {
    const M = PK,
      cs = M.k === 'cost',
      p = ME(),
      sp = cs ? { L: M.L, max: M.n, min: M.n } : M.sp,
      A = (sp.all?.length ? sp.all : sp.L).filter(
        i => !M.flt2 || card(i).n.toLowerCase().includes(M.flt2.toLowerCase())
      ),
      n = M.ids.length,
      ok = cs && M.fits ? costFits(M) : n >= sp.min && n <= sp.max;
    return `<div class="dlg"><div class="in"><div class="row"><h2 style="flex:1">${esc(cs ? M.txt : M.n)}</h2>${B(cs ? 'costok' : 'pkok', n || sp.min ? `Confirm (${n}${sp.max < 90 ? '/' + sp.max : ''})` : 'Continue without a choice', ok ? '' : 'disabled', 1)}${cs || sp.first ? B('cancel', 'Cancel') : ''}</div><p>${esc(cs ? (M.of === 'evidence' ? `Exile cards with total mana value ${M.sum} or more (now ${manaSum(M.ids.map(id => where(id).c))}).` : M.of === 'forage' ? 'Exile three cards from your graveyard or sacrifice a Food.' : M.of === 'either' ? 'Choose a permanent to sacrifice or a card to discard.' : M.of === 'proc' ? `Choose ${M.n > 1 ? M.n + ' exiled cards' : 'an exiled card'} your opponents own. ${M.n > 1 ? 'They go' : 'It goes'} to the graveyard.` : `Choose ${M.n}.`) : cap(sp.first ? `choose ${sp.min > 1 ? sp.min + ' targets' : 'a target'}, then pay: ` + costT(...M.f.pay.split('|')) + '. Then: ' + fxT(M.f) : fxT(M.f)))}</p>${sp.flt ? `<input id="flt" data-c="flt" placeholder="Filter by name" aria-label="Filter" value="${esc(M.flt2 || '')}">` : ''}<div class="g">${A.map(i => cardEl(i, { ok: sp.L.includes(i), pk: M.ids.includes(i.id) })).join('') || '<p class="dim">No cards.</p>'}</div></div></div>`;
  }
  const d = U.dlg;
  if (!d) return '';
  if (d.z === 'log') {
    const q = (d.f || '').trim().toLowerCase(),
      BL = blocks(q ? G.log.filter(l => l.k === 'turn' || l.s.toLowerCase().includes(q)) : G.log)
        .reverse()
        .filter(b => !q || b.S.length),
      w = d.w ?? -9;
    return `<div class="dlg"><div class="in"><div class="row"><h2 style="flex:1">Log</h2>${B('dclose', 'Close', '', 1)}</div><div class="row flt" role="group" aria-label="Only turns of">${[[-9, 'All turns'], ...G.players.map(p => [p.i, p.i !== HU ? p.name : 'You'])].map(([v, t]) => `<button class="b s${v === w ? ' p' : ''}" data-a="lw" data-p="${v}" aria-pressed="${v === w}">${esc(t)}</button>`).join('')}</div><input id="flt" data-c="flt" placeholder="Search the log, e.g. a card name" aria-label="Search the log" value="${esc(d.f || '')}" autocomplete="off"><div class="logs">${
      BL.filter(b => w === -9 || b.p === w)
        .map((b, k) => blk(lnew(b), q || k < 4))
        .join('') || '<p class="dim">No turn yet.</p>'
    }</div></div></div>`;
  }
  if (d.z === 'pick') {
    const L = cand(U.mode.f, U.mode.t);
    return `<div class="dlg"><div class="in"><div class="row"><h2 style="flex:1">${esc(U.mode.n)}: choose a card</h2>${B('cancel', 'Continue without target')}</div><p>${esc(cap(fxT(U.mode.f)))}</p><div class="g">${L.map(i => cardEl(i, { ok: 1 })).join('')}</div></div></div>`;
  }
  const p = G.players[d.p];
  let L = [...(p[d.z] || [])];
  if (d.top) L = L.slice(0, d.top);
  else if (d.z === 'lib') {
    L.sort((a, b) => card(a).n.localeCompare(card(b).n));
    if (d.fx?.op === 'R') L = L.filter(i => card(i).land && fit(i, d.fx.a[2] || 'Basic', ME()));
    if (d.fx?.op === 'U' && d.fx.a[2]) {
      const F = dynF(d.fx.a[2], ME(), d.it);
      L = L.filter(i => fit(i, F, ME()));
    }
    if (d.f)
      L = L.filter(i => (card(i).n + ' ' + card(i).t + ' ' + typ(card(i).t)).toLowerCase().includes(d.f.toLowerCase()));
  }
  const N = { lib: 'Library', gy: 'Graveyard', ex: 'Exile', hand: 'Hand', ph: 'Phased out' }[d.z];
  return `<div class="dlg"><div class="in"><div class="row"><h2 style="flex:1">${d.fx ? `${esc(d.n)}: search for ${d.fx.op === 'R' ? flT(d.fx.a[2]) || 'basic land' : flT(d.fx.a[2]) || 'card'}${d.q > 1 ? ` (${d.q} left)` : ''}` : (d.p != null && d.p !== HU ? esc(p.name) + ': ' : '') + (d.sv ? (d.sv === 'o' ? 'Put them back in any order: the card you move to the top last ends up on top' : d.sv === 'v' ? 'What goes to the graveyard?' : 'What goes to the bottom of the library?') : d.top ? `Top ${d.top}` : `${N} (${L.length})`)}</h2>${d.top && !d.sv && libFree(ME()) ? B('scry', 'One more') : ''}${B('dclose', d.sv === 'o' ? 'Keep this order' : d.sv ? 'Keep the rest' : d.fx ? 'Done' : d.z === 'lib' && !d.top ? 'Shuffle and close' : 'Close', '', !d.fx)}</div>${d.z === 'lib' && !d.top ? `<input id="flt" data-c="flt" placeholder="Filter by name or type" aria-label="Filter" value="${esc(d.f || '')}">` : ''}<div class="g">${L.map(i => cardEl(i, {})).join('') || '<p class="dim">Empty.</p>'}</div></div></div>`;
}
function render() {
  if (U.view === 'game' && G && !NET.srv) Object.assign(G, decisionFields());
  netBar();
  if (U.view === 'setup') return setup();
  if (U.view === 'home') return MENU.home();
  if (U.view === 'settings') return MENU.settings();
  // Avoid reading the failed effect again while rendering the recovery screen.
  if (G.fault) {
    app.innerHTML = `<main style="padding:24px" role="alert"><h2>Game paused</h2>
      <p>The last step failed. State restored. Reference ${esc(G.fault)}</p>
      ${!G.net && undo.length ? '<button class="b p" data-a="undo">Undo last action</button>' : ''}
      <button class="b" data-a="setup">${G.net ? 'Leave the table' : 'Change decks'}</button></main>`;
    return;
  }
  const keep = ['.hand', '.dlg', '.fld', '.det'].map(s => [s, $(s)?.scrollLeft || 0, $(s)?.scrollTop || 0]),
    F = foesAll(),
    ae = document.activeElement,
    a = ae?.id,
    ad = ae?.dataset?.a && `[data-a="${ae.dataset.a}"]${ae.dataset.id ? `[data-id="${ae.dataset.id}"]` : ''}`;
  const w0 = U.sel != null && where(U.sel);
  if (U.sel != null && !w0) U.sel = null;
  U.plan = w0 && w0.p.i === HU && w0.z !== 'bf' && !card(w0.c).land && !U.mode ? payFor(w0.c).pay?.pl?.tap : null;
  want([...new Set(G.players.flatMap(p => p.bf.filter(i => i.t != null).map(ik)))]);
  $('#pv').style.display = 'none';
  U.hc = null;
  AR = rel();
  U.ref = new Set(AR.A.flatMap(r => [r.a.id, r.b.id]).filter(x => x != null));
  const s = step(),
    hx = harmOf(),
    p = pop(),
    k = (x, m) =>
      `<button class="b ${m ? 'mb ' + (x[3] === 'r' ? 'r' : x[3] === 'n' ? '' : 'p') : ''}" data-a="${x[0]}" ${x[2] || ''}>${x[1]}</button>`,
    act0 = actor(),
    nt = U.note;
  U.note = null;
  const top = G.stack.at(-1);
  {
    const o = x => (x != null && x !== HU && G.players[x] ? x : null);
    U.ft = U.ftm ?? o(top?.p) ?? o(G.cb?.p) ?? o(G.active) ?? o(U.ft) ?? F[0]?.i;
  }
  if (G.players[U.ft]?.dead || U.ft == null || U.ft === HU) U.ft = foes(ME())[0]?.i ?? F[0]?.i;
  const RP = ruleT();
  const ZL = new Set(
    RP
      ? F.filter(q => RP.p.has(q.i) || q.bf.some(i => RP.c.has(i.id))).map(q => q.i)
      : U.mode?.k === 'tgt' || PBF()
        ? F.filter(q => q.bf.some(i => (U.mode?.k === 'tgt' ? okT(i) : PBF().sp.L.includes(i)))).map(q => q.i)
        : []
  );
  if (ZL.size && U.mode && !U.mode.ftd) {
    U.mode.ftd = 1;
    if (!ZL.has(U.ft)) U.ft = [...ZL][0];
  }
  app.innerHTML = `<div class="game${s.big ? ' must' : ''}${hx ? ' hrm' : ''}"><header><h1>Round ${G.round || 1}</h1>${phases()}<div class="row">${imgState === 'off' ? '<span class="bad s">No card images</span>' : ''}<button class="b" data-a="showlog" title="Log (L)">Log</button>${B('undo', 'Undo', (undo.length ? '' : 'disabled ') + 'title="Undo the last step (U or Ctrl+Z)"')}<button class="b hhelp" data-a="pHelp" title="Shortcuts and help (?)" aria-label="Shortcuts and help">?</button><button class="b" id="menu" data-a="more" title="Menu (M)">Menu</button></div></header>${whoBar()}
  <nav class="tabs" aria-label="Opponents">${F.map(q => `<button class="${U.ft === q.i ? 'on' : ''}${ZL.has(q.i) ? ' ziel' : ''}${G.active === q.i ? ' ton' : ''}${act0?.p === q.i ? ' prio' : ''}${G.stack.at(-1)?.p === q.i ? ' cast' : ''}" data-a="ft" data-p="${q.i}" data-pl="${q.i}" style="--sc:${TABLE.colOf(q)[1]}">${TABLE.sym(q)}<b>${q.dead ? '†' : q.life}</b> ${esc(q.name)}</button>`).join('')}</nav>
  <div class="foes">${F.map(q => foe(TABLE.shown() === q.i ? ME() : q)).join('')}</div>
  <div class="mid"><div class="fld">${mine(G.players[TABLE.shown()])}</div><aside class="det${hits1(top || {}) ? ' bd' : ''}" aria-live="polite">${nt ? `<p class="bad">${esc(nt)}</p>` : ''}${hx ? harmBox(hx) : ''}${s.h}<div id="hov"></div></aside><div class="piles">${pile('lib', 'Library')}${pile('gy', 'Graveyard')}${pile('ex', 'Exile')}</div></div>
  <footer class="band">${stats()}<div class="cz">${[...(stat(ME(), 'tp').length && ME().lib[0] && topOk(ME(), ME().lib[0]) ? [ME().lib[0]] : [])].map(i => cardEl(i, { ok: myMain() && !U.mode && !ME().tr.length && !G.prompts.length && (card(i).land ? ME().land < landMax(ME()) : !!canCast(ME(), i)) }) + '<span>on top of the library</span>').join('')}${stat(ME(), 'ltop').length && ME().lib[0] && !(stat(ME(), 'tp').length && topOk(ME(), ME().lib[0])) ? cardEl(ME().lib[0], { ok: false }) + '<span>top of your library</span>' : ''}${
    ME()
      .cmd.map(
        i =>
          cardEl(i, { ok: myMain() && !U.mode && !ME().tr.length && !G.prompts.length && !!canCast(ME(), i) }) +
          (ME().tax[i.id] ? `<span>+${ME().tax[i.id]} mana</span>` : '')
      )
      .join('') || '<span class="dim">Commander on the battlefield</span>'
  }</div><div class="hand" id="hand">${hand()}</div>${TABLE.modes()}<div class="act"><div class="alt">${s.alt.map(x => k(x)).join('')}</div>${k(s.main, 1)}</div></footer></div>${dlg()}<div id="arr" aria-hidden="true"></div>${p ? `<div id="pop" class="pop${U.mo ? ' wide' : ''}" role="dialog" aria-label="Actions">${p}</div>` : ''}`;
  for (const [q, l, t] of keep) {
    const e = $(q);
    if (e) {
      e.scrollLeft = l;
      e.scrollTop = t;
    }
  }
  fitAll();
  const e = $('#ev');
  if (e) e.scrollTop = 0; // newest first
  place();
  arrows();
  if (a === 'flt' || a === 'nmq') {
    const x = $('#' + a);
    x?.focus();
    x?.setSelectionRange(99, 99);
  } else if (a === 'xv') {
    const x = $('#xv'),
      v = x?.value;
    x?.focus({ preventScroll: true });
    if (x) x.value = '';
    if (x) x.value = v; // writing it again puts the cursor behind the number
  } else if (ad) pq(ad)?.focus({ preventScroll: true });
}
const foesAll = () => {
  const n = G.players.length;
  return G.players.filter(p => p.i !== HU).sort((a, b) => ((a.i - HU + n) % n) - ((b.i - HU + n) % n));
};
