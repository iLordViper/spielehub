# Agentenclash

Partyspiel im Hub (1.4.0): „Spion unter uns“ für 3–16 Leute am selben Tisch. Alle bekommen geheim **denselben Ort** und eine **Rolle** dort – nur der **Agent** kennt den Ort nicht. Ihr fragt euch reihum aus und versucht, den Agenten zu enttarnen, bevor er errät, wo ihr seid.

**Ohne Chat – mit Absicht:** Agentenclash wird am Tisch gespielt, Fragen und Antworten laufen laut. Das Handy zeigt nur Akte, Uhr, Knöpfe und Spickzettel. Darum gibt es weder Chat noch Sprechblasen, Emoji-Reihe oder einen `chat`-Unterordner. Die freie Fläche geht an große Tippflächen.

Gemeinsamer Vertrag für alle Partyspiele: [partyspiele-bauplan.md](partyspiele-bauplan.md).

## Dateien

| Datei | Zweck |
|---|---|
| `agentenclash/index.html` | Das Spiel: Menü, Raum mit Code, Geheimakte, Anklage, Abstimmung, Enthüllung, Spickzettel, Ein-Handy-Modus, Demo-Bots (kein Chat) |
| `agentenclash/logik.js` | Reine Spielregeln (`LOGIK`): Verteilen, Anklage, Ort raten, Schlussabstimmung, Punkte, Leitungs-Takt, Leiterwechsel, Verbuchen |
| `agentenclash/logik.test.js` | 169 Prüfungen inkl. simulierter Partie: `node agentenclash/logik.test.js` |
| `agentenclash/inhalte.js` | 7 Pakete, 107 Orte, 876 Rollen, 48 Beispielfragen, 40 Codewörter (`INHALTE`) |
| `agentenclash/inhalte.test.js` | ~900 Prüfungen: `node agentenclash/inhalte.test.js` |
| `agentenclash/demo-db.js` | Mini-Datenbank im Speicher für den Testmodus `?demo` (`DemoDB`), verhält sich wie der benutzte Teil von Firestore |

## Regeln

1. Jeder sieht auf seinem Handy seine **Geheimakte** (gedrückt halten zum Ansehen): Ort, Tarnrolle, Codewort (nur Deko). Der Agent sieht „DU BIST DER AGENT – Einsatzort ??? UNBEKANNT“.
2. Ab **8 Spielern** kann der Gastgeber **2 Agenten** einstellen. Sie kennen sich gegenseitig nicht.
3. Die App zeigt, **wer anfängt**. Wer gefragt wurde, fragt als Nächstes (nicht den, der ihn gerade gefragt hat). 🎲 schlägt eine Beispielfrage vor.
4. **Anklage** (⚖️): jeder einmal pro Runde. Die Uhr hält an, alle außer dem Angeklagten stimmen 30 s lang Ja/Nein. Nur **einstimmig Ja** deckt auf (fehlende Stimmen zählen als Nein). Ist der Angeklagte ein Agent → Dorf gewinnt die Runde, sonst gewinnt der Agent.
5. **Ich weiß den Ort!** (🎯, nur der Agent, nur in der Fragerunde): Ort aus der Liste aller Orte der gewählten Pakete tippen. Richtig → Agent gewinnt, falsch → Agent verliert.
6. **Zeit um** (5/7/9 Min., Standard 7): Schlussabstimmung, jeder tippt 60 s lang **verdeckt** einen Verdächtigen. Wer eindeutig die meisten Stimmen hat, wird aufgedeckt. Agent getroffen → Dorf gewinnt; daneben oder Gleichstand → Agent gewinnt.
7. **Enthüllung:** Trommelwirbel, dann Ort, Agent(en), Urteil, Punkte und alle Rollen (15 s, die Spielleitung kann mit „⏭ Nächste Runde“ abkürzen).
8. Mehrere Runden pro Partie (3/5/7/10, Standard 5). Der Agent wird jede Runde neu ausgelost – nie zweimal hintereinander derselbe, wenn es sich vermeiden lässt. Orte wiederholen sich in einer Partie erst, wenn alle aus den Paketen dran waren.
9. Geht ein Agent mitten in der Runde, zählt die Runde nicht. Sind weniger als 3 Spieler übrig, endet die Partie.

## Punkte & Münzen

| | |
|---|---|
| Agent gewinnt (unentdeckt, Fehlanklage oder Ort erraten) | jeder Agent **4** |
| Dorf gewinnt | jeder Nicht-Agent **1** |
| Ankläger, der den Agenten erwischt | **+2** |
| Richtig getippt in der Schlussabstimmung | **+1** |
| Sieger der Partie | meiste Punkte (Gleichstand = Unentschieden) |
| Hub-Punkte | 30 + 6 je eigenem Punkt, höchstens 120 |
| Münzen | nur online: Sieger 5 🪙, alle anderen 1 🪙 |

Werte: `PUNKTE`, `MUENZEN`, `hubPunkte` in `logik.js`. Hub-Erfolge: „Meisterspion“ (3 Runden als Agent gewonnen), „Spürnase“ (10 Agenten mit enttarnt).

## Ablauf online

1. **Neue Partie** öffnet einen Raum mit großem **Raum-Code** (4 Buchstaben ohne I/O). Am Tisch ansagen – die anderen tippen ihn im Menü unter „Beitreten“ ein.
2. Warteraum von oben nach unten: Code, Mitspieler, Einstellungen (Runden, Fragezeit, Agentenzahl), Pakete (an/aus, mindestens eins), dann „Jemand fehlt noch?“ mit „🔗 Link teilen“ (`navigator.share`, sonst Kopieren, Link `…/agentenclash/#tisch-<id>`), WhatsApp und Freunde-Liste (Einladung erscheint im Hub). Der Startknopf des Gastgebers klebt unten am Bildschirm und ist ab 3 Spielern aktiv.
3. Phasen je Runde (Feld `phase`): `karten` (30 s oder bis alle „bereit“) → `fragen` → ggf. `anklage` → `abstimmung` → `aufloesung` → nächste Runde.
4. Spielbildschirm: oben Runde und große Uhr. In der Fragerunde stehen die Knöpfe (🎲 Beispielfrage, ⚖️ Anklagen, beim Agenten 🎯 Ich weiß den Ort!) über der Akte. Darunter kommen Mitspieler mit Punkten und der Spickzettel. Bei neuer Phase oder Runde springt die Ansicht nach oben.
5. Neu laden mitten im Spiel geht: Zustand kommt aus dem Raum + eigener Geheimakte. Ein-Handy-Partien liegen im Browser (`ac_tisch`) und lassen sich im Menü fortsetzen.

## Spielleitung

- Nur das Gerät mit `uid == leiter` treibt den Ablauf: `takt()` alle 700 ms fragt `LOGIK.takt(R, wissen, jetzt)` und schreibt **nur bei Phasenwechseln**, immer per Transaktion (nur wenn `runde`/`phase` noch gleich sind). Countdowns stehen nie in der Datenbank, nur `phaseBis` (ms).
- Die Leitung kennt die Lösung (`geheim/_leitung`). Technisch kennt sie damit alles – unter Freunden in Ordnung, die App zeigt es ihr aber nicht an.
- **Leiterwechsel** (`LOGIK.sollUebernehmen`): Ist die Leitung in `weg`, übernimmt der erste aktive Spieler. Hängt sie (Phase seit 20 s fällig, z. B. Handy gesperrt), übernimmt der nächste Spieler nach ihr in Beitrittsreihenfolge, nach weiteren 20 s der übernächste. Übernahme per Transaktion (`leiter` = eigene uid), danach lädt das neue Gerät `geheim/_leitung`.
- Fehlt die Lösung trotzdem (sollte nie passieren), wird die Runde nach 3 Ladeversuchen neu gemischt.

## Gespeichert

| Wo | Was |
|---|---|
| `partien/agentenclash/liste/{id}` | Raum – nur Öffentliches (Felder unten) |
| `…/{id}/geheim/{uid}` | Geheimakte eines Spielers. Schreibt nur die Spielleitung, lesen der Spieler und die Leitung |
| `…/{id}/geheim/_leitung` | Lösung der Runde. Gehört keinem Spieler, also liest sie nur die Leitung |
| `…/{id}/aktionen/{uid}` | verdeckte Schlussstimme. Schreibt nur der Spieler, lesen er und die Leitung |

| `spielstand/agentenclash/spieler/{uid}` | Spielstand (unten) |
| Browser | `ac_stand` (Kopie), `ac_ton`, `ac_tisch` (laufende Ein-Handy-Partie), `ac_tischNamen`, `ac_spick_<raum>_<runde>` (Spickzettel). Testmodus: `ac_demo_*` |

### Raum-Felder

| Feld | Inhalt |
|---|---|
| `host`, `leiter` | Gastgeber, aktuelle Spielleitung (am Anfang = host) |
| `players`, `info`, `invited`, `weg` | uids (Beitrittsreihenfolge), `{uid:{name, avatar}}`, Eingeladene, Gegangene |
| `status` | `lobby` → `laeuft` → `fertig` / `abgebrochen` |
| `code` | Raum-Code, 4 Großbuchstaben ohne I/O/Ziffern |
| `createdAt`, `updatedAt`, `startedAt` | ms |
| `winner` | uid oder `remis` |
| `einst` | `{runden, minuten, agenten (1/2), pakete:[ids]}` |
| `runde`, `phase`, `phaseBis` | laufende Runde, Phase, Ende der Phase (ms) |
| `rest` | Restzeit der Fragerunde, solange eine Anklage läuft (Uhr steht) |
| `starter` | wer die erste Frage stellt |
| `agentenZahl` | 1 oder 2 (öffentlich, damit alle wissen, wie viele es sind) |
| `bereit` | uids, die in der Kartenphase „bereit“ gedrückt haben |
| `anklage` | `{von, gegen, stimmen:{uid:true/false}, start}` – offene Abstimmung |
| `angeklagt` | uids, die in dieser Runde schon angeklagt haben |
| `abgelehnt` | letzte abgelehnte Anklage `{von, gegen, ja, nein, runde}` |
| `ortTipp` | `{von, ort, ts}` – der Agent hat getippt (er gibt sich damit selbst zu erkennen; die Leitung wertet sofort aus) |
| `gewaehlt` | uids, die in der Schlussabstimmung schon gewählt haben (WAS, steht in `aktionen`) |
| `ergebnis` | erst nach der Auflösung: `{sieger:'agent'|'dorf'|null, grund, agenten, punkte, helfer, ort:{id,name,emoji}, rollen, verdacht, zahl, anklaeger, angeklagter, tippOrt, runde}` |
| `punkte` | Gesamtpunkte `{uid:n}` |
| `verlauf` | je Runde `{runde, ort, agenten, sieger, grund, helfer}` (für Endstand und Statistik) |
| `benutzt` | Ort-Ids, die in dieser Partie schon dran waren |

`grund`: `enttarnt`, `fehlanklage`, `ortRichtig`, `ortFalsch`, `entdeckt` (Schlussabstimmung getroffen), `unentdeckt`, `agentWeg`. `helfer` = wer beim Enttarnen geholfen hat (zählt für `enttarnt`).

### geheim & aktionen

| Dokument | Felder |
|---|---|
| `geheim/{uid}` | `runde, agent (bool), ort:{id,name,emoji} \| null, rolle \| null, codewort, agentenZahl, nr` (Aktennummer, Deko) |
| `geheim/_leitung` | `runde, ortId, ortName, ortEmoji, agenten:[uid], rollen:{uid: rolle \| null}` |
| `aktionen/{uid}` | `runde, verdacht (uid), ts` |

Rundenstart und Geheimakten werden in **einer** Transaktion geschrieben. Ort und Agent stehen nie im Raum-Dokument, bevor die Runde aufgelöst ist (der Rauchtest prüft das in jeder Runde).

### Spielstand-Felder

`punkte, muenzen, siege, spiele, alsAgent` (Runden als Agent), `agentSiege` (Runden als Agent gewonnen), `enttarnt` (Agenten mit enttarnt), dazu `bestePunkte` und `gezaehlt` (Partie-Ids, letzte 50 – jede Partie wird genau einmal verbucht). Wer die Partie verlassen hat (`weg`), bekommt nichts. Gespeichert mit `set(…, {merge:true})`, nie ins Profil.

## Ein-Handy-Modus

Ohne Internet und ohne Profil: Namen eintippen (werden gemerkt), Pakete/Runden/Zeit wählen. Das Handy geht reihum: „Gib das Handy an …“ → „Ich bin …“ → Akte gedrückt halten → „Gemerkt“ (erst nach dem Ansehen frei). Dann liegt es mit großer Uhr in der Tischmitte: Beispielfrage, Pause, Spickzettel, **⚖️ Anklage** (wer klagt an, wen, war es einstimmig per Handzeichen?), **🎯 Agent kennt den Ort** (Agent gibt sich zu erkennen und tippt), Zeit vorbei → „zeigt gleichzeitig auf euren Verdächtigen“ und die Mehrheit antippen. Gleiche Regeln und Punkte (bei der Mehrheit bekommen alle aus dem Dorf den Treffer-Punkt), aber keine Münzen und keine Hub-Punkte.

## Handy & Optik

- Hochkant ab 360 px (Maßstab 375 px), Querformat zweispaltig. Tippflächen mindestens 48 px, Spielknöpfe 64 px, Ja/Nein bei der Anklage 68 px, Eingaben 16 px. Erst unter 340 px werden Bilder und Schrift kleiner.
- Geheimakte als Aktendeckel aus Packpapier mit Stempel „STRENG GEHEIM“ und Fingerabdruck-Feld; gedrückt halten (auch Leertaste/Enter) klappt den Dienstausweis auf: Foto-Ecken mit Avatar, Einsatzort, Tarnrolle, Codewort, Stempel. Agent: schwarz-roter Ausweis mit „?“ im Foto.
- Anklage: rotes Panel mit Scheinwerfer auf dem Angeklagten, Countdown-Ring, Stimmen-Chips, Alarmton, Ticks in den letzten 5 s.
- Enthüllung: Trommelwirbel (2,6 s, Ordner wackelt), dann Ort, Agent(en) und gestempeltes Urteil, Jubel/Konfetti für die Gewinnerseite.
- Bildschirm bleibt wach (`navigator.wakeLock`), Vibration, alle Töne erzeugt (WebAudio), Ton an/aus wird gemerkt. Animationen mit `prefers-reduced-motion` abgeschwächt.
- **Spickzettel:** alle Orte der gewählten Pakete, antippen = durchstreichen (je Raum und Runde gemerkt). Beim Ort-Raten sind durchgestrichene Orte blass.

## So fügst du einen Ort hinzu

1. In `agentenclash/inhalte.js` im passenden Paket eine Zeile anlegen:
   `O('Leuchtturm','🗼',['Leuchtturmwärter','Seenotretterin', …]),` – 7 bis 10 Rollen, keine doppelt.
2. Die Id (`leuchtturm`) entsteht automatisch aus dem Namen und muss über alle Pakete eindeutig sein. Einen Ort später **nicht umbenennen** (die Id steht in `verlauf`/`benutzt` alter Partien), lieber neu anlegen.
3. `node agentenclash/inhalte.test.js` – prüft Anzahl, Doppelte, Emoji, Rollen.

## So fügst du ein Paket hinzu

1. In `PAKETE` (inhalte.js) einen Block anhängen: `{id:'schule', name:'Schule', emoji:'🎒', farbe:['#…','#…'], orte:[…mindestens 8…]}`. `id` klein, ohne Umlaute, eindeutig.
2. Test laufen lassen. Das Paket erscheint im Warteraum und im Ein-Handy-Modus automatisch zum An-/Abwählen und ist in neuen Räumen eingeschaltet – soll es anfangs aus sein, seine id in `STANDARD_AUS` eintragen.

Beispielfragen stehen in `FRAGEN`, Codewörter in `CODEWOERTER` (beide in inhalte.js).

## Testmodus

`node tools/lokal-testen.js` → `http://localhost:8080/agentenclash/?demo`. Der Testmodus benutzt den **echten Live-Code**, nur mit `demo-db.js` statt Firestore: Raum anlegen, „🤖 Bots dazuholen“ (oder einzelne Bots einladen), starten. Bots werden bereit, stimmen ab, klagen manchmal an und raten als Agent irgendwann den Ort. Bots, die erst nach dem Start beitreten würden, bleiben still weg. Erwartete Beitritts-Fehler (`weg`, `laeuft`, `voll`) landen generell nicht als `console.error`: Menschen sehen einen Toast, Bots gar nichts. Zusätzlich gibt es **1 Minute** Fragezeit zum schnellen Durchspielen. Nach dem Neuladen ist alles weg.

## Tests

- `node agentenclash/logik.test.js` – Rollenverteilung (3–16 Spieler, 1/2 Agenten, Agentenwechsel), Anklage & Stimmen, Ort raten, Schlussmehrheit, Punkte, alle Phasen von `takt`, Leiterwechsel (weg, hängt, Reihe), Verbuchen genau einmal (inkl. `gezaehlt` ≤ 50), komplette simulierte Partie.
- `node agentenclash/inhalte.test.js` – ≥ 80 Orte, 7–10 Rollen, keine Doppelten, Emoji, ≥ 40 Fragen.
- Am 10.12.2026 zusätzlich: Syntaxprüfung aller Skripte und ein Rauchtest mit nachgebautem Mini-DOM (Menü, Ein-Handy-Partie über 3 Runden mit Anklage/Schluss/Ort, Demo-Raum mit 5 Bots über 3 Runden bis zum Endstand inkl. Verbuchen, Revanche, falscher Code, Leiterwechsel, Agent rät falschen Ort, Offline-Start, dazu: nirgends ein Chat, kein `chat`-Dokument, Reihenfolge im Warteraum). Noch nicht im echten Browser und nicht mit der echten Datenbank getestet.
