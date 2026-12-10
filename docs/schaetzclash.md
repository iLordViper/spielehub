# Schätzclash

Partyspiel im Hub (1.4.0): eine Quizshow fürs Bauchgefühl für 2–16 Leute. Eine Zahlenfrage erscheint („Wie viele Knochen hat eine Hand?“), alle tippen **verdeckt** ihre Schätzung, dann wird **gewettet**, und die **Auflösung** läuft als Show: Zahlenstrahl, Avatare fliegen zu ihren Schätzungen, die richtige Zahl zählt hoch, ein Lichtbalken fällt auf die Stelle, wer am nächsten dran ist, leuchtet.

Gemeinsame Regeln aller Partyspiele: [partyspiele-bauplan.md](partyspiele-bauplan.md).

**Kein Chat** – Schätzclash wird am Tisch gespielt. Kein Chat-Unterordner, keine Sprechblasen, keine Emojis; die Fläche gehört großen Bedienelementen (Maßstab: Handy hochkant, 375 px).

## Dateien

| Datei | Zweck |
|---|---|
| `schaetzclash/index.html` | Das Spiel: Menü, Warteraum, Live-Show, Spielleitung, Ziffernblock, Show, Solo-Training, Ein-Handy-Modus, Demo-Raum mit Bots |
| `schaetzclash/logik.js` | Regeln ohne Bildschirm und Datenbank: Zahlenformat, Eingabe-Parser, Ziffernblock, Wertung, Wettquoten, Ablauf (`regieSchritt`), Leitungswechsel, Verbuchen, Solo-Punkte (`SCHAETZ_LOGIK`) |
| `schaetzclash/logik.test.js` | 142 Prüfungen: `node schaetzclash/logik.test.js` |
| `schaetzclash/inhalte.js` | 422 Fragen in 11 Kategorien (`SCHAETZ_INHALTE`) |
| `schaetzclash/inhalte.test.js` | über 6.000 Prüfungen: `node schaetzclash/inhalte.test.js` |

## Spielarten

| Art | Wer | Internet | Münzen / Hub-Punkte |
|---|---|---|---|
| 🎤 **Live-Show** | 2–16, jeder am eigenen Handy | ja | ja |
| 🎯 **Solo-Training** | allein, 10 Fragen ohne Zeitdruck | nein | nein (nur Rekord, Volltreffer, Fragen) |
| 📱 **Ein Handy für alle** | 2–8 Namen, Handy geht reihum | nein | nein |
| 🤖 **Demo-Raum** (nur `?demo`) | du + Bots, echter Ablauf ohne Datenbank | nein | nur im Test-Speicher |

## Ablauf einer Live-Show

1. **Live-Show starten** öffnet einen Warteraum mit großem **Raum-Code** (4 Buchstaben ohne I/O). Mitspieler tippen den Code im Menü unter „Beitreten“ ein, bekommen den Link („Link teilen“: Teilen-Menü des Handys, sonst Kopieren) oder eine Einladung über die Freundesliste (erscheint im Spiel und im Hub).
2. Der Gastgeber stellt ein: **5 / 7 / 10 Fragen**, **20 / 30 / 45 / 60 s** Schätzzeit, **Kategorien** (keine gewählt = alle). Start ab 2 Leuten.
3. Jede Frage:
   - **Einblendung** (2,5 s): Frage-Nummer und Kategorie, beim letzten Mal „FINALE“.
   - **Schätzen**: Frage + großer Ziffernblock. Unten in der Leiste sieht man, wer schon abgegeben hat (✓). Ändern geht, solange die Zeit läuft. Was kurz vor Schluss im Ziffernblock steht, wird automatisch abgeschickt.
   - **Wettrunde** (20 s): Alle Schätzungen werden aufgedeckt (Zahlenstrahl + Karten mit Quote). Jeder setzt 1–3 Chips auf die Schätzung, die er für die beste hält – auch auf die eigene. Fällt weg, wenn es weniger als 2 verschiedene Schätzungen gibt.
   - **Auflösung** (12 s): die Show (siehe unten), danach Wow-Fakt und Wertung jedes Spielers.
   - **Zwischenstand** (6 s) mit Punkten dieser Runde.
   Haben alle abgegeben, geht es sofort weiter. In Auflösung und Zwischenstand hat die Spielleitung einen **Weiter**-Knopf.
4. Nach der letzten Frage: Siegerpodest, Konfetti, Rangliste mit Volltreffern, Münzen und Hub-Punkte, **Revanche** (neuer Raum, die anderen sind eingeladen).

Die Show (Zeitplan in `SHOW` oben im Skript): Avatare fliegen auf den Strahl (0–0,8 s) → Trommelwirbel, Zahl zählt hoch (0,9–3,5 s, große Zahlen logarithmisch, Jahreszahlen ab 400 Jahre vorher) → Lichtbalken fällt mit Tusch (3,55 s) → Nächste leuchten, bei Volltreffer Stempel „VOLLTREFFER!“ + Konfetti (4,05 s) → Fakt und Liste (4,8 s). Wer später dazukommt oder neu lädt (mehr als 6 s nach Phasenbeginn) und wer „Bewegung reduzieren“ eingestellt hat, sieht gleich das Endbild.

Liegen die Schätzungen weit auseinander (größte ÷ kleinste ≥ 30), ist der Strahl **logarithmisch** (steht dann darunter). Zu nah beieinander liegende Avatare rutschen in bis zu 4 Reihen übereinander.

## Wertung (logik.js, `K`)

| | Punkte |
|---|---|
| Platz 1 / 2 / 3 der Frage (am nächsten dran) | 100 / 70 / 50 |
| Platz 4 / 5 / 6 | 35 / 25 / 15 |
| ab Platz 7 (wer geschätzt hat) | 10 |
| 🎯 Volltreffer: höchstens **2 %** daneben | +50 |
| 🎲 Wette richtig (auf einen Platz-1-Schätzer) | Chips × Quote × 10 |
| 🎲 Wette falsch | −Chips × 10 |
| **Finale** (letzte Frage) | alles × 2, auch Wetten |

- **Gleichstand**: gleich weit weg = gleicher Platz (1, 1, 3 …), beide bekommen die vollen Platzpunkte; Wetten auf beide sind richtig.
- **Jahreszahlen** (Einheit „Jahr“): Abstand im Verhältnis zur Zeit bis heute – „1500“ statt „1492“ sind 8 von 534 Jahren = 1,5 % → Volltreffer.
- **Wettquoten**: Abstand jeder Schätzung zur Mitte aller Schätzungen (Median, logarithmisch). Die nächste hat ×2 (Favorit), die äußerste ×5, dazwischen in 0,5er-Schritten. Gleicher Wert = gleiche Quote.
- Gesamtpunkte fallen nie unter 0.
- **Sieger** der Partie: meiste Punkte; Gleichstand oben = Unentschieden (`winner: 'remis'`).
- **Hub-Punkte** = 30 + Spielpunkte ÷ 20, höchstens 120. **Münzen**: Sieger 5 🪙, alle anderen 1 🪙 (nur Live mit mindestens 2 Leuten).
- **Solo**: je Frage 0–100 Punkte. Volltreffer 100, sonst `100 × (1 − |log10(Schätzung ÷ Antwort)|)`, also doppelt/halb so viel ≈ 70, Faktor 10 daneben = 0. Jahreszahlen als „Jahre bis heute“. Höchstens 1.000 je Runde, die beste Runde ist der **Rekord**.

## Ziffernblock

4 × 4 große Tasten: `7 8 9 ⌫ / 4 5 6 Tsd. / 1 2 3 Mio. / , 0 C Mrd.`. Anzeige mit Tausenderpunkten und Wort („1,5 Mrd.“). **Tsd./Mio./Mrd.** nehmen die getippte Zahl mal 1.000 / 1 Mio. / 1 Mrd. (leer = 1 Tsd. usw.). Höchstens 4 Nachkommastellen. Bei Jahreszahl-Fragen sind Komma und Tsd./Mio./Mrd. aus.
Am PC: Ziffern, `,`/`.`, Rücktaste, Entf/Esc (alles löschen), `k` `m` `b` (Tsd./Mio./Mrd.), Enter (abgeben).

## Spielleitung

Nur das Gerät mit `uid == leiter` schaltet die Phasen weiter (Takt alle 500 ms, Transaktion prüft, dass `nr` und `phase` noch stimmen). Es schreibt **nur bei Phasenwechsel**, Countdowns laufen lokal aus `phaseAb`/`phaseBis`. Am Ende der Schätz- und der Wettphase liest die Leitung einmal alle `aktionen` und schreibt das Ergebnis öffentlich in den Raum.
Ist die Leitung gegangen (`weg`) oder 20 s über `phaseBis`, setzt der erste aktive Spieler `leiter` auf sich und macht weiter. Neu laden mitten im Spiel geht: Alles kommt aus dem Raum, die eigene Schätzung/Wette aus dem eigenen `aktionen`-Dokument.
Unter Freunden okay und hier festgehalten: Die Spielleitung kann technisch die verdeckten Schätzungen lesen, bevor sie aufgedeckt werden.

## Raum-Felder (`partien/schaetzclash/liste/{id}`)

| Feld | Inhalt |
|---|---|
| `id` | Raum-Kennung (auch Dokument-Name) |
| `host` | Gastgeber (uid) |
| `leiter` | aktuelle Spielleitung (uid) |
| `players` | uids in Beitrittsreihenfolge (höchstens 16) |
| `info` | `{uid: {name, avatar, farbe}}` |
| `invited` | eingeladene uids |
| `status` | `lobby` → `laeuft` → `fertig` / `abgebrochen` |
| `code` | 4 Großbuchstaben ohne I und O |
| `weg` | uids, die während der Partie gegangen sind |
| `createdAt`, `updatedAt` | ms |
| `winner` | uid oder `remis` (vorher `null`) |
| `einst` | `{fragen: 5/7/10, zeit: Sekunden, kategorien: [ids]}` (leer = alle) |
| `fragen` | Frage-ids der Partie (aus `inhalte.js`) |
| `nr` | aktuelle Frage (0 …) |
| `phase` | `lobby`, `frage`, `wetten`, `aufloesung`, `stand`, `ende` |
| `phaseAb`, `phaseBis` | Beginn / Ende der Phase in ms (bei `frage` inkl. 2,5 s Einblendung) |
| `abgabe` | `{uid: '<nr>-s'}` nach der Schätzung, `'<nr>-w'` nach der Wette – schreibt jeder selbst, damit die Leitung früher weiterschalten kann |
| `schaetzungen` | `{uid: Zahl}` – erst ab der Wettrunde offen |
| `quoten` | `{uid: 2 … 5}` |
| `ergebnis` | Wertung der aktuellen Frage: `{nr, liste: [{uid, wert, platz, abstand, rel, volltreffer, platzPunkte, bonus, wette: {auf, chips, quote, richtig, gewinn} oder null, gesamt}], sieger: [uid], volltreffer, faktor}` |
| `punkte` | `{uid: Gesamtpunkte}` |
| `stats` | `{uid: {abgegeben, volltreffer}}` (für den Spielstand) |

**`aktionen/{uid}`** (verdeckt; schreibt nur der Spieler, lesen er und die Spielleitung): `{nr, wert, ts}` = Schätzung zu Frage `nr`, dazu per merge `{wnr, auf, chips}` = Wette zu Frage `wnr`.
Der Unterordner `geheim` und `chat` werden nicht benutzt.

## Gespeichert

| Wo | Was |
|---|---|
| `spielstand/schaetzclash/spieler/{uid}` | `punkte` (Hub-Punkte), `muenzen`, `siege`, `spiele`, `volltreffer` (Live + Solo), `fragen` (geschätzte Fragen, Live + Solo), `rekord` (bestes Solo-Training), `soloRunden`, `bestePartie` (meiste Spielpunkte in einer Partie), `gezaehlt` (letzte 50 Partie-ids – jede Partie wird genau einmal verbucht) |
| Browser `sc_stand` | Kopie des Spielstands (offline) |
| Browser `sc_einst` | zuletzt benutzte Raum-Einstellungen |
| Browser `sc_zuletzt` | die letzten 150 gespielten Frage-ids (kommen erst wieder, wenn nichts anderes übrig ist) |
| Browser `sc_eh`, `sc_ehEntwurf` | laufende Ein-Handy-Runde (Fortsetzen im Menü) und die Namen |
| Browser `sc_ton` | Ton an/aus |

Im Testmodus heißen alle Schlüssel `sc_demo_…`. Hub-Erfolg „Augenmaß“: 10 Volltreffer (`shared/erfolge.js`).

## Fragen

422 Fragen, jede mit Antwort, Einheit, Wow-Fakt und `stand` (Jahr bei veränderlichen Werten wie Einwohner oder Rekorden, sonst leer). Gerundete Antworten haben `ca` (Auflösung zeigt „ca.“). Brainclash hat eigene Schätzfragen (`brainclash/index.html`, `EST`) – die kommen hier nicht noch einmal vor.

| Kategorie | Fragen |
|---|---|
| 🫀 Körper | 39 |
| 🐾 Tiere | 38 |
| 🌍 Erde & Natur | 36 |
| 🪐 Weltall | 40 |
| 🏛️ Geschichte | 39 |
| 🇩🇪 Deutschland | 40 |
| 🍝 Essen & Trinken | 37 |
| ⚽ Sport | 39 |
| ⚙️ Technik | 42 |
| 🏆 Rekorde | 34 |
| 🧩 Alltag & Kurioses | 38 |

Werte mit `stand` sollten etwa jährlich geprüft werden (Einwohner, Rekorde, Besucherzahlen).

## So fügst du eine Frage hinzu

1. In `schaetzclash/inhalte.js` in `ROH` die passende Kategorie suchen und eine Zeile anhängen:
   `['Wie viele … ungefähr?', 1234, 'Einheit', 'Kurzer Wow-Fakt.', 0, 1],`
   Reihenfolge: Frage, Antwort (Zahl > 0, Punkt als Komma), Einheit, Fakt (höchstens ~120 Zeichen), Stand-Jahr (0 = fester Wert), `1` wenn gerundet (sonst weglassen).
   Jahreszahl-Fragen bekommen die Einheit `'Jahr'`.
2. Nur gesicherte Werte; bei gerundeten Werten „ungefähr“ in die Frage schreiben. Höchstens 4 Nachkommastellen (sonst kann man sie nicht eintippen).
3. `node schaetzclash/inhalte.test.js` – meldet doppelte Fragen, fehlende Felder, nicht eintippbare Antworten.

## So fügst du eine Kategorie hinzu

1. In `inhalte.js` in `KATEGORIEN` einen Eintrag `{id, name, emoji, farbe}` anlegen (`id` nur Kleinbuchstaben, Farbe als `#RRGGBB`).
2. In `ROH` eine Liste mit derselben `id` anlegen, mindestens 10 Fragen.
3. Test laufen lassen. Warteraum und Ein-Handy-Einstellungen zeigen die Kategorie automatisch.

## So änderst du Punkte oder Zeiten

Werte in `K` oben in `logik.js` (`PLATZ_PUNKTE`, `VOLLTREFFER`, `VOLLTREFFER_BONUS`, `CHIP_WERT`, `QUOTE_MIN/MAX`, `FINALE_FAKTOR`, `HUB_…`, `MUENZEN`, `ZEITEN`). Danach `node schaetzclash/logik.test.js` und diese Doku (Abschnitt „Wertung“) anpassen. Show-Zeitplan: `SHOW` oben im Skript von `index.html`.

## Tests

```
node schaetzclash/logik.test.js     # Zahlenformat, Parser, Ziffernblock, Volltreffer-Grenze, Rangfolge,
                                    # Gleichstände, Wettquoten, Wertung, Finale, Solo-Wertung,
                                    # Verbuchen nur einmal, Leitungswechsel, komplette Partie mit 3 Spielern
node schaetzclash/inhalte.test.js   # ≥ 400 Fragen, keine Dopplungen, alle Felder, Antwort > 0 und eintippbar
```

Im Browser: `node tools/lokal-testen.js` → `http://localhost:8080/schaetzclash/?demo` → „Demo-Raum mit Bots“ (echter Ablauf mit 3 Bots, weitere per Knopf bis 16), Solo-Training, Ein Handy für alle.

Beim Bau (10.12.2026) zusätzlich: Syntaxprüfung des Skripts und ein Rauchtest mit nachgebautem Mini-DOM und falscher Uhr (Menü, Solo mit 10 Fragen, Ein-Handy mit Wetten, komplette Demo-Partie mit Bots, Verlassen, Revanche, Scroll nach oben bei Phasenwechsel – 200 Prüfungen grün). Live mit echter Datenbank und echtem Browser noch **nicht** getestet.
