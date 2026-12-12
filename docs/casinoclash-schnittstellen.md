# Casinoclash – Schnittstellen (Vertrag zwischen den Bausteinen)

Gehört zu [casinoclash-plan.md](casinoclash-plan.md) (was das Spiel ist) und
[partyspiele-bauplan.md](partyspiele-bauplan.md) (wie alle Partyspiele gebaut sind).
Vorbild für fast alles ist Partyclash (`partyclash/`, `docs/partyclash-schnittstellen.md`).
Wer einen Baustein ändert, hält sich an diese Schnittstellen – oder ändert dieses Dokument mit.

```
casinoclash/
  index.html          Rahmen: Menü, Warteraum, Casino, Platten, Abrechnung, Ende (Muster partyclash/index.html)
  logik.js            CCLogik     – Regeln: Runden, Chips, Wertung, Schlucke (kein DOM, kein Firebase, kein Math.random)
  logik.test.js       node casinoclash/logik.test.js
  leiter.js           CCLeiter    – Takt der Spielleitung, Bots, Figuren bündeln
  demo-db.js          DemoDB      – Kopie von partyclash/demo-db.js
  karte.js            CCKarte     – Casino-Grundriss als Daten + Laufen/Kollision/Wege (rein, testbar)
  karte.test.js       node casinoclash/karte.test.js
  grafik.js           CCGrafik    – Canvas: Casino, Lichter, Figuren, Effekte
  steuerung.js        CCSteuerung – schwebender Joystick (Touch) + Tastatur
  toene.js            CCToene     – erzeugte Casino-Töne und Musik (WebAudio)
  grafik-test.html    Grafik + Joystick ohne Spiel ausprobieren
  spiele/register.js  CCSpiele    – Register + Helfer
  spiele/<id>.js      je Casino-Spiel eine Datei (automat, blackjack, roulette, kugelfall)
  spiele/spiele.test.js  node casinoclash/spiele/spiele.test.js (Regeln, Auszahlungsquoten)
  spiele/test.html    Spiele einzeln ausprobieren (?spiel=<id>&chips=1000&b=360)
```

Alle Dateien im UMD-Muster
(`if(typeof module!=='undefined'&&module.exports)module.exports=X; else root.X=X;`),
`'use strict'`, Kopfkommentar mit API und „So fügst du … hinzu“, deutsche Namen wie in Partyclash.
Ladereihenfolge im Browser: core/firebase/games → `karte.js` → `logik.js` → `spiele/register.js` →
`spiele/*.js` → `leiter.js` → `toene.js` → `steuerung.js` → `grafik.js` → `demo-db.js` → eigenes Skript.

## 1. Zeit und Zufall

- Alle Zeiten in **ms**. Die Spielleitung schreibt `R.leiterZeit` (ihre Uhr) bei jedem Schreiben; jedes Handy
  merkt sich `versatz = leiterZeit − Date.now()` beim Empfang und benutzt `jetzt() = Date.now() + versatz`.
  Alles Gemeinsame (Rundenuhr, Roulette-Drehungen) läuft über dieses `jetzt()`.
- `logik.js`: kein `Math.random`, Zufall über `S.seed` + `S.zaehler` (wie Partyclash).
- Gemeinsamer Zufall der Runde: `runde.seed` (Zahl). Roulette berechnet daraus Drehzeiten und Zahlen –
  jedes Handy und der TV kommen auf dasselbe Ergebnis, ohne dass dafür geschrieben wird.
- Eigene Spiele (Automat, Blackjack, Kugelfall) bekommen `opt.zufall()` (0…1) vom Rahmen.

## 2. Karte – `CCKarte` (karte.js)

Weltkoordinaten in **Metern**, x nach rechts, y nach unten. Das Casino ist ein Hochformat-Rechteck
(etwa 22 × 30 m), so kompakt, dass man in ≈ 5 s von einer Ecke zur anderen läuft.

```js
CCKarte.KARTE = {
  breite, hoehe,                      // m
  start: {x, y},                      // Eingang (Figuren erscheinen hier, leicht verteilt)
  hindernisse: [{x, y, b, h}],        // Rechtecke (linke obere Ecke), blockieren Figuren
  bereiche: [{id, name, x, y, b, h, art}],   // Teppich-/Bodenzonen für die Grafik (art: 'automaten','tische','kessel','kugelfall','bar','eingang')
  stationen: [{
    id: 'automat-1',                  // eindeutig
    spiel: 'automat',                 // 'automat'|'blackjack'|'roulette'|'kugelfall' (später: 'bar', 'kasse' …)
    name: 'Fruchtgold 1',
    thema: 'frucht',                  // nur Automaten: 'frucht'|'gold'|'weltall'
    x, y, b, h,                       // Rechteck des Möbels (ist zugleich Hindernis – steht AUCH in hindernisse)
    platz: {x, y},                    // Standpunkt davor (frei begehbar), Figur steht dort beim Spielen
    radius: 1.4                       // so nah (m) am platz → „Spielen“-Knopf
  }],
  deko: [{art, x, y, …}]              // Pflanzen, Säulen, Neonschilder … (nur Grafik, optional blockierend über hindernisse)
}
CCKarte.TEMPO           // m/s bei vollem Joystick
CCKarte.FIGUR_R         // Radius der Figur (m) für die Kollision
CCKarte.frei(x, y)                    → bool  (Figur mit Radius passt hin)
CCKarte.bewegen(pos, richtung, dt)    → {x, y}  richtung {x,y} mit Länge 0…1, dt in s;
                                         gleitet an Hindernissen entlang, verlässt nie die Karte
CCKarte.naheStation(x, y)             → station | null  (nächster platz innerhalb radius)
CCKarte.station(id)                   → station | null
CCKarte.weg(von, nach)                → [{x,y}, …]  Wegpunkte um Hindernisse herum (für Bots), [] wenn unmöglich
CCKarte.stationenFuer(spiel)          → [station]
```

Start-Karte (Abschnitt A): 9 Automaten (3 Themen × 3), 2 Blackjack-Tische (je 5 Plätze → je Platz eine
Station `blackjack-1a` … oder eine Station mit großem radius – Entscheidung karte.js, Hauptsache
`spiel:'blackjack'`), 1 großer Roulette-Kessel (mehrere Stationen ringsum, alle `spiel:'roulette'`),
2 Kugelfall-Wände, Eingang, Bar als Deko (Bar-Station kommt in Abschnitt B).

## 3. Spiele – `CCSpiele` (spiele/register.js)

```js
CCSpiele.registrieren(def) → def   // Fehler bei fehlenden Feldern / doppelter id
CCSpiele.liste() / hole(id)
CCSpiele.TOENE                      // erlaubte Tonnamen (siehe 6.) – Objekt {name: Beschreibung}
CCSpiele.EINSAETZE                  // [10, 50, 100, 500, 'alles']
CCSpiele.helfer                     // zufall(seed, ...salz) → rng() 0…1 (mulberry32), mischen, chipsText(n) …
```

Aufbau eines Spiels (`def`):

| Feld | Bedeutung |
|---|---|
| `id, name, emoji, regel, anleitung` | Texte (regel = 1 Satz, anleitung = 2–3 Sätze) |
| `minEinsatz, maxEinsatz` | Grenzen pro Einsatz (maxEinsatz = null → alles) |
| `maxQuote` | höchste mögliche Auszahlung als Vielfaches des Einsatzes (die Leitung deckelt damit) |
| `gemeinsam` | true = alle sehen dasselbe (Roulette) |
| `vollbild` | optional, true = die Platte füllt die ganze Halle (index.html macht sie so hoch wie die Halle, die obere Leiste mit Uhr und Chips bleibt). Das Spiel zeigt dann oben rechts einen großen Knopf „✕ Aufstehen“ (→ `opt.schliessen`). Automat: true |
| `oeffnen(el, opt)` → `{schliessen(), rundenende()}` | Platte in `el` aufbauen (el ist leer, füllt die Breite, Höhe ≈ 55 % des Bildschirms, mindestens 360 px breit benutzbar) |
| `rundenende()` | (am def) offene Züge sofort fair abschließen – auch wenn die Platte zu ist |
| `simulieren(rng, einsatz, wahl)` → `{gewinn, extra, einsatz?}` | reine Regel für Tests/Quoten (ohne Bildschirm). `einsatz` nur, wenn insgesamt mehr gesetzt wurde (Blackjack verdoppelt) |
| `bot(rng, chips, ctx)` → `[{einsatz, gewinn, extra}]` | ein Spielzug für einen Bot (ctx = `{runde, jetzt, station}`). Roulette-Einträge tragen zusätzlich `faellig` (ms, Zeitpunkt der Drehung) und `drehung` (k) – erst dann gutschreiben |

`opt` beim Öffnen:

| Feld | Bedeutung |
|---|---|
| `station` | Station aus der Karte (Automaten: `station.thema`) |
| `chips()` | Chips, die gerade verfügbar sind (lokal, offene Einsätze schon abgezogen) |
| `setzen(einsatz, info)` → `zug \| null` | zieht den Einsatz sofort ab; null = zu wenig Chips oder Runde vorbei |
| `zug.fertig(gewinn, extra)` | GENAU einmal je Zug. `gewinn` = Auszahlung **inkl.** Einsatz (0 = verloren). |
| `zufall()` | 0…1 für eigene Spiele |
| `jetzt()` | Uhr der Leitung (ms) |
| `runde` | `{nr, seed, start, ende}` (ms) – nach `ende` keine neuen Einsätze |
| `ton(name, wert?)`, `vibrieren(ms \| [muster])` | Rückmeldung (`wert` optional, siehe 6.) |
| `schliessen()` | das Spiel möchte die Platte schließen („Aufstehen“) |

`extra` (alles optional, die Logik macht daraus Schlucke):
`{jackpot:true}` (Automat: Gewinn ≥ 200× Einsatz), `{freispiele:true, anzahlFrei}` (Automat: dieser Dreh hat Freispiele
ausgelöst – nur Statistik/Ticker/Effekte, keine Schlucke), `risiko` (Automat: gespielte Risiko-Runden), `{blackjack:true}` (21 aus zwei Karten),
`{volltreffer:true}` (Roulette, einzelne Zahl getroffen), `{null:true}` (Roulette: Kugel auf 0 und
dieser Zug hatte Wetten auf dieser Drehung), `{gross:true, faktor}` (Kugelfall ≥ 10×), `faktor` (Zahl),
`{verdoppelt:true}` (Blackjack), `{zurueck:true}` (Roulette: Wette vor Schluss gelöscht, gewinn = Einsatz – kein Spiel,
keine Schlucke).

Züge je Spiel: Automat 1 Zug je Dreh – **inklusive der ganzen Freispiel-Serie und des Risiko-Spiels**
(`fertig` erst nach der Serie bzw. nach NEHMEN/verlorenem Risiko, bei `schliessen`/`rundenende` sofort mit dem
schon feststehenden Betrag); Kugelfall 1 Zug je Kugel; Blackjack 1 Zug je Hand, **Verdoppeln = zweiter Zug**
(beide werden zusammen abgerechnet); Roulette 1 Zug je gesetztem Chip – `volltreffer`/`null` stehen je
Drehung nur an **einem** Zug des Spielers (keine doppelten Schlucke).

Regeln für alle Spiele:
- Schließen der Platte verwirft nie Einsätze: Automat/Kugelfall/Blackjack rechnen offene Züge sofort zu
  Ende (`fertig`), **Roulette-Wetten bleiben stehen** und werden zur Drehung ausgewertet, auch bei
  geschlossener Platte (das Modul hält sie selbst).
- Roulette-Drehungen: `def.drehungen(runde)` → `[{k, schluss, dreh, zahl}]` (schluss = Wetten zu, dreh =
  Kugel fällt). Erste Drehung 30 s nach Rundenstart, dann alle 30 s; die letzte fällt spätestens 3 s vor
  `runde.ende`. Zahl aus `helfer.zufall(runde.seed, 'roulette', k)`.
- Auszahlungsquoten (über `simulieren`, 1 Mio. Züge im Test): Automat 101–104 % exakt (bewusst besser als im
Casino; maxQuote 1000),  Blackjack mit
  Grundstrategie ≈ 98–100 %, Roulette 97,3 % (europäisch, eine 0), Kugelfall 96–98 % je Risikostufe.
- Einsatz-Knöpfe 10 · 50 · 100 · 500 · Alles, „Nochmal“ mit gleichem Einsatz; Tippflächen ≥ 44 px.

## 4. Spielstand `S` (CCLogik, im Raumdokument unter `spiel`)

Firestore-tauglich (keine Arrays in Arrays, kein undefined).

```js
S = {
  v: 1, seed, zaehler: 0,
  runde: 0, runden: 5,               // runde 1…runden
  haerte: 'normal', ohneAlkohol: false,
  phase: 'einlass',                  // 'einlass' | 'runde' | 'kasse' | 'abrechnung' | 'ende'
  phaseBis: ms,                      // Ende der aktuellen Phase (Uhr der Leitung)
  rundeInfo: {nr, seed, start, ende},// für Spiele und Uhr (ende = Ende der Spielzeit)
  reihenfolge: [uid],                // Beitrittsreihenfolge
  spieler: { [uid]: {
    name, avatar,
    chips: 1000, kredit: 0,          // Vermögen = chips − kredit
    rundeStart: 1000,                // Vermögen zu Rundenbeginn
    gewinn: 0,                       // Netto-Gewinn dieser Runde (ohne Notkredit)
    zuVerteilen: 0, getrunken: 0, verteilt: 0, pleiten: 0,
    statistik: { zuege, einsatz, auszahlung, jackpots, blackjacks, volltreffer, besterZug, rundenSiege, selbst, an: {} }
  }},
  rundenErgebnis: [{uid, gewinn, platz, verteilen, trinken}] | null,   // letzte Abrechnung
  befehle: [{n, von, an, anzahl, grund, strafe?}],  // Trinkbefehle (wie Partyclash)
  log: [{t, art}], n: 0, sieger: null
}
```

Eingaben (`CCLogik.eingabe(S, uid, e, jetzt)` → `{S, ereignisse} | {fehler}`):

| e.art | Inhalt | wann |
|---|---|---|
| `zug` | `{spiel, station, einsatz, gewinn, extra, r}` (r = Rundennummer) | Phasen runde/kasse; gewinn wird auf `einsatz × maxQuote` gedeckelt; Einsatz höchstens die Chips |
| `verteilen` | `{an: {uid: n}}` | jederzeit (Guthaben, auch in Teilen) |
| `kaufen` | `{an: {uid: n}}` – Schlucke mit Chips kaufen, Preis `shopPreis(gekauft, n)` | nur Phase abrechnung (Shop) |
| `schild` | `{anzahl: k}` – Schilde kaufen (1 Schild = 1 abgewehrter Schluck) | nur Phase abrechnung (Shop) |

Weitere API: `neuesSpiel(opt)`, `weiter(S, jetzt)` (Phasenwechsel nach phaseBis), `verteilBedarf`,
`botGuthaben`, `botShop`, `shopPreis`, `rangliste`, `ehrungen`, `KONST` (Zeiten, Schluck-Tabellen, Härtegrade).
Schluck-Regeln: Plan Abschnitt 3 (Platz 3/2/1 gratis, größter Verlierer trinkt 2, Laden + Schild).
Seit 12.12.2026 KEINE Sofort-Schlucke (Extras zählen nur für Statistik/Effekte). Schlucke gibt es nur nach der Runde:
Platz 3/2/1 gratis + Laden ({art:'kaufen',an}, {art:'schild',anzahl}) in der Shop-Phase 'abrechnung' (60 s).

## 5. Raum und Aktionen (Leiter)

Raum `partien/casinoclash/liste/<id>`: Pflichtfelder wie alle Partyspiele, dazu `einst`, `spiel` (S),
`seq`, `verarbeitet {uid:n}`, `fehler`, `ev` (letzte Ereignis-Pakete), `evN`, `leiterZeit`,
`fig {uid: {x, y, vx, vy, t, tun}}` (Figuren, `t` = Uhr der Leitung, `tun` = Stations-id oder '').

`aktionen/{uid}` = `{l: [{n, e}], lage: {x, y, vx, vy, tun}, at}` – `l` = noch nicht bestätigte Eingaben
(n wächst). Die Leitung verarbeitet jede Eingabe mit `n > verarbeitet[uid]` genau einmal; das Handy
streicht bestätigte Einträge aus `l`. Ein Handy schreibt höchstens alle 2 s (Laufen) bzw. sofort nach
≥ 0,7 s bei `verteilen`. Die Leitung schreibt höchstens alle 3 s (sofort bei Phasenwechsel, ≥ 0,8 s bei
Schlucken). Fremde Figuren werden aus `x + vx·(jetzt − t)` weitergerechnet (höchstens 2,5 s) und weich
nachgezogen.

## 6. Töne – `CCToene`

`CCToene.spielen(name, wert?)`, `CCToene.musik(an, {schnell})`, `CCToene.stumm(bool)`, `CCToene.musikStumm(bool)`.
Namen (= `CCSpiele.TOENE`): `klick, chip, walze, walzeStopp, gewinnKlein, gewinnGross, jackpot, verloren,
karte, mischen, kugelRoll, kugelFaellt, stift, fach, muenzen, trink, pleite, rundeStart, rundeEnde, tick, freispiele, streu, ausbreiten, linie`.
`wert` (optional): `stift` = Reihe 0…11 (Tonhöhe), `fach` = Güte 0…1, `chip` = Stapelhöhe, `walze` = Länge
(1 = 2,2 s), `streu` = wie viele Streu-Symbole schon liegen (0…1), `linie` = welche Gewinnlinie (0…1). Unbekannte
Namen werden ignoriert. Alles erzeugt (Oszillatoren/Rauschen), keine Dateien. Ohne Benutzer-Tipp kein Ton (AudioContext erst nach Klick).

## 7. Grafik – `CCGrafik`, Steuerung – `CCSteuerung`

```js
const G = CCGrafik.neu(canvas, {karte, proFrame(dt, jetzt){…}, tv:false})
G.setzeSpieler([{uid, name, avatar}], ichUid)   // avatar → Bild über root.avatarSVG (wie Partyclash)
G.ich({x, y, vx, vy})                           // eigene Figur (jeden Frame aus proFrame)
G.lage(uid, {x, y, vx, vy, t, tun}, jetzt)       // fremde Figur (aus R.fig)
G.blase(uid, text, ms)                          // Blase über dem Kopf („💰 +800“)
G.effekt(art, ort)                              // art: 'gewinn'|'grossgewinn'|'jackpot'|'pleite'|'trink'; ort: {x,y} oder Stations-id
G.markiere(stationId | null)                    // Station in Reichweite leuchtet
G.rundenLicht(art)                              // 'normal' | 'schluss' (letzte 30 s, Lichter blinken) | 'pause'
G.uebersicht(an)                                // ganze Karte zeigen (Mini-Karte groß, TV)
G.miniKarte(el)                                 // kleine Übersichtskarte in el zeichnen (alle Figuren als Punkte)
G.groesse(), G.stopp()

const J = CCSteuerung.joystick(el, {aendern(richtung)})   // schwebend: erscheint, wo der Daumen aufsetzt
J.richtung() → {x, y} (Länge 0…1)   J.aktiv(bool)   J.zerstoeren()     // WASD/Pfeiltasten gehen auch
```

Die Kamera folgt der eigenen Figur (sanft), zeigt in der Breite ≈ 11 m. `prefers-reduced-motion` → weniger
Blinken und Partikel. Canvas mit devicePixelRatio (höchstens 2), Sprites vorgerendert (Partyclash `grafik.js`
als Vorbild für Avatar-Bilder und Zwischenspeicher).
