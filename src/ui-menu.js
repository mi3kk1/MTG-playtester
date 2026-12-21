// ---------- Main menu, settings page and tutorial ----------
// Inserted by the build at /*MENU*/ in ui.js, after /*PLUS*/. The page opens on a main menu (U.view 'home') that
// separates the modes: play solo, play online, decks, simulate, tutorial, settings. 'setup' is the solo and online
// page of ui.js, 'settings' the page below. An invite link (?table=) or a running online session skips the menu.
// The tutorial is a guided practice game that only starts from the menu; it reads the game state and never changes
// the rules: the player makes every move through the normal table.
const MENU = (() => {
  const icon = k =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" class="mi">${
      {
        go: '<path d="M8 5v14l11-7z"/>',
        solo: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
        net: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" fill="none" stroke="currentColor" stroke-width="2"/>',
        deck: '<rect x="4" y="6" width="11" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 3h9a2 2 0 0 1 2 2v13" fill="none" stroke="currentColor" stroke-width="2"/>',
        sim: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
        tut: '<path d="M12 4 2 9l10 5 10-5zM6 11v5c3 3 9 3 12 0v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
        acct: '<circle cx="12" cy="9" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6.5 19c1.2-3 3.2-4.3 5.5-4.3s4.3 1.3 5.5 4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
        set: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
      }[k]
    }</svg>`;
  const tile = (a, t, x, ic, p = '', at = '') =>
    `<button class="mt${p ? ' p' : ''}" data-a="${a}" ${at}>${icon(ic)}<b>${t}</b><span>${x}</span></button>`;
  const back = () => `<button class="b mback" data-a="mHome" aria-label="Back to the main menu">← Main menu</button>`;
  const CREDIT =
    'Card data derived from the Forge project, card images from Scryfall, or from Archidekt, EDHREC or Gatherer as a fallback, © Wizards of the Coast. The sample decks were put together by Claude. Unofficial fan project, not affiliated with Wizards of the Coast.';

  // the deck you play with and your record with it, so the menu shows where you left off
  function soloText() {
    const k = S.seats[0],
      n = S.seats.slice(1).filter(Boolean).length,
      r = k && LS.get('rec', {})[k];
    if (!k) return 'Your deck against one to three computer opponents.';
    return `${esc(dname(k))} against ${n || 'no'} opponent${n === 1 ? '' : 's'}${r && r.w + r.l ? `. Record: ${r.w} won, ${r.l} lost` : ''}.`;
  }
  // who is logged in (only on the own server with accounts): name, account page, admin center for the admin, log out
  const acctBar = () =>
    ON.acct
      ? `<div class="macct" role="group" aria-label="Your account"><span>Logged in as <b>${esc(ON.acct.name)}</b></span><a class="b" href="/account">Account</a>${
          ON.acct.admin ? '<a class="b" href="/admin">Admin center</a>' : ''
        }<button class="b" data-a="onlogout">Log out</button></div>`
      : '';
  function home() {
    const g = LS.get('game3'),
      t = g?.G?.turns,
      net = ON.avail;
    app.innerHTML = `<div class="setup menu"><header class="mh">${acctBar()}<h1>Commander Playtester</h1><p>Play Commander against computer opponents or with friends, and build and test your decks.</p></header>
    <nav class="mgrid" aria-label="Main menu">
      ${g ? tile('resume', 'Continue', `Back to your last game${t ? `, round ${g.G.round || t}` : ''}. It was saved automatically.`, 'go', 'p') : ''}
      ${tile('mSolo', 'Play solo', soloText(), 'solo', g ? '' : 'p')}
      ${tile('ontab', 'Play online', net ? 'Open a table, share the link, and play with up to three friends. Empty seats can be computer opponents.' : 'Play with friends over a server. Shows how to start one or connect to one.', 'net', '', 'data-k="online"')}
      ${tile('mDecks', 'Decks', 'Import decks from files or Archidekt and Moxfield links, build new ones, edit and export them.', 'deck')}
      ${tile('mSim', 'Simulate', 'The computer plays many games with your deck and shows win rate and most-cast cards.', 'sim')}
      ${tile('mTut', S.tutSeen ? 'Tutorial' : 'Tutorial <em class="mnew">New here? Start here</em>', 'A guided practice game: play a land, cast a creature, attack. About three minutes.', 'tut')}
      ${ON.acct ? tile('mAcct', 'Account', 'Your name, password and where you are logged in. Your decks are saved in your account.', 'acct') : ''}
      ${tile('mSet', 'Settings', 'Look and playmat, how the table plays, names, backups and shortcuts.', 'set')}
    </nav>
    <p class="dim s mhint">Press <kbd>?</kbd> at the table for all shortcuts.</p>
    <footer class="foot">${CREDIT}<br><b class="ver">/*VERSION*/</b></footer></div>`;
    $('.mt')?.focus({ preventScroll: true });
  }

  function settings() {
    const sel = (id, l, o, h = '') =>
      `<label>${l}<select id="${id}" data-c="opt">${o.map(([v, t]) => `<option value="${v}"${(S[id] || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select>${h ? `<small class="dim">${h}</small>` : ''}</label>`;
    app.innerHTML = `<div class="setup menu mset"><div class="mtop">${back()}<h1>Settings</h1></div>
    <section class="msec"><h2>Look</h2><div class="opts">${sel('theme', 'Light or dark', THEMES, 'Used by the classic look.')}${TABLE.matControls ? TABLE.matControls() : ''}</div><p class="dim s">Your own playmat picture stays in this browser and is not sent to anyone.</p></section>
    <section class="msec"><h2>At the table</h2><div class="opts">${sel('tempo', 'Advance effects', TEMPO, 'How the game moves on after spells and abilities.')}${sel(
      'stop',
      'Stop for opponents’ spells',
      [
        ['smart', 'When it affects me'],
        ['all', 'On every spell']
      ]
    )}${sel('hsort', 'Hand order', PLUS.HSORT)}<label>Sound effects<button class="b" data-a="snd" aria-pressed="${!!S.snd}">${S.snd ? 'On' : 'Off'}</button><small class="dim">Short tones for your turn, cards, damage and the end of a game.</small></label></div></section>
    ${ON.acct ? `<section class="msec"><h2>Account</h2>${acctBar()}<p class="dim s">Your decks are saved in your account and appear on every device you log in with.</p></section>` : ''}
    <section class="msec"><h2>Your data</h2><p class="dim s">${
      ON.acct
        ? 'Settings and learned cards are kept in this browser.'
        : 'Your decks, settings and learned cards are kept in this browser only.'
    } Save a backup file to move them to another browser or computer.</p><div class="row">${B('pBak', 'Back up everything')}${B('pRes', 'Restore a backup')}${B('mDecks', 'Open the deck library')}</div></section>
    <section class="msec"><h2>Help</h2><div class="row">${B('mTut', 'Start the tutorial')}${B('mKeys', 'Keyboard and mouse shortcuts')}${B('fbOpen', 'Report a bug or an idea')}</div></section>
    <footer class="foot">${CREDIT}<br><b class="ver">/*VERSION*/</b></footer></div>`;
  }

  // heading of the solo and online page
  const top = () =>
    `<div class="mtop">${back()}<h1>${ON.tab === 'online' ? 'Play online' : 'Play solo'}</h1></div><p class="dim">${ON.tab === 'online' ? 'Open a table or join one with a code.' : 'Choose your deck and up to three opponents. They play real decklists: they build their boards, attack, and hold back counterspells and removal until you play something important.'}</p>`;

  const goSetup = f => {
    ret = 0;
    clearTimeout(timer);
    U.view = 'setup';
    U.more = 0;
    U.lib = U.ed = U.sim = null;
    f?.();
    scrollTo(0, 0);
    render();
  };
  // the deck library and the simulation opened from the main menu go back there when closed
  let ret = 0;
  const lx = H.pLibx,
    sx = H.pSimx;
  H.pLibx = function () {
    lx.apply(this, arguments);
    if (ret && !U.ed) {
      ret = 0;
      H.mHome();
    }
  };
  H.pSimx = function () {
    sx.apply(this, arguments);
    if (ret) {
      ret = 0;
      H.mHome();
    }
  };
  const ep = H.edPlay;
  if (ep)
    H.edPlay = function () {
      ret = 0;
      return ep.apply(this, arguments);
    };
  H.mAcct = () => location.assign('/account');
  const on0 = H.ontab;
  // feedback: a bug or an idea, written on the spot. On the server (logged in) it goes to the admin center; without a
  // server the text is copied for a message. The end of the player's own game log can go along (only what they saw).
  function fbLog() {
    if (!G?.log?.length) return '';
    const L = G.log.slice(-40).map(e => `R${e.r ?? '?'} ${String(e.s || '').replace(/<[^>]*>/g, '')}`);
    const head = G.players
      ? `Round ${G.round || 1}, ${G.players.map(p => `${p.name}${p.ai ? ' (computer)' : ''}: ${p.life}`).join(', ')}`
      : '';
    return (head + '\n' + L.join('\n')).slice(-3900);
  }
  function fbDialog() {
    document.getElementById('fbd')?.remove();
    const d = document.createElement('dialog'),
      srv = !!ON.acct,
      inGame = U.view === 'game' && G?.log?.length;
    d.id = 'fbd';
    d.className = 'fbd';
    d.innerHTML = `<form method="dialog"><h2>Report a bug or an idea</h2>
      <p class="dim s">${srv ? 'Only the owner of this server reads it.' : 'This page has no server: the text is copied, then paste it into a message to whoever looks after the game.'}</p>
      <div class="row"><label><input type="radio" name="fbk" value="bug" checked> Bug</label><label><input type="radio" name="fbk" value="idea"> Idea or remark</label></div>
      <label>What happened, or what would you like?<textarea id="fbt" rows="6" maxlength="2000" required placeholder="e.g. My commander died and went to the command zone without asking."></textarea></label>
      ${inGame ? '<label class="row"><input type="checkbox" id="fbl" checked> Attach the last moves of this game (only what you saw)</label>' : ''}
      <p id="fbm" class="s" role="status"></p>
      <div class="row"><button class="b p" value="send" id="fbs">${srv ? 'Send' : 'Copy text'}</button><button class="b" value="cancel" formnovalidate>Cancel</button></div></form>`;
    document.body.append(d);
    const m = d.querySelector('#fbm'),
      t = d.querySelector('#fbt');
    d.querySelector('form').addEventListener('submit', async e => {
      if (e.submitter?.value !== 'send') return;
      e.preventDefault();
      const text = t.value.trim();
      if (text.length < 3) return void (m.textContent = 'Please write a few words.');
      const kind = d.querySelector('input[name=fbk]:checked')?.value || 'bug',
        ctx = d.querySelector('#fbl')?.checked ? fbLog() : '',
        version = '/*VERSION*/'.replace(/<[^>]*>/g, '').slice(0, 40);
      if (!srv) {
        const all = `[${kind === 'idea' ? 'Idea' : 'Bug'}] ${version}\n${text}${ctx ? '\n\n' + ctx : ''}`;
        try {
          await navigator.clipboard.writeText(all);
          m.textContent = 'Copied. Paste it into a message.';
        } catch {
          t.value = all;
          t.select();
          m.textContent = 'Copy the selected text (Ctrl+C).';
        }
        return;
      }
      const b = d.querySelector('#fbs');
      b.disabled = true;
      m.textContent = 'Sending …';
      const r = await dsPost('/api/feedback', { kind, text, ctx, version });
      b.disabled = false;
      if (r.ok) {
        m.textContent = 'Thank you! It was sent.';
        setTimeout(() => d.close(), 1200);
      } else m.textContent = r.error || 'That did not work. Try again later.';
    });
    d.addEventListener('close', () => d.remove());
    d.showModal();
    t.focus();
  }
  Object.assign(H, {
    fbOpen() {
      fbDialog();
    },
    ontab(d) {
      if (U.view !== 'setup') {
        U.view = 'setup';
        U.more = 0;
        scrollTo(0, 0);
      }
      on0(d);
    },
    mHome() {
      if (G?.net) return H.onquit();
      tutEnd();
      clearTimeout(timer);
      U.view = 'home';
      U.more = 0;
      U.lib = U.ed = U.sim = null;
      scrollTo(0, 0);
      render();
    },
    mSolo() {
      goSetup(() => {
        ON.tab = 'solo';
        LS.set('ontab', 'solo');
      });
    },
    mDecks() {
      goSetup();
      H.pLib();
      ret = 1;
    },
    mSim() {
      goSetup();
      H.pSim();
      ret = 1;
    },
    mSet() {
      U.view = 'settings';
      U.more = 0;
      scrollTo(0, 0);
      render();
    },
    mKeys() {
      H.pHelp();
    },
    mTut() {
      tutStart();
    },
    tutNext() {
      tutGo(T.k + 1);
    },
    tutEnd() {
      tutEnd();
    },
    tutMenu() {
      tutEnd();
      H.mHome();
    }
  });
  app.addEventListener('change', e => {
    if (U.view === 'settings' && e.target.dataset?.c === 'opt') save();
  });
  // arrow keys move between the tiles of the main menu
  document.addEventListener('keydown', e => {
    if (U.view !== 'home' || !/^Arrow/.test(e.key) || !e.target.matches?.('.mt')) return;
    const T = [...document.querySelectorAll('.mt')],
      k = T.indexOf(e.target),
      cols = Math.max(1, Math.round($('.mgrid').offsetWidth / e.target.offsetWidth)),
      d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key],
      n = T[k + d];
    if (n) {
      e.preventDefault();
      n.focus();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.target.matches?.('input,textarea,select') || $('#khelp')) return;
    if (U.view === 'settings') {
      e.preventDefault();
      H.mHome();
    } else if (U.view === 'setup' && !U.lib && !U.ed && !U.sim && !U.imp && !U.chk && !ON.room) {
      e.preventDefault();
      H.mHome();
    }
  });

  // ---------- Tutorial: a practice game against one relaxed opponent ----------
  const T = { k: -1, iv: 0, cr: null, t0: 0 };
  const mine = () => G?.players[HU];
  const STEPS = [
    {
      t: 'Welcome',
      x: 'This tour plays a short practice game against one computer opponent. You make every move yourself; the tour only points at things. You can leave at any time.',
      btn: 'Let’s go'
    },
    {
      s: '.foe',
      t: 'Your opponent',
      x: 'Opponents sit at the top. Their life total is on the right, their battlefield below the name. Hover their cards to see them large.'
    },
    {
      s: '.hand',
      t: 'Your hand',
      x: 'These are your cards. Hover one to see it large, or click it to see everything you can do with it.'
    },
    {
      s: '.hand',
      t: 'Play a land',
      x: () =>
        `Drag a <b>${esc(T.land || 'land')}</b> from your hand onto your battlefield. A double click does the same.`,
      done: () => mine().bf.filter(i => card(i).land).length >= 2
    },
    {
      s: '#life, .st',
      t: 'Life and mana',
      x: 'Your life total, the mana you can use and the cards in your hand. You do not tap lands yourself: the game pays for each spell automatically.'
    },
    {
      s: '.hand',
      t: 'Cast a creature',
      x: () =>
        `Now drag <b>${esc(T.cr || 'a creature')}</b> onto the battlefield. If the game asks something, answer on the right.`,
      done: () => !!T.cr && mine().bf.some(i => card(i).n === T.cr)
    },
    {
      s: '.ph',
      t: 'The turn',
      x: 'This bar shows the part of the turn. On your turn you can click <b>Combat</b> to attack or <b>End</b> to finish. New creatures have to wait one turn before they can attack.'
    },
    {
      s: '.mb',
      t: 'End your turn',
      x: 'Click <b>End turn</b>, or press the space bar.',
      done: () => G.active !== HU || G.turns > T.t0
    },
    {
      s: '.mb',
      t: 'The opponent’s turn',
      x: 'The computer plays now. Everything it does is listed in the log. When the game waits, the big button continues; if you are attacked, you can block with your creatures.',
      done: () => G.active === HU && G.mine && G.turns > T.t0 && !G.prompts.length
    },
    {
      s: '.fld',
      t: 'Attack',
      x: () =>
        `Your turn again. Drag <b>${esc(T.cr || 'your creature')}</b> onto the opponent at the top to attack, or press <b>Attack</b> and pick it.`,
      done: () => G.atkd === G.turns || !!G.cb
    },
    {
      s: '[data-a=undo]',
      t: 'Undo',
      x: 'Changed your mind? Undo takes back your last step. <kbd>U</kbd> or <kbd>Ctrl</kbd>+<kbd>Z</kbd> does the same.'
    },
    {
      s: '[data-a=showlog]',
      t: 'Log',
      x: 'The log lists every card and effect of the game, turn by turn, with a search box. <kbd>L</kbd> opens it.'
    },
    {
      s: '[data-a=more]',
      t: 'Menu',
      x: 'The menu has the settings, concede, full screen and actions by hand: draw a card, create tokens, roll a die. Press <kbd>?</kbd> at any time for all shortcuts.'
    },
    {
      t: 'You’re ready',
      x: 'Keep playing this practice game, or go back to the main menu and choose your own decks.',
      fin: 1
    }
  ];
  function tutStart() {
    try {
      netOff();
    } catch {}
    const my = getDeck('krenko'),
      op = getDeck('talrand');
    if (!my?.n || !op?.n) {
      PLUS.toast('The tutorial needs the sample decks.', 1);
      return;
    }
    newGame(
      [
        { name: 'You', ai: false, deck: my },
        { name: 'Practice opponent', ai: true, deck: op }
      ],
      { lvl: 0, stop: 'smart', start: 'me', mull: 'free' }
    );
    G.prompts = [];
    advance();
    const p = G.players[HU];
    p.lib.push(...p.hand);
    p.hand = [];
    G.prompts = [];
    const take = f => {
      const k = p.lib.findIndex(f);
      return k < 0 ? null : p.lib.splice(k, 1)[0];
    };
    const basic = i => card(i).land && /^Basic Land/.test(card(i).t);
    const BN = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
    const cr = take(i => {
      const c = card(i);
      return c.cr && !c.leg && c.cmc >= 1 && c.cmc <= 2 && (c.cost || '').replace(/[^WUBRG]/g, '').length <= 2;
    });
    const pip = cr ? (card(cr).cost || '').replace(/[^WUBRG]/g, '') : '',
      want = [...pip, '', ''].slice(0, 2).map(x => BN[x]);
    const l1 = take(i => basic(i) && (!want[0] || card(i).n === want[0])) || take(basic),
      l2 = take(i => basic(i) && (!want[1] || card(i).n === want[1])) || take(basic);
    if (l1) p.bf.push(l1);
    T.land = l2 ? card(l2).n : null;
    T.cr = cr ? card(cr).n : null;
    p.hand.push(...[l2, cr].filter(Boolean));
    while (p.hand.length < 7) {
      const x = take(i => !card(i).land);
      if (!x) break;
      p.hand.push(x);
    }
    S.tutSeen = 1;
    G.mine = 1;
    G.ich = nam(0);
    undo = [];
    U = U0();
    T.t0 = G.turns;
    S.tip1 = 1;
    save();
    scrollTo(0, 0);
    loadImg();
    go();
    tutGo(0);
    clearInterval(T.iv);
    T.iv = setInterval(tick, 400);
  }
  function tutGo(k) {
    T.k = k;
    if (k >= STEPS.length) return tutEnd();
    draw();
  }
  function tutEnd() {
    clearInterval(T.iv);
    T.k = -1;
    $('#tut')?.remove();
    $('#tuts')?.remove();
  }
  function tick() {
    if (T.k < 0) return;
    if (U.view !== 'game' || !G) {
      tutEnd();
      return;
    }
    const s = STEPS[T.k];
    if (s.done && s.done()) {
      tutGo(T.k + 1);
      return;
    }
    place();
  }
  function draw() {
    const s = STEPS[T.k];
    let e = $('#tut');
    if (!e) {
      e = document.createElement('div');
      e.id = 'tut';
      e.setAttribute('role', 'dialog');
      e.setAttribute('aria-live', 'polite');
      document.body.append(e);
      e.addEventListener('click', x => {
        const b = x.target.closest('[data-t]');
        if (b) H[b.dataset.t]();
      });
    }
    const x = typeof s.x === 'function' ? s.x() : s.x;
    e.innerHTML = `<div class="tuh"><span class="dim s">Tutorial · ${T.k + 1} of ${STEPS.length}</span><button class="tux" data-t="tutEnd" aria-label="Leave the tutorial">×</button></div><h3>${s.t}</h3><p>${x}</p><div class="row">${s.fin ? `<button class="b p" data-t="tutEnd">Keep playing</button><button class="b" data-t="tutMenu">Main menu</button>` : s.done ? `<span class="dim s tuw">Waiting for your move …</span><button class="b" data-t="tutNext">Skip</button>` : `<button class="b p" data-t="tutNext">${s.btn || 'Next'}</button>`}</div>`;
    place();
  }
  function place() {
    const s = STEPS[T.k];
    let h = $('#tuts');
    const el = s?.s && [...document.querySelectorAll(s.s)].find(x => x.offsetParent !== null);
    if (!el) {
      h?.remove();
      const e = $('#tut');
      if (e && innerWidth > 700)
        Object.assign(e.style, {
          left: (innerWidth - e.offsetWidth) / 2 + 'px',
          top: Math.max(12, innerHeight * 0.3) + 'px',
          bottom: 'auto'
        });
      return;
    }
    if (!h) {
      h = document.createElement('div');
      h.id = 'tuts';
      document.body.append(h);
    }
    const r = el.getBoundingClientRect(),
      m = 6;
    Object.assign(h.style, {
      left: r.left - m + 'px',
      top: r.top - m + 'px',
      width: r.width + 2 * m + 'px',
      height: r.height + 2 * m + 'px'
    });
    // the panel goes where it hides the least: above a target in the lower half, below one in the upper half
    const e = $('#tut');
    if (!e) return;
    if (innerWidth <= 700) {
      const lo = r.top + r.height / 2 > innerHeight / 2;
      Object.assign(e.style, lo ? { top: '8px', bottom: 'auto' } : { top: 'auto', bottom: '8px' });
      return;
    }
    const w = e.offsetWidth,
      hh = e.offsetHeight,
      lo = r.top + r.height / 2 > innerHeight / 2;
    let x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12),
      y = lo ? r.top - hh - 18 : r.bottom + 18;
    y = Math.min(Math.max(12, y), innerHeight - hh - 12);
    if (y < r.bottom && y + hh > r.top) {
      x = r.right + 18 + w < innerWidth ? r.right + 18 : Math.max(12, r.left - w - 18);
    }
    Object.assign(e.style, { left: x + 'px', top: y + 'px', bottom: 'auto' });
  }
  addEventListener('resize', () => {
    if (T.k >= 0) place();
  });

  // the first page: the main menu, unless an invite link or an online session says otherwise
  {
    const q = new URLSearchParams(location.search);
    if (U.view === 'setup' && !q.get('table') && !q.has('online') && !onSS.get()) U.view = 'home';
  }
  // ---------- Sound effects: short tones made by the browser (no sound files), off until switched on in Settings
  let AC = null;
  const tone = (f, d = 0.09, t = 0, type = 'sine', v = 0.06) => {
    try {
      AC ??= new AudioContext();
      const o = AC.createOscillator(),
        g = AC.createGain(),
        s0 = AC.currentTime + t;
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(v, s0);
      g.gain.exponentialRampToValueAtTime(0.0001, s0 + d);
      o.connect(g).connect(AC.destination);
      o.start(s0);
      o.stop(s0 + d + 0.02);
    } catch {}
  };
  const SND = {
    turn: () => (tone(660, 0.12), tone(880, 0.16, 0.11)),
    play: () => tone(420, 0.07, 0, 'triangle'),
    draw: () => tone(980, 0.04, 0, 'sine', 0.03),
    hurt: () => tone(140, 0.18, 0, 'sawtooth', 0.05),
    heal: () => (tone(520, 0.08), tone(780, 0.1, 0.07)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.22, i * 0.16, 'triangle'))
  };
  let last = null;
  function sounds() {
    if (!S.snd || U.view !== 'game' || !G) return (last = null);
    const me = G.players[HU],
      now = {
        g: G,
        turn: G.active === HU && G.mine,
        bf: me.bf.length,
        hand: me.hand.length,
        life: G.players.map(p => p.life),
        over: !!G.over
      };
    const o = last;
    last = now;
    if (!o || (o.g !== G && Math.abs(o.bf - now.bf) > 3)) return;
    if (now.over && !o.over) return (G.net ? G.over.w === HU : G.over.win) ? SND.win() : SND.lose();
    if (now.turn && !o.turn) return SND.turn();
    if (now.life.some((l, i) => l < o.life[i])) return SND.hurt();
    if (now.life.some((l, i) => l > o.life[i])) return SND.heal();
    if (now.bf > o.bf) return SND.play();
    if (now.hand > o.hand) SND.draw();
  }
  const r1 = render;
  render = function () {
    r1.apply(this, arguments);
    try {
      sounds();
    } catch (e) {
      console.error(e);
    }
  };
  H.snd = d => {
    S.snd = !S.snd;
    save();
    if (S.snd) SND.turn();
    render();
  };
  return { home, settings, top, tut: () => T.k };
})();
