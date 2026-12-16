# Projektanalyse: Commander Playtester (MTG-playtester)

Stand: 16.12.2026, Version 17 (`src/VERSION`), Branch `Eicler_Multiplayer` (aktuell identisch mit `main`, Commit `8bf2e02`).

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
| Build | Bash + Node + Python 3 (`build.sh`) |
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
├── build.sh                 Build: merge.js → sync-ai.sh → build.py → docs/index.html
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
│   ├── build.py             baut out/Commander-Playtester.html, _vNN.html und out/test.html
│   ├── sync-ai.sh           kopiert ai.js zwischen /*AI-START*/ und /*AI-END*/ in engine.js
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
            src/build.py: cards.gz + ids.bin als Base64, engine.js + learn.js + decks.js + ui.js in eine HTML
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
bash build.sh       # merge.js → sync-ai.sh → build.py → docs/index.html, src/out/…
bash tests/run.sh   # Regeltests (Node)
```

Voraussetzungen laut README: Bash (Linux, macOS oder Git Bash), Node 22, Python 3.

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

1. **Off-by-one in `src/sync-ai.sh` (behoben am 16.12.2026, noch nicht committet)**: Die Startposition wurde mit `s.index('/*AI-START*/\n') + len('/*KI-ANFANG*/\n')` berechnet. Der alte deutsche Marker ist ein Zeichen länger als der neue, daher blieb bei jedem Build ein zusätzliches `/` stehen (`engine.js` Zeile 1315 hatte `/// ---------- Smart opponents`). Jetzt steht dort `len('/*AI-START*/\n')`, und der AI-Block in `engine.js` ist wieder identisch mit `ai.js`. `docs/index.html` enthält das zusätzliche `/` noch, bis zum nächsten Build; da es nur ein Kommentar ist, ändert das nichts am Verhalten.
   Hinweis für Windows: Die Arbeitskopie hat CRLF-Zeilenenden (`core.autocrlf=true`). Ein Werkzeug, das `engine.js` binär liest und nach `'/*AI-START*/\n'` sucht, findet den Marker dort nicht. Pythons Textmodus wandelt die Zeilenenden um und ist davon nicht betroffen.
2. **`python3` unter Windows**: `build.sh` und `sync-ai.sh` rufen `python3` auf. Auf diesem Rechner zeigt `python3` auf den Microsoft-Store-Platzhalter, Python ist als `python` / `py` (3.14) installiert. `bash build.sh` scheitert daher lokal in Git Bash, solange kein `python3` im PATH ist (z. B. App-Ausführungsalias deaktivieren oder einen Alias/Symlink anlegen).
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

- Was genau ist das Ziel des Branches `Eicler_Multiplayer`: mehrere Menschen an einem Gerät (Hot-Seat), Online-Spiel über einen Server, oder beides?
- Wofür ist `origin/_New_Features` gedacht?
- Soll das Projekt in JavaScript bleiben oder ist die in HANDOVER.md beschriebene Portierung in eine andere Sprache geplant?
- Sollen die UI-Tests (Playwright) in die CI aufgenommen werden?
