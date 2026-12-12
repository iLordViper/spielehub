# Casinoclash

Spiel im Hub (Partyspiel): **das Casino-Trinkspiel.** 2–10 Leute, jeder am eigenen Handy. Alle laufen
als ihre Hub-Figur per **Joystick** durch ein Neon-Casino und zocken in Runden à 3 Minuten an
**Automaten, Blackjack, Roulette (ein Kessel für alle) und Kugelfall** – nur mit Spielgeld (Chips).
Nach jeder Runde 1 Minute Shop-Phase: Platz 1/2/3 verteilt Schlucke gratis, weitere Schlucke und 🛡️ Schilde kauft man mit Chips.
**Trinkspiel ab 18**; Modus „Ohne Alkohol“ spielt mit Strafpunkten. Kein Chat – geredet wird am Tisch.
Eigene Gestaltung, keine echten Casino-Marken, kein echtes Geld, nichts zu kaufen.

- Planung, Regeln, Kosten, offene Fragen: `docs/casinoclash-plan.md`
- Vertrag zwischen den Bausteinen (Uhr, Karte, Spiele, Spielstand S, Raum, Töne, Grafik): `docs/casinoclash-schnittstellen.md`
- Bauplan aller Partyspiele (Raum, Leitung, Regeln für alle): `docs/partyspiele-bauplan.md`

Stand: **Hub 1.6.0** (12.12.2026) – live im Hub mit Kachel, Erfolgen und Datenbankregel; Live-Test mit
3 Testspielern bestanden (ganze Partie, Shop, Schild, Neuladen mitten in der Runde, Hub-Gutschrift).
Demo mit Bots: `casinoclash/?demo`, kurze Runden mit `?schnell` (45 s Runde, 30 s Shop).

## Für Spieler – kurz

1. **Casino aufmachen** → Code am Tisch zeigen (oder Link/WhatsApp). Die anderen tippen den Code ein.
2. Gastgeber stellt ein: **Runden** 3/5/8 (à 3 Minuten), **Härte** Locker/Normal/Eskalation,
   **Ohne Alkohol**. Dann **Casino öffnen!**
3. Jeder startet mit **1.000 Chips**. Daumen unten links aufsetzen = **Joystick**, laufen.
   Vor einem Automaten/Tisch erscheint rechts **„🎰 Spielen“** (🃏 Hinsetzen, 🎡 Setzen, 🔻 Spielen).
4. Das Spiel öffnet sich als **Platte von unten**; **✕ Aufstehen** bringt den Joystick zurück.
   Roulette-Einsätze bleiben liegen, auch wenn du aufstehst – der Kessel dreht alle 30 s für alle.
5. **Keine Sofort-Schlucke**: Jackpots, Freispiele, Blackjack usw. bringen nur Chips. **Pleite** (< 10 Chips):
   Notkredit 300 Chips (wird am Ende abgezogen) – niemand fliegt raus.
6. Nach 3 Minuten **„Rien ne va plus!“**, dann **1 Minute Shop-Phase** (Phase `abrechnung`) – nur hier
   gibt es Schlucke: Platz 1/2/3 verteilt 3/2/1 **gratis**, der größte Verlierer trinkt 2.
   - 🛒 **Schlucke kaufen**: Leute antippen; erst werden die Gratis-Schlucke verbraucht, jeder weitere kostet Chips –
     pro Runde steigend 100, 200, 300 … (`CCLogik.KONST.SHOP.preisJe`, `CCLogik.shopPreis`). Eingabe `{art:'kaufen',an:{uid:n}}`.
   - 🛡️ **Schild**: 1 Schild = 1 abgewehrter Schluck (stapelbar, gilt für alle Schlucke, auch Verlierer), Preis
     genauso steigend mit eigenem Zähler. Eingabe `{art:'schild',anzahl:k}`. Ereignis `abgewehrt`.
   - Gekaufte Chips fehlen am Ende in der Wertung. Wer im Laden alles ausgibt, bekommt zum Rundenstart den Notkredit.
   - Bots kaufen auch ein (`CCLogik.botShop`, Chance `ZEIT.botLaden` in leiter.js).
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
| `casinoclash/tv.js` | `CCTV` | TV-Ansicht `?tv=CODE` (nur lesen): Rangliste, Halle, Uhr, Einblendungen, Shop-Phase, Siegerehrung |
| `casinoclash/*.test.js`, `spiele/spiele.test.js` | – | Node-Tests (siehe unten) |
| `casinoclash/spiele/test.html`, `grafik-test.html` | – | Testseiten im Browser für Spiele bzw. Halle |

Ladereihenfolge im Browser: core, firebase, games → karte → logik → spiele/register → spiele/* → leiter →
toene → steuerung → grafik → demo-db → tv → Seitenskript.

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
node casinoclash/logik.test.js      Regeln inkl. Shop und Schild (241 Prüfungen)
node casinoclash/leiter.test.js     Spielleitung: ganze Partien mit Bots, Schreib-Abstände, Leiterwechsel, DemoDB, Bots im Laden (75 Prüfungen)
node casinoclash/karte.test.js      Karte, Kollision, Wege (998 Prüfungen)
node casinoclash/spiele/spiele.test.js   alle Casino-Spiele inkl. 5-Walzen-Automat, Freispiele, Rückfluss 101–104 % (319 Prüfungen, 1 Mio. Runden je Spiel; schnell = 100.000)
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
  (`KARTE.stationen`, Feld `spiel:'<id>'`). Extras (z. B. `{jackpot:true}`) bringen seit 12.12.2026 keine Schlucke
  (`CCLogik.KONST.EXTRA_SCHLUCKE` ist leer – Schlucke nur in der Rundenwertung). Test in `spiele/spiele.test.js`.
- **… eine Station** (noch ein Automat, ein Tisch): Eintrag in `KARTE.stationen` in `karte.js`
  (`id, spiel, name, thema, x, y, b, h, platz, radius`), dann `node casinoclash/karte.test.js`.
- **… einen Ton**: Name in `CCSpiele.TOENE` (register.js) und Erzeugung in `toene.js`.
- **… eine Schluck-Regel**: Zahlen in `CCLogik.KONST` (logik.js), Text in `regelnHTML()` (index.html)
  und in `docs/casinoclash-plan.md`; dann `node casinoclash/logik.test.js`.
- **… eine Ehrung**: `EHRUNGEN` in logik.js (id + Wert-Funktion) und Text in `EHRUNG` (index.html).
- **… eine Einstellung** im Warteraum: `EINST_STD` und `VIEWS.raum` (index.html), auswerten in
  `CCLeiter.startPatch` → `CCLogik.neuesSpiel`.

## TV-Ansicht

**📺 Das ganze Casino groß auf Fernseher oder Laptop** (Querformat, große Schrift). Der Fernseher spielt
nicht mit und **schreibt nichts in die Datenbank** – gespielt wird am Handy.

**So startest du sie**
- Im Warteraum sieht der Gastgeber unter dem Code die Zeile **„📺 TV-Ansicht“** mit *Öffnen* und *Kopieren*.
  Die Adresse `…/casinoclash/?tv=CODE` am Fernseher/Laptop öffnen (oder nur `…/casinoclash/?tv` und dort den
  Code eintippen). Geht im Warteraum und mitten im Spiel; ein gerade beendetes Casino (≤ 30 Min.) zeigt die Siegerehrung.
- ⛶ = Vollbild, 🔇/🔉/🎷 = Ton aus / leise Effekte / Effekte + Musik (Standard: aus, gemerkt in `cc_tv_ton`).
- Nach **„Nochmal“** am Handy wechselt der Fernseher von selbst ins neue Casino.
- **Testmodus:** `casinoclash/?demo&tv` (kurz: `?demo&tv&schnell`). Weil es ohne Datenbank nur einen Tab gibt,
  legt die TV-Ansicht dann selbst ein Demo-Casino in der DemoDB an: 7 Bots treten bei, nach ~3 s startet es
  (3 Runden), geleitet mit dem echten `CCLeiter.leiten` von der uid `demo-leitung` (spielt nicht mit). 25 s nach
  der Siegerehrung kommt automatisch „Nochmal“. Der Warteraum-Knopf öffnet im Testmodus genau das im neuen Tab.

**Was sie zeigt**
| Wo | Was |
|---|---|
| oben | Logo · Runde x/y (💎 Highroller) · Uhr der Phase (Einlass, Restzeit, Kasse, Shop – rot blinkend in den letzten 10 s) · Hinweis zur Phase · Code zum Mitspielen · Ton · Vollbild; darunter ein Fortschrittsbalken |
| links | Rangliste: Platz, Avatar (Ring in der Figurfarbe), Chips gesamt (Chips − Kredit), ± Rundengewinn, 🍺 getrunken, 🛡️ Schilde, 🎁 offen, Kredit. Zeilen rutschen weich an ihren Platz, Stand blitzt grün/rot |
| Mitte | die Halle mit allen Figuren (`CCGrafik` mit `tv:true` = ganze Karte, größere Namen), Blasen „💰 +800“, Effekte |
| rechts | Gerade im Casino (wie viele an 🎰 🃏 🎡 🔻 / laufen), Rekorde (größter Gewinn, Jackpots, Pleiten, Schlucke), Verlauf |
| Einblendungen | Karte in der Mitte: Rundenstart, „Rien ne va plus!“, **JACKPOT** (+ Konfetti). Leisten oben: ★ Freispiele ★, 🍺 Trinken, 🛡️ „X wehrt … ab“, 💸 Pleite |
| Shop-Phase | Blatt über der Halle: Rundenergebnis (Platz, ± Gewinn, 🎁/🍺, 🛒 gekauft, 🛡️), Prost-Liste der Phase, Laden live, Countdown |
| Ende | Siegerehrung: Podest, Ehrungen, Kassenbuch |

Breiten: ab 1100 px drei Spalten, 760–1100 px ohne rechte Spalte, darunter nur Halle. Geprüft bei 1280×720,
1920×1080 und ~750 px Breite.

**Wie sie funktioniert**: `index.html` → `boot()` → `CCTV.starten({...})` (Weiche `Q.has('tv')`, alle Hilfen als
Parameter: `verbinden`, `pfad`, `ehrungen`, `gruende`, im Testmodus `quoten`, `botNamen`). `tv.js` meldet sich
nur anonym an (`HubFirebase.start`), sucht den Raum per `where('code','==',CODE)` und liest ihn per `onSnapshot`
(1 Lesevorgang je Raum-Änderung, wie ein Handy). Uhr wie am Handy (`versatz` aus `leiterZeit`), Figuren aus
`R.fig` über `G.lage()`, Ereignisse aus `R.ev` (nur neue Pakete, nach einer Lücke ohne Effekte).

**So fügst du ein neues Element hinzu** (alles in `casinoclash/tv.js`, Kopfkommentar dort)
- *Einblendung für ein Ereignis*: in `beiEreignis()` einen `case` für `e.art` (Ereignisse aus `logik.js`/`ev.push`)
  und darin `banner(text, art, uid)` (Leiste), `karte(html, ms, art)` (große Karte) oder `verlauf(text, uid)`.
  Farbe der Leiste: CSS `.tvbn.<art>` im Block `STIL`.
- *Wert in der Rangliste*: `zeileNeu()` (HTML) und `rangZeichnen()` (Text setzen, nur bei Änderung).
- *Kachel rechts*: `rechtsHTML()`. *Shop-Phase / Siegerehrung*: `abrHTML()` / `endeHTML()`.
- *Neue Phase*: `phaseText()` (Leiste), `phaseWechsel()` (Karte), `tick()` (Uhr, Licht, Musik).
- Zeiten und Grenzen (Anzeigedauer, wie viele Leisten …): `CCTV.KONST`.

## Wiedereinstieg

Lädt ein Handy mitten in der Partie neu (oder wird die Seite neu geöffnet), geht es **automatisch** zurück
in die laufende Partie – einmal pro Laden, nur wenn genau eine Partie läuft, man sie nicht verlassen hat und
sie in den letzten 10 Minuten aktiv war (index.html, `onSnapshot` der eigenen Partien, `Z.autoReinGeprueft`).

## Offen (Abschnitt D, später)

- **Bar mit Glücksbringern** (Plan Abschnitt 7: Kleeblatt, Sonnenbrille, Glücksmagnet, „Runde schmeißen“) –
  passt gut als zweite Spalte in den Laden der Shop-Phase.
- Weitere Spiele: Rakete, Entenrennen, Duelle, Würfeltisch, Poker light; zweites Casino.
- Ein-Handy-Modus. Prüfung auf einem echten Mittelklasse-Handy (Ruckeln, Akku).
