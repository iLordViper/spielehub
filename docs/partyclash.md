# Partyclash

Spiel im Hub (Partyspiel): **das Party-Brettspiel auf der Partyinsel und in der Neon-Stadt.** 2–10 Leute, jeder am
eigenen Handy. Würfeln, über die Insel laufen, Taler sammeln, Pokale kaufen, nach jeder Runde
ein Minispiel – und Schlucke verteilen. **Trinkspiel ab 18**; Modus „Ohne Alkohol“ spielt mit
Strafpunkten und Aufgaben-Karten. Kein Chat – geredet wird am Tisch.

- Planung und Regeln im Detail: `docs/partyclash-plan.md`
- Vertrag zwischen den Bausteinen (Spielstand S, Eingaben, Ereignisse): `docs/partyclash-schnittstellen.md`
- Bauplan aller Partyspiele (Raum, Leitung, Regeln für alle): `docs/partyspiele-bauplan.md`

Stand: **Abschnitt C** (11.12.2026, Code lokal, wird als **Hub 1.5.0** hochgeladen): 2 Bretter (Partyinsel,
Neon-Stadt), 27 Minispiele, Schluck-Guthaben, neue Brettgrafik, Hub-Kachel, 3 Hub-Erfolge, TV-Ansicht, Nachtragen verpasster Partien,
Datenbankregel bis 10 Leute (**veröffentlicht 11.12.2026, 17:43**), Live-Test bestanden.
Noch nicht da: Ein-Handy-Modus, weitere Bretter (Abschnitt D, siehe „Offen“ unten).

## Für Spieler – kurz

1. **Neue Party** → Code am Tisch zeigen (oder Link/WhatsApp). Die anderen tippen den Code ein.
2. Gastgeber stellt ein: **Runden** 10/15/20/30, **Härte** Locker/Normal/Eskalation,
   **Ohne Alkohol**, **Bonuspokale**, **Brett** (🏝️ Partyinsel oder 🌃 Neon-Stadt). Dann **Party starten**.
   Optional **📺 Fernseher** dazu (siehe „TV-Ansicht“).
3. Alle würfeln um die Reihenfolge. Danach ist reihum jeder dran: **Würfeln** (1–10),
   vorher optional **einen Gegenstand** aus dem Beutel (Doppelwürfel, Goldwürfel, Falle …).
4. An **Kreuzungen** Pfeil auf dem Brett oder Knopf unten antippen. **Laden** 🛒 im Vorbeigehen,
   **Pokal** 🏆 für 20 Taler (dann wandert er weiter), Felder wirken beim Landen.
5. Nach jeder Runde ein **Minispiel** (alle, Team gegen Team, einer gegen alle). Duellfelder
   starten sofort ein **Duell**. Gewinner bekommen Taler und **Schlucke zum Verteilen**.
6. **Schlucke verteilen**: Leute antippen (+1), „−“ nimmt zurück, 🎲 verteilt zufällig. Verdiente
   Schlucke landen als **Guthaben** 🎁 (oben in der Leiste) – das Spiel wartet NICHT auf dich, du
   verteilst nebenbei, auch in Teilen. Was am Rundenende übrig ist, verteilen alle gleichzeitig.
7. Trifft dich ein Befehl, kommt groß **„Trink 3! – von Kai · Grund“** (Ohne Alkohol: Aufgaben-Karte).
8. **💧 Ich setze aus** (oben rechts) geht jederzeit: dann wird bei dir aus jedem Schluck Wasser.
9. Nach der letzten Runde gewinnt, wer die meisten **Pokale** hat (dann Taler). Siegerehrung mit
   Podest, Bonuspokalen, Ehrungen und Trink-Konto. **Nochmal** startet eine neue Party mit allen.

**Bedienung im Spiel**

| Wo | Was |
|---|---|
| Leiste oben | ☰ Menü (Ton, Aussetzen, Rangliste, Regeln, Verlassen) · Runde x/y (🔥 im Endspurt) · eigene 💰/🏆/🍺 · wer dran ist · 💧 Aussetzen |
| Brett | Finger ziehen = verschieben, zwei Finger = zoomen, Feld antippen = Info. 📊 Rangliste & Verlauf, 🗺️ ganzes Brett, 🎯 zurück zur Figur, ⏩ Animation überspringen |
| Unten (Daumenzone) | immer genau das, was du gerade tun kannst – mit Zeitring (Würfeln 15 s, Entscheidungen 10 s, Verteilen 20 s). Läuft die Zeit ab, entscheidet das Spiel für dich |

**📺 TV-Ansicht** (Fernseher, Laptop, Tablet quer): Im Warteraum auf „📺 Fernseher als großes
Spielbrett“ tippen und die Adresse `…/partyclash/?tv=CODE` am Fernseher öffnen (oder nur
`…/partyclash/?tv` und den Code eintippen). Kein Charakter nötig, der Fernseher spielt nicht mit.
Er zeigt: Brett groß (mehr Überblick, größere Namensschilder), oben Runde · was gerade passiert ·
Code · ⛶ Vollbild, rechts wer dran ist (Zugfolge), die Rangliste mit 🏆/💰/🍺 und „Zuletzt
getrunken“. Ereigniskarten und Minispiel-Ergebnisse kommen groß, beim Minispiel eine Titelkarte mit
Regel und wer schon fertig ist, bei Trinkbefehlen „🍻 Prost!“ mit allen Namen. Nach „Nochmal“ geht
der Fernseher automatisch mit in den neuen Raum. Die Handys zeigen weiterhin alles selbst.

Hub: Kachel „Partyclash“ (`shared/games.js`, Werte Punkte/Siege/Partien/Pokale/Minispiel-Siege/
Verteilt) und drei Erfolge (`shared/erfolge.js`): 🏆 **Pokaljäger** (25 Pokale), 🍻 **Wirt des
Abends** (100 Schlucke verteilt), 🎮 **Minispielkönig** (25 Minispiele gewonnen). „Allrounder“
verlangt damit alle 8 Spiele.

Münzen im Hub: nur live mit Freunden, Sieger 5 🪙, alle anderen 1 🪙. Punkte: 30 + 50 bei Sieg +
5 je Pokal (max. 25) + 3 je Minispielsieg (max. 15), höchstens 120.

## Dateien

| Datei | Zweck |
|---|---|
| `partyclash/index.html` | Die Seite: Menü, Warteraum, Spielansicht (Leiste, Brett, Aktionsbereich), Karten, Trinkbefehle, Minispiel-Ablauf, Ergebnis, Töne, Wachhalten, Leiter-Takt, Demo-Bots |
| `partyclash/leiter.js` | `PCLeiter` – alles, was die Spielleitung tut, **ohne Bildschirm** (testbar): Takt, Zeitlimits (Fristen), Bots, Leiterwechsel, Spielstart, Hub-Verbuchen, Animationsdauern |
| `partyclash/grafik.js` | `PCGrafik` – Brett auf `<canvas>`: Meer, Insel, Wege, Felder, Deko (14 Arten), Figuren mit Hub-Avatar, Kamera, Finger, Effekte, Ereignis-Warteschlange |
| `partyclash/logik.js` | `PCLogik` – alle Regeln (fertig, 524 Prüfungen) |
| `partyclash/bretter.js` | `PCBretter` – Bretter: Partyinsel (116 Felder, `stil:'insel'`) und Neon-Stadt (112 Felder, `stil:'stadt'`) mit Umriss, Bereichen, Deko, Ereignissen |
| `partyclash/inhalte.js` | `PCInhalte` – alle Texte (Ereignisse, Räder, Ansagen, Aufgaben-Karten, Ehrungen) |
| `partyclash/minispiele/` | `register.js` (`PCMinispiele`) + 27 Minispiele, Testseite `test.html` |
| `partyclash/demo-db.js` | `DemoDB` – Speicher-Datenbank im Firestore-Format für `?demo` (Kopie von `agentenclash/demo-db.js`) |
| `partyclash/oberflaeche.test.js` | Rauchtest der Oberfläche (siehe Tests) |

Ladereihenfolge in `index.html` (prüft der Rauchtest): `../shared/core.js, firebase.js, games.js` →
`bretter.js, inhalte.js, logik.js` → `minispiele/register.js` + 27 Minispiele → `leiter.js` →
`grafik.js` → `demo-db.js` → Inline-Skript.

## Daten

**Raum** `partien/partyclash/liste/{id}` – Pflichtfelder wie bei allen Partyspielen
(`host, leiter, players, info{uid:{name,avatar}}, invited, status lobby→laeuft→fertig|abgebrochen,
code, weg, createdAt, updatedAt, winner`) plus:

| Feld | Inhalt |
|---|---|
| `einst` | `{runden, haerte, ohneAlkohol, bonuspokale, brett}` – stellt der Gastgeber im Warteraum ein |
| `spiel` | Spielstand **S** aus `PCLogik` (Aufbau: `docs/partyclash-schnittstellen.md`) |
| `seq` | zählt jeden Schreibvorgang der Leitung (Transaktion prüft ihn → nie doppelt schreiben) |
| `verarbeitet` | `{uid: n}` letzte verarbeitete Eingabe je Spieler |
| `fehler` | `{uid: {n, text}}` abgelehnte Eingabe (Hinweis beim Spieler) |
| `ev`, `evN` | die letzten 4 Ereignis-Pakete `[{n, l:[ereignisse]}]` und die Nummer des letzten |
| `ruheBis` | bis wann die Handys noch Animationen abspielen (ms) |
| `frist` | `{key, bis, ges}` Zeitlimit des aktuellen Wartens (Ring in der Anzeige) |
| `leiterSeit` | wann die aktuelle Leitung übernommen hat |
| `nochmal` | id der Folge-Party („Nochmal“) |

**Eingaben** `…/{id}/aktionen/{uid}` = `{n, e, at}` – `e` genau wie `PCLogik.eingabe` sie erwartet.
Das Handy schickt die nächste Eingabe erst, wenn `verarbeitet[uid] ≥ n` (das Dokument hält nur eine).

**Hub-Statistik** `spielstand/partyclash/spieler/{uid}`: `punkte, muenzen, siege, spiele, pokale,
schluckeVerteilt, minispielSiege, gezaehlt` (letzte 50 Partie-ids, gegen Doppelzählung).
Im Testmodus nur in der Demo-Datenbank und im Browser (`pc_demo_stand`).

**Browser**: `pc_ab18` (18+ einmal bestätigt), `pc_ton`, `pc_stand`; Testmodus `pc_demo_…`.

## Spielleitung (Leiter-Takt)

Jedes Handy ruft alle 450 ms `takt()` auf:

1. `PCLeiter.neuerLeiter(R, jetzt)` – ist die Leitung weg (oder hängt sie > 20 s über einer
   abgelaufenen Frist), übernimmt der nächste aktive Spieler per Transaktion (`uebernehmen`).
   Bots leiten nie.
2. Die Leitung liest `aktionen/*` (Abo) und ruft `PCLeiter.leiten(fs, ref, R, akt, jetzt, opt)`:
   - neue Eingaben echter Spieler → `PCLogik.eingabe` (sofort, auch während Animationen),
   - sonst, wenn die Animationen durch sind (`ruheBis`): Bots (`PCLogik.botEingabe`, im Minispiel
     `PCMinispiele.hole(id).bot(seed, stärke)`), Weggegangene und abgelaufene Fristen →
     `PCLogik.zeitAbgelaufen`,
   - die **Bedenkzeit der Bots** zählt ab Beginn der Wartephase (Start der Frist = `frist.bis − frist.ges`),
     nicht ab `ruheBis` – jede Abgabe schiebt `ruheBis` auf „jetzt“, sonst kämen die Bots in
     gleichzeitigen Phasen (Minispiel, Reihenfolge, Verteilen) nur nacheinander dran und verpassten die Frist,
   - neuer Stand + Ereignis-Paket + neue Frist → **ein** `update` per Transaktion (prüft `seq`).
3. Phase `ende` → `status:'fertig'`, `winner`. Jedes Handy verbucht seine Hub-Statistik selbst.

Zeiten stehen in `PCLeiter.ZEIT`, Animationsdauern in `PCLeiter.DAUER` (die Grafik spielt mit
denselben Werten, die Leitung rechnet daraus `ruheBis`).

**Anzeige**: Jedes Handy spielt neue Pakete aus `ev` nacheinander ab (`PCGrafik.abspielen`,
⏩ überspringt). Wer Pakete verpasst hat (Neuladen, gesperrtes Handy), springt direkt zum Stand.
Trinkbefehle an mich (neue Einträge in `S.befehle`) kommen als Vollbild; alle anderen sehen eine
kurze Zeile auf dem Brett. Minispiel: nach den Animationen Titelkarte (~4 s), dann
`PCMinispiele.hole(id).starten(el, {seed, ton, vibrieren, fertig})` im Vollbild, Wert als Eingabe.
Wichtig: `fertig(wert)` beendet ein Minispiel **nicht** – die Seite ruft danach selbst `stopp()`
(sonst laufen Zeichenschleife und Timer unsichtbar weiter). Solange eine Karte steht (z. B. das
Minispiel-Ergebnis), wartet das Trink-Bild, bis sie weg ist.

## So fügst du … hinzu

**… ein Brett:** `bretter.js` („SO FÜGST DU EIN BRETT HINZU“). Neue Deko-Arten zusätzlich in
`PCBretter.DEKO_ARTEN` und in `grafik.js` unter `DEKO` zeichnen (`{boden, zeichne(c,g), anim?}`,
Anleitung im Kopf von `grafik.js`). Farben kommen aus `thema` des Bretts. Die Brett-Auswahl im
Warteraum baut sich von selbst aus `PCBretter.liste` (Name, Emoji, `beschreibung` als Hinweis).

**… ein Minispiel:** `minispiele/register.js` („SO BAUST DU EIN NEUES MINISPIEL“), Datei unter
`minispiele/`, dann in `index.html` **und** `minispiele/test.html` ein `<script>` dazu und in
`oberflaeche.test.js` die Liste `SOLL`/`SKRIPTE` ergänzen. Neue Tonnamen in
`PCMinispiele.TOENE` brauchen ein Rezept in `TOENE` (index.html) – der Rauchtest prüft das.

**… ein Ereignis:** Brett-Ereignis = nur Daten in `bretter.js` (ereignisse + wirkungen) und Text in
`inhalte.js` (`BRETT_EREIGNISSE`). Rundenereignis: `logik.js` (`KONST.RUNDEN_EREIGNISSE`,
Wirkung) + Text in `inhalte.js`. Die Karte auf dem Brett zeigt `titel/emoji/text` automatisch.

**… einen Gegenstand:** `logik.js` („SO FÜGST DU EINEN GEGENSTAND HINZU“). Die Oberfläche liest
`KONST.GEGENSTAENDE` (Laden, Beutel, Würfel-Auswahl). Neues Ziel (`ziel`) außer
`'zahl' | 'spieler' | 'feld'` → in `entscheidung()` (index.html, Fall `wuerfeln`) eine Auswahl bauen.

**… eine neue Entscheidung (offen.art):** Logik in `logik.js`, dann in `index.html` einen `case` in
`entscheidung()` und einen Text in `ARTEN_ZUSCHAUEN`, in `oberflaeche.test.js` die Liste
`OFFEN_ARTEN` und die Funktion `menschZug` ergänzen.

**… einen Ton:** `TOENE` in index.html (`name:(t1,r)=>…`, t1 = Oszillator, r = Rauschen).

**… ein Zeitlimit ändern:** `ZEIT` in `leiter.js`.

**… etwas zur TV-Ansicht:** Abschnitt „13. TV-Ansicht“ in index.html. Leiste = `tvBarHTML()`,
Seitenleiste = `tvPanelHTML()`, Trink-Bild = `tvTrinkZeichnen()`, Warteraum = `tvRaumHTML()`,
Code-Eingabe = `tvStartHTML()`. Aussehen: CSS-Block „TV-Ansicht“ (`body.tv …`). Das Brett
bekommt `tv:true` (grafik.js: Kamera weiter weg, Schriftfaktor 1,45).

## TV-Ansicht – wie sie funktioniert

- `?tv=CODE` → `boot()` meldet nur anonym an (kein Charakter, keine Statistik, keine Präsenz) und
  sucht mit `tvSuchen()` den neuesten offenen Raum mit diesem Code. Danach `oeffneRaum()` wie am
  Handy, aber ohne das Abo auf `aktionen/{uid}`.
- Der Fernseher ist **kein Mitspieler**: `takt()` leitet nur, wer in `players` steht – der
  Fernseher schreibt also nie etwas. Kosten: 1 Lesevorgang je Raum-Änderung (wie ein Handy).
- `Z.tv` schaltet um: Leiste, Seitenleiste (statt Aktionsbereich), Minispiele werden nicht
  gestartet (`miniSteuern`), Trinkbefehle aller Spieler sammeln sich in `Z.trinkListe` und
  verschwinden nach 5,5 s von selbst. Das Trink-Bild wartet wie am Handy, bis eine Karte fertig ist.
- **Testmodus:** `?demo` hat keine geteilten Räume. Darum schaltet „📺 TV-Ansicht testen“
  (Spielmenü) bzw. „📺 Fernseher …“ → „Hier ausprobieren“ (Warteraum) dieselbe Seite um, 📱 schaltet
  zurück. Die Bots spielen weiter, deine eigenen Züge macht dann die Zeit.
- Rauchtest: `oberflaeche.test.js` spielt eine ganze Partie in der TV-Ansicht und prüft den
  TV-Start ohne passenden Raum.

## Tests

```
node partyclash/oberflaeche.test.js       # Oberfläche: Syntax, Ladereihenfolge, Töne, Deko, Aktionsbereich,
                                          # Leitung mit DemoDB (2 Handys + Bots, Leiterwechsel),
                                          # ganze ?demo-Partie der ECHTEN Seite in einer Schein-Umgebung
node partyclash/logik.test.js
node partyclash/bretter.test.js
node partyclash/inhalte.test.js
node partyclash/minispiele/minispiele.test.js
```

Im Browser (Server: `node tools/lokal-testen.js`, Port 8080):

- `http://localhost:8080/partyclash/?demo` – Demo-Party: du + 3 Bots, im Warteraum „+ 1 Bot“ /
  „Auffüllen (10)“, Bots per ✕ entfernen. Alles läuft im Browser, nichts wird gespeichert.
- `http://localhost:8080/tools/handy-vorschau.html?seite=partyclash/?demo` – im Handy-Rahmen.
- `http://localhost:8080/partyclash/minispiele/test.html` – jedes Minispiel einzeln
  (`?spiel=<id>&seed=<zahl>`).

## Browser-Prüfung 11.12.2026 (Handy-Vorschau 375 px, Minispiele auch 360 px)

Ganze Demo-Partien gespielt (10 Leute / 15 Runden angespielt, 4 Leute / 10 Runden bis zur
Siegerehrung), alle 6 Minispiele gesehen. Gefunden und behoben:

- **Bots verpassten Minispiele:** jede Abgabe startete die Bot-Bedenkzeit neu → bei 9 Bots liefen sie
  nacheinander und die Frist war um (Ergebnis „–“). Jetzt ab Phasenbeginn gerechnet (`leiter.js`).
  Test: 1 Handy + 9 Bots, ganze Partie, kein Bot ohne Wert (vorher 69 Ausfälle in 14 Minispielen).
- **Minispiele liefen nach dem Ende weiter** (Zeichenschleife + Timer, ~1000 Fehler pro Partie, Akku):
  `index.html` ruft jetzt nach `fertig` `stopp()`. Test: nach der Partie keine Minispiel-Schleife mehr
  (vorher 8–9).
- **Trink-Bild verdeckte das Minispiel-Ergebnis:** wartet jetzt, bis die Karte weg ist.
- **Namensschilder am Start** (10 Figuren auf einem Feld) waren ein unlesbarer Haufen: bei mehr als
  3 Figuren auf einem Feld nur noch die aktive und die eigene; Schilder auf einem Feld werden gestapelt.
- Ticker lief unter „⏩ Weiter“; Warteraum-Titel war abgeschnitten (jetzt „Warteraum“); „Du ist dran“ →
  „Du bist dran“; Trink-Konto-Tabelle: Symbole als Spaltenköpfe + Legende, lange Namen mit „…“.

## Die 27 Minispiele (Stand Feinschliff 12.12.2026)

| Datei | Spiel | Arten | Dauer | Wertung |
|---|---|---|---|---|
| `zapfmeister.js` | 🍺 Zapfmeister | alle, team, duell | 30 s | Abstand zum Eichstrich, niedrig besser |
| `ampelstart.js` | 🚦 Ampelstart | alle, team, duell | 25 s | Reaktionszeit, niedrig besser |
| `bierdeckelturm.js` | 🟫 Bierdeckelturm | alle, team, duell | 30 s | Turmhöhe, hoch besser |
| `huetchenspiel.js` | 🥤 Hütchenspiel | alle, team, duell | 45 s | Punkte, hoch besser |
| `farbchaos.js` | 🎨 Farbchaos | alle, team, duell | 30 s | Punkte, hoch besser |
| `mutprobe.js` | 💣 Mutprobe | alle, team, duell | 30 s | so lange wie möglich halten, hoch besser |
| `kronkorken.js` | 🪙 Kronkorken-Schnippen | alle, team | 30 s | 3 Wische, je 0–100 (nah an der Kante, runter = 0) |
| `kopfrechnen.js` | 🧮 Kopfrechnen-Sprint | alle, team, einer | 30 s | richtig +1, falsch −1 (nie unter 0), 4 Antwortknöpfe |
| `memoryblitz.js` | 🧠 Memoryblitz | alle, team, einer | 45 s | 3×3-Leuchtfolge, jede Stufe +1 Kachel, 2 Herzen |
| `kreis.js` | ⭕ Perfekter Kreis | alle, duell | 25 s | Rundheit in %, 2 Versuche, der bessere zählt |
| `dartpfeil.js` | 🎯 Dartpfeil | alle, duell, team | 30 s | 3 Pfeile, wackelndes Fadenkreuz, Bull 50 |
| `revolverduell.js` | 🤠 Revolverduell | duell, alle, einer | 35 s | Holster halten, bei „ZIEH!“ schießen; Schnitt aus 3 (Fehlstart 1500 ms), niedrig besser |
| `tauziehen.js` | 💪 Tauziehen | alle, team, einer | 15 s | Tipps auf ZIEH! (mehrere Finger, Dauerfeuer-Schutz 35 ms/Finger), gegen einen Schatten-Gegner (nur Optik), hoch besser |
| `stoppuhr.js` | ⏱️ Stoppuhr | alle, duell, team | 40 s | 3 Zielzeiten 3–9 s, Uhr nach 1,5 s verdeckt; Summe der Abweichungen (je max. 2,5 s), niedrig besser |
| `zahlensuche.js` | 🔢 Zahlensuche | alle, einer, duell | 45 s | 25 Bierdeckel 1–25 der Reihe nach, falsch +1 s; Zeit, niedrig besser (unfertig: 45 s + 2 s je fehlender Zahl) |
| `bierpong.js` | 🏓 Becherwurf | alle, duell, team | 30 s | nach oben wischen (Tempo = Weite, Schräge = Richtung), Seitenwind; Treffer, hoch besser |
| `fliegenklatsche.js` | 🪰 Fliegenklatsche | alle, team, einer | 25 s | Fliege +1, Biene −2 (nie unter 0), wird zum Ende schneller |
| `fingerlabyrinth.js` | 🌀 Fingerlabyrinth | alle, duell | 40 s | Finger ohne Loslassen vom START zum 🍺, Wand = zurück zum letzten ⭐; Zeit, niedrig besser |
| `schnellquiz.js` | ❓ Schnellquiz | alle, team, einer | 42 s | 6 Fragen aus 155 (eigener Katalog in der Datei), richtig 100 + bis 100 Tempo, hoch besser |
| `paare.js` | 🃏 Paare finden | alle, team | 45 s | 4×4 Bierdeckel, 8 Paare; Zeit, niedrig besser (unfertig: 50 s + 5 s je fehlendem Paar) |
| `glaeserzaehlen.js` | 🍺 Gläser zählen | alle, team, einer | 36 s | 6 Runden Tablett aufblitzen lassen, nur 🍺 zählen; genau 100, ±1 = 50, + Tempo |
| `rhythmus.js` | 🥁 Takt halten | alle, team, duell | 28 s | Noten im Takt (84–132 bpm, Tempowechsel, Pause) im Ring treffen: Perfekt ≤ 60 ms 100, Gut ≤ 130 ms 50, Serienbonus, Leer-Tipp −20; hoch besser |
| `nuechterntest.js` | 🚶 Nüchtern-Test | alle, einer, duell | 25 s | Figur mit dem Finger auf der kurvigen Linie halten; Anteil auf der Linie ×1000, hoch besser |
| `tresor.js` | 🔐 Tresorknacken | alle, team, einer | 30 s | Zahlenschloss im Kreis drehen, rechts/links/rechts, 0,4 s halten rastet ein; Zeit, niedrig besser (nicht offen: 40 s + 10 s je fehlender Zahl) |
| `schattenraetsel.js` | 👤 Schattenrätsel | alle, team, einer | 30 s | welcher von 4 Schatten gehört zum Bild (165 Emoji in 13 Formgruppen); richtig +1 (Serie +2), falsch −1 |
| `buchstabensalat.js` | 🔤 Buchstabensalat | alle, team, einer | 40 s | verwürfeltes Wort (228 Wörter ohne Doppellösung) antippen; 100 + Tempobonus je Wort |
| `tablett.js` | 🍽️ Tablett balancieren | alle, duell, einer | 25 s | Finger als Joystick hält den Schwerpunkt im Grünen, Rempler werden stärker, 3 Gläser weg = vorbei; Zehntelsekunden + 20 je Glas (nur wer durchhält) |

Genaues steht im Kopfkommentar jeder Datei. Noch auf dem echten Handy nachzustellen: die
Wischstärke beim Kronkorken (`CM_PRO_HOEHE` in kronkorken.js, mit der Maus fällt er zu leicht runter) und
beim Becherwurf (`TEMPO_NORMAL` in bierpong.js – in CALAMITAS war ein ruhiger Wisch „zu kurz“, ein
Maus-Ruck „zu weit“ – am 12.12. von 2,4 auf 2,0 gesenkt), Fliegen-Trefferradius (`TREFF_R`), Blitzzeiten bei
Gläser zählen (`STUFEN`). Neu dazu (12.12.): Takt halten (Touch-Verzögerung, `VORLAUF`), Nüchtern-Test
(`TOLERANZ`, End-Tempo), Tresor (`HYSTERESE`, Halten 0,4 s), Tablett (`INSTAB`, `STOSS_KRAFT`, `JOY_R`),
Schattenrätsel (Emoji, die als Schatten auf iOS/Android zu ähnlich aussehen, aus `GRUPPEN` streichen).

## Feinschliff 12.12.2026 (vor dem Upload von 1.5.0)

- **Schluck-Guthaben statt Warten**: Schlucke aus Schluckfeld, Glücksrad und Ereignissen blockieren den
  Zug nicht mehr (vorher bis zu 20 s Warten für alle). Sie landen als 🎁 Guthaben oben in der Leiste
  (antippen springt zum Feld) und werden nebenbei verteilt – ganz oder in Teilen, auch während Animationen
  und nach dem eigenen Minispiel. Rest am Rundenende in der Phase „verteilen“ (alle gleichzeitig, 20 s).
  Bots verteilen ihr Guthaben ~0,7 s nach den Animationen (`PCLogik.botGuthaben` über leiter.js).
- **Zeiten**: Laden 15 s statt 10 s (`ZEIT.laden`); 5 s vor Ablauf der eigenen Entscheidung vibriert das Handy einmal.
- **Grafik** (nur grafik.js, Kopfkommentar „OPTIK“, Stellschrauben `FX`, `SONDER`, `MIP`, `FELD_DY`):
  plastische Feld-Plättchen (vorgezeichnet in 3 Auflösungen), Sonderfelder mit Charakter (Start-Flaggen,
  Laden-Markise, Bank-Münzstapel, Teleport-Wirbel), neue Spielsteine mit Sockel, Hüpfer mit Ducken/Strecken,
  aktive Figur mit Lichtkegel, saubere Auffächerung bis 10 Figuren; Würfel fliegt mit Drall und prallt auf,
  Landen mit Funken in Feldfarbe, Münzen fliegen, Pokal mit Strahlen + Konfetti, Pech mit Vignette,
  Teleport-Wirbel, Bierschaum-Blasen; Weg-Vorschau (Goldschein auf erreichbaren Feldern, erst nach dem
  Aufdecken des Wurfs), große pulsierende Kreuzungspfeile über den Zielfeldern; Insel mit Brandung und Glitzern,
  Stadt mit flackernden Fensterlichtern. Trotzdem 12–50 % weniger Canvas-Aufrufe je Bild als vorher.
  Während einer Kreuzungswahl läuft der Ruhe-Takt mit ~25 fps (`FX.wahlTakt`, 80 = wie früher).
- **6 neue Minispiele** (siehe Tabelle), jetzt 27.
- Kleinkram: Zahlensuche „Als Nächstes“ bricht nicht mehr um, Becherwurf-Hinweis überdeckt den Titel nicht mehr.
- Geprüft: alle Tests grün, CALAMITAS 360 px (6 neue Minispiele, Partyinsel + Neon-Stadt mit neuer
  Grafik, Guthaben-Feld, Kreuzungspfeil am Brett antippen).
Alle Stellschrauben stehen jeweils oben in der Datei unter „SO ÄNDERST DU …“.

## Browser-Prüfung Abschnitt B (11.12.2026, CALAMITAS)

- TV-Ansicht im Testmodus (Fenster 1302×709): Warteraum (Code groß, Adresse, Partyvolk), Spiel mit
  Leiste, Zugfolge, Rangliste, Minispiel-Titelkarte (Team Blau/Rot) und „Prost!“-Bild – keine
  Konsolenfehler. Danach geändert: Kamera am TV weiter weg (fast ganzes Brett), Krone im Warteraum
  neben dem Bild, zwei Kopfzeilen gekürzt (brachen um).
- Die 6 neuen Minispiele in `test.html` bei 360 px: Start, Spielbild, Bedienung unten.

## Live-Test 11.12.2026 (echte Datenbank, CALAMITAS)

Regeln vorher gesichert (`spielehub-sicherungen/2026-12-11_firestore-regeln-vor-partyclash`), dann
veröffentlicht. 10 Testspieler als Tabs (localhost, 127.0.0.1–.9, je eigenes anonymes Konto, Profil nur
lokal), Fernseher auf 127.0.0.20 mit `?tv=CODE`. Ein Hilfsskript spielte die Tabs (nicht im Projekt).

- ✅ 10 Leute treten bei (Nr. 9 und 10 dank neuer Regel), 7 verlassen den Warteraum, Gastgeber bleibt.
- ✅ Ganze Partie (3 Spieler, 10 Runden) mit Reihenfolge, Laden, Kreuzungen, Duell, Minispielen,
  Verteilen, Bonuspokalen, Siegerehrung. Hub-Verbuchen: Sieger 105 ⭐ + 5 🪙, sonst 1 🪙.
- ✅ Leiterwechsel: Gastgeber-Takt angehalten → ein anderes Handy übernahm, Partie lief weiter
  (in Hintergrund-Tabs erst nach ~90 s, weil Chrome deren Zeitgeber drosselt – auf benutzten
  Handys greift die 20-s-Regel).
- ✅ TV: Warteraum, Spiel, Minispiel-Ergebnis, Trinkliste, **Neuladen mitten im Spiel**, Siegerehrung
  und „Nochmal“ (Fernseher folgte selbst in den neuen Raum).
- 🔧 Gefunden und behoben: Rangliste am TV schob die Seitenleiste breiter (Raster ohne
  Mindestbreite 0) → `grid-template-columns:minmax(0,1fr)`.
- 🔧 Gefunden und behoben: Ein Tab, der eine Weile nicht zu sehen war, spielte danach **alle**
  verpassten Ereignisse in Echtzeit nach (bei uns noch das Minispiel aus Runde 3, als die Partie
  schon vorbei war) – so lange konnte man selbst nichts tun. Jetzt springt grafik.js bei verstecktem
  Tab, bei mehr als 15 s Rückstand oder beim Zurückkommen (> 3 s) sofort auf den Stand
  (`RUECKSTAND_MAX`); der Rauchtest prüft es.
- Aufgeräumt: beide Räume samt `aktionen`, 3 Spielstände, 11 Präsenz-Einträge, 11 anonyme Konten
  (jeweils per Server-Abfrage gegengeprüft).
- Hinweis: Wer die App vor der Siegerehrung schloss, bekam keine Hub-Punkte → in Abschnitt C behoben
  (`nachtragen()`, siehe unten).

## Abschnitt C (11.12.2026)

**Neon-Stadt 🌃** (`bretter.js`, Kommentarblock „Die Neon-Stadt“): Kneipenviertel bei Nacht am Fluss,
112 Felder, Feldtypen fast genau wie auf der Partyinsel verteilt. Hauptrunde 58 Felder + 4 Abzweige:

| Abzweig | Kreuzung → zurück | Besonderheit |
|---|---|---|
| Ufer | f5 → f11 (6 länger) | Uferpromenade, Partyboot, Hafenbrücke |
| Taxi | f13 → f45 (13 kürzer) | Maut 3 Taler am Taxistand f69 (an die Bank); wer weniger hat, bekommt das Taxi nicht angeboten |
| Hinterhof | f16 → f23 (6 länger) | Kellerbar, U-Bahn-Station f93 = Teleporter |
| Club | f35 → f41 (8 länger) | Warteschlange, Club Nachtfalter, Tanzfläche, viele Schluck-/Shotfelder |

Läden: Kiosk f3 und Späti f28 (verschiedenes Sortiment), Bank: Spielhalle f47, 13 Pokalfelder.
17 eigene Ereignisse (Präfix `ns_`: Türsteher, Polizeikontrolle, Platzregen, Happy Hour, Taxi,
Letzte Bahn, Stromausfall, Karaoke, Döner, Schaufenster, Flohmarkt, Rechnung, Straßenmusik, Aufs Haus,
Barkeeper, Rubbellos, Scherben) – Texte in `inhalte.js`, Wirkungen nur aus vorhandenen Bausteinen.

**Grafik:** Brett-Feld `stil` (`'insel'` Standard, `'stadt'`) – `grafik.js` zeichnet dann Asphalt,
Häuserblöcke, Fluss mit Spiegelungen und Wege in Bereichsfarbe; Felder leuchten in ihrer Farbe.
13 neue Deko-Arten (hochhaus, neonschild, laterne, taxi, kiosk, nachtclub, bar, baum, brunnen, ubahn,
bruecke, spielhalle, partyboot) mit dezenter Animation (Leuchtreklame, Fenster, Laser), bei
„weniger Bewegung“ still. Anleitung „So fügst du einen Brett-Stil hinzu“ im Kopf von grafik.js.
Brett-abhängige Texte in index.html: `mautText()` (🌉 1 Schluck / 🚕 3 Taler, `mautSymbol` im Brett),
`bankName()` (Hafenwirt / Spielhalle).

**9 neue Minispiele** (Tabelle oben) – jetzt 21, davon 8 mit „1 gegen alle“.

**Nachtragen** (`nachtragen()` in index.html): Fertige Partys der letzten 3 Tage, deren Siegerehrung
man verpasst hat (App zu, Akku leer), werden beim nächsten Öffnen von Partyclash gutgeschrieben
(Meldung „Party nachgetragen“). Doppelt zählen verhindert `gezaehlt`.

**TV:** Rangliste zeigt Werte unter dem Namen (in schmalen Seitenleisten war der Name sonst nur „K…“).

**Tests:** logik 679 (u. a. 36 Bot-Partien auf der Neon-Stadt mit 2–10 Leuten, alle Härten, alle
Abzweige und Ereignisse), bretter 335, inhalte 429, minispiele 667, oberflaeche 424 (zusätzlich
ganze Demo-Partien auf der Neon-Stadt: 10 Leute Eskalation und 6 Leute TV, Nachtragen).
**Browser (CALAMITAS, 360–375 px):** alle 9 neuen Minispiele, Brettwahl im Warteraum, Neon-Stadt
am Handy (nah und ganzes Brett) und als TV mit 10 Leuten – keine Fehler.

## Offen (Abschnitt D und später)

- Am echten Handy einstellen: Wischstärken (Kronkorken, Becherwurf), siehe Minispiel-Tabelle.
- Ein-Handy-Modus, weitere Bretter (Après-Ski-Hütte, Geisterschloss …), Minispiele bis 30+,
  siehe `docs/partyclash-plan.md` Abschnitt 12.
