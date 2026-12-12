# Spielplan Partyclash 🎉 – das Brett-Trinkspiel (Entwurf 11.12.2026)

> Stand 11.12.2026: **Abschnitte A–C gebaut** (Stand und Doku: `docs/partyclash.md`). Ursprünglicher Stand: **Planung**. Entscheidungen von Maximilian (11.12.2026) sind mit ✅ markiert,
> Vorschläge von Claude mit 💡 – die kann Maximilian noch ändern. Offene Fragen stehen in Abschnitt 13.

Partyclash ist ein großes Party-Brettspiel für **2–10 Leute am Tisch**, jeder mit seinem Handy.
Man würfelt über ein riesiges Brett, sammelt Taler, kauft Pokale – und nach jeder Runde gibt es ein
Minispiel. Wer gut ist, bekommt **Schlucke zum Verteilen**. Eigenes Spiel im Genre: eigene Bretter,
Figuren (Hub-Avatare), Felder, Minispiele und Namen – keine Figuren, Namen oder Optik von Nintendo.

| | |
|---|---|
| Name / Ordner | ✅ **Partyclash** · `partyclash/` · Kennung `partyclash`, localStorage-Präfix `pc_` |
| Spieler | 2–10 (Warteraum-Regel bis 10) |
| Bildschirm | ✅ jeder spielt am **eigenen Handy**; optional zusätzlich **TV-/Laptop-Ansicht** per Link |
| Ablauf | ✅ **reihum würfeln wie im Genre üblich** → Felder werden ausgelöst → wenn alle gezogen haben: Minispiel |
| Bretter | ✅ **mehrere Bretter** – Start mit einem, weitere kommen nach |
| Ab 18 | 💡 Hinweis vor jeder Partie; zusätzlich Modus **ohne Alkohol** (Strafpunkte/Aufgaben statt Schlucke) |
| Chat | ✅ keiner (man sitzt zusammen, siehe Bauplan Partyspiele) |

---

## 1. Ziel des Spiels

- Gewonnen hat, wer am Ende die meisten **Pokale 🏆** hat, bei Gleichstand die meisten **Taler 💰**.
- Pokale kauft man für **20 Taler** am **Pokalfeld**. Das Pokalfeld wandert nach jedem Kauf an eine
  neue, zufällige Stelle des Bretts → alle rennen hinterher.
- Taler (💰, nur in dieser Partie) gibt es auf blauen Feldern, in Minispielen und bei Ereignissen.
  Nicht verwechseln mit den Hub-Münzen 🪙 – die gibt es wie immer erst am Ende (Sieg 5, sonst 1).
- **Schlucke 🍺** sind die zweite Währung: Man verdient sie und **verteilt** sie an andere, die trinken.

## 2. Ablauf einer Runde

```
Rundenbeginn (Rundenansage, ggf. Rundenereignis)
  └─ reihum je Spieler:
       1. Würfeln      – großer Würfel antippen (oder vorher Gegenstand einsetzen)
       2. Laufen       – Figur läuft Feld für Feld, an Kreuzungen Weg wählen,
                          an Pokalfeld/Laden vorbei: anhalten und kaufen möglich
       3. Feld         – Feld, auf dem man landet, wird sofort ausgelöst (Ereignis, Schlucke, Duell …)
  └─ wenn alle gezogen haben: Minispiel (Art hängt von den Feldfarben ab, s. Abschnitt 6)
  └─ Auswertung: Taler + Schlucke verteilen → nächste Runde
```

**Tempo bei 10 Leuten** (reihum heißt Warten – darum):
- Würfel-Zeitlimit 💡 15 s, danach würfelt das Handy automatisch; Kreuzung/Laden je 10 s.
- Laufanimation schnell (≈ 0,25 s pro Feld), Überspringen-Knopf für die Animation.
- Wer nicht dran ist, sieht live die Kamera beim aktiven Spieler, sein Handy vibriert kurz vor dem eigenen Zug
  („Gleich bist du dran“), und Schluck-Befehle kommen auch außerhalb des eigenen Zugs sofort an.
- Richtwert: Zugphase ≈ 10 × 20 s ≈ 3–4 min + Minispiel ≈ 1 min → **15 Runden ≈ 60–75 min**.
- Rundenzahl im Warteraum wählbar: 💡 10 / 15 / 20 / 30. Die letzten 3 Runden sind **Endspurt** (siehe 5).

**Reihenfolge**: Vor Runde 1 würfeln alle gleichzeitig um die Startreihenfolge (höchster beginnt).

## 3. Schlucke – das Trinkspiel

- **Verdienen**: Minispiel-Platzierung (💡 1. Platz 4, 2. Platz 2, 3. Platz 1 Schluck zum Verteilen),
  Schluckfelder, Ereignisse, Duelle, Gegenstände.
- **Verteilen**: Auf dem Handy erscheinen die Avatare aller Mitspieler, man tippt Schlucke auf sie
  (+/–), „Verteilen!“. Die Empfänger bekommen groß auf ihr Handy **„🍺 Trink 3! (von Kai)“** mit
  Vibration und Ton, auf dem TV läuft eine Einblendung.
- **Selbst trinken müssen**: rote Felder, Pech-Ereignisse, letzter Platz im Minispiel (💡 1 Schluck).
- **Schluckkonto**: Jeder sieht verteilt/getrunken; am Ende Ehrungen wie „Durstigster Spieler“,
  „Großzügigster Wirt“, „Rachsüchtigster“ (hat am meisten an dieselbe Person verteilt).
- **Härtegrad** im Warteraum 💡:
  - *Locker* – halbe Schlucke (aufgerundet), max. 2 pro Befehl, keine Shot- und Ex-Wirkungen
  - *Normal* – Standard
  - *Eskalation* – doppelte Schlucke, „Ex!“-Ereignisse, Shot-Felder, Happy Hour öfter
- **Ohne Alkohol** 💡: Schlucke heißen dann **Strafpunkte**; statt Trinken gibt es Aufgaben-Karten
  (z. B. „10 Kniebeugen“, „Sing den Refrain eines Lieds“), die man auf dem Handy abhakt.
- **Verantwortung** 💡: Ab-18-Hinweis beim Start, Knopf **„Ich setze aus 💧“** (dann wird für diesen
  Spieler aus Schluck → Wasser, ohne Diskussion), nach je 💡 20 getrunkenen Schlucken Hinweis „Wasserpause“.
  Das Spiel zählt nur, was ausgeteilt wurde – getrunken wird am Tisch.

## 4. Felder

| Feld | Was passiert |
|---|---|
| 🔵 Blaues Feld | +3 Taler (Endspurt: +6) |
| 🔴 Rotes Feld | –3 Taler und 1 Schluck selbst trinken |
| 🍺 Schluckfeld | verteile 3 Schlucke |
| 🥃 Shotfeld (nur *Eskalation*) | Glücksrad: du, dein linker Nachbar oder alle trinken einen Shot / Ex |
| ❗ Ereignisfeld | Brett-Ereignis des jeweiligen Bretts (Abschnitt 5) |
| 🍀 Glücksfeld | Glücksrad mit guten Sachen: Taler, Gegenstand, 5 Schlucke verteilen, Teleport zum Pokal |
| 💀 Pechfeld | Glücksrad mit schlechten Sachen: Taler an alle verschenken, Plätze tauschen, alle verteilen 1 Schluck an dich |
| ⚔️ Duellfeld | fordere jemanden zum 1-gegen-1-Minispiel heraus, Einsatz Taler **und** Schlucke |
| 🛒 Laden | im Vorbeigehen Gegenstände kaufen (Abschnitt 7) |
| 🏆 Pokalfeld | im Vorbeigehen Pokal für 20 Taler kaufen, wandert danach |
| 🎰 Wirt / Bank | jeder, der vorbeiläuft, zahlt 2 Taler ein; wer genau drauf landet, kassiert alles |
| 🔀 Kreuzung / Abkürzung | Weg wählen; manche Abkürzungen kosten Taler oder 1 Schluck „Maut“ |
| 🌀 Teleporter | bringt an ein zufälliges anderes Feld |

Feldfarbe nach dem Zug zählt für die Minispiel-Teams (blau/rot, Rest wird aufgefüllt).

## 5. Ereignisse

**Rundenereignisse** (💡 zufällig jede 3.–4. Runde, Ansage zu Rundenbeginn):
- 🍹 **Happy Hour** – diese Runde zählen alle Schlucke doppelt
- 🔄 **Platztausch** – zwei zufällige Spieler tauschen Position
- 🎁 **Großzügige Runde** – wer auf einem blauen Feld landet, darf zusätzlich 1 Schluck verteilen
- 🧊 **Eiszeit** – niemand darf diese Runde Gegenstände benutzen

**Endspurt** (letzte 3 Runden): blaue/rote Felder doppelt, Letztplatzierter bekommt einmalig 10 Taler,
am Schluss **Bonuspokale** (meiste Minispielsiege, meiste gelaufene Felder, meiste verteilte Schlucke) –
💡 im Warteraum abschaltbar.

**Brett-Ereignisse**: jedes Brett hat eigene (z. B. Vulkan bricht aus → Weg gesperrt, alle in der Nähe
trinken; Flaschenpost → Aufgabe für alle; Taxi in der Stadt → Abkürzung gegen Gebühr).

## 6. Minispiele

**Grundsatz Technik:** Jedes Minispiel läuft **auf dem eigenen Handy** (gleiche Startzahl/Seed für alle,
also gleiche Aufgabe). Das Handy schickt nur das **Ergebnis** (Zeit/Punkte) – keine Echtzeit-Verbindung
zwischen den Handys. Das hält die Datenbank im Gratistarif und ist auch mit schlechtem WLAN fair.
Gleichstand → gleiche Platzierung.

**Arten** (Auswahl nach Feldfarben, wie im Genre üblich):
- **Alle gegen alle** (Standard)
- **Team Blau gegen Team Rot** (Teamwert = Summe/Schnitt)
- **1 gegen alle** (einer allein gegen den Rest, mit Vorteil)
- **Duell** (vom Duellfeld, 1 gegen 1, Einsatz)

**Ablauf je Minispiel**: Titelkarte mit Kurzregel (5 s, Bild statt viel Text) → 3-2-1 → 20–45 s spielen →
Rangliste mit Animation → Taler (💡 1.: 10, 2.: 5, 3.: 3) und Schlucke verteilen.

**Ideen (Start ≈ 12, Ziel 30+)** – alle mit Finger, ohne Sensoren:

| Minispiel | Kurzidee | Art |
|---|---|---|
| Zapfmeister | Tippen und halten, bis das Glas genau am Eichstrich voll ist – überlaufen = schlecht | alle |
| Bierdeckelturm | Im richtigen Moment loslassen, Turm so hoch wie möglich stapeln | alle |
| Ampelstart | Reaktion: drücken, sobald Grün kommt – Fehlstart = letzter | alle |
| Kronkorken-Schnippen | Wischen, um Kronkorken möglichst nah an die Tischkante zu schnippen | alle |
| Hütchenspiel | Becher werden gemischt, wo ist die Kugel? (wird schneller) | alle |
| Farbchaos | Wort „ROT“ in blauer Schrift – richtige Farbe tippen, so viele wie möglich | alle |
| Kopfrechnen-Sprint | 30 s Rechenaufgaben | alle |
| Perfekter Kreis | Kreis malen, Rundheit in Prozent | alle |
| Mutprobe | Finger draufhalten, Bombe tickt – wer zuletzt loslässt, aber vor dem Knall, gewinnt | alle |
| Dartpfeil | Wackelndes Fadenkreuz, im richtigen Moment werfen, 3 Würfe | alle |
| Memoryblitz | Muster kurz zeigen, dann nachtippen, wird länger | alle |
| Fingerlabyrinth | Finger durch ein Labyrinth ziehen, Wand berühren = zurück | alle |
| Schnellquiz | 5 Fragen aus Brainclash, schnellste richtige Antwort | alle |
| Schätzblitz | 1 Frage aus Schätzclash, näher dran gewinnt | alle |
| Tauziehen | Team tippt so schnell es kann, Summe zieht das Seil | Team |
| Staffellauf | Jeder im Team schafft seine Teilstrecke (Tipp-Rhythmus) | Team |
| Festung | Der Einzelne verteidigt, alle anderen müssen in 30 s gemeinsam X Treffer schaffen | 1 gegen alle |
| Revolverduell | Beide halten, „Zieh!“ – schneller tippen, Fehlstart verliert | Duell |
| Schere-Stein-Becher | Drei Runden, gleichzeitig wählen | Duell |

Minispiele sind einzeln in `partyclash/minispiele/<name>.js` (gleiches Muster, Registrierung in einer Liste),
damit man jederzeit neue ergänzen kann – Anleitung „So fügst du ein Minispiel hinzu“ in der Doku.

## 7. Gegenstände (Laden, Glücksfeld)

💡 Startauswahl (max. 3 im Beutel):
- 🎲 **Doppelwürfel** (2 Würfel) · 🎲🎲 **Dreifachwürfel** · ✨ **Goldwürfel** (wählt eine Zahl 1–10)
- 🛡️ **Schluckschild** – blockt den nächsten Schluck-Befehl gegen dich
- 🪞 **Spiegel** – der nächste Schluck-Befehl gegen dich geht an den Absender zurück
- 🪤 **Bierdeckel-Falle** – auf ein Feld legen: wer dort landet, trinkt 3 und zahlt dir 5 Taler
- 🧲 **Talermagnet** – klaue einem Spieler deiner Wahl 5–10 Taler
- 🗝️ **Pokalschlüssel** – teleportiert dich direkt vor das Pokalfeld
- 🍻 **Lokalrunde** – alle anderen trinken 1

## 8. Die Bretter

✅ Mehrere Bretter; 💡 Reihenfolge:
1. **Partyinsel** (Start) – Tropeninsel: Strandbar, Vulkan (bricht aus), Piratenbucht mit Teleporter-Fass,
   Club am Leuchtturm, Hängebrücke als Abkürzung (Maut 1 Schluck).
2. **Neon-Stadt** – Kneipenviertel bei Nacht: Bars, Kiosk (Laden), Taxi-Abkürzungen, Club mit Türsteher-Ereignis.
   Passt optisch zum späteren Casino-Spiel.
3. Später z. B. **Après-Ski-Hütte** (Lift als Abkürzung, Lawine), **Geisterschloss**, **Raumstation**.

Je Brett: 💡 80–120 Felder als Netz mit Kreuzungen und Abkürzungen, 1–2 Läden, eigene Ereignisse,
eigene Musik-/Klangfarbe. Bretter sind **Daten** (`partyclash/bretter.js`: Felder mit Position, Typ,
Verbindungen) – wie die Bahnen in Puttclash, mit Prüfskript (alle Felder erreichbar, keine Sackgassen,
Pokalfeld-Kandidaten sinnvoll verteilt).

**Grafik**: eigene Canvas-Zeichnung (keine fremden Bilder), schräge Draufsicht, bunte Felder mit Symbolen,
Figuren = Hub-Avatare auf Spielsteinen mit Namen drüber, Kamera folgt der aktiven Figur, Finger zum
Verschieben/Zoomen, Knopf „Ganzes Brett“. Effekte: Konfetti, Würfel-Wackeln, Taler-Regen, Glücksrad,
Bildschirmwackeln bei Pech. Klänge erzeugt (WebAudio) wie in den anderen Spielen.

## 9. TV-/Laptop-Ansicht

✅ Optional. Auf dem Laptop/TV `…/partyclash/?tv=CODE` öffnen (oder QR/Code im Warteraum):
- nur zuschauen (kein Mitspieler), braucht kein Profil
- zeigt das ganze Brett groß, Rangliste am Rand, Zugreihenfolge, Ereignis- und Schluck-Einblendungen,
  Minispiel-Ranglisten
- Handys zeigen weiter alles Wichtige selbst – ohne TV fehlt nichts

## 10. Handy-Bedienung (Pflicht, wie bei allen Partyspielen)

- Hochformat, 360–400 px Breite geprüft (`tools/handy-vorschau.html`), Daumenzone unten:
  großer Würfel-/Aktionsknopf unten, Brett oben.
- Oben schmale Leiste: Runde x/y, eigene Taler/Pokale/Schlucke, wer ist dran.
- Ranglisten-Schublade zum Hochwischen; Gegenstände-Beutel als Knopf.
- Bildschirm bleibt an (Wake Lock), Wiedereinstieg nach Neuladen („Partie läuft · Weiter“).

## 11. Technik (nach Bauplan Partyspiele)

```
partyclash/
  index.html        Rahmen: Menü, Warteraum, Brett, Zug, Minispiel, Auswertung, Ende, TV-Ansicht
  logik.js          Regeln ohne DOM/Firebase: Würfeln, Laufen, Felder, Pokal, Gegenstände, Schlucke, Wertung
  bretter.js        Bretter als Daten   · bretter.test.js prüft Erreichbarkeit
  grafik.js         Brett- und Figuren-Zeichnung (Canvas)
  minispiele/*.js   je Minispiel eine Datei + Registrierung
  inhalte.js        Ereignistexte, Glücksrad-Inhalte, Aufgaben-Karten (ohne Alkohol)
  demo-db.js        ?demo mit Bots
  *.test.js         node-Tests
docs/partyclash.md  Doku mit „So fügst du ein Brett / Minispiel / Ereignis hinzu“
```

- **Live-Raum** `partien/partyclash/liste/<id>`: Spielstand (Positionen, Taler, Pokale, Beutel, Runde,
  Phase, wer dran ist, Pokalfeld, Fallen, kurze Ereignisliste) im Raumdokument.
  Eingaben (Würfeln, Weg, Kauf, Minispiel-Ergebnis, Schluck-Verteilung) über `aktionen/{uid}`;
  der **Leiter** wertet aus und schreibt den neuen Stand (Leiterwechsel wie gehabt).
- **Datenbank-Regel**: `partyclash` in die Liste der Partyspiele (Warteraum bis 10), sonst nichts Neues.
- **Verbrauch (Schätzung)**: pro Runde ≈ 25 Schreibvorgänge aufs Raumdokument × 10 Leser + TV
  ≈ 300 Lesezugriffe → 15 Runden ≈ 4.500–5.000 Lesen, ≈ 500 Schreiben pro Partie. Passt in den
  Gratistarif (50.000/Tag), heißt aber: ≈ 8–10 große Partien am Tag für alle Spiele zusammen.
  Darum Zug + Feld in **einem** Schreibvorgang bündeln.
- **Hub**: Eintrag in `shared/games.js` (Werte z. B. punkte, siege, spiele, pokale, schluckeVerteilt,
  minispielSiege), Erfolge (💡 „Pokaljäger“, „Wirt des Abends“, „Minispielkönig“), Münzen wie immer.
- **Ohne Internet** 💡: später ein Ein-Handy-Modus (Handy wird weitergegeben, Minispiele nacheinander).

## 12. Bauabschnitte

| Abschnitt | Inhalt | Ergebnis |
|---|---|---|
| **A – Kern** | logik.js mit Tests, Brett Partyinsel, Würfeln reihum, Laufen, Kreuzungen, alle Felder, Pokal, Laden, Schlucke verteilen, 6 Minispiele, Demo mit Bots | spielbar mit `?demo` |
| **B – Live** | Firebase-Raum, Leiter-Takt, Wiedereinstieg, TV-Ansicht, Ereignisse, Gegenstände, Härtegrade, ohne-Alkohol-Modus, 12 Minispiele | Live-Test mit Testspielern |
| **C – Ausbau** | Neon-Stadt, Duelle, Team- und 1-gegen-alle-Spiele, Endspurt + Bonuspokale, Ehrungen, Erfolge, 20+ Minispiele | **Hub 1.5.0** hochladen |
| **D – später** | weitere Bretter, Minispiele bis 30+, Ein-Handy-Modus | laufend |

Jeder Abschnitt wird auf Handybreite geprüft, getestet, dokumentiert und erst nach Freigabe hochgeladen.

## 13. Offene Fragen an Maximilian

1. Härtegrad-Voreinstellung: *Normal* – oder soll *Eskalation* Standard sein?
2. Minispiel-Belohnung: 1./2./3. Platz verteilen 4/2/1 Schlucke, Letzter trinkt 1 – passt das?
3. Rundenzahl-Voreinstellung: 15 Runden (≈ 1 Stunde bei 10 Leuten)?
4. Ohne-Alkohol-Modus mit Aufgaben-Karten – gewünscht oder weglassen?
5. Zweites Brett: Neon-Stadt – oder lieber gleich etwas anderes (Après-Ski, Geisterschloss …)?
