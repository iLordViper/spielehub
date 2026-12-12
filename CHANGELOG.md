# Änderungen

## 1.6.0 – 12.12.2026 – Casinoclash, das Casino-Trinkspiel

**Neues Spiel: Casinoclash** (`casinoclash/`, Doku: `docs/casinoclash.md`, Plan: `docs/casinoclash-plan.md`) – Trinkspiel ab 18, 2–10 Leute, jeder am eigenen Handy, **kein Chat**, nur Spielgeld.
- Jeder läuft als Figur (Hub-Avatar) mit dem **Joystick** durch das „Neon-Palast“-Casino und spielt, was er will – alle gleichzeitig, Runden à 3 Minuten, Chips zählen über alle Runden (Start 1.000).
- **Spielautomaten** mit 5 Walzen × 3 Reihen, 10 Linien, selbst gezeichneten Symbolen und **Freispielen** in 3 Themen (Fruchtgold, Goldrausch mit Sondersymbol, Sternenfall mit Multiplikator-Portalen), Autostart, Turbo, Gewinntabelle, Risiko-Spiel; etwas bessere Quote als normal (~102–103 %). Am Automaten füllt das Spiel den ganzen Bildschirm, „✕ Aufstehen“ oder die Zurück-Taste schließt.
- **Blackjack** (5 Plätze je Tisch), **Roulette** (ein gemeinsamer Kessel, alle sehen dieselbe Kugel), **Kugelfall**.
- **Schlucke nur nach der Runde:** 1 Minute **Shop-Phase** – Platz 1/2/3 verteilt 3/2/1 gratis, der größte Verlierer trinkt 2; weitere Schlucke im Laden **kaufen** (1. = 100, 2. = 200, 3. = 300 Chips …) und **🛡️ Schilde** (1 Schild wehrt 1 Schluck ab). Letzte Runde = Highroller (Platz-Schlucke doppelt).
- Pleite → Notkredit, keiner fliegt raus. Härte Locker/Normal/Eskalation, Modus **Ohne Alkohol**, Demo mit Bots (`?demo`).
- **📺 TV-Ansicht:** `…/casinoclash/?tv=CODE` am Fernseher – ganze Halle mit allen Figuren, Rangliste, Restzeit, Jackpot-/Freispiel-/Schild-Einblendungen, Shop-Phase und Siegerehrung; geht bei „Nochmal“ automatisch mit. Link steht im Warteraum.
- Leiterwechsel, wenn ein Handy hängt; **automatischer Wiedereinstieg** nach Neuladen; verpasste Siegerehrung wird nachgetragen.

**Live-Test 12.12.2026** (echte Datenbank, 3 Testspieler + Fernseher, danach alles gelöscht)
- Ganze Partie über 3 Runden: Beitreten per Code, Automat, Shop mit Kauf und Schild, Trink-Hinweis, Neuladen mitten in der Runde, Siegerehrung, Hub-Gutschrift; TV-Ansicht live. Dabei gefunden und behoben: nach dem Neuladen musste man erst „Weiter“ tippen.

**Hub**
- Kachel „Casinoclash“ (Punkte, Siege, Abende, Jackpots, Rekord-Chips, Verteilt), Münzen wie immer (Sieg 5, sonst 1).
- 4 neue Erfolge: 🎰 Jackpot!, 💎 Highroller (10.000 Chips), 🔄 Comeback (Sieg nach Pleite), 🛡️ Schildwall (25 Schlucke abgewehrt). „Allrounder“ verlangt jetzt alle 9 Spiele.

**Datenbank** (Regeln vorher gesichert in spielehub-sicherungen/2026-12-12_regeln-vor-1.6.0)
- `casinoclash` in der Liste der großen Warteräume. Am 12.12.2026 um 17:01 veröffentlicht.

**Werkzeuge**
- `tools/datensicherung.mjs` sichert Casinoclash mit.

## 1.5.0 – 11.12.2026 – Partyclash, das Party-Brettspiel

**Neues Spiel: Partyclash** (`partyclash/`, Doku: `docs/partyclash.md`, Plan: `docs/partyclash-plan.md`) – Trinkspiel ab 18, 2–10 Leute, jeder am eigenen Handy, **kein Chat**.
- Reihum würfeln (1–10), an Kreuzungen den Weg wählen, Taler sammeln, **Pokale** für 20 Taler kaufen (der Pokal wandert danach weiter). Nach jeder Runde ein **Minispiel**, Gewinner **verteilen Schlucke**.
- **2 Bretter:** 🏝️ Partyinsel (Strandbar, Vulkan, Piratenbucht, Hängebrücke, Club am Leuchtturm) und 🌃 Neon-Stadt (Kneipenviertel bei Nacht: Kiosk, Späti, Taxi-Abkürzung gegen Taler, Club mit Türsteher, U-Bahn, Spielhalle am Fluss) – je über 110 Felder, eigene Ereignisse, eigene Grafik.
- **27 Minispiele** am Handy (alle gegen alle, Team gegen Team, 1 gegen alle, Duelle): Zapfmeister, Ampelstart, Bierdeckelturm, Hütchenspiel, Farbchaos, Mutprobe, Kronkorken-Schnippen, Kopfrechnen, Memoryblitz, Perfekter Kreis, Dartpfeil, Revolverduell, Tauziehen, Stoppuhr, Zahlensuche, Becherwurf, Fliegenklatsche, Fingerlabyrinth, Schnellquiz (155 Fragen), Paare finden, Gläser zählen, Takt halten, Nüchtern-Test, Tresorknacken, Schattenrätsel, Buchstabensalat, Tablett balancieren.
- **Kein Warten aufs Verteilen:** verdiente Schlucke landen als 🎁 Guthaben und werden nebenbei verteilt (auch in Teilen), der Rest am Rundenende.
- **Lebendiges Brett:** plastische Felder, Spielsteine mit Sockel und Hüpfer, Würfelwurf, Funken, Münzen, Konfetti, Weg-Vorschau und große Kreuzungspfeile.
- Laden mit 9 Gegenständen (Doppel-/Dreifach-/Goldwürfel, Schild, Spiegel, Falle, Magnet, Pokalschlüssel, Lokalrunde), Glücks-/Pech-/Shotrad, Bank, Teleporter, Duellfelder, Rundenereignisse, Endspurt, Bonuspokale, Ehrungen, Trink-Konto.
- **Härte** Locker/Normal/Eskalation, Modus **Ohne Alkohol** (Strafpunkte und Aufgaben-Karten), Knopf **„💧 Ich setze aus“**, Wasserpause-Hinweis.
- **📺 TV-Ansicht:** `…/partyclash/?tv=CODE` am Fernseher – großes Brett, Zugfolge, Rangliste, „Zuletzt getrunken“, Minispiel-Titelkarten; geht bei „Nochmal“ automatisch mit.
- Zeitlimits für alle Entscheidungen, Leiterwechsel wenn ein Handy hängt, Wiedereinstieg nach Neuladen, verpasste Siegerehrung wird beim nächsten Öffnen nachgetragen.

**Hub**
- Kachel „Partyclash“ (Punkte, Siege, Partien, Pokale, Minispiel-Siege, Verteilt), Münzen wie immer (Sieg 5, sonst 1).
- 3 neue Erfolge: 🏆 Pokaljäger (25 Pokale), 🍻 Wirt des Abends (100 Schlucke verteilt), 🎮 Minispielkönig (25 Minispiele gewonnen). „Allrounder“ verlangt jetzt alle 8 Spiele.

**Datenbank** (Regeln vorher gesichert)
- `partyclash` in der Liste der großen Warteräume (Partyclash selbst lässt 10 zu). Am 11.12.2026 veröffentlicht.

**Live-Test 11.12.2026** (echte Datenbank, 10 Testspieler + Fernseher, danach alles gelöscht)
- 10 Leute im Warteraum, ganze Partie mit 3 Spielern über 10 Runden, Leiterwechsel, TV mit Neuladen mitten im Spiel und „Nochmal“, Hub-Gutschrift. Dabei gefunden und behoben: Brett spielte nach längerem Wegschauen alle verpassten Züge nach; TV-Rangliste schob die Seitenleiste breiter.

**Werkzeuge**
- `tools/datensicherung.mjs` sichert Partyclash mit.

## 1.4.0 – 10.12.2026 – Drei Partyspiele für den Tisch

Gemeinsamer Bauplan: `docs/partyspiele-bauplan.md`. Alle drei werden am Tisch gespielt, jeder am eigenen Handy (Raum-Code zum Beitreten, Link teilen) oder mit **einem Handy für alle** ohne Internet. **Kein Chat** – man sitzt ja zusammen. Bis 16 Leute pro Raum.

**Neues Spiel: Agentenclash** (`agentenclash/`, Doku: `docs/agentenclash.md`)
- Alle bekommen geheim denselben Ort und eine Rolle – nur der Agent nicht. Reihum ausfragen, anklagen (einstimmig = enttarnt), der Agent darf den Ort raten.
- 107 Orte in 7 Paketen mit 876 Rollen, 48 Beispielfragen, Spickzettel mit allen Orten zum Abhaken.
- Akte im Agenten-Look nur per „gedrückt halten“ sichtbar.

**Neues Spiel: Nachtclash** (`nachtclash/`, Doku: `docs/nachtclash.md`)
- Werwolf mit dem Handy als Spielleiter: Sprachansage, Wind, Wolfsheulen und Kirchenglocke, Nacht- und Tag-Szene.
- 10 Rollen: Werwolf, Dorfbewohner, Seherin, Hexe, Jäger, Amor, Beschützer und neu Dorftrottel, Schlafwandler, Nachtwächter. Rollenvorschlag für 5–16 Leute.
- Nachts tippen alle etwas, damit niemand verrät, wer eine Nachtrolle hat. Tote sehen in der Geisterstunde alle Rollen.
- Erzähler-Modus: ein Handy, ein Mensch moderiert, die App rechnet Tode, Tränke, Jäger, Liebespaar und Sieg aus.

**Neues Spiel: Schätzclash** (`schaetzclash/`, Doku: `docs/schaetzclash.md`)
- 422 Schätzfragen in 11 Kategorien, verdeckt schätzen, dann Wettrunde mit Chips und Quoten, Auflösung als Show am Zahlenstrahl, Volltreffer ab 2 % Abstand.
- Eigener großer Ziffernblock mit Tsd./Mio./Mrd., Solo-Training mit Rekord.

**Hub**
- 3 neue Spielkacheln, Ranglisten, 5 neue Erfolge (Meisterspion, Spürnase, Rudelführer, Überlebenskünstler, Augenmaß). „Allrounder“ verlangt jetzt alle 7 Spiele.
- **Sparsame Online-Anzeige** (`shared/firebase.js`): Die Liste, wer online ist, wird nur noch im Hub, im Menü und im Warteraum mitgelesen und nur, solange das Handy entsperrt ist – nicht während einer Partie. Spart den größten Teil der täglichen Datenbank-Lesezugriffe (Gratis-Tarif). Würfel-, Kritzel- und Puttclash nutzen das ebenfalls.

**Datenbank** (Regeln vorher gesichert)
- Neu: `geheim/{uid}` (nur der Spieler selbst und die Spielleitung lesen) und `aktionen/{uid}` (verdeckte Eingaben) unter jeder Partie; Warteraum bis 16 Leute für die drei Partyspiele.
- Regeln am 10.12.2026 veröffentlicht und live geprüft: Mitspieler können fremde Rollen, die Leitungsakte und fremde Eingaben nicht lesen (permission-denied), die Spielleitung schon.

**Live-Test 10.12.2026** (echte Datenbank, 2–5 Testspieler, danach alles gelöscht)
- Schätzclash: Beitritt per Code, 5 Fragen mit verdeckten Schätzungen, Wettrunde, Auflösung, Münzen/Punkte gebucht.
- Agentenclash: Agent errät den Ort, Anklage mit einstimmiger Abstimmung, Neuladen mitten in der Runde („Partie läuft · Weiter“), Gastgeber verlässt → Leitung geht an den nächsten über.
- Nachtclash: 5 Spieler, Rollen ansehen, Werwolf/Seherin/Hexe in der Nacht, Ablenkaufgaben für alle anderen, Morgen, Dorf gewinnt, Abrechnung (Sieger +5, sonst +1 Münze). Keine Konsolenfehler.

**Werkzeuge**
- `tools/datensicherung.mjs` sichert die drei neuen Spiele mit (ohne geheim/aktionen).

## 1.3.0 – 23.11.2026 – Puttclash (Minigolf)

**Neues Spiel: Puttclash** (`puttclash/`, Doku: `docs/puttclash.md`, Bauplan: `puttclash/FORMAT.md`)
- Minigolf von oben: **6 Plätze mit 36 Bahnen** – 🌳 Sonnenpark, 🏜️ Wüstenoase, 🏴‍☠️ Piratenbucht, ❄️ Eispalast, 🌋 Vulkan, 🚀 Weltraum.
- Hindernisse: Sand, Eis, Wasser, Lava, Abgründe, Hänge, Boosts, Bumper, Pfosten, pendelnde Blöcke, Mühlen, Schranken/Fallgitter, Teleporter.
- Eigene Ballphysik (Bande, Reibung je Untergrund, Lip-out am Loch), auf allen Geräten gleich (101 Tests).
- Grafik komplett gezeichnet, ohne Bilddateien: Mähstreifen, Holzbanden, Meer mit Strand, Basalt mit fließender Lava, Sternenhimmel, Fahne, Konfetti und Feuerwerk beim Hole-in-One. Kamera zoomt auf die Bahn, quer dreht sich das Feld.
- Steuerung: aufs Feld tippen, zurückziehen, loslassen. Höchstens Par + 4 Schläge.
- **Mit Freunden (2–8): reihum wie auf dem echten Platz** – ein Schlag, dann der Nächste, jeder Schlag live bei allen. Wer auf der letzten Bahn am besten war, fängt an. 40 s pro Schlag. Scorekarte zwischen den Bahnen.
- Solo mit Bestwerten je Platz, laufende Solo-Runde wird gespeichert.
- Chat im Warteraum und im Spiel, Sprechblasen 3 s, fliegende Emojis.
- Münzen nur mit Freunden: Sieger 5, alle anderen 1.
- Alle Bahnen von einem Bot geprüft (lösbar, Par mit „menschlicher“ Streuung abgestimmt; ~2.500 Bahn-Tests).

**Hub**
- Puttclash in der Spieleliste, 2 neue Erfolge („Hole-in-One!“, „Weltreise“ = alle 6 Plätze).

**Datenbank** (in Firebase veröffentlicht, alte Regeln gesichert)
- Neu: `partien/{spiel}/liste/{id}/schuesse` – nur Mitspieler, nur unter eigenem Namen.

**Werkzeuge**
- `tools/datensicherung.mjs` sichert jetzt auch Puttclash (ohne Schüsse).

**Live-Test am 23.11.2026** (zwei Test-Spieler über die echte Datenbank): Einladung, Beitritt, Warteraum-Chat, reihum über alle 6 Bahnen, Zugzeit abgelaufen → Nächster dran, Seite neu laden mitten im Spiel, Scorekarte, Sieger, +5 🪙, +85 Hub-Punkte und Hole-in-One gespeichert und im Hub sichtbar. Behoben: Zeitanzeige zeigte nach einem Schuss kurz 50 statt 40 s. Testdaten gelöscht (eine Chat-Nachricht bleibt, Chats sind absichtlich nicht löschbar).

## 1.2.2 – 22.11.2026 – Kritzelclash: Chat, Querformat, kompakte Werkzeuge

- **Chat für alle:** Warteraum-Chat; Zeichner kann schreiben (schmale Chat-Zeile hochkant, 💬-Knopf mit Zähler für den Verlauf), das gesuchte Wort wird dabei blockiert; Rater-Chat kompakter.
- **Querformat:** Handy drehen → Leinwand in voller Höhe, Werkzeuge als schmale Spalte, Wort/Zeit als Plakette auf dem Bild. Rater quer: Bild links, Spieler und Chat rechts.
- **Mehr Malfläche:** quer rund 15 % größer als vorher (Kopfzeile schwebt über dem Bild).
- **Kompakte Werkzeuge:** Farbknopf und Größenknopf öffnen kleine Auswahlfenster (16 Farben, 7 Größen) statt Farbreihe und Schieberegler; ⟲-Knopf für Quer + Vollbild.
- `tools/handy-vorschau.html` kann jetzt auch quer (`&quer=1`).
- Live mit zwei Test-Spielern geprüft (Warteraum-Chat, Zeichner-Chat, Wort-Sperre, Zähler), Testdaten gelöscht.

## 1.2.1 – 22.11.2026 – Mehr Begriffe für Kritzelclash

- Wortliste von 265 auf 752 Begriffe erweitert: mehr Tiere und Essen, Fahrzeuge, Musikinstrumente, Haushalt, Natur & Wetter, Orte & Sehenswürdigkeiten, Märchen & Fantasy, Berufe, Sport & Spiele, Tätigkeiten & Gefühle, Feiertage & Jahreszeiten und 20 Redewendungen („Schwein haben“, „Tomaten auf den Augen“ …).
- Aufteilung: 159 leicht, 416 mittel, 177 schwer. Der Test prüft weiter auf doppelte Begriffe.

## 1.2.0 – 22.11.2026 – Kritzelclash

**Neues Spiel: Kritzelclash** (`kritzelclash/`, Doku: `docs/kritzelclash.md`)
- Einer malt, alle raten – 2–8 Freunde live, Einladung über Liste, Link oder Hub.
- Zeichner: große, am Handy randlose Leinwand, Farben, Stift, Radierer, Füllen, Pinselgröße als Schieberegler, Rückgängig, Löschen, Vollbild. Tipps der anderen als Sprechblasen auf der Leinwand, Emojis.
- Rater: Bild live, Chat zum Raten, „knapp daneben“, aufgedeckte Buchstaben, Geheim-Chat für die, die es schon wissen.
- 265 Begriffe in drei Stufen, Begriff nur als Fingerabdruck in der Datenbank.
- 90 Sekunden zum Malen (wählbar 60/90/120), 2–4 Runden.
- Punkte nach Tempo, Zeichner 60 je Treffer; Münzen: Sieger 5, alle anderen 1. Übungsblatt zum Ausprobieren.

**Hub**
- Kritzelclash in der Spieleliste, 2 neue Erfolge („Scharfer Blick“, „Künstler“).
- Einladungen in offene Räume erscheinen auf der Startseite („Rein da“).

**Datenbank** (in Firebase veröffentlicht, alte Regeln gesichert)
- Räume mit bis zu 8 Spielern beitreten (`status: 'lobby'`), Zeichenstriche unter `…/zuege/{zug}/striche`.

**Werkzeuge**
- `tools/datensicherung.mjs` sichert jetzt auch Kritzelclash (ohne Zeichenstriche).

## 1.1.0 – 22.11.2026 – Würfelclash, Münzen, Erfolge

**Neues Spiel: Würfelclash** (`wuerfelclash/`, Doku: `docs/wuerfelclash.md`)
- Original-Kniffel-Regeln, leuchtende 3D-Würfel mit Hüpf-Animation, Funken und Kombi-Einblendungen („GROSSE STRASSE!“).
- Echte Würfelgeräusche (Kenney „Casino Audio“, CC0), Kuli-Kratzen beim Eintragen.
- Spielzettel wie der echte Block: Papier, eine Spalte pro Spieler, Einträge in Handschrift.
- Tipps vom Berater: erkennt Kombinationen, markiert Würfel zum Halten und das beste Feld.
- Modi: Live-Duell gegen Freunde (Einladung über Liste oder Link), Würfelbot, Am Tisch (2–4), Solo.
- Chat mit Sprechblasen unter dem Charakterbild (3 Sekunden je Nachricht), Bot antwortet mit Sprüchen.
- Laufende Partien werden gespeichert (Live in der Datenbank, lokal nach jedem Zug).

**Hub**
- Münzen 🪙 als gemeinsame Währung: nur für Duelle gegen Freunde, Sieg 5, sonst 1 – in Würfelclash und Brainclash.
- Hub-Erfolge im Profil (16 Stück, aus allen Spielen berechnet, mit Fortschritt).
- Spielerkarte zeigt Punkte, Münzen, Siege und gespielte Spiele.
- Herausforderungen aus Spielen erscheinen auf der Startseite und als Meldung mit „Annehmen“.
- `tools/handy-vorschau.html`: Seiten in Handygröße prüfen.

**Brainclash**
- Münzen für Duelle und Live-Duelle gegen Freunde (nicht gegen den Quizbot), Anzeige oben.

**Datenbank** (`firestore.rules`, in Firebase veröffentlicht)
- Neu: `spielstand/{spiel}/spieler/{uid}`, `partien/{spiel}/liste/{id}` und deren `chat`.

**Live-Test am 22.11.2026** (zwei Test-Spieler über die echte Datenbank)
- Geprüft: Herausforderung erscheint im Hub, Annehmen, Beitritt, Würfe live beim Gegner, Chat mit Sprechblase und Ungelesen-Zähler, Eintragen, Aufgeben, Münze +1 und Niederlage gespeichert.
- Behoben: Kam die Firebase-Anmeldung später als 15 s (gebremster Tab, langsames Netz), blieb die Seite offline. Jetzt 25 s Wartezeit und danach einmaliges Neuladen, sobald die Anmeldung doch klappt (`shared/firebase.js`).
- Behoben: Ergebnis nach Aufgabe zeigte „Ohne Wertung“ und den Aufgebenden oben. Jetzt „Zählt als Niederlage“ und der Sieger oben.
- Testdaten gelöscht (Profile, Spielstand, Partie). Zwei Test-Chatnachrichten liegen noch unsichtbar in der Datenbank, weil Chats absichtlich nicht löschbar sind.

## 1.0.0 – 22.11.2026 – Der Hub entsteht

Veröffentlicht am 22.11.2026 im neuen Repo `iLordViper/spielehub`, live unter https://ilordviper.github.io/spielehub/. Alle 14 Dateien auf GitHub sind mit dem lokalen Stand verglichen (identisch).

**Neu**
- Hub-Startseite „Clash Club“ mit den Reitern Spiele, Rangliste und Profil.
- Ein gemeinsamer Charakter für alle Spiele: Name, Avatar-Editor (derselbe wie in Brainclash) und Banner. Neue Spieler legen ihn im Hub an.
- Gesamtpunkte und Hub-Level über alle Spiele, eigene Hub-Titel (Frischling … Unsterblich).
- Rangliste „Gesamt“ und je Spiel.
- „Gerade online“: zeigt Freunde, egal ob im Hub oder in einem Spiel.
- Spieleliste `shared/games.js`: Ein Eintrag pro Spiel, daraus entstehen Kachel, Ranglisten-Reiter und Profilwerte.
- Gemeinsame Bausteine in `shared/` (Design, Avatar, Firebase) für alle künftigen Spiele.
- Testmodus `?demo` ohne Datenbank, Testserver `tools/lokal-testen.js`.
- Dokumentation in `README.md` und `docs/`.

**Brainclash**
- Ist jetzt Spiel Nr. 1 im Ordner `brainclash/`.
- Einzige Änderung am Spiel: Zurück-Knopf „‹“ zum Hub links neben dem Logo.
- Gleiche Datenbank, gleiche Profile. Die alte Adresse `ilordviper.github.io/brainclash/` läuft unverändert weiter.

**Datenbank**
- `firestore.rules`: Regel für Spielstände künftiger Spiele vorbereitet (noch auskommentiert, nichts in Firebase geändert).

**Beim Testen behoben**
- Der Testmodus speicherte sein Testprofil zuerst unter demselben Browser-Schlüssel wie Brainclash. Brainclash hat es daraufhin als „Testspieler“ in die echte Datenbank hochgeladen. Der Eintrag wurde sofort gelöscht, der Testmodus nutzt jetzt einen eigenen Schlüssel (`hub_demo_profile`).
