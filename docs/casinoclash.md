# Casinoclash

Spiel im Hub (Partyspiel): **das Casino-Trinkspiel.** 2–10 Leute, jeder am eigenen Handy. Alle laufen
als ihre Hub-Figur per **Joystick** durch ein Neon-Casino und zocken in Runden à 3 Minuten an
**Automaten, Blackjack, Roulette (ein Kessel für alle) und Kugelfall** – nur mit Spielgeld (Chips).
Nach jeder Runde Abrechnung: Wer am meisten gewonnen hat, verteilt die meisten Schlucke.
**Trinkspiel ab 18**; Modus „Ohne Alkohol“ spielt mit Strafpunkten. Kein Chat – geredet wird am Tisch.
Eigene Gestaltung, keine echten Casino-Marken, kein echtes Geld, nichts zu kaufen.

- Planung, Regeln, Kosten, offene Fragen: `docs/casinoclash-plan.md`
- Vertrag zwischen den Bausteinen (Uhr, Karte, Spiele, Spielstand S, Raum, Töne, Grafik): `docs/casinoclash-schnittstellen.md`
- Bauplan aller Partyspiele (Raum, Leitung, Regeln für alle): `docs/partyspiele-bauplan.md`

Stand: **Abschnitt A** (12.12.2026, nur lokal committet, **nicht hochgeladen**, noch keine Hub-Kachel).
Spielbar mit `casinoclash/?demo` (Bots, ohne Datenbank), kurze Runden mit `?demo&schnell` (45 s).
Noch nicht da (Abschnitt B/C): Hub-Kachel, Datenbankregel (`firestore.rules`, Liste der großen
Warteräume), Hub-Erfolge, TV-Ansicht, weitere Spiele (Rakete, Entenrennen, Duelle, Würfeltisch, Poker).

## Für Spieler – kurz

1. **Casino aufmachen** → Code am Tisch zeigen (oder Link/WhatsApp). Die anderen tippen den Code ein.
2. Gastgeber stellt ein: **Runden** 3/5/8 (à 3 Minuten), **Härte** Locker/Normal/Eskalation,
   **Ohne Alkohol**. Dann **Casino öffnen!**
3. Jeder startet mit **1.000 Chips**. Daumen unten links aufsetzen = **Joystick**, laufen.
   Vor einem Automaten/Tisch erscheint rechts **„🎰 Spielen“** (🃏 Hinsetzen, 🎡 Setzen, 🔻 Spielen).
4. Das Spiel öffnet sich als **Platte von unten**; **✕ Aufstehen** bringt den Joystick zurück.
   Roulette-Einsätze bleiben liegen, auch wenn du aufstehst – der Kessel dreht alle 30 s für alle.
5. **Sofort-Schlucke** (landen als Guthaben 🎁 oben): Jackpot 5 · Blackjack 1 · Roulette-Volltreffer 3 ·
   Kugelfall ab 10× 2. Kugel auf 0 = selbst 1 trinken. **Pleite** (< 10 Chips): 2 trinken, dann
   Notkredit 300 Chips (wird am Ende abgezogen) – niemand fliegt raus.
6. Nach 3 Minuten **„Rien ne va plus!“**, dann **Abrechnung**: Platz 1/2/3 verteilen 4/2/1 Schlucke,
   je volle 500 Chips Rundengewinn +1 (höchstens +4), der größte Verlierer trinkt 2.
   Die letzte Runde ist die **💎 Highroller-Runde** (Platz-Schlucke doppelt).
7. **Schlucke verteilen**: Leute antippen (+1), „−“ nimmt zurück, 🎲 zufällig. Geht jederzeit über 🎁
   oben, auch in Teilen – das Spiel läuft weiter.
8. Trifft dich ein Befehl, kommt groß **„Trink 3! – von Kai · Grund“**.
9. Am Ende gewinnt, wer die meisten Chips hat (minus Kredit). Siegerehrung mit Podest, Ehrungen
   (Highroller, Jackpot-Jäger, Pechvogel, Wirt, Durstigster, Zocker) und Kassenbuch. **Nochmal** = neues Casino mit allen.

**Bedienung im Spiel**

| Wo | Was |
|---|---|
| oben links ☰ | Ton, Musik, Rangliste & Verlauf, Regeln, Casino verlassen |
| oben Mitte | Runde x/y und Restzeit (rot blinkend in den letzten 10 s) |
| oben rechts | 🟡 deine Chips · ± Rundengewinn · 🎁 Guthaben zum Verteilen (blinkt) bzw. 🍺 getrunken |
| links oben 📊 | Rangliste und Verlauf |
| rechts oben Mini-Karte | antippen = ganze Halle im Überblick |
| unten links | Joystick (schwebend: wo der Daumen aufsetzt) |
| unten rechts | „Spielen“, sobald du vor einer Station stehst |
| Tastatur (PC) | WASD/Pfeile laufen, E = Spielen, Esc = Aufstehen |

## Dateien

| Datei | Global | Inhalt |
|---|---|---|
| `casinoclash/index.html` | – | Seite: Menü, Warteraum, Casino-Ansicht, Abrechnung, Siegerehrung, Raum, Senden, Chips am Handy |
| `casinoclash/logik.js` | `CCLogik` | Regeln ohne Bildschirm: Phasen, Züge, Schlucke, Pleite, Wertung, Ehrungen |
| `casinoclash/leiter.js` | `CCLeiter` | Spielleitung: Takt, Bots, Figuren, sparsames Schreiben, Leiterwechsel, Hub-Statistik |
| `casinoclash/karte.js` | `CCKarte` | Grundriss in Metern, Stationen, Laufen mit Kollision, Wege (A*) |
| `casinoclash/grafik.js` | `CCGrafik` | Casino-Halle auf `<canvas>`: Licht, Figuren, Effekte, Mini-Karte, Übersicht |
| `casinoclash/steuerung.js` | `CCSteuerung` | schwebender Joystick + WASD |
| `casinoclash/toene.js` | `CCToene` | erzeugte Casino-Töne und Musik (WebAudio, keine Tondateien) |
| `casinoclash/spiele/register.js` | `CCSpiele` | Liste der Casino-Spiele, gemeinsame Helfer, Tonnamen |
| `casinoclash/spiele/automat.js`, `blackjack.js`, `roulette.js`, `kugelfall.js` | – | die Casino-Spiele (melden sich bei CCSpiele an) |
| `casinoclash/demo-db.js` | `DemoDB` | Speicher-Datenbank für `?demo` (Kopie aus Partyclash) |
| `casinoclash/*.test.js`, `spiele/spiele.test.js` | – | Node-Tests (siehe unten) |
| `casinoclash/spiele/test.html`, `grafik-test.html` | – | Testseiten im Browser für Spiele bzw. Halle |

Ladereihenfolge im Browser: core, firebase, games → karte → logik → spiele/register → spiele/* → leiter →
toene → steuerung → grafik → demo-db → Seitenskript.

## Wie ein Abend abläuft (technisch)

- **Phasen** (CCLogik): `einlass` 6 s → `runde` 180 s → `kasse` 3 s → `abrechnung` 18 s → nächste Runde
  oder `ende`. Züge, die in `kasse` noch ankommen (Netz), zählen noch zur Runde.
- **Uhr**: Die Leitung schreibt `leiterZeit`. Jedes Handy merkt sich `versatz = leiterZeit − Date.now()`
  (größte der letzten 10 Proben, neu bei Leiterwechsel) und rechnet mit `jetztL() = Date.now() + versatz`.
- **Spielzug**: Das Casino-Spiel läuft auf dem Handy. `opt.setzen(einsatz)` reserviert den Einsatz
  (`Z.einsatzOffen`), `zug.fertig(gewinn, extra)` schickt `{art:'zug', spiel, station, einsatz, gewinn, extra, r}`
  an die Leitung. Die Leitung deckelt den Gewinn auf `einsatz × quoten[spiel]` (maxQuote des Spiels).
- **Chips am Handy** = Chips laut Leitung + noch nicht bestätigte Züge − Einsätze im Spiel.
  So sieht man Gewinne sofort, auch wenn die Leitung erst in 3 s schreibt.
- **Figuren**: Jedes Handy schickt `lage {x,y,vx,vy,tun}` höchstens alle 2 s (bei Schlucken 0,7 s);
  die Leitung sammelt sie in `fig`. Die Grafik rechnet fremde Figuren mit `x + vx·(jetzt − t)` weiter
  (höchstens 2,5 s) und zieht weich nach.
- **Sparsam schreiben** (Gratistarif!): Leitung höchstens alle 3 s, Phasenwechsel sofort, Schluck-Sachen
  nach 0,8 s, sonst Herzschlag alle 8 s. Bots spielen nur in Takten, die ohnehin schreiben.
  Schätzung: ≈ 1.100 Lesevorgänge und 510 Schreibvorgänge pro Runde (10 Leute), ≈ 6.000 Lesevorgänge pro Abend.
- **Leiterwechsel**: Verlässt die Leitung das Casino oder schweigt sie 16 s, übernimmt der nächste aktive
  echte Spieler (Bots leiten nie).

## Was wo gespeichert wird

| Pfad | Inhalt |
|---|---|
| `partien/casinoclash/liste/{id}` | Raum: players, info, einst, status, code, leiter…, `spiel` (S), `fig`, `ev`, `verarbeitet`, `fehler` |
| `…/{id}/aktionen/{uid}` | `{l:[{n,e}], lage, at}` – nur die Leitung liest mit |
| `spielstand/casinoclash/spieler/{uid}` | punkte, muenzen, siege, spiele, jackpots, besterGewinn, rundenSiege, schluckeVerteilt, gezaehlt |
| Browser | `cc_ab18`, `cc_ton`, `cc_musik`, `cc_stand` (Kopie). Testmodus: `cc_demo_…` |

**Hub-Lohn**: 30 Punkte + Sieg 50 + je Rundensieg 5 (max. 20) + je Jackpot 10 (max. 20), höchstens 120.
Münzen live: Sieger 5 🪙, alle anderen 1 🪙. Partien, die man vor der Siegerehrung verlassen hat,
werden beim nächsten Öffnen nachgetragen (letzte 3 Tage).

## Testen

```
node casinoclash/logik.test.js      Regeln (216 Prüfungen)
node casinoclash/leiter.test.js     Spielleitung: ganze Partien mit Bots, Schreib-Abstände, Leiterwechsel, DemoDB (72 Prüfungen)
node casinoclash/karte.test.js      Karte, Kollision, Wege (998 Prüfungen)
node casinoclash/spiele/spiele.test.js   alle Casino-Spiele (285 Prüfungen, 1 Mio. Runden je Spiel; schnell = 100.000)
```

Im Browser (lokaler Server `node tools/lokal-testen.js`, Port 8080):
`http://localhost:8080/casinoclash/?demo&schnell` – Handybreite prüfen mit
`http://localhost:8080/tools/handy-vorschau.html?seite=casinoclash/?demo&b=360`.
Einzelne Spiele: `casinoclash/spiele/test.html`, Halle: `casinoclash/grafik-test.html`.

## So fügst du … hinzu

- **… ein neues Casino-Spiel**: Datei `casinoclash/spiele/<id>.js` nach dem Vertrag in
  `docs/casinoclash-schnittstellen.md` Abschnitt 4 (Felder `id, name, emoji, regel, anleitung, minEinsatz,
  maxEinsatz, maxQuote`, Funktionen `oeffnen`, `simulieren`, `bot`, optional `rundenende`). In
  `index.html` ein `<script>` dazu und in `SPIEL_KNOPF` den Knopftext. Station(en) in `karte.js`
  (`KARTE.stationen`, Feld `spiel:'<id>'`). Extra-Schlucke (z. B. `{jackpot:true}`) in
  `CCLogik.KONST.EXTRA_SCHLUCKE` und Grundtext in `GRUND` (index.html). Test in `spiele/spiele.test.js`.
- **… eine Station** (noch ein Automat, ein Tisch): Eintrag in `KARTE.stationen` in `karte.js`
  (`id, spiel, name, thema, x, y, b, h, platz, radius`), dann `node casinoclash/karte.test.js`.
- **… einen Ton**: Name in `CCSpiele.TOENE` (register.js) und Erzeugung in `toene.js`.
- **… eine Schluck-Regel**: Zahlen in `CCLogik.KONST` (logik.js), Text in `regelnHTML()` (index.html)
  und in `docs/casinoclash-plan.md`; dann `node casinoclash/logik.test.js`.
- **… eine Ehrung**: `EHRUNGEN` in logik.js (id + Wert-Funktion) und Text in `EHRUNG` (index.html).
- **… eine Einstellung** im Warteraum: `EINST_STD` und `VIEWS.raum` (index.html), auswerten in
  `CCLeiter.startPatch` → `CCLogik.neuesSpiel`.

## Offen (Abschnitt B/C/D)

- Hub-Kachel in `shared/games.js`, Hub-Erfolge in `shared/erfolge.js`.
- `firestore.rules`: `casinoclash` in die Liste großer Warteräume (bis 10 Leute) – **vorher Regeln sichern,
  nur mit Freigabe veröffentlichen**.
- TV-Ansicht, Ein-Handy-Modus, weitere Spiele (siehe Plan Abschnitt 12).
- Name „Casinoclash“ und 5 Runden als Standard noch bestätigen (Plan Abschnitt 14).
