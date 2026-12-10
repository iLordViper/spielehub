# Nachtclash

Spiel im Hub (Partyspiel): **Werwolf am Tisch.** 5–16 Leute sitzen zusammen, jeder hat sein Handy. **Es gibt keinen Chat** – geredet wird laut am Tisch (Wunsch von Maximilian, 10.12.2026). Das Handy ist der Spielleiter: verteilt geheime Rollen, sagt mit Sprachausgabe durch Nacht und Tag an, rechnet Tode, Tränke, Jäger, Liebespaar und Sieg aus. Dazu der **Erzähler-Modus**: ein Handy, kein Internet, ein Mensch moderiert, die App sagt an und rechnet.

Bauplan aller Partyspiele: `docs/partyspiele-bauplan.md`.

## Dateien

| Datei | Zweck |
|---|---|
| `nachtclash/index.html` | Das Spiel: Menü, Warteraum, Live-Partie, Spielleitung, Visionen & Notizen, Demo-Bots, Erzähler-Modus, Szene, Ton & Sprache |
| `nachtclash/logik.js` | Alle Regeln ohne Bildschirm (`NACHT_LOGIK`): Rollen-Vorschlag, Verteilen, Nacht auflösen, Abstimmung, Jäger, Liebespaar, Sieg, Spielleiter-Wechsel, Verbuchen |
| `nachtclash/logik.test.js` | 387 Prüfungen inkl. 400 Zufallspartien: `node nachtclash/logik.test.js` |
| `nachtclash/inhalte.js` | Alles zum Lesen und Hören (`NACHT_INHALTE`): Rollen (Text, Kartenlook), Nachtaufgaben, Sprachansagen (je ≥ 3 Varianten), Träume, Zeitleisten-Texte |
| `nachtclash/inhalte.test.js` | 413 Prüfungen: `node nachtclash/inhalte.test.js` |
| `nachtclash/demo-db.js` | Speicher-Datenbank im Firestore-Format (`DemoDB`) für `?demo` – derselbe Spielcode läuft ohne Internet mit Bots |

## Regeln

- Jeder bekommt geheim eine Rolle (Karte **gedrückt halten** zum Ansehen).
- **Nacht:** alle Handys werden dunkel, **jeder** tippt etwas (sonst verrät das Tippen, wer eine Rolle hat): Wölfe ihr Opfer, Seherin ihren Blick … alle ohne Nachtaufgabe beantworten „Wen verdächtigst du?“ – das erscheint anonym im Morgenbericht. Ist die Hexe im Spiel, folgt die **Hexenzeit** (alle anderen wählen dort einen Traum; tote Hexe: trotzdem eine kurze Hexenzeit, damit niemand etwas merkt).
- Wölfe sehen ihr Rudel und live, wen die anderen Wölfe wählen. Mehrheit entscheidet, Gleichstand = Zufall.
- **Morgen:** Glocke, Animation der Toten (mit Rolle, wenn „Rolle beim Tod zeigen“ an ist), anonymer Verdacht, häufigster Traum.
- **Tag:** Diskussion mit Zeit (2/3/5/7 Min). Abstimmung startet, wenn alle „Ich will abstimmen“ gedrückt haben, die Zeit um ist oder die Spielleitung „Diskussion beenden“ drückt.
- **Abstimmung offen**: jeder sieht, wer wen wählt; ändern bis zum Schluss. „Niemand“ ist wählbar (hat „Niemand“ mindestens so viele Stimmen wie der Erste → niemand stirbt). **Gleichstand** = je nach Einstellung *niemand* oder *Stichwahl* (in der Stichwahl wieder Gleichstand → niemand).
- **Tote** sehen alle Rollen und das Liebespaar (nachts als „Geisterstunde“, tagsüber in der Spielerleiste), stimmen nicht mehr ab und verraten am Tisch nichts.
- **Sieg:** Dorf, wenn kein Wolf mehr lebt. Wölfe, wenn mindestens so viele Wölfe wie andere leben. **Gemischtes Liebespaar** (Wolf + Dorf) gewinnt allein, wenn nur noch die beiden leben. Lebt niemand mehr: Remis.
- Reihenfolge der Nacht: (Amor, Verliebte nur Nacht 1) → Beschützer → Schlafwandler → Seherin → Nachtwächter → Wölfe → Hexe (`nachtSchritte`).

## Rollen

| Rolle | Team | Was sie kann |
|---|---|---|
| 🐺 Werwolf | Rudel | Wählt nachts mit dem Rudel ein Opfer. Sieht sein Rudel und dessen Stimmen. |
| 🧑‍🌾 Dorfbewohner | Dorf | Nichts – nachts anonymer Verdacht. |
| 🔮 Seherin | Dorf | Sieht jede Nacht die genaue Rolle eines Spielers: direkt nach „Hineinsehen“ als große Karte (gedrückt halten), ebenso in der Hexenzeit und am Morgen, danach in den Notizen. |
| 🧪 Hexe | Dorf | Sieht das Opfer der Wölfe. Ein Heiltrank (auch für sich), ein Gifttrank – je einmal pro Spiel, beide in derselben Nacht möglich. |
| 🏹 Jäger | Dorf | Stirbt er (Nacht, Urteil, Gift, Kummer), nimmt er sofort jemanden mit. Wer zu lange zögert, schießt nicht. |
| 💘 Amor | Dorf | Verliebt in Nacht 1 zwei Spieler (auch sich selbst). Stirbt einer, stirbt der andere vor Kummer. Die Verliebten erfahren es am Morgen. |
| 🛡️ Beschützer | Dorf | Schützt nachts ein Haus (auch das eigene) vor den Wölfen, nicht zweimal hintereinander dasselbe. Hilft nicht gegen Gift. |
| 🤪 Dorftrottel *(eigene Rolle)* | Dorf | Wird er am Tag verurteilt, wird seine Karte gezeigt und er überlebt – darf aber nie wieder abstimmen. Beim zweiten Mal stirbt er. |
| 🛌 Schlafwandler *(eigene Rolle)* | Dorf | Schläft jede Nacht in einem fremden Haus. Greifen die Wölfe sein eigenes Haus an, ist er nicht da und überlebt. Greifen sie das Haus an, in dem er liegt, stirbt er mit. |
| 🏮 Nachtwächter *(eigene Rolle)* | Dorf | Beobachtet nachts ein Haus und erfährt, sobald die Wölfe fertig sind (Hexenzeit, sonst Morgen; groß, gedrückt halten, danach in den Notizen): 🕯️ Licht (dort hat jemand eine echte Nachtaufgabe), 🌑 dunkel, oder 🚪 leer (Schlafwandler unterwegs). |

Feinheiten der Nacht (`nachtAufloesen`): Wolfsopfer überlebt, wenn er unterwegs (Schlafwandler), beschützt oder geheilt ist. Heiltrank ist auch verbraucht, wenn der Beschützer schon gerettet hat. Gift auf die Hexe selbst geht nicht. Alle Tode lösen Liebespaar-Kette und Jäger aus (außer wer die Partie verlässt).

### Vorschlag je Spielerzahl (`vorschlag(n)`, im Warteraum änderbar)

| Spieler | Rollen |
|---|---|
| 5 | Werwolf, Seherin, Hexe, 2× Dorfbewohner |
| 6 | Werwolf, Seherin, Hexe, Jäger, 2× Dorfbewohner |
| 7 | 2× Werwolf, Seherin, Hexe, Jäger, 2× Dorfbewohner |
| 8 | 2× Werwolf, Seherin, Hexe, Jäger, Amor, Dorftrottel, Dorfbewohner |
| 9 | 2× Werwolf, Seherin, Hexe, Jäger, Amor, Beschützer, Dorftrottel, Dorfbewohner |
| 10 | 3× Werwolf, Seherin, Hexe, Jäger, Amor, Beschützer, Dorftrottel, Dorfbewohner |
| 11 | 3× Werwolf, … wie 10 + Schlafwandler |
| 12 | 3× Werwolf, … wie 11 + Nachtwächter |
| 13 | 3× Werwolf, alle Sonderrollen, 2× Dorfbewohner |
| 14–16 | 4× Werwolf, alle Sonderrollen, 2–4× Dorfbewohner |

Manuell: „Vorschlag“ ausschalten und mit +/− zusammenstellen. `pruefeRollen` meldet, wenn die Summe nicht passt, kein Wolf dabei ist oder die Wölfe schon zu Beginn gleich stark wären.

## Ablauf live

1. **Neues Dorf** öffnet einen Raum mit 4-Buchstaben-**Code** (ohne I/O). Andere tippen den Code im Menü ein, kommen über Link/WhatsApp oder die Einladungsliste.
2. Gastgeber stellt Rollen, Gleichstand-Regel, „Rolle beim Tod zeigen“, Diskussions- und Nachtzeit ein und startet ab 5 Spielern (max. 16).
3. Phasen (Feld `phase`): `verteilen → nacht → [hexe] → morgen → [jaeger] → tag → abstimmung → [stichwahl] → urteil → [jaeger] → nacht …` bis `status:'fertig'`.
4. Ende: alle Rollen aufgedeckt, Zeitleiste jeder Nacht und jedes Tages, Konfetti für die Sieger, Münzen + Hub-Punkte, „Nochmal mit allen“.

Zeiten (`ZEIT` oben im Skript): Rollen ansehen 75 s, Nacht einstellbar (Standard 45 s, mindestens 6 s), Hexe 25 s, Morgen 9 s + 2,5 s je Toter, Jäger 35 s, Abstimmung 60 s, Stichwahl 45 s, Urteil 8 s. Sind alle fertig, geht es nach 1,5 s weiter.

**Sprachansage & Atmo** (Wind, Wolfsheulen mit WebAudio, Kirchenglocke am Morgen) laufen **nur am Handy der Spielleitung** (bzw. am Erzähler-Handy), sonst hallt es zehnfach. Ton und Sprachansage lassen sich im Menü getrennt abschalten. Alle Handys: Vibration bei Nacht/Morgen/Jäger, Bildschirm bleibt wach (Wake Lock), nachts wird alles abgedunkelt.

## Bildschirm (Handy hochkant, 375 px)

- Kopf: Menü, Phase, Uhr, 🃏 **Rolle & Notizen**. Darunter der Inhalt der Phase, unten die Spielerleiste (Tote, bekannte Rollen, Stimmen). Kein Chat, keine Sprechblasen, keine Emojis.
- Große Tippflächen: Ziele in 3 Spalten (Avatar 60 px, mind. 108 px hoch), Abstimmungszeilen 70 px, Tränke 68 px, Knöpfe im Kopf 48 px.
- **Visionen:** Seherin und Nachtwächter sehen ihr Ergebnis als große Halte-Karte (nur beim Gedrückthalten sichtbar), in der Nacht bzw. ab der Hexenzeit bis zum Morgen. Alle bisherigen Ergebnisse stehen auf der **Notizen-Karte** im 🃏-Fenster (`notizen()`, `notizKarte()`, `visionen()`).
- **Scrollen:** Neue Ansicht, Phase oder Runde (bzw. neuer Erzähler-Schritt) springt nach oben; wird nur neu gezeichnet, bleibt die Position (`scrollStelle()`, Schlüssel in `Z.scrollKey`).

## Spielleitung

- Nur das Handy mit `uid == leiter` rechnet. Es liest alle `aktionen/*` und `geheim/_spiel`, wertet aus und schreibt **per Transaktion** nur Öffentliches in den Raum (`schritt()`, geschützt über `phaseSeq`), Geheimes in `geheim/{uid}`.
- Nachts spiegelt die Spielleitung die Wolfsstimmen in `geheim/{wolf}` und beantwortet den Blick der Seherin sofort. Das Ergebnis des Nachtwächters schreibt sie am Ende der Nacht (Beginn der Hexenzeit) und am Morgen nochmal per `arrayUnion` – derselbe Eintrag kommt dabei nicht doppelt vor.
- **Wechsel** (`logik.js neuerLeiter`): Ist die Spielleitung weg (`weg`), übernimmt sofort der erste aktive Spieler. Hängt sie (Phase seit 20 s überfällig, `LEITER_FRIST`), übernimmt der nächste aktive Spieler nach ihr. Alles Nötige liegt in `geheim/_spiel` + `aktionen`, der Wechsel geht auch mitten in der Nacht.
- Wer den Raum während der Partie verlässt, kommt in `weg` und scheidet beim nächsten Phasenwechsel still aus (kein Jäger, keine Kummer-Kette).
- Hinweis im Warteraum: technisch kann das Handy der Spielleitung alle Rollen lesen (unter Freunden okay).

## Gespeichert

| Wo | Was |
|---|---|
| `partien/nachtclash/liste/{id}` | Raum, **nur Öffentliches** (Felder unten) |
| `…/{id}/geheim/{uid}` | nur dieser Spieler + Spielleitung: `rolle`, `rudel`, `traenke`, `start`, `wolfStimmen` + `wolfRunde`, `seher` [{runde, ziel, rolle}], `opfer` + `opferRunde` (Hexe), `verliebt`, `waechter` [{runde, ziel, ergebnis}], `schutzLetzter`; Tote zusätzlich `alle` (alle Rollen), `liebe`, `tot:true` |
| `…/{id}/geheim/_spiel` | nur Spielleitung: `seq`, `zustand` (Rollen, lebend, tote, liebe, traenke, schutzLetzter, stumm, runde), `nacht` {runde: gesammelte Eingaben}, `verlauf`, `minBis`, `besetzung` |
| `…/{id}/aktionen/{uid}` | verdeckte Eingaben, nur ich + Spielleitung: `nacht<runde>` {ziel \| amor:[a,b], fertig, ts}, `hexe<runde>` {heil, gift} oder {traum}, Jäger `jaeger<runde>_<seq>` {ziel} |
| `spielstand/nachtclash/spieler/{uid}` | `punkte, muenzen, siege, spiele, alsWolf, wolfSiege, dorfSiege, ueberlebt, gezaehlt` (letzte 50 Raum-IDs) |
| Browser | `nc_stand` (Kopie), `nc_ton`, `nc_stimme`, `nc_erz` (laufende Erzähler-Partie), `nc_erz_namen`; Testmodus `nc_demo_…` |

### Raum-Felder

Pflicht aus dem Bauplan: `host, leiter, players, info, invited, status ('lobby'|'laeuft'|'fertig'|'abgebrochen'), code, weg, createdAt, updatedAt, winner ('dorf'|'woelfe'|'liebe'|'remis')`.

Nachtclash dazu:

| Feld | Bedeutung |
|---|---|
| `leiterSeit` | seit wann die Spielleitung leitet (für den Wechsel) |
| `einst` | `{rollen, auto, stichwahl, enthuellen, diskussion (s), nachtZeit (s)}` |
| `phase, phaseBis, phaseLaenge, phaseSeq` | aktuelle Phase, Ende (ms), Länge für die Uhr, Zähler gegen doppelte Schritte |
| `runde` | Nacht/Tag-Nummer |
| `lebend, tote, stumm` | Lebende; Tote `[{uid, runde, wann, rolle\|null}]`; stumme Dorftrottel |
| `bericht` | Morgen: `{runde, tote, verdacht {uid: anzahl}, traum}` |
| `bereit` | wer seine Rolle kennt / abstimmen will |
| `stimmen, kandidaten` | offene Tag-Stimmen `{uid: ziel\|'niemand'}`, Stichwahl-Kandidaten |
| `urteil` | `{ziel, trottel, art, rolle, zaehlung, kette, kandidaten}` |
| `jaeger, jaegerOffen` | aktueller Jäger `{uid, danach, ziel, fertig, rolle, kette, schluessel}`, wartende Jäger |
| `besetzung` | Rollen-Anzahl dieser Partie |
| `aufgedeckt, gewinner, liebe, verlauf` | erst am Ende: alle Rollen, Sieger-UIDs, Liebespaar, Zeitleiste |

## Punkte & Münzen

| | |
|---|---|
| Hub-Punkte | 30 + 50 Sieg + 20 überlebt + 4 je weitere Runde (max. 20), höchstens 120 (`punkteFuer`) |
| Münzen | nur live mit Freunden: Sieger 5 🪙, alle anderen 1 🪙 (`MUENZEN`) |
| Sieger | Team des Siegers; beim Liebespaar-Sieg nur die zwei. Mitglieder eines gemischten Paares gewinnen nur mit dem Liebespaar-Sieg. |

Verbucht wird genau einmal pro Partie (`verbuchen`, Raum-ID in `gezaehlt`), nicht für Spieler in `weg`. Erzähler-Modus: keine Münzen, keine Punkte. Hub-Erfolge nutzen `wolfSiege` und `ueberlebt` (stehen in `shared/erfolge.js`).

## Erzähler-Modus

Ein Handy, ohne Internet. Namen eintippen (5–16) → Rollen (Vorschlag oder manuell) → Handy reihum weitergeben, jeder hält seine Karte gedrückt (Wölfe sehen ihr Rudel) → die App führt Schritt für Schritt durch die Nacht und liest vor; der Moderator tippt an, worauf die Rollen zeigen (Seherin/Nachtwächter bekommen den Bildschirm gezeigt). Die App rechnet Tode, Tränke, Liebespaar, Jäger, Dorftrottel und Sieg aus, Tag mit Timer (Pause, +1 Min), Abstimmung per Fingerzeig (Ergebnis antippen, Gleichstand → Stichwahl oder niemand). 📋 zeigt dem Moderator jederzeit alle Rollen. Der Stand liegt nach jedem Schritt in `nc_erz` – Neuladen oder Pause über das Menü geht.

## Testmodus

`nachtclash/?demo`: ohne Datenbank (`demo-db.js`). „Demo-Raum mit Bots“ öffnet einen Raum mit 6 Bots, die beitreten, bereit drücken, nachts handeln (sie lesen nur ihr eigenes Geheimnis), abstimmen und als Jäger schießen. Der Erzähler-Modus läuft dort genauso.

## So fügst du eine Rolle hinzu

1. **`logik.js`**: Eintrag in `REGELN` (`team`, `max`, optional `nacht`), in `REIHENFOLGE` einsortieren, ggf. in `SONDER` (ab welcher Spielerzahl im Vorschlag).
2. Hat sie eine Nachtaufgabe: `aufgabe()` (welche Aufgabe), `ziele()` (wen sie antippen darf), `sammleNacht()` (Eingabe einsammeln), `nachtAufloesen()` (Wirkung + Ereignis `{art:…}`), `nachtSchritte()` (Platz in der Erzähler-Nacht), ggf. `licht()` für den Nachtwächter.
3. Wirkt sie bei Tod/Urteil: `toeten()` bzw. `hinrichten()`. Eigenes Siegziel: `sieg()` und `gewinner()`.
4. **`inhalte.js`**: `ROLLEN.<id>` mit `name, emoji, kurz, text, ziel, karte [3 Farben], muster` (neues Muster auch in `MUSTER` in `index.html` eintragen), ggf. `AUFGABEN.<aufgabe>`, `ANSAGEN.e_<schritt>` (≥ 3 Varianten), `ARTIKEL`, `VERLAUF.<art>` für neue Ereignisse.
5. **`index.html`**: Nachtschritt in `ROLLE_VON_SCHRITT` / `SCHRITT_NAME`, Eingabe in `erzNachtSchritt()` (Erzähler). Live zeigt `inhaltNacht()` jede Aufgabe mit Zielen automatisch; was die Spielleitung danach geheim zurückschreibt, steht in `morgenBerechnen()`.
6. Tests ergänzen und laufen lassen: `node nachtclash/logik.test.js` und `node nachtclash/inhalte.test.js` (prüft u. a., dass beide Dateien dieselben Rollen haben).

## So fügst du Ansagetexte hinzu

In `inhalte.js` unter `ANSAGEN.<schlüssel>` einfach einen weiteren String in die Liste schreiben. Platzhalter: `{name}`, `{namen}`, `{rolle}`, `{anzahl}`. Jede Ansage braucht mindestens 3 Varianten (keine doppelten); die App wählt zufällig. Kurz halten – das Handy liest sie laut vor. `e_…` sind die Schritt-Ansagen im Erzähler-Modus, `e_schlaf` muss auch für „Werwölfe“ (Mehrzahl) passen. Danach `node nachtclash/inhalte.test.js`.

## Tests

- `node nachtclash/logik.test.js` – 387 Prüfungen: Vorschläge 5–16, Nacht mit Beschützer/Hexe/Wölfen/Schlafwandler/Nachtwächter, Jäger (auch Kette), Liebespaar-Kette, Dorftrottel, Siegbedingungen inkl. gemischtem Paar, Gleichstände/Stichwahl/„niemand“, Spielleiter-Wechsel, Verbuchen nur einmal, 400 Zufallspartien.
- `node nachtclash/inhalte.test.js` – 413 Prüfungen: Rollen vollständig und gleich wie in logik.js, Kartenlooks einzigartig, Aufgaben-Texte, alle Ansagen mit ≥ 3 Varianten und gültigen Platzhaltern, Zeitleisten-Texte für alle Ereignisse.
- Rauchtest (außerhalb des Repos, Mini-DOM + künstliche Uhr + `demo-db.js`), 531 Prüfungen ok: Menü, 24 Erzähler-Partien mit 5–16 Spielern bis zum Ende, 10 Demo-Live-Partien mit Bots bis zum Ende (Spielleiter weg / hängt mitten in der Nacht, manuelle Rollen ohne Stichwahl, je 2× als Seherin und als Nachtwächter mit Prüfung der Visionen und Notizen), Verbuchen genau einmal, Revanche, kein Chat im Bild und nichts im `chat`-Unterordner, Scrollen (neue Phase/Schritt → oben, sonst bleibt die Position).
- Noch nicht getestet (Stand 10.12.2026): echter Browser, echte Datenbank mit Regeln, Sprachausgabe/WebAudio/Wake Lock auf echten Handys.
