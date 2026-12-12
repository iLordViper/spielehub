# Partyclash – Schnittstellen (Vertrag zwischen den Bausteinen)

Gehört zu [partyclash-plan.md](partyclash-plan.md) (was das Spiel ist) und
[partyspiele-bauplan.md](partyspiele-bauplan.md) (wie alle Partyspiele gebaut sind).
Wer einen Baustein ändert, hält sich an diese Schnittstellen – oder ändert dieses
Dokument mit.

```
partyclash/
  logik.js          PCLogik      – reine Regeln (kein DOM, kein Firebase, kein Math.random)
  logik.test.js     node partyclash/logik.test.js
  bretter.js        PCBretter    – Bretter als Daten
  bretter.test.js   node partyclash/bretter.test.js (Erreichbarkeit, Sackgassen, Pflichtfelder)
  inhalte.js        PCInhalte    – Ereignistexte, Glücksräder, Aufgaben-Karten
  minispiele/       PCMinispiele – Register + je Minispiel eine Datei
  minispiele/test.html           Minispiele einzeln ausprobieren (?spiel=<id>)
  grafik.js         PCGrafik     – Brett, Figuren, Effekte (Canvas)
  demo-db.js        DemoDB       – Speicher-Firestore für ?demo (Kopie von agentenclash/demo-db.js)
  index.html        Rahmen, Raum, Leiter-Takt, Bots
```

Alle Dateien im UMD-Muster wie `puttclash/physik.js`
(`if(typeof module!=='undefined'&&module.exports)module.exports=X; else root.X=X;`).

## 1. Zufall

Kein `Math.random` in `logik.js` und `bretter.js`. Zufall kommt aus dem Spielstand:
`S.seed` (Zahl) und `S.zaehler` (wird bei jedem Zufallswurf erhöht). Hilfsfunktion
`PCLogik.zufall(S)` → Zahl 0…1 (z. B. mulberry32(seed + zaehler)), erhöht `S.zaehler`.
Dadurch kommt bei gleichem Stand und gleicher Eingabe immer dasselbe heraus
(Tests, Bots, Leiterwechsel).

## 2. Spielstand `S` (liegt im Raumdokument unter `spiel`)

Muss **Firestore-tauglich** sein: nur Objekte, Zahlen, Strings, Booleans, `null`,
einfache Arrays – **keine Arrays in Arrays**, kein `undefined`, keine Funktionen.

```js
S = {
  v: 1,                       // Formatversion
  brett: 'partyinsel',
  seed: 12345, zaehler: 0,
  runde: 0, runden: 15,       // runde ist 0 während 'reihenfolge', danach 1…runden
  haerte: 'normal',           // 'locker' | 'normal' | 'eskalation'
  ohneAlkohol: false,
  bonuspokale: true,          // Bonuspokale am Ende (im Warteraum abschaltbar)
  phase: 'reihenfolge',       // 'reihenfolge' | 'zug' | 'minispiel' | 'verteilen' | 'ende'
  reihenfolge: [uid, …],      // Zugreihenfolge (vor dem Auswürfeln: Beitrittsreihenfolge)
  startWurf: { [uid]: 1…10 }, // Würfe um die Reihenfolge
  dran: 0,                    // Index in reihenfolge (Phase 'zug')
  spieler: { [uid]: {
    name, avatar,             // aus dem Profil (avatar = Objekt wie im Hub, sonst null)
    feld: 'f0',               // Feld-id
    taler: 10, pokale: 0,
    beutel: ['doppelwuerfel'],// Gegenstände, max 3 (gleiche dürfen mehrfach drin sein)
    schild: 0, spiegel: 0,    // aktive Schutzeffekte (Anzahl, max 3)
    zuVerteilen: 0,           // Schluck-Guthaben: noch zu verteilen (jederzeit, Rest am Rundenende)
    getrunken: 0, verteilt: 0,
    farbe: 'blau'|'rot'|'neutral',  // Feldfarbe nach dem letzten Zug (für Minispiel-Teams)
    statistik: { felder, minispielSiege, duelleGewonnen, pokaleGekauft,
                 selbst,          // vom Spiel selbst getrunken (Felder, Maut …)
                 an: {[uid]: n} },// an wen wie viel verteilt (Ehrung „Rachsüchtigster“)
    aussetzer: false          // „Ich setze aus 💧“ – Befehle bekommen wasser:true, zählen aber weiter
  }},
  pokalFeld: 'f37',
  fallen: { [feldId]: uid },
  sperren: { [feldId]: bisRunde },  // gesperrte Abzweige (z. B. Vulkan), gesperrt solange runde < bisRunde
  bank: 0,
  rundenEreignis: null | 'happyhour' | 'platztausch' | 'grosszuegig' | 'eiszeit' | 'talerregen' | 'exrunde',
  naechstesEreignis: 4,       // Runde des nächsten Rundenereignisses
  offen: null | {             // Entscheidung, auf die gerade gewartet wird (nur in Phase 'zug')
    uid, art,                 // 'wuerfeln' | 'weg' | 'laden' | 'pokal' | 'verteilen' | 'duellGegner' | 'rad'
    optionen: [...],          // wuerfeln: nutzbare Gegenstand-ids · weg: Feld-ids · laden: Gegenstand-ids
                              // pokal: [true,false] · verteilen/duellGegner: uids · rad: Segment-ids
    preis?,                   // pokal: 20
    anzahl?,                  // verteilen: so viele Schlucke genau verteilen
    quelle?,                  // rad: 'glueck' | 'pech' | 'shot'
    bis: Zeitstempel | null   // setzt index.html (Zeitlimit), Logik ignoriert es
  },
  zug: null | { uid, wurf, rest, pfad: ['f3','f4',…], stufe:'wuerfeln'|'laufen'|'feld'|'ende', pruefen:[…] },
  minispiel: null | { id, art: 'alle'|'team'|'einer'|'duell', besser:'hoch'|'niedrig', seed,
                      teams: {blau:[uid],rot:[uid]} | null,   // auch bei 'einer' gesetzt
                      einer: uid|null, teilnehmer: [uid],     // Duell: nur die zwei
                      ergebnisse: {[uid]: Zahl|null},          // null = nichts abgegeben
                      einsatz: null | {taler, schlucke} },     // nur Duell
  letztesMinispiel: null | { id, art, platzierung: [{uid, platz, wert}] },  // für die Ergebnis-Anzeige
  minispielListe: [ {id, arten:[…], besser} ],  // aus neuesSpiel (PCMinispiele.liste())
  minispielVerlauf: [id, …],                    // die letzten 3 (werden möglichst nicht wiederholt)
  befehle: [ { n, von, an, anzahl, grund,       // letzte 30 Schluck-Befehle, n = laufende Nummer
               strafe?, karte?,                 // nur ohneAlkohol: strafe:true, karte 0…999 → PCInhalte.aufgabe(karte)
               wasser?, gespiegelt? } ],        // Empfänger setzt aus / Befehl kam über einen Spiegel zurück
                                                // von = null → vom Spiel (Feld, Maut, Shotrad …)
  log: [ { n, text, art } ],                      // letzte 40 Einträge fürs Ereignisprotokoll
  n: 0,                                           // Zähler für befehle/log
  bonus: [ {bonus:'minispiel'|'laeufer'|'wirt', uids:[uid], wert} ],  // erst bei 'ende'
  sieger: null | uid | 'remis'                    // erst bei 'ende'
}
```

## 3. `PCLogik` – Funktionen

```js
PCLogik.KONST                       // POKAL_PREIS 20, BEUTEL_MAX 3, START_TALER 10, RUNDEN [10,15,20,30],
                                    // MINI_TALER [10,5,3], MINI_SCHLUCKE [4,2,1], LETZTER_TRINKT 1,
                                    // TEAM, EINER, GRUPPE, DUELL, BLAU, ROT, SHOT_WERT 3, EX_WERT 5 …
                                    // HAERTE {locker:{faktor,max,shotfeld,ex,abstand}, normal:{…}, eskalation:{…}},
                                    // GEGENSTAENDE {id:{name, emoji, preis, ziel, text}},
                                    // RUNDEN_EREIGNISSE, GLUECKSRAD, PECHRAD, SHOTRAD, FELDTYPEN, GRUENDE
PCLogik.WIRKUNGEN                   // Bausteine für Brett-Ereignisse (siehe 4.)
PCLogik.neuesSpiel({brett, spieler:[{uid,name,avatar}], runden, haerte, ohneAlkohol, seed,
                    minispiele:[{id, arten, besser}], bonuspokale}) -> S   // wirft Fehler bei <2 / >10 Spielern
PCLogik.eingabe(S, uid, e) -> { S: neuerStand, ereignisse: [...] } | { fehler: 'text' }
PCLogik.botEingabe(S, uid) -> e | null          // sinnvolle Eingabe für einen Bot, falls er gerade erwartet wird
PCLogik.wartetAuf(S) -> [uid, …]                // wessen Eingabe gerade gebraucht wird
PCLogik.zeitAbgelaufen(S, uid) -> e | null      // Standard-Eingabe, wenn das Zeitlimit abläuft (immer gültig)
PCLogik.minispielWerten(S) -> { S, ereignisse } | {fehler}  // Zeit um: fehlende Werte = schlechtester Platz
PCLogik.rangliste(S) -> [{uid, platz, pokale, taler}]       // Pokale, dann Taler; gleich = gleicher Platz
PCLogik.ehrungen(S) -> [{id:'durstig'|'wirt'|'rache'|'pokaljaeger'|'duellant', uids, wert}]
PCLogik.verteilBedarf(S, uid) -> Zahl            // wie viele Schlucke uid gerade verteilen kann (Guthaben)
PCLogik.botGuthaben(S, uid) -> Eingabe|null      // Bot verteilt Guthaben mitten im Spiel
PCLogik.entfernung(brett|id, von, nach) -> Zahl  // kleinste Schrittzahl (−1 = unerreichbar)
PCLogik.zufall(S) -> 0…1
```

`eingabe` verändert `S` **nicht** (gibt eine Kopie zurück); `botEingabe`, `zeitAbgelaufen`,
`wartetAuf` verändern `S` auch nicht. Eingaben `e`:

| e.art | wann | Inhalt |
|---|---|---|
| `wuerfeln` | Phase reihenfolge (alle gleichzeitig) und zug (wer dran ist) | `{art:'wuerfeln', gegenstand?:id, ziel?:…}` – höchstens **ein** Gegenstand vor dem Wurf; `ziel` je nach `KONST.GEGENSTAENDE[id].ziel`: Goldwürfel Zahl 1–10, Talermagnet uid, Falle Feld-id |
| `weg` | an Kreuzung | `{art:'weg', nach:feldId}` |
| `laden` | Laden betreten (vorbei oder drauf) | `{art:'laden', kauf:id|null}` |
| `pokal` | Pokalfeld betreten | `{art:'pokal', kaufen:true|false}` |
| `verteilen` | jederzeit mit Guthaben (Phasen zug, minispiel, verteilen) | `{art:'verteilen', an:{uid:anzahl,…}}` (Summe 1 … `verteilBedarf`, Rest bleibt; locker: je Person ≤ 2) |
| `duellGegner` | Duellfeld | `{art:'duellGegner', uid}` |
| `rad` | Glücks-/Pech-/Shotrad drehen | `{art:'rad'}` (Ergebnis aus zufall) |
| `minispiel` | Phase minispiel | `{art:'minispiel', wert:Zahl|null}` (null = nichts abgegeben) |
| `aussetzen` | jederzeit, jeder Spieler | `{art:'aussetzen', an:true|false}` („Ich setze aus 💧“) |
| `weiter` | Ansagen bestätigen (nur Leiter, optional) | `{art:'weiter'}` – wird angenommen, ändert nichts |

(Geändert 11.12.2026: die früher geplanten eigenen Entscheidungen `falle`/`ziel` gibt es nicht –
das Ziel steht direkt in der `wuerfeln`-Eingabe.)

`ereignisse` beschreiben, was passiert ist – für Animation und Töne:
`{art:'wurf', uid, zahl, wuerfel:[…], zweck:'reihenfolge'|'zug'}`, `{art:'reihenfolge', reihenfolge}`,
`{art:'dran', uid}`, `{art:'schritt', uid, feld, rest}`, `{art:'maut', uid, feld}`, `{art:'feld', uid, feld, typ}`,
`{art:'taler', uid, delta, grund}`, `{art:'pokal', uid}`, `{art:'pokalWandert', feld}`, `{art:'pokalZuTeuer', uid}`,
`{art:'kauf', uid, id, preis}`, `{art:'ladenZu', uid, grund:'voll'|'pleite'}`, `{art:'bank', uid, delta, bank}`,
`{art:'bankKassiert', uid, taler}`, `{art:'trink', n, von, an, anzahl, grund, strafe, karte, wasser}`,
`{art:'schild', uid, von, anzahl}`, `{art:'spiegel', uid, von, anzahl}`, `{art:'schutz', uid, schild, spiegel}`,
`{art:'verteilt', uid, an}`, `{art:'wasserpause', uid}`, `{art:'rad', uid, quelle, ergebnis}`,
`{art:'gegenstand', uid, id, ziel}` (benutzt), `{art:'gegenstandErhalten', uid, id}`, `{art:'gegenstandWeg', uid, id}`,
`{art:'beutelVoll', uid, id}`, `{art:'falle', uid, von, feld}`, `{art:'teleport', uid, von, nach, grund}`,
`{art:'tausch', a, b}`, `{art:'brettEreignis', uid, id}`, `{art:'sperre', feld, bis}`, `{art:'wasserfeld', uid}`,
`{art:'duell', uid, gegner}`, `{art:'phase', phase}`, `{art:'runde', runde, ereignis, endspurt}`, `{art:'endspurt'}`,
`{art:'minispielStart', id, art2, teams, einer, teilnehmer}`, `{art:'minispielWert', uid}`,
`{art:'minispielErgebnis', id, art2, platzierung:[{uid, platz, wert}]}`, `{art:'zugEnde', uid}`,
`{art:'aussetzen', uid, an}`, `{art:'bonuspokal', bonus, uids, wert}`, `{art:'ende', sieger}`.

Ablauf: Phase `reihenfolge` → `zug` (dran 0…n−1, jeweils würfeln → laufen mit offenen
Entscheidungen → Feld) → `minispiel` (Auswahl nach Feldfarben) → `verteilen` (alle mit
`zuVerteilen>0` gleichzeitig; ohne Schlucke wird die Phase übersprungen) → nächste Runde oder `ende`.
**Schluck-Guthaben** (seit 12.12.2026): Im Zug verdiente Schlucke (Schluckfeld, Glücksrad, Ereignisse)
landen in `zuVerteilen` und blockieren den Zug NICHT mehr. Der Spieler schickt `{art:'verteilen'}`
jederzeit in den Phasen `zug`/`minispiel` (auch nur einen Teil, Summe 1…verteilBedarf); der Rest wird
in Phase `verteilen` am Rundenende verteilt. `offen.art='verteilen'` kommt nicht mehr vor (die
Oberfläche kann es aus alten Ständen noch). Bots verteilen ihr Guthaben über `PCLogik.botGuthaben`
(leiter.js, ~0,7 s nach den Animationen). Locker-Deckel: Rest = verteilBedarf − verteilt, d. h. auch
Teil-Verteilen umgeht „höchstens 2 je Person“ nicht.
**Duell sofort** (entschieden 11.12.2026): Duellfeld → `duellGegner` → Phase `minispiel` mit
`art:'duell'` und nur zwei `teilnehmer` → danach zurück in Phase `zug`, der Zug endet.

Minispiel-Auswahl: `S.minispiel.id` wählt die Logik aus einer übergebenen Liste
erlaubter ids (`PCLogik.neuesSpiel(...{minispiele:[{id, arten:['alle',…], besser:'hoch'|'niedrig'}]})`
bzw. im Stand `S.minispielListe`), damit logik.js die Minispiel-Dateien nicht kennen muss.
`besser` ist Pflicht für die richtige Wertung (fehlt es: 'hoch'). Art nach Feldfarben:
beide Farben vertreten → `team` (Neutrale füllen das kleinere Team auf), ein Team hat dann nur
1 Spieler → `einer`, sonst `alle`; unter 3 Spielern immer `alle`. Gibt es kein Minispiel für die
Art, wird `alle` gespielt.

## 4. `PCBretter`

```js
PCBretter.liste -> [{id, name, emoji, beschreibung}]     // Eigenschaft; Test-Bretter (test:true) fehlen hier
PCBretter.hole(id) -> {
  id, name, emoji, beschreibung, groesse:{b, h},     // Weltkoordinaten (Partyinsel 2400 × 1800)
  thema: { wasser, sand, gras, …, felder:{typ:farbe} },  // Farben für grafik.js
  umriss: [ {x, y}, … ],              // Umriss des Bretts (Insel bzw. Stadtgebiet, Vieleck)
  stil: 'insel' | 'stadt',            // optional (Standard 'insel'): wie grafik.js den Boden zeichnet
  mautSymbol: '🌉',                   // optional: Emoji für Maut-Anzeigen (Neon-Stadt 🚕)
  felder: [ { id:'f0', x, y, typ, nach:['f1'], bereich, name?, maut?, sortiment? } ],
                                      // nach = mögliche nächste Felder (Einbahn)
                                      // maut = {schlucke?, taler?} – zahlt, wer das Feld betritt
                                      // sortiment = Gegenstand-ids (nur Laden)
  start: 'f0',
  pokalKandidaten: ['f12', …],        // nur blaue Felder
  bereiche: { [id]: {name, emoji} },  // Gegenden (strand, vulkan, bucht …)
  deko: [ { art:'palme'|'vulkan'|…, x, y, g } ],             // nur Grafik, Arten: PCBretter.DEKO_ARTEN
  ereignisse: [ id, … ],              // Brett-Ereignisse (Texte in PCInhalte.BRETT_EREIGNISSE)
  wirkungen: { [id]: [ {art:'taler'|'trinken'|'verteilen'|'sperre'|'teleport'|'pokalWandert'|
                        'gegenstand'|'vomFuehrenden'|'schild'|'spiegel'|'ex'|'rad', …} ] }
}
PCBretter.registrieren(brett)  /  PCBretter.feld(brett, id)  /  PCBretter.vorgaenger(brett, id)
PCBretter.FELDTYPEN  /  PCBretter.DEKO_ARTEN
```
Feldtypen: `start, blau, rot, schluck, shot, ereignis, glueck, pech, duell, laden, bank, teleport`.
Das Pokalfeld ist **kein** Feldtyp: der Pokal liegt auf einem blauen Feld aus `pokalKandidaten`.
Regel (präzisiert 11.12.2026): **Laden und Pokal** werden beim **Betreten** angeboten – im
Vorbeigehen und beim Landen; das Anhalten zum Kaufen kostet **keinen zusätzlichen** Schritt,
das Feld selbst zählt aber normal mit. Die **Bank** kassiert 2 Taler von jedem, der
**vorbeiläuft**; wer **genau landet**, bekommt die ganze Bank. Kreuzungen sind kein eigenes
Feld: ein Feld mit mehreren `nach`-Einträgen.

## 4a. `PCInhalte`

```js
PCInhalte.RUNDEN_EREIGNISSE / BRETT_EREIGNISSE / GLUECKSRAD / PECHRAD / SHOTRAD
                                    // {id:{titel, emoji, text, textOhne?, textNormal?, textEskalation?}}
PCInhalte.GRUENDE[grund]            // {emoji, mit, ohne} – Text zu befehl.grund
PCInhalte.FELDTYPEN / BONUSPOKALE / EHRUNGEN / ANSAGEN / AUFGABEN
PCInhalte.text(eintrag, S)          // passender Text (ohne Alkohol / Härte)
PCInhalte.fuellen(vorlage, werte)   // {name}, {von}, {n}, {schlucke} … ersetzen
PCInhalte.schluckWort(n, ohneAlkohol), PCInhalte.aufgabe(befehl.karte)
```

## 5. `PCMinispiele`

```js
PCMinispiele.registrieren({
  id: 'zapfmeister', name: 'Zapfmeister', emoji: '🍺',
  arten: ['alle','team','duell'],      // wofür es taugt
  dauer: 30,                           // Sekunden Spielzeit (ohne Einleitung)
  besser: 'hoch' | 'niedrig',          // höherer Wert besser? (Zeit = niedrig)
  regel: 'Halten bis zum Strich – nicht überlaufen!',   // ein Satz
  anleitung: '…',                      // 2–3 Sätze für die Titelkarte
  starten(el, opt) -> { stopp() }      // opt: {seed, ton(name), vibrieren(ms), fertig(wert), ohneCountdown?}
  bot(seed, staerke 0…1) -> wert       // plausibler Wert für Bots in ?demo (1 = sehr gut)
  // optional (die ersten 6 Minispiele haben alle):
  format(wert) -> 'Text',              // für Ranglisten, z. B. '412 ms' (Standard String(wert))
  schlechtester: Zahl,                 // Wert für Abbruch/„nichts abgegeben“ (Standard 0 bzw. 999999)
  bereich: [min, max],                 // mögliche Werte (Tests prüfen Bot-Werte darin)
  aufgabe(seed) -> {…}                 // reine Daten der Aufgabe (gleicher seed = gleiche Aufgabe)
});
PCMinispiele.liste() / PCMinispiele.hole(id)
PCMinispiele.TOENE                     // {name: Beschreibung} – alle Tonnamen für opt.ton
PCMinispiele.helfer                    // gemeinsame Helfer (Zufall, Sitzung, Canvas, Zeiger …)
```
`starten` zeichnet in das übergebene Element (füllt es, Handy hochkant, Daumen-tauglich),
ruft `opt.fertig(wert)` **genau einmal** auf und räumt bei `stopp()` alles ab (Timer,
Listener, Animation); **nach `stopp()` kommt kein `fertig` mehr**. `fertig` beendet das Minispiel **nicht** –
die Seite ruft nach `fertig` selbst `stopp()` (index.html, miniLos). Zufall nur aus `opt.seed`, damit alle
Spieler dieselbe Aufgabe bekommen. Keine Bilder von außen, Töne über `opt.ton`.
Fehlstart/Abbruch → schlechtester sinnvoller Wert, nicht `null`.

**Zeiten (geändert 11.12.2026):** `dauer` ist die reine Spielzeit. Davor zeigt das Minispiel
selbst ein 3-2-1-LOS (≈ 2 s, entfällt mit `opt.ohneCountdown: true`, falls index.html schon
einen Countdown zeigt), danach 1,7 s das Ergebnis groß – erst dann kommt `fertig`. Also
`fertig` spätestens nach ≈ `dauer` + 4 s; eine Notbremse liefert spätestens nach `dauer` + 12 s
einen Wert. Wer früher fertig ist (Fehler, Explosion), meldet früher.

**Einbau:** `minispiele/register.js` vor allen Minispiel-Dateien laden. Das Element `el`
sollte hochkant ≈ 360–430 px breit sein und den Bildschirm unter der Kopfleiste füllen
(feste Höhe, z. B. `position:absolute; inset:…`), das Minispiel setzt `touch-action:none`.
`starten` darf „lose“ aufgerufen werden (`const f = def.starten; f(el, opt)`).
Tonnamen: siehe `PCMinispiele.TOENE` bzw. Kopf von `minispiele/register.js`.
Ausprobieren: `partyclash/minispiele/test.html?spiel=<id>&seed=<n>`,
Prüfen: `node partyclash/minispiele/minispiele.test.js`.

## 6. Raum (index.html)

`partien/partyclash/liste/<id>` mit den Pflichtfeldern aus dem Bauplan Partyspiele
(host, leiter, players, info, invited, status, code, weg, createdAt, updatedAt, winner)
plus `einst: {runden, haerte, ohneAlkohol, brett}` und `spiel: S`.
Eingaben schreiben Spieler nach `aktionen/{uid}` als `{n, e, at}`; der Leiter liest sie,
ruft `PCLogik.eingabe` auf und schreibt den neuen `spiel`-Stand in **einem** Schreibvorgang.
Bots (nur ?demo) gibt der Leiter selbst über `PCLogik.botEingabe` ein.
