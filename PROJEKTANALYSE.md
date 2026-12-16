# Projektanalyse: Commander Playtester (MTG-playtester)

Stand: 16.12.2026, Version 17 (`src/VERSION`), Branch `Eicler_Multiplayer`. Die Analyse begann auf Commit `8bf2e02` (identisch mit `main`); was seitdem umgebaut wurde, steht in Abschnitt 12.

Dieses Dokument fasst zusammen, was das Projekt ist, wie es aufgebaut ist und wo es steht. Es ergänzt die bestehenden Dokumente:

- [README.md](README.md): Kurzüberblick, Build, Decklisten, Lizenz
- [HANDOVER.md](HANDOVER.md): technische Übergabe für Entwickler und Portierungen (Datenformat, Kürzelsprache, Spielzustand)
- [reference/commands.md](reference/commands.md): generierte Liste aller Trigger und Befehle der Kartensprache

---

## 1. Ziel des Projekts

Ein **Playtester für Magic: The Gathering im Format Commander (EDH)**. Eine Person spielt ihr eigenes Deck gegen **ein bis drei computergesteuerte Gegner**, die mit echten Decklisten spielen (vor allem den Decks der eigenen Spielrunde, gepflegt auf Archidekt).

Kernideen:

- **Eine einzige HTML-Datei**, die offline läuft. Regel-Engine, Gegner-KI, Oberfläche und die Daten von rund 34.000 Karten sind darin eingebettet. Aus dem Netz kommen nur Kartenbilder, unbekannte Karten und aktualisierte Decklisten.
- **Kein vollständiger Regel-Motor**: Karten werden in einer kompakten Kürzelsprache beschrieben. Was sie nicht ausdrücken kann, wird dem Spieler als Hinweis mit Kartentext angezeigt und von Hand erledigt.
- **Veröffentlicht über GitHub Pages** aus dem Ordner `docs/` (`https://mi3kk1.github.io/MTG-playtester/`).
- **Gegner, die sich wie Mitspieler verhalten**: sie kontern, entfernen Kreaturen, wirken Board-Wipes, greifen gezielt an und blocken.

Der Branchname `Eicler_Multiplayer` und Abschnitt 9 von HANDOVER.md deuten auf das nächste große Ziel hin: **Mehrspieler mit mehreren menschlichen Spielern / Online-Spiel mit Freunden** (siehe Abschnitt 10).

---

## 2. Technologie

| Bereich | Technik |
|---|---|
| Spiel (Engine, KI, UI) | Plain JavaScript ohne Frameworks und ohne Abhängigkeiten, läuft im Browser und in Node |
| Build | nur Node (`tools/build.mjs`, aufgerufen von `build.sh` / `npm run build`), byte-identisch auf allen Plattformen |
| Backend (neu) | eigener Server auf **Bun** ohne Abhängigkeiten (`server/`), WebSocket-Lobby auf `/ws`, Docker, Caddy auf dem VServer |
| Kartendaten | aus dem Projekt [Forge](https://github.com/Card-Forge/forge) extrahiert (GPL-3.0), gzip + Base64 in die HTML eingebettet |
| Kartenbilder | Scryfall (Fallback: Archidekt, EDHREC, Gatherer) |
| Decklisten | Archidekt-API, täglich per GitHub Action nach `docs/decks.json` |
| Tests | Node-Skripte (Regeltests), Python + Playwright (UI-Tests, nicht in CI) |
| CI | GitHub Actions: `tests.yml` (Regeltests), `decklists.yml` (Decklisten holen) |
| Lizenz | GPL-3.0 (wegen der Forge-Daten); Fan-Content-Hinweis für Wizards of the Coast |

Der Code ist bewusst sehr kompakt geschrieben (viele Anweisungen pro Zeile, kurze Namen). Einige interne Namen sind noch deutsche Abkürzungen: `KI` = AI, `zeile` = Zeile, `frist`/`spaet`/`uhr` = Frist/spät/Uhr, `pruef` = prüfen, `lern` = lernen, `stand` = Stand. Seit Version 15 sind Oberfläche, Kommentare und Commits auf Englisch.

---

## 3. Verzeichnisstruktur

```
MTG-playtester/
├── build.sh                 ruft node tools/build.mjs auf: merge.js → AI-Abgleich → HTML → docs/index.html
├── package.json             npm-Skripte: build, start, test, test:rules, test:server, decks
├── Dockerfile, docker-compose.yml, .dockerignore   Container für den Heimserver
├── server/                  Bun-Server (config.mjs, app.mjs, lobby.mjs, index.mjs)
├── deploy/                  Anleitung + Caddy (VServer) + frpc-Block (Heimserver)
├── MULTIPLAYER.md           Plan für Online-Spiel und Accounts
├── decks.config.json        Archidekt-Deck-IDs, Name, Gruppe (Spielernummer)
├── README.md, HANDOVER.md, LICENSE, CLAUDE.md (untracked)
├── .github/workflows/
│   ├── tests.yml            Regeltests bei Push auf main (src/, tests/) und bei PRs
│   └── decklists.yml        täglich 04:17 UTC + manuell: Decklisten holen und committen
├── docs/                    GitHub-Pages-Ordner
│   ├── index.html           fertiges Spiel (~2,4 MB, generiert)
│   └── decks.json           aktuelle Decklisten (generiert von der Action)
├── reference/commands.md    generiert von tools/command-reference.py
├── src/
│   ├── engine.js            Regel-Engine (~1500 Zeilen, ~200 KB), enthält Kopie von ai.js
│   ├── ai.js                "smarte" Gegner (Quelle, wird in engine.js kopiert)
│   ├── learn.js             Kartentext → Kürzelsprache (für unbekannte Karten und den Datenaufbau)
│   ├── rules.js             von Hand geprüfte/überschriebene Kartenregeln
│   ├── merge.js             raw.txt + Ableitungen aus Oracle-Text + rules.js → cards.gz
│   ├── decks.js             21 eingebaute Decks (PRE) + preList()
│   ├── ui.js, ui.html       Oberfläche (~160 KB JS)
│   ├── learn-ui.js          Erklärung der Kürzelsprache (OPH) für den Karteneditor
│   ├── raw.txt              Kartendaten aus Forge (Ausgabe von tools/extract.py)
│   ├── ora.json             Oracle-Texte (~6,7 MB), Eingabe für merge.js
│   ├── cards.gz             fertige Kartendaten (Ausgabe von merge.js)
│   ├── ids.bin              Scryfall-IDs, 16 Byte pro Karte (Ausgabe von tools/ids.py)
│   └── VERSION              "17 2026-12-16"
├── tests/
│   ├── run.sh               führt alle sc*.js aus
│   ├── sc.js … sc9.js       Regeltests (Node, ohne Browser)
│   ├── u*.py → u*.json      ~243 UI-Szenarien (Setup, Klicks, erwartetes Ergebnis), ausgeführt mit u.py (Playwright)
│   ├── t.py                 Bot spielt eine komplette Partie über die Oberfläche
│   ├── nd.js, rnd.js        Computer-gegen-Computer-Partien / Zufallstests über alle Karten
│   ├── imp.py               Import-/Textprüfung über die Testseite
│   └── lists/*.txt          Decklisten für Tests
└── tools/
    ├── extract.py           Forge-Kartenskripte → raw.txt (braucht lokalen Forge-Checkout, Env FORGE)
    ├── ids.py               Scryfall-IDs zuordnen → ids.bin (Quelle: mtg-card-index printings.csv)
    ├── fetch-decks.mjs      Archidekt → docs/decks.json
    ├── command-reference.py erzeugt reference/commands.md (Playwright + Chromium)
    └── open-rules.js        listet pro eingebautem Deck die Karten mit offenen/manuellen Regeln
```

---

## 4. Architektur (Schichten)

| Schicht | Dateien | Browser nötig? | Rolle |
|---|---|---|---|
| Kartendaten | `cards.gz`, `raw.txt`, `ora.json`, `ids.bin` | nein | Name, Kosten, Typ, P/T, Farbidentität, Keywords, Mana-Fähigkeit, Regeln, Layout, offene Teile |
| Handgeprüfte Regeln | `rules.js` | nein | Korrekturen, die beim Build in `cards.gz` einfließen |
| Regel-Engine | `engine.js` | nein | Zustand, Zonen, Mana, Stack, Trigger, Kampf, Zugablauf |
| Gegner-KI | `ai.js` (→ `engine.js`) | nein | Simulation und Bewertung von Zügen |
| Text → Kürzel | `learn.js` | nein | übersetzt Kartentext unbekannter Karten in Regeln |
| Oberfläche | `ui.js`, `ui.html`, `learn-ui.js` | ja | Tisch, Setup, Decklisten, Bilder, Undo, Speichern |

`engine.js` exportiert seine Funktionen am Ende über `module.exports` und läuft dadurch auch in Node (Tests, Simulationen, Datenaufbau).

### 4.1 Datenpipeline

```
Forge-Kartenskripte ──tools/extract.py──► src/raw.txt ─┐
Oracle-Texte (ora.json) ───────────────────────────────┼─ src/merge.js (+ learn.js, rules.js) ─► src/cards.gz
                                                        │
mtg-card-index printings.csv ──tools/ids.py──► src/ids.bin
                                                        ▼
            tools/build.mjs: cards.gz + ids.bin als Base64, engine.js + learn.js + decks.js + ui.js in eine HTML
                                                        ▼
            src/out/Commander-Playtester.html  →  docs/index.html (GitHub Pages)
            src/out/Commander-Playtester_vNN.html (Release-Datei)
            src/out/test.html (mit Test-Hook globalThis.TT für Playwright)
```

`extract.py` und `ids.py` laufen nur bei einem Neuaufbau der Kartendatenbank (brauchen Forge-Checkout bzw. eine CSV unter `/tmp/ids/`). Der normale Build startet bei `merge.js`.

### 4.2 Kartenformat und Kürzelsprache (Kurzfassung)

Details in HANDOVER.md Abschnitt 3 und 4.

- `cards.txt` (entpackt aus `cards.gz`): eine Kartenseite pro Zeile, 10 Tab-getrennte Spalten, danach `===` und die Token-Liste. Rückseiten beginnen mit `>`.
- Regeln: `TRIGGER[=FILTER][?BEDINGUNG][~KOSTEN]:[!]BEFEHL,ARG,…`, mehrere Regeln durch `;` getrennt.
  Beispiel Blood Artist: `dA=Creature:L,1,T;dA=Creature:H,1;dS:L,1,T;dS:H,1`
- Parser: `parseFx` in `engine.js` → `{tr, flt, cnd, pay, op, a, m}`.
- Befehl `?` bzw. Spalte 10 markieren Teile, die nicht automatisch laufen.

Abdeckung (laut HANDOVER): von 34.055 Karten laufen **19.854 vollautomatisch**, **6.276** halten an der richtigen Stelle mit einem Hinweis an, **7.925** sind nur teilweise oder gar nicht abgedeckt.

### 4.3 Spielzustand

Der gesamte Zustand ist ein einfaches Objekt `G` ohne Funktionen oder Klasseninstanzen, also vollständig per `JSON.stringify` serialisierbar. Darauf beruhen Undo, Speichern und das Vorausdenken der KI (die KI spielt Züge auf einer tiefen Kopie durch).

- `G.players[i]`: `life`, Zonen `lib`/`hand`/`bf`/`gy`/`ex`/`cmd`, `pool`, `tax`, `cd` (Commander-Schaden), `land`, `tr`, `ai`, `dead`
- Karteninstanz: `{id, k, o, c, …}` (Id, Name, Besitzer, Kontrolleur) plus optionale Felder wie `tap`, `sick`, `p1`, `ct`, `dmg`, `at`, `f`, `t`
- `G.stack`, `G.tasks` (Ablaufschlange), `G.prompts` (Entscheidungen des Menschen), `G.cb` (Kampf), `G.log`, `G.over`

### 4.4 Ablauf

`advance(max)` treibt das Spiel voran, bis etwas gebraucht wird, und gibt den Grund zurück: `main`, `stack`, `prompt`, `over` oder `limit`. Aktionen laufen über `playLand`, `cast`, `payAbil`/`apply`, `declare`. Trigger werden mit `ev`/`evp` gesammelt, mit `queue` eingereiht und in `apply` (großes `switch` über alle Befehle) ausgeführt.

### 4.5 Gegner-KI (`src/ai.js`)

- Stufen (Setup "Opponents play"): `0` = entspannt, einfache Regeln (`Simple AI` in engine.js, reproduzierbar); `1` = normal, denkt voraus; `2` = gnadenlos, sucht den besten Zug.
- Ab Stufe 1: Züge werden auf einer Kopie von `G` simuliert (`sim`), die Stellung mit `evalS` bewertet (Leben, Board, Hand, Mana, Bedrohung, Commander-Schaden, Reserve für Instants). Gewichte in `KP`, "in Vergleichspartien abgestimmt".
- Eigene Routinen für Hauptphase (`kiAct`, zweistufige Suche), Angriff (`kiAttack`), Blocken inkl. Doppelblocks (`kiBlock`), Konter (`kiCounter`), Instants im fremden Zug (`kiInstants`), Tutoren (`kiTutor`), Mulligan (`kiMull`).
- Die KI sieht keine verdeckten Karten anderer Spieler. Denkzeit ist per Uhr begrenzt (`frist`), Ergebnisse hängen daher von der Rechnergeschwindigkeit ab. Bei sehr großen Boards (> 260 Permanents) fällt sie auf einfache Regeln zurück.

### 4.6 Oberfläche (`src/ui.js`)

- Startseite: eigenes Deck einfügen (Moxfield-/Archidekt-Textformat), bis zu drei gegnerische Decks wählen oder einfügen, Namen pro Platz (bleiben im Browser), Optionen: Gegnerstärke, Stopps (`smart` = "wenn es mich betrifft" / `all`), Startspieler, Tempo, Mulligan-Regel, Theme.
- Deckmenü gruppiert nach Spielernummer (`group` in `decks.config.json`), Button "Update decklists" lädt `decks.json` von GitHub Pages bzw. raw.githubusercontent.
- Unbekannte Karten werden über Scryfall nachgeladen und mit `learn.js` übersetzt; ein Editor (mit Erklärung `OPH`) erlaubt es, Regeln anzupassen ("Save and use").
- Tisch mit Stack, Log, Undo, "Continue last game". Einstellungen und Spielstände liegen im `localStorage` unter dem Präfix `ctt.`.
- Kartenbilder über Scryfall-IDs aus `ids.bin`, mit Fallback-Quellen.

---

## 5. Decks

- **`src/decks.js`** enthält 21 eingebaute Decks (`PRE`): `tannuk, shorikai, worldshaper, iroas, piraten, torwauki, hamza, mish, atla, shil, zul, zek, zeth, erie, rith, dakk, talrand, krenko, giada, lathril, meren`. Eine Zeile mit `*` füllt mit Standardländern auf 100 Karten auf. `by` ist die Spielernummer (1–4) des Besitzers aus der eigenen Runde; 16 Decks haben eine, die 5 übrigen (`talrand, krenko, giada, lathril, meren`) sind allgemeine Beispieldecks.
- **`decks.config.json`** listet 10 Archidekt-Decks mit Gruppe (Spielernummer 1–3): Shilgengar, Zul Ashur (1); Mishra, Atla Palani, Shorikai, World Shaper, Iroas, Tivit (2); Tannuk, Hamza (3).
- **`docs/decks.json`** wird täglich von der Action aktualisiert. Sideboard und Maybeboard werden ignoriert; schlägt ein Deck fehl, bleibt die alte Liste erhalten.
- Projektregel (README, Version 17): **keine echten Personennamen ins Repository**. Namen werden auf der Startseite eingegeben und bleiben im Browser; im Repo stehen nur Spielernummern.

---

## 6. Build und Tests

### Build

```bash
bash build.sh       # = node tools/build.mjs: merge.js → AI-Abgleich → docs/index.html, src/out/…
npm test            # Regeltests (Node) + Server- und Lobbytests (Bun)
bash tests/run.sh   # Regeltests (Node)
```

Voraussetzung für Build und Tests: Node 22 oder neuer. Python 3 nur noch für die Datenwerkzeuge (`extract.py`, `ids.py`, `command-reference.py`) und die UI-Tests.

### Tests

| Art | Dateien | Ausführung | In CI? |
|---|---|---|---|
| Regeltests | `tests/sc*.js` (9 Dateien) | `bash tests/run.sh`, Zeilen mit `FAIL` sind Fehler | ja (`tests.yml`) |
| UI-Szenarien | `tests/u1–u8.py` erzeugen `u1–u8.json` (~243 Szenarien) | `python tests/u.py tests/uN.json` gegen `src/out/test.html` (Playwright) | nein |
| Bot-Partie über UI | `tests/t.py` | Playwright | nein |
| KI-gegen-KI | `tests/nd.js`, `tests/rnd.js` | Node, Laufzeit als Argument | nein |

Lokal am 16.12.2026 geprüft: `bash tests/run.sh` → alle 9 Regeltests `ok` (Node v24.21.0).

### Versionierung

`src/VERSION` enthält Nummer und Datum. Jede Versionsänderung erscheint in der Git-Historie als Commit "Version NN: …" und wird auf Startseite und im Menü angezeigt.

---

## 7. Projektverlauf (Git-Historie)

| Commit | Inhalt |
|---|---|
| `8322e82` | Initial commit |
| `7175d80` | Commander-Testtisch, Version 14 (Hauptimport des bestehenden Projekts) |
| `37e1580`, `6e0fdb3`, `20bd688` | automatische Decklisten-Updates von Archidekt |
| `0c9e216` | Sideboard beim Abholen der Decklisten nicht mitzählen |
| `3f063ee` | Version 15: alles auf Englisch, Deckmenü nach Nutzername gruppiert |
| `c0f326c` | Arbeitsnotizen entfernt |
| `4494bd6` | Version 16: HANDOVER.md und Befehlsreferenz |
| `8bf2e02` | Version 17: Spielernummern statt Nutzernamen |

Branches: `main`, `Eicler_Multiplayer` (lokal + remote) und `origin/_New_Features` zeigen alle auf denselben Commit `8bf2e02`. Auf den Feature-Branches ist also noch keine eigene Arbeit vorhanden.

---

## 8. Konventionen und Arbeitsregeln

Aus `CLAUDE.md`, README und HANDOVER:

- Bauen mit `bash build.sh`; schreibt `docs/index.html` und `src/out/`.
- Regeltests mit `bash tests/run.sh`.
- Änderungen an den Gegnern **nur in `src/ai.js`**, nie direkt im AI-Block von `engine.js`; der Build kopiert sie hinein.
- `reference/commands.md` **nur über `tools/command-reference.py`** erzeugen.
- `docs/index.html`, `src/cards.gz`, `src/ids.bin`, `docs/decks.json` sind Build- bzw. Action-Ergebnisse.
- Keine Personennamen ins Repo.
- Zum Lesen des Codes hilft ein Formatter wie Prettier.

---

## 9. Bei der Analyse aufgefallen

1. **Off-by-one in `src/sync-ai.sh` (behoben und committet; das Skript ist inzwischen durch `tools/build.mjs` ersetzt)**: Die Startposition wurde mit `s.index('/*AI-START*/\n') + len('/*KI-ANFANG*/\n')` berechnet. Der alte deutsche Marker ist ein Zeichen länger als der neue, daher blieb bei jedem Build ein zusätzliches `/` stehen (`engine.js` Zeile 1315 hatte `/// ---------- Smart opponents`). Jetzt steht dort `len('/*AI-START*/\n')`, und der AI-Block in `engine.js` ist wieder identisch mit `ai.js`. `docs/index.html` enthält das zusätzliche `/` noch, bis zum nächsten Build; da es nur ein Kommentar ist, ändert das nichts am Verhalten.
   Hinweis für Windows: Die Arbeitskopie hat CRLF-Zeilenenden (`core.autocrlf=true`). Ein Werkzeug, das `engine.js` binär liest und nach `'/*AI-START*/\n'` sucht, findet den Marker dort nicht. Pythons Textmodus wandelt die Zeilenenden um und ist davon nicht betroffen.
2. **`python3` unter Windows (erledigt: der Build braucht kein Python mehr)**: `build.sh` und `sync-ai.sh` rufen `python3` auf. Auf diesem Rechner zeigt `python3` auf den Microsoft-Store-Platzhalter, Python ist als `python` / `py` (3.14) installiert. `bash build.sh` scheitert daher lokal in Git Bash, solange kein `python3` im PATH ist (z. B. App-Ausführungsalias deaktivieren oder einen Alias/Symlink anlegen).
3. **Node-Version**: README und CI verlangen Node 22; lokal läuft Node 24. Die Regeltests laufen damit ohne Fehler.
4. **UI-Tests nicht in CI**: Die rund 243 Playwright-Szenarien laufen nur von Hand. Sie brauchen `src/out/test.html` (also vorher einen Build) sowie Python mit Playwright und Chromium.
5. **`tools/ids.py`** liest fest aus `/tmp/ids/printings.csv.gz`, und **`tools/extract.py`** erwartet einen Forge-Checkout unter `$FORGE` (Standard `/tmp/forge`). Beides ist nicht dokumentiert, nur im Code ersichtlich.
6. **`CLAUDE.md`** ist noch nicht eingecheckt (`git status`: untracked).

---

## 10. Bekannte Grenzen und mögliche nächste Schritte

Aus HANDOVER.md Abschnitt 9, ergänzt um Beobachtungen aus dem Code:

- **Nur ein Mensch**: Die Engine nimmt an vielen Stellen an, dass der Mensch Spieler 0 ist (`G.players[0]` 3× in engine.js und 8× in ui.js, `!p.ai` 21× in engine.js). Für Mehrspieler mit mehreren Menschen bzw. online muss das verallgemeinert werden: jeder Spieler bekommt dieselbe Art wartender Entscheidungen (`G.prompts`/`tr` pro Spieler), ein Server hält den Zustand und verbirgt Hände und Bibliotheken der anderen. Dass `G` vollständig JSON-serialisierbar ist, ist dafür die wichtigste Voraussetzung und schon erfüllt.
- **Vereinfachte Priorität**: Gegner dürfen an festen Punkten reagieren, nicht nach jeder einzelnen Aktion.
- **Kartenabdeckung**: rund 23 % der Karten nur teilweise oder gar nicht automatisch. Welche Karten der eigenen Decks betroffen sind, zeigt `node tools/open-rules.js` (aus `src/`).
- **Abstimmung (Voting)** ist nicht implementiert (betrifft vor allem das Tivit-Deck).
- **Reproduzierbarkeit**: Die KI ab Stufe 1 ist zeitabhängig. Für reproduzierbare Läufe `lvl: 0` und einen festen Zufallsgenerator (`E.RND = …`) verwenden.
- **Portierung**: HANDOVER.md Abschnitt 8 beschreibt eine Reihenfolge für eine Umsetzung in einer anderen Sprache (Parser → Zustand/Mana/Stack → Befehle nach Häufigkeit → Tests → Kampf/Ablauf → KI → neue UI). Eine Portierung wäre ebenfalls GPL-3.0.

---

## 11. Offene Fragen

- ~~Ziel des Branches `Eicler_Multiplayer`?~~ Beantwortet: Online-Multiplayer mit Freunden, selbst gehostet per Docker (siehe Abschnitt 12).
- Wofür ist `origin/_New_Features` gedacht?
- Soll das Projekt in JavaScript bleiben oder ist die in HANDOVER.md beschriebene Portierung in eine andere Sprache geplant?
- Sollen die UI-Tests (Playwright) in die CI aufgenommen werden?

---

## 12. Umbau vom 16.12.2026 (Branch `Eicler_Multiplayer`)

Ziel: Das Spiel soll später online mit Freunden laufen, selbst gehostet per Docker auf dem Mini-PC zuhause, erreichbar über den vorhandenen frp-Tunnel zum VServer. Bedingung: Funktional bleibt alles wie vorher.

### Welches Backend vorher verwendet wurde

**Keines.** Das Spiel war eine statische HTML-Datei auf GitHub Pages. Alles lief im Browser; „serverseitig“ gab es nur die GitHub Action, die einmal am Tag die Decklisten von Archidekt nach `docs/decks.json` schreibt. Für Solo-Spiel reicht das. Für Multiplayer braucht es einen Server, der das Spiel hält und jedem Spieler nur seine eigene Sicht schickt.

### Commits

| Commit | Inhalt |
|---|---|
| `cc33e44` | Off-by-one in `sync-ai.sh` behoben |
| `a8eed17` | Projektanalyse und `CLAUDE.md` |
| `bb5e398` | Build nur noch mit Node (`tools/build.mjs`), byte-identisch auf Windows, Linux und in Docker; `build.py` und `sync-ai.sh` entfernt |
| `8f10dd1` | `fetch-decks.mjs` als Modul nutzbar, Verhalten als Skript unverändert |
| `4b719c4` | eigener Webserver in `server/` mit Tests |
| `0c73c4b` | `package.json`, erweiterte CI, LF für Shell-Skripte |
| `7f3d539` | Server: nur `decks.json` neu laden, Intervall begrenzt |
| `658eb7c` | Dockerfile, `docker-compose.yml`, Docker-Test in der CI |
| `e11903f` | Deployment-Anleitung `deploy/README.md` mit Caddy und frp |
| `3d3f960` | Plan für Online-Spiel und Accounts (`MULTIPLAYER.md`) |
| `8ce58b4` | Review-Fixes: Decklisten-Skript über Symlinks, atomares Schreiben, strenge VERSION-Prüfung |
| `4299042` | Server auf **Bun** umgestellt (Wunsch des Nutzers), weitere Review-Fixes, CI und Docker angepasst |
| `93fca73` | WebSocket-Lobby `/ws`: Namen, Tische mit Code, Plätze, Host, Schutzmechanismen |
| `bba7043` | Lobby: Platz bleibt nach Verbindungsabbruch oder Neuladen eine Minute reserviert (Token pro Tab) |
| `b919ac8` | Startseite: Bereich „Play online“ mit Tisch öffnen, Einladungslink, Beitreten per Code |
| `d1f8964` | Doku zu „Play online“ und Wiederverbinden |
| `5d55b35` | Engine und Oberfläche für mehrere menschliche Spieler (`HU`, Entscheidungen pro Platz, Log in dritter Person, neuer Regeltest `sc10.js`) |
| `53daee6` | Lobby: Decks, Bereit-Status, KI-Gegner nur auf Wunsch des Hosts, Spielstart und Weitergabe des Spielstands |
| `54cc7ea` | Oberfläche: Reiter „Solo“ / „Online with friends“, Tisch-Seite, Spiel zwischen mehreren Browsern |

### Der neue Server

- Läuft auf **Bun** (`Bun.serve`), ohne externe Pakete, also ohne Abhängigkeiten, die veralten oder kompromittiert werden können. Bun bringt WebSocket-Server, SQLite und Passwort-Hashing (argon2) mit; genau das braucht der Multiplayer mit Accounts. Build und Regeltests laufen weiter auf Node, weil Node die byte-identische Ausgabe garantiert. Die Engine läuft auch unter Bun.
- WebSocket-Lobby auf `/ws`: Name wählen, Tisch mit 6-stelligem Code öffnen oder beitreten, Plätze, Host-Übergabe. Schutz: nur Seiten vom selben Server (Origin-Prüfung), Nachrichten bis 4 KB, Ratenbegrenzung, Obergrenzen für Verbindungen und Tische. Am Tisch wählt jeder sein Deck und meldet sich bereit; der Host fügt bei Bedarf KI-Gegner hinzu und startet. Im Spiel hält immer der Browser des Spielers, der gerade entscheiden muss, den Spielstand, rechnet Engine und KI und schickt nummerierte Stände über den Server an die anderen (Details in `MULTIPLAYER.md`). Verdeckte Informationen sind dabei nicht geschützt: Wer die Entwicklerwerkzeuge öffnet, sieht fremde Hände. Unter Freunden ist das vertretbar; ein strengeres Modell mit der Engine auf dem Server ist beschrieben.
- Liefert nur eine feste Liste von Dateien aus dem Speicher aus (`/`, `/index.html`, `/decks.json`, `/robots.txt`, `/healthz`). Es gibt keinen Dateizugriff pro Anfrage, Path-Traversal ist damit ausgeschlossen. Nur GET und HEAD.
- Sicherheits-Header: CSP passend zu dem, was die Seite lädt, `nosniff`, kein Einbetten in fremde Seiten, `noindex`. HSTS setzt Caddy.
- Brotli/gzip vorkomprimiert: aus 2,4 MB werden rund 1,6 MB Übertragung (die eingebetteten Kartendaten sind schon gepackt), dazu ETag/304, sodass ein erneuter Besuch nichts nachlädt.
- Aktualisiert die Decklisten selbst einmal am Tag in ein Docker-Volume.
- Container: unprivilegierter Benutzer, schreibgeschütztes Dateisystem, keine Capabilities, Speicher-, CPU- und PID-Limits, nur auf 127.0.0.1 des Mini-PCs erreichbar.

### Weg ins Internet

Browser → `mtg.<DOMAIN>` (Cloudflare, nur DNS) → VServer: Caddy (HTTPS, Let's Encrypt, optional ein Passwort) → 127.0.0.1:18080 (frps) → frp-Tunnel → Mini-PC 127.0.0.1:8080 → Container. Am VServer müssen nur 80/443 auf, 18080 bleibt zu. Schritte: `deploy/README.md`.

### Geprüft

- Neuer Build gegen alten: `docs/index.html` identisch bis auf das behobene `/`, `cards.gz` byteidentisch.
- 9/9 Regeltests, 22/22 Server- und Lobbytests unter Bun, 243/243 UI-Szenarien (Playwright).
- Unabhängiges Code-Review durch einen Subagent: keine Fehler, die Spiel, Build, Pages oder die Decklisten-Action brechen; ein Risiko und einige Kleinigkeiten, alle behoben.
- Browser-Test über den lokalen Bun-Server: Seite, Schriften, Kartenbilder, Scryfall-API, „Update decklists“, Spielstart und eine WebSocket-Verbindung zur Lobby, ohne CSP-Fehler.
- Online-Spiel im Browser mit zwei Clients und einem KI-Gegner: Beitreten per Link, Deckwahl, Bereit, Start, Mulligan-Übergabe, mehrere Runden mit Abwurf und Lightning Bolt auf einen anderen Menschen, Neuladen mitten im Spiel, „Leave“ (KI übernimmt), „End game“ zurück an den Tisch und zweites Spiel. Danach 10/10 Regeltests, 25/25 Servertests, 243/243 UI-Szenarien.
- Container-Layout lokal nachgestellt (Healthcheck, identische Seite, Deck-Aktualisierung mit Neuladen). Das Docker-Image selbst baut erst die CI, weil auf diesem Rechner kein Docker installiert ist.

### Accounts

Sind der nächste Schritt, jetzt wo online gespielt werden kann. Plan in `MULTIPLAYER.md`: Einladungslinks statt offener Registrierung, Passwort-Hash mit `Bun.password` (argon2id), Session-Cookie, `bun:sqlite`. Bis dahin schützt ein gemeinsames Passwort in Caddy die ganze Seite.
