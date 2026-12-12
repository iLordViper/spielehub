# Spielplan Casinoclash 🎰 – das Casino-Trinkspiel (Entwurf 12.12.2026)

> Stand 12.12.2026: **Planung**, noch nichts gebaut. Wünsche und Entscheidungen von Maximilian (10. und 12.12.2026)
> sind mit ✅ markiert, Vorschläge von Claude mit 💡 – die kann Maximilian noch ändern. Antworten auf die
> Planfragen stehen in Abschnitt 14.

Casinoclash ist ein virtuelles Casino für **2–10 Leute am Tisch**, jeder mit seinem Handy. Alle laufen als
Figur durch ein buntes Neon-Casino, spielen in **Runden à 3 Minuten** an Automaten und Tischen – nur mit
**Spielgeld**, nie mit echtem Geld und nie mit Hub-Münzen. Nach jeder Runde wird abgerechnet: Wer am
meisten gewonnen hat, darf die meisten **Schlucke verteilen**. Eigenes Spiel: eigene Automaten, Namen,
Optik und Töne (alles selbst gezeichnet und erzeugt, keine fremden Bilder oder Sounddateien).

| | |
|---|---|
| Name / Ordner | 💡 **Casinoclash** · `casinoclash/` · Kennung `casinoclash`, localStorage-Präfix `cc_` |
| Spieler | ✅ 2–10 (Warteraum-Regel bis 10 wie Partyclash) |
| Bildschirm | 💡 jeder am **eigenen Handy**, optional **TV-/Laptop-Ansicht** (ganzes Casino groß) wie in Partyclash |
| Figuren | ✅ Hub-Avatar als Figur, **Name darüber** |
| Runden | ✅ **3 Minuten** gamblen, danach Auswertung mit Schlucken · 💡 5 Runden (≈ 20 min), wählbar 3 / 5 / 8 |
| Geld | ✅ nur Spielgeld: **Chips 🟡** (nur in dieser Partie) |
| Optik / Ton | ✅ coole Grafik, bunte Lichter, echte Casino-Geräusche – **erzeugt** per WebAudio |
| Ab 18 | 💡 Hinweis vor jeder Partie; Modus **ohne Alkohol** (Strafpunkte/Aufgaben) wie in Partyclash |
| Chat | ✅ keiner (Bauplan Partyspiele) |

---

## 1. Ziel des Spiels

- **Rundenwertung** (für die Schlucke): wer in den 3 Minuten am meisten **Gewinn** gemacht hat.
- **Gesamtsieg** (für Hub-Münzen und Erfolge): wer am Ende der Partie die meisten **Chips** hat.
- ✅ Jeder startet mit **1.000 Chips**. Die Chips bleiben über alle Runden (wer früh viel gewinnt, kann
  später größer setzen – wer viel verliert, muss vorsichtig spielen).
- **Pleite** (unter 10 Chips): „💸 Pleite! Trink 2“ – dann **Notkredit** von 300 Chips. Der Kredit wird am
  Ende abgezogen und steht als rote Schuld in der Leiste. So ist niemand für den Rest des Abends raus.

## 2. Ablauf einer Partie

```
Warteraum (Code, Einladen, Rundenzahl, Härtegrad, ohne Alkohol)
  └─ Einlass: alle Figuren erscheinen am Eingang, 5 s Countdown
  └─ je Runde:
       1. Gamblen (3:00)    – frei durchs Casino laufen, an Automaten und Tischen spielen
                              Ereignisse mitten in der Runde (Abschnitt 5)
                              letzte 30 s: Musik wird schneller, Lichter blinken, „Letzte Spiele!“
       2. Abrechnung (≈ 20 s) – Siegertreppchen der Runde (Gewinn), Schlucke verteilen, Pleite-Strafen
  └─ Ende: Gesamtrangliste nach Chips, Ehrungen („Highroller“, „Pechvogel“, „Bank-Sprenger“ …), Konfetti
```

- Was bei Rundenende noch läuft, wird fair aufgelöst: Blackjack-Hand wird mit „Stehen“ zu Ende gespielt,
  Walzen drehen fertig, Kugeln im Kugelfall fallen zu Ende.
- Verdiente Schlucke kommen wie in Partyclash als **🎁 Guthaben** in die Leiste und können **jederzeit
  nebenbei** verteilt werden – niemand wartet. Nur der Rest wird in der Abrechnung verteilt.

## 3. Schlucke – das Trinkspiel

✅ Nach der Runde: Schlucke nach Platz (gratis) **und** 🛒 1 Minute Shop-Phase zum Kaufen (Maximilian, 12.12.2026:
„am Ende der Runde eine Minute Shop-Phase“, „Schild kaufen … 1 Schluck Schild pro gekauftem Schild“).
✅ **Geändert 12.12.2026** (Maximilian: „Schlucke nur am Ende durch Münzen und Platzierung, am Ende jeder Runde“,
„nicht allzu viele, nur mit krass Glück“): **keine Sofort-Schlucke** mehr – Jackpot, Freispiele, Blackjack,
Volltreffer, Kugelfall und Null bringen nur Chips; Pleite = Notkredit ohne Trinken.

| Wann | Schlucke |
|---|---|
| Rundenwertung: 1. / 2. / 3. Platz (Gewinn der Runde) | **3 / 2 / 1** zum Verteilen |
| Rundenwertung: größter Verlierer | trinkt **2** |
| Highroller-Runde (letzte) | Platz-Schlucke doppelt |
| 🛒 Shop-Phase (1 Min. nach jeder Runde) | Schlucke **kaufen**: 1. = 100, 2. = 200, 3. = 300 Chips … (jede Runde neu) |
| 🛡️ Schild im Laden | wehrt **1 Schluck** ab, stapelbar, Preis steigend wie oben |
| Duell verloren (Abschnitt 6) | trinkt den Einsatz in Schlucken (1–3) |
| An der Bar „eine Runde schmeißen“ (500 Chips) | alle anderen trinken **1** |

- Härtegrade wie Partyclash: **Locker** (höchstens 2 pro Person und Runde), **Normal**, **Eskalation** (alles ×1,5).
- Ohne-Alkohol-Modus: statt Schlucke Strafpunkte bzw. Aufgaben-Karten (gleiche Inhalte wie Partyclash).
- Empfänger sehen groß „🍺 Trink 3! (von Kai)“ und das Handy vibriert – auch mitten im Spiel, als Banner.

## 4. Das Casino (Karte)

💡 **Ein Neon-Casino** von oben (leicht schräg, 2,5D), so groß, dass auf dem Handy etwa ein Drittel
sichtbar ist; die Kamera folgt der eigenen Figur, eine Mini-Karte zeigt alles. Kompakt gebaut: von einer Ecke
zur anderen läuft man **höchstens ≈ 5 s**, damit in 3-Minuten-Runden keine Zeit verloren geht.

| Bereich | Inhalt |
|---|---|
| Eingang | Start, Kassenschalter (Pleite-Notkredit) |
| Automaten-Halle | 8–10 Automaten in Reihen, jede Reihe ein Thema (Früchte, Goldrausch, Neon-Weltall) |
| Tischbereich | 2 Blackjack-Tische, Würfeltisch |
| Großer Kessel | Roulette in der Mitte, für alle gemeinsam (siehe 6) |
| Kugelfall-Wand | ✅ Plinko-Wand: Kugel fallen lassen |
| Bar | „Runde schmeißen“, Glücksbringer kaufen (Abschnitt 7) |
| freie Ecke | Platz für spätere Spiele (Rakete, Entenrennen …) |

**Laufen** ✅: **Joystick** – unten links erscheint dort, wo der Daumen aufsetzt, ein Joystick (frei
schwebend, kein fester Knopf); die Figur läuft in die Richtung, je weiter der Daumen, desto schneller.
Tische und Automaten sind Hindernisse, die Figur gleitet daran entlang statt hängen zu bleiben.
Steht man vor einem Spiel, leuchtet es auf und unten rechts erscheint ein großer Knopf **„🎰 Spielen“**.
Beim Spielen ist der Joystick weg; „Aufstehen“ (oder nach unten wischen) bringt ihn zurück.

**Was man von den anderen sieht**: Figuren mit Namen, über dem Kopf kurz das, was gerade passiert
(„🎰 dreht …“, „💰 +800“, „💥 Pleite“). Bei großen Gewinnen leuchtet der Automat auf und alle hören es leise.

## 5. Ereignisse während einer Runde

💡 In jeder Runde 1–2 zufällige Ansagen über die Lautsprecher (Banner + Ton bei allen):

| Ereignis | Wirkung |
|---|---|
| 🍸 Happy Hour | 30 s lang zahlen alle Automaten doppelt |
| 🔥 Heißer Tisch | ein Blackjack-Tisch zahlt 30 s lang 3:1 statt 2:1 bei Blackjack |
| 🎯 Zahl des Abends | eine Roulette-Zahl zahlt in der nächsten Drehung doppelt |
| 🚨 Razzia | 10 s alle Automaten aus – wer gerade am Automaten steht, trinkt 1 |
| 💎 Diamant-Automat | ein Automat glitzert: der erste, der dort gewinnt, bekommt 2 Schlucke zum Verteilen |

Letzte Runde: **„Highroller-Runde“** – alle Gewinne ×1,5, Schlucke der Rundenwertung doppelt.

## 6. Die Spiele im Casino

Jedes Spiel ist eine eigene Datei (wie die Minispiele in Partyclash) und öffnet sich als **Platte von unten**
über der Karte, sobald die Figur dort steht. Einsatz immer per großer Chip-Knöpfe (10 · 50 · 100 · 500 · Alles).

| Spiel | Bedienung am Handy | gemeinsam? | Vorschlag |
|---|---|---|---|
| 🎰 **Spielautomaten** | Hebel nach unten wischen (oder Knopf), Walzen stoppen nacheinander mit Klick | eigener Automat | ✅ Start |
| 🃏 **Blackjack** | große Knöpfe Karte / Stehen / Verdoppeln | eigene Hand gegen den Geber, am Tisch sitzen andere sichtbar mit | ✅ Start |
| 🎡 **Roulette** | Chips auf Farbe/Gerade/Dutzend/Zahl tippen | **ein Kessel für alle**, dreht alle 30 s – alle sehen dieselbe Kugel | ✅ Start |
| 🔻 **Kugelfall** (Plinko-Art) | Einsatz und Risiko (niedrig/mittel/hoch) wählen, Kugel antippen → fällt durch die Stifte, Fächer unten zahlen 0,2× bis 10× (hohes Risiko bis 50×); mehrere Kugeln gleichzeitig möglich | eigene Wand | ✅ Start |
| 🚀 **Rakete** (Crash) | Finger **gedrückt halten** = drin bleiben, loslassen = auszahlen; Faktor steigt, bis die Rakete explodiert | eine Rakete für alle, alle 20 s ein Start | 💡 später |
| 🎲 **Würfeltisch** | Über 7 / Genau 7 / Unter 7 setzen, Würfel per Wisch werfen | eigener Wurf | 💡 später |
| 🃏 **Höher oder tiefer** | Karte aufdecken, höher/tiefer tippen, Gewinn wächst, jederzeit kassieren | eigenes Spiel | 💡 später |
| 🎟️ **Rubbellose** | am Kiosk kaufen, mit dem Finger freirubbeln | eigenes Los | 💡 später |
| 🦆 **Entenrennen** | auf eine von 6 Badeenten wetten, Rennen jede Minute auf dem großen Bildschirm | **gemeinsam** | 💡 später |
| ⚔️ **Duell** | zu einer anderen Figur laufen → „Herausfordern“, Einsatz Chips + 1–3 Schlucke, Kartenziehen (höhere gewinnt) | **2 Spieler** | 💡 später |
| ♠️ **Poker light** | Texas Hold'em vereinfacht am Pokertisch | **mehrere** | 💡 später (aufwendig) |

✅ **Zum Start: Spielautomaten, Blackjack, Roulette und Kugelfall** (Entscheidung 12.12.2026). Die übrigen
Spiele bleiben Ideen für später.

**Auszahlung**: wie im echten Casino hat die Bank einen kleinen Vorteil (≈ 3–5 %), damit Gewinne sich nach
Glück anfühlen. Die Schlucke hängen an der **Platzierung**, darum kann trotzdem jede Runde jeder gewinnen.
Alle Quoten stehen in einer Tabelle in der Datei des Spiels (zum Nachstellen).

## 7. Bar und Glücksbringer

💡 An der Bar gibt es für Chips:

| Angebot | Preis | Wirkung |
|---|---|---|
| 🍻 Runde schmeißen | 500 | alle anderen trinken 1 |
| 🍀 Kleeblatt | 300 | nächster Automaten-Gewinn ×2 |
| 🕶️ Sonnenbrille | 400 | beim Blackjack einmal die verdeckte Karte des Gebers sehen |
| 🧲 Glücksmagnet | 250 | Roulette: einmal Einsatz zurück, wenn die Kugel eine Nachbarzahl trifft |

So lohnt es sich, Chips nicht nur zu horten – und wer reich ist, kann die anderen ärgern.

## 8. Grafik und Töne

- **Look**: dunkelvioletter Teppich mit Muster, Neonröhren in Pink/Türkis/Gold, Lichterketten an den
  Automaten, die beim Gewinn Lauflichter zeigen; Lichtkegel über den Tischen; Münzregen-Partikel.
- **Automaten**: eigene Symbole (Kirsche, Glocke, Diamant, Sieben, Krone …), Walzen mit Bewegungsunschärfe,
  Gewinnlinien leuchten auf.
- **Figuren**: Hub-Avatar (wie in Partyclash als Bild vorgerendert), Name darüber, beim Laufen wippend.
- **Töne (WebAudio, erzeugt)**: Walzen-Rattern und Einrasten, Münzen klimpern, Kugel im Kessel, Karte
  umdrehen, Chips stapeln, Kugel klackert durch die Stifte, Jackpot-Fanfare, leise Lounge-Musik im Hintergrund
  (eigener Ton-Aus-Knopf, Musik getrennt abschaltbar).
- `prefers-reduced-motion`: weniger Blinken und Partikel.

## 9. TV-/Laptop-Ansicht

Wie Partyclash (`…/casinoclash/?tv=CODE`): ganzes Casino groß mit allen Figuren, Rangliste (Chips und
Rundengewinn), Rundenuhr, großer Roulette-Kessel, Schluck- und Jackpot-Einblendungen.
Ohne TV fehlt nichts.

## 10. Handy-Bedienung (Pflicht)

- Hochformat, 360–400 px geprüft. Oben schmale Leiste: Runde x/y, Uhr, eigene Chips, Rundengewinn, 🎁 Guthaben.
- Mitte: Karte. Unten (Daumenzone): links Joystick, rechts „Spielen“-Knopf – bzw. die Platte des aktuellen Spiels.
- Mini-Karte oben rechts antippen = große Übersicht, wo welches Spiel steht und wer wo ist.
- Chip-Knöpfe mindestens 48 px, Einsatz bleibt gemerkt („Nochmal“-Knopf mit gleichem Einsatz).
- Bildschirm bleibt an, Wiedereinstieg nach Neuladen, Vibration bei Gewinn, Schluck und Rundenende.

## 11. Technik (nach Bauplan Partyspiele, Muster Partyclash)

```
casinoclash/
  index.html        Rahmen: Menü, Warteraum, Casino, Spiel-Platten, Abrechnung, Ende, TV-Ansicht
  logik.js          Regeln ohne DOM/Firebase: Runden, Chips, Wertung, Schlucke, Ereignisse, Bar
  karte.js          Casino-Grundriss als Daten (Bereiche, Automaten, Wege) · karte.test.js prüft Erreichbarkeit
  grafik.js         Canvas: Casino, Lichter, Figuren, Partikel
  toene.js          erzeugte Casino-Geräusche und Musik
  spiele/*.js       je Casino-Spiel eine Datei: Regeln (testbar) + Platte + Quoten-Tabelle
  leiter.js         Takt der Spielleitung
  demo-db.js        ?demo mit Bots, die durchs Casino laufen und spielen
  *.test.js         node-Tests (u. a. Auszahlungsquoten per 1 Mio. simulierter Spiele)
docs/casinoclash.md Doku mit „So fügst du ein Spiel / Ereignis / Bar-Angebot hinzu“
```

- **Zufall**: Jede Runde bekommt einen Startwert von der Spielleitung. Gemeinsame Dinge (Roulette-Kessel,
  später Rakete/Entenrennen) werden daraus **berechnet** – alle Handys sehen dieselbe Kugel, ohne dass dafür
  geschrieben werden muss. Eigene Spiele (Automat, Blackjack) rechnet jedes Handy selbst.
- **Schreiben sparsam** (wichtig, weil alle gleichzeitig spielen statt reihum):
  - jedes Handy schickt seine Lage (Position **und Laufrichtung/Tempo** vom Joystick, Chips, „was mache ich
    gerade“) über `aktionen/{uid}` – beim Laufen **höchstens alle 2 s**, sonst nur bei Änderung;
  - die Spielleitung bündelt alles und schreibt das Raumdokument **höchstens alle 3 s**;
  - die anderen Figuren werden auf jedem Handy aus Position + Richtung **weitergerechnet** und weich
    nachgezogen – sie laufen flüssig, nur ein Richtungswechsel kommt bis zu 3 s später an. Die eigene Figur
    reagiert natürlich sofort. (Echte Live-Positionen in Zehntelsekunden wären mit Firestore zu teuer.)
- **Verbrauch (Schätzung, 10 Leute + TV)**: pro 3-Minuten-Runde ≈ 60 Raum-Schreibvorgänge × 11 Leser
  + ≈ 450 Aktionen ≈ **1.100 Lesen / 510 Schreiben**; 5 Runden ≈ **6.000 Lesen** pro Partie – etwas mehr als
  eine Partyclash-Partie, passt in den Gratistarif (≈ 7–8 große Partien am Tag für alle Spiele zusammen).
- **Datenbank-Regel**: `casinoclash` in die Liste der Partyspiele (bis 10). Sonst nichts Neues.
- **Hub**: Eintrag in `shared/games.js` (punkte, siege, spiele, jackpots, besterGewinn, schluckeVerteilt),
  Erfolge 💡 „Jackpot!“, „Highroller“ (10.000 Chips), „Comeback“ (nach Pleite noch gewonnen).
  Münzen wie immer: Sieg 5, sonst 1 – **Hub-Münzen kann man nie in Chips tauschen** (und umgekehrt).
- **Wiederverwenden aus Partyclash**: Warteraum, Leiter-Takt, Schluck-Guthaben und Verteil-Feld,
  Ohne-Alkohol-Inhalte, TV-Ansicht. 💡 Das Schluck-Verteilen wird dafür nach `shared/` ausgelagert,
  damit beide Spiele denselben Baustein nutzen.

## 12. Bauabschnitte

| Abschnitt | Inhalt | Ergebnis |
|---|---|---|
| **A – Kern** | logik.js + Tests, Casino-Karte, Joystick-Laufen, Automaten, Blackjack, Roulette (gemeinsam), Kugelfall, Rundenuhr, Abrechnung mit Schlucken, Demo mit Bots, erste Grafik und Töne | spielbar mit `?demo` |
| **B – Live** | Firebase-Raum, Leiter-Takt, Figuren-Abgleich, Wiedereinstieg, TV-Ansicht, Bar, Ereignisse, Pleite/Notkredit, Härtegrade, ohne Alkohol | Live-Test mit Testspielern |
| **C – Ausbau** | weitere Automaten-Themen, Ehrungen, Erfolge, Feinschliff Grafik/Ton/Musik | **Hub 1.6.0** hochladen |
| **D – später** | Rakete, Entenrennen, Duelle, Würfeltisch, Poker light, zweites Casino (z. B. Raddampfer, Wüsten-Stadt) | laufend |

Jeder Abschnitt wird auf Handybreite geprüft, getestet, dokumentiert und erst nach Freigabe hochgeladen.

## 13. Was bewusst nicht rein kommt

- Kein echtes Geld, kein Kauf von Chips, kein Tausch mit Hub-Münzen, keine Werbung.
- Keine Namen, Logos oder Optik echter Casinos oder Automatenhersteller.
- Kein Chat.

## 14. Fragen an Maximilian

Beantwortet am 12.12.2026:

1. Laufen → ✅ **Joystick** (frei laufen).
2. Schlucke nach der Runde → ✅ **beides**: nach Platz (3/2/1, Verlierer trinkt 2) plus Staffel-Bonus für Chips-Gewinn; seit 12.12. keine Sofort-Schlucke.
3. Chips → ✅ **über alle Runden behalten**, Gesamtsieger am Ende.
4. Extras → ✅ **Kugelfall (Plinko)** zum Start; Rakete, Entenrennen, Duelle, Poker light später.

Noch offen (Vorschlag gilt, solange nichts anderes kommt):

5. Name: 💡 Casinoclash.
6. Rundenzahl-Voreinstellung: 💡 5 Runden à 3 Minuten (≈ 20 min).
