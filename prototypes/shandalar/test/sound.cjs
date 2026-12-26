// Renders every theme and effect without a speaker and measures them: node test/sound.cjs [OUT.wav]
const { chromium } = require('./pw.cjs'), fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').split("if (typeof module !== 'undefined')")[0];
(async () => {
  const b = await chromium.launch(), pg = await b.newPage(); pg.on('pageerror', e => console.log('PAGE', e.message));
  const r = await pg.evaluate(async code => {
    const { makeSound, rng } = new Function(code + ';return{makeSound,rng:makeCards({find:()=>null,NAMES:[]}).rng}')(), out = [];
    const level = d => { let p = 0, s = 0; for (const v of d) { p = Math.max(p, Math.abs(v)); s += v * v; } return [p, Math.sqrt(s / d.length)]; };
    const names = makeSound(rng), T = [...Object.keys(names.PLACE).map(n => ['', n]), ...Object.entries(names.TALE).flatMap(([s, o]) => Object.keys(o).map(n => [s, n]))], F = Object.keys(names.FX);
    // quiet and even: no peak above 0.2, no tenth of a second that jumps out
    for (const [s, n] of T) { const c = new OfflineAudioContext(1, 24000 * 40, 24000), S = makeSound(rng); S.init(c); S.story(s); S.scene(n); S.pump(40); const d = (await c.startRendering()).getChannelData(0).subarray(24000 * 5), [p, m] = level(d); let top = 0; for (let i = 0; i + 2400 < d.length; i += 2400) top = Math.max(top, level(d.subarray(i, i + 2400))[1]); out.push([p < 0.2 && m > 0.002 && m < 0.05 ? 'ok  ' : 'FAIL', (s || 'base') + ' ' + n, 'peak', p.toFixed(3), 'mean', m.toFixed(4), 'loudest tenth / mean', (top / m).toFixed(1)]); }
    for (const n of F) { const c = new OfflineAudioContext(1, 48000, 24000), S = makeSound(rng); S.init(c); S.FX[n](0.02); const d = (await c.startRendering()).getChannelData(0); out.push(['effect ' + n, ...level(d).map(v => v.toFixed(3))]); }
    return out;
  }, "const module=undefined;" + src('sound.js') + src('themes.js') + src('cards.js') + ';' );
  console.log(r.map(x => x.join(' ')).join('\n')); await b.close();
})().catch(e => { console.log('ABORT', e.message.slice(0, 400)); process.exit(1); });
