// Builds the adventure as one HTML file: node build.mjs [ENGINE_REPO] [OUT]
// The engine repository is only read. Its page is assembled in memory, then the adventure is added behind the menu.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), ENG = resolve(process.argv[2] || (existsSync(join(HERE, 'engine')) ? join(HERE, 'engine') : join(HERE, '../..'))), OUT = resolve(process.argv[3] || join(HERE, 'dist'));
const text = f => readFileSync(join(ENG, 'src', f), 'utf8').replace(/\r\n?/g, '\n'), need = createRequire(import.meta.url), { localized, german } = need('./tools/i18n.cjs'), mine = f => localized(f.replace(/\.js$/, '')), b64 = f => readFileSync(join(ENG, 'src', f)).toString('base64');
// files that paint the figures are marked: the page hands exactly these to its painters in the background (see cast2.js)
const paint = f => `/*FIG<*/${mine(f)}/*>FIG*/\n`;
const { assemble } = need(join(ENG, 'src', 'ui-parts.js'));
const js = text('engine.js').split('if(typeof module')[0] + text('learn.js') + text('decks.js').split('if(typeof module')[0] + text('deckio.js').split('if(typeof module')[0]
  + assemble(text).split('/*VERSION*/').join(`Version ${text('VERSION').trim().replace(' ', ', ')}, with Shandalar`)
      .replace('let soon2;', () => `const has_ = (i, k) => has(i, k);\nconst eng = { gain: (p, n) => gain(p, n), draw: (p, n) => draw(p, n), hurt: (p, n, s) => hurt(p, n, s), put: (i, k, n) => put(i, k, n), putP: (p, k, n) => putP(p, k, n), move: (i, z, o) => move(i, z, o), token: (p, t, n) => token(p, t, n), pow: i => pow(i) };\nconst SH = (() => {\nconst GERMAN = ${JSON.stringify(german()).replace(/<\//g, '<\\/')};\n${mine('lang.js')}${mine('themes.js')}${mine('prints.js')}${mine('cards.js')}${mine('foes.js')}${mine('stories.js')}${mine('boons.js')}${mine('gear.js')}${mine('hero.js')}${paint('pen.js')}${paint('pixel.js')}${paint('grid.js')}${paint('soul.js')}${mine('land.js')}${mine('places.js')}${mine('settle.js')}${mine('halls.js')}${mine('skin.js')}${paint('eldrazi.js')}${paint('figures.js')}${paint('cast.js')}${paint('cast3.js')}${paint('cast4.js')}${paint('cast5.js')}${paint('cast2.js')}${paint('solid.js')}${paint('human.js')}${paint('looks.js')}${paint('folk.js')}${paint('cast6.js')}${paint('cast7.js')}${paint('hands.js')}${paint('beasts.js')}${paint('beasts2.js')}${paint('box.js')}${mine('atlas.js')}${mine('world.js')}${mine('sound.js')}${mine('more.js')}${mine('vaults.js')}${mine('walkers.js')}${mine('factions.js')}${mine('phases.js')}${mine('fates.js')}${mine('signs.js')}${mine('lore.js')}${mine('camp.js')}${mine('echo.js')}${mine('deep.js')}${mine('ink.js')}${mine('rules.js')}${mine('lead.js')}${mine('home.js')}${mine('oaths.js')}${mine('yarns.js')}${mine('pictures.js')}${mine('starts.js')}${mine('game.js')}\n})();\nlet soon2;`);
if (!js.includes('const SH =')) throw new Error('The page of the engine has changed: marker not found');
const css = text('ui-plus.css') + text('ui-table.css') + text('ui-phone.css') + text('ui-mats.css') + text('ui-menu.css') + readFileSync(join(HERE, 'src', 'style.css'), 'utf8') + readFileSync(join(HERE, 'src', 'look.css'), 'utf8');
// both fonts are part of the file (OFL, see src/fonts), so the page looks the same without a network
const font = (n, f, w, i = 'normal') => `@font-face{font-family:"${n}";font-weight:${w};font-style:${i};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(join(HERE, 'src', 'fonts', f + '.woff2')).toString('base64')}) format("woff2")}\n`;
const fonts = font('Grenze', 'grenze-latin-600-normal', 600) + font('Grenze', 'grenze-latin-700-normal', 700) + font('Alegreya Sans', 'alegreya-sans-latin-400-normal', 400) + font('Alegreya Sans', 'alegreya-sans-latin-700-normal', 700) + font('Alegreya Sans', 'alegreya-sans-latin-400-italic', 400, 'italic');
const page = extra => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Commander Playtester</title>
</head><body>
${text('ui.html')}<style>\n${fonts}${css}</style>
<script>window.CARDS="${b64('cards.gz')}";window.IDS="${b64('ids.bin')}"</script><script>{\n${js}${extra}}</script></body></html>`;
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'Shandalar.html'), page(''));
writeFileSync(join(OUT, 'test.html'), page('globalThis.TT={SH,E:s=>eval(s)};'));
console.log('engine', text('VERSION').trim(), '->', OUT);
