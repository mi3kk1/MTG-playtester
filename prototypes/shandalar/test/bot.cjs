const enter = require('./enter.cjs');
// A bot plays the real adventure with keys and clicks for a while and reports anything suspicious: node test/bot.cjs SEED SECONDS
const { chromium } = require('./pw.cjs'), path = require('path');
(async () => {
  const seed = +process.argv[2] || 1, secs = +process.argv[3] || 50, b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), log = {}; pg.setDefaultTimeout(4000);
  const note = (k, x = '') => { if (!log[k]) console.log('!!', k, x); log[k] = (log[k] || 0) + 1; };
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  pg.on('pageerror', e => note('PAGE ' + e.message, e.stack.slice(0, 500)));
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg);
  await pg.click('[data-x=new]'); await pg.click(`[data-x=nst][data-i="${seed % 10}"]`); await pg.click('[data-x=begin]'); if (process.env.STORY) { await pg.click('[data-x=chapter]'); await pg.click('[data-x=chnext]'); } else await pg.click('[data-x=close]');
  await pg.evaluate(s => { TT.E('S.tmom=0'); TT.SH.addXp(100 * (s % 3)); if (s % 2) { const S = TT.SH.SV; S.gold = 2000; TT.SH.enterDun(TT.SH.W0.sites.filter(q => q.type === (s % 4 === 1 ? 'ruin' : 'castle'))[s % 5]); } }, seed);
  await pg.evaluate(d => { window.__duel = d; }, process.argv[4] === 'duel');
  const t0 = Date.now(); let last = '', same = 0, duels = 0, steps = 0; const kinds = {};
  while (Date.now() - t0 < secs * 1000) {
    steps++;
    const r = await pg.evaluate(() => TT.E(`(()=>{const S=TT.SH,R=a=>a[Math.floor(Math.random()*a.length)];
      if(U.view==='sh'){ if(S.P){const k=S.P.k,L=[...document.querySelectorAll('#shp .shb:not([disabled]),#shp .shcard:not([data-x=noop])')].filter(e=>!['title','new','export','exportd','import','sound','title'].includes(e.dataset.x));if(!L.length)return ['stuck panel '+k];const fight=L.find(e=>/fight|gfight/.test(e.dataset.x));const e=(k==='deck'||k==='town')&&Math.random()<.5?L.find(e=>/deckx|close/.test(e.dataset.x))||R(L):fight&&Math.random()<.8?fight:R(L);const t=e.dataset.x;e.click();return ['p',k+'/'+t]}
        if(window.__duel){S.open({k:'meet',id:R([...S.FOES,...S.LORDS]).id,seed:Math.random()*1e9|0});return ['w']}
        window.__steer ??= setInterval(()=>{const S=TT.SH,N=S?.WORLD.N,K={};if(!S||S.P||!S.SV||!document.querySelector('#shw')){window.__keys={};return}
          const w=S.W,[hx,hy]=S.SV.pos,walk=j=>w.ter[j]===0||w.ter[j]===4||w.ter[j]===5,D=new Int32Array(N*N).fill(-1),h=Math.floor(hy)*N+Math.floor(hx),Q=[h];D[h]=0;for(const i of Q)for(const j of [i+1,i-1,i+N,i-N])if(D[j]<0&&walk(j)){D[j]=D[i]+1;Q.push(j)}
          const T=[...S.mobs.map(m=>[m.x,m.y]),...w.events.filter(e=>!S.SV.ev[e.id]).map(e=>[e.x+.5,e.y+.7]),...w.chests.filter(c=>!(S.SV.dun||S.SV).chests.includes(c.id)).map(c=>[c.x+.5,c.y+.7]),...(S.SV.dun?[]:w.sites.filter(q=>q.type!=='town'&&q.type!=='final').map(q=>[q.x+.5,q.y+1.2]))].map(t=>[...t,D[Math.floor(t[1])*N+Math.floor(t[0])]]).filter(t=>t[2]>2).sort((a,b)=>a[2]-b[2]);
          let t=window.__t&&T.find(q=>Math.hypot(q[0]-window.__t[0],q[1]-window.__t[1])<1);if(!t)t=T[window.__pick||0]||T[0];window.__t=t;for(const k of ['w','a','s','d'])K[k]=0;if(t){let c=Math.floor(t[1])*N+Math.floor(t[0]);while(D[c]>1)c=[c+1,c-1,c+N,c-N].find(j=>D[j]===D[c]-1);const tx=c%N+.5,ty=Math.floor(c/N)+.5;K.d=tx-hx>.12;K.a=hx-tx>.12;K.s=ty-hy>.12;K.w=hy-ty>.12}
          for(const k in K)(K[k]?document.body:window).dispatchEvent(new KeyboardEvent(K[k]?'keydown':'keyup',{key:k,bubbles:true}))},50);
        const p=S.SV.pos.map(v=>v.toFixed(2)).join();if(window.__p===p){if(++window.__n>25){window.__n=0;window.__pick=Math.floor(Math.random()*6);if(window.__t)return ['stood still',p+' -> '+window.__t]}}else window.__n=0;window.__p=p;
        if(!Number.isFinite(S.SV.pos[0])||!Number.isFinite(S.SV.gold)||S.SV.gold<0||S.SV.food<0)return ['bad numbers '+p+' '+S.SV.gold+' '+S.SV.food];return ['w']}
      if(G.over){const b=document.querySelector('[data-x=duelEnd]');if(!b)return ['no continue button'];b.click();return ['end',G?'':'']}
      const sig=[G.round,G.active,G.stack.length,G.prompts.length,G.players.map(p=>p.life+'/'+p.hand.length+'/'+p.bf.length).join(),U.mode&&U.mode.k].join('|');
      if(G.mine&&G.active===0&&!G.prompts.length&&!U.mode&&!G.stack.length&&!U.dlg)for(const i of [...ME().hand,...ME().cmd])if(quick(i.id))return ['q',sig];
      const t=[...document.querySelectorAll('.game .c[data-a=sel].ok')];if(U.mode&&t.length&&Math.random()<.7){R(t).click();return ['t',sig]}
      if(G.prompts.length&&!document.querySelector('.mb:not([disabled])')){const h=[...document.querySelectorAll('.game .c.ok,.game .hand .c,.game .hnd .c')].filter(e=>!e.matches('.sel,.pkd'));if(h.length){R(h).click();return ['h',sig]}}
      const b=document.querySelector('.mb:not([disabled])')||document.querySelector('.act .b:not([disabled]),.dlg .b:not([disabled]),.det .b:not([disabled])');if(b){b.click();return ['m',sig]}return ['-',sig]})()`)).catch(e => ['EVAL ' + e.message.slice(0, 300)]);
    if (r[0].length > 3) note(r[0], r[1]); if (r[0] === 'p') kinds[r[1]] = (kinds[r[1]] || 0) + 1; if (r[0] === 'end') duels++;
    const s = r.join(); if (r[1] && s === last && r[0] !== 'p') { if (++same === 160) { note('HANG ' + s, await pg.evaluate(() => document.querySelector('.game')?.innerText.slice(0, 500))); await pg.screenshot({ path: `/tmp/shandalar/shots/hang${seed}.jpg`, type: 'jpeg' }); await pg.evaluate(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); } } else same = 0; last = s;
    if (r[0] === 'w' && steps % 9 === 0) await pg.keyboard.press(['Space', 'Enter', 'u', 'Tab', '1', 'z', 'l', 'h', 'x', '?'][steps / 9 % 10]);
    if (process.argv[5] && steps % 12 === 0) console.log(await pg.evaluate(() => [TT.SH.SV.pos.map(v => v.toFixed(1)), window.__t, TT.SH.P?.k, TT.E('U.view')].join(' ')));
    await pg.waitForTimeout(r[0] === 'w' ? 160 : 12);
  }
  console.log('at', await pg.evaluate(() => [TT.SH.SV?.pos, window.__t, TT.SH.mobs.length, TT.SH.grace, TT.SH.P?.k, document.activeElement?.outerHTML.slice(0, 80)].join(' | ')));
  console.log('seed', seed, 'steps', steps, 'duels', duels, JSON.stringify(kinds)); await b.close();
})().catch(e => { console.log('ABORT', e.message.slice(0, 400)); process.exit(1); });
