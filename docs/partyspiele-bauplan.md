# Bauplan Partyspiele (1.4.0): Agentenclash, Nachtclash, Schätzclash

Dieser Plan ist der gemeinsame Vertrag für die drei Partyspiele. Wer eins davon
ändert oder ein weiteres Partyspiel baut, hält sich daran. Alles Allgemeine zum
Hub steht in [spiel-hinzufuegen.md](spiel-hinzufuegen.md).

| Spiel | Kennung / Ordner | Spieler | Ohne Internet |
|---|---|---|---|
| 🕵️ Agentenclash | `agentenclash/` | 3–16 | Ein-Handy-Modus (Handy reihum weitergeben) |
| 🐺 Nachtclash | `nachtclash/` | 5–16 | Erzähler-Modus (ein Handy als Spielleiter mit Sprachansage) |
| 📏 Schätzclash | `schaetzclash/` | 2–16 | Solo-Training mit Rekord, Ein-Handy-Modus reihum |

## 1. Dateien je Spiel

```
<kennung>/
  index.html     Spielrahmen: Ansichten, Raum, Chat, Speichern (Vorlage: kritzelclash/ und puttclash/)
  logik.js       reine Spielregeln ohne DOM und ohne Firebase (UMD wie puttclash/physik.js)
  logik.test.js  node <kennung>/logik.test.js – prüft die Regeln
  inhalte.js     Inhalte (Orte/Rollen, Rollen/Texte, Schätzfragen), UMD
  inhalte.test.js  prüft Anzahl, doppelte Einträge, Pflichtfelder
docs/<kennung>.md  Doku: Regeln, Ablauf, Datenfelder, „So fügst du … hinzu“, Tests
```

UMD-Muster (wie `puttclash/physik.js`):
`(function(root){ const X={...}; if(typeof module!=='undefined'&&module.exports)module.exports=X; else root.X=X; })(this);`

## 2. Gemeinsame Bausteine

- Kopf wie in `kritzelclash/index.html`: Schriften, `../shared/theme.css`, unten `../shared/core.js`, `../shared/firebase.js`, `../shared/games.js`, danach `inhalte.js`, `logik.js`, dann das eigene Skript.
- `?demo` = Testmodus ohne Datenbank (eigene localStorage-Schlüssel mit `_demo_`).
- localStorage-Präfixe: `ac_` (Agentenclash), `nc_` (Nachtclash), `sc_` (Schätzclash).
- Profil (Name, Avatar) aus `profiles/{uid}` **nur lesen**. Ohne Profil → Hinweis „Erst ein Charakter“ mit Link zum Hub (wie `holeProfil()` in Kritzelclash). Die Offline-Modi gehen auch ohne Profil.
- Zurück-Knopf `<a class="xbtn" href="../">‹</a>`.

### Online-Anzeige sparsam (Pflicht)

```js
S.pres = HubFirebase.presence(S.fs, S.uid, ids => { S.onlineIds = ids; … });
presSteuern();
function presSteuern(){ if(S.pres) (S.view.name==='menu'||S.view.name==='raum' ? S.pres.resume() : S.pres.pause()); }
function go(v){ S.view=v; presSteuern(); render(); }
```

Während einer Partie wird die Online-Liste nicht mitgelesen. Das spart den Großteil der Lesezugriffe (Firebase-Gratistarif: 50.000 Lesen / 20.000 Schreiben pro Tag für ALLE Spiele zusammen).

## 3. Live-Raum

Pfad: `partien/<kennung>/liste/<id>`, Unterordner `chat`, `geheim`, `aktionen`.

Pflichtfelder (wie Kritzelclash/Puttclash, damit Hub-Einladungen funktionieren):

| Feld | Inhalt |
|---|---|
| `host` | uid des Gastgebers |
| `leiter` | uid der aktuellen Spielleitung (am Anfang = host; ist der host weg, übernimmt der erste aktive Spieler und setzt `leiter` auf sich) |
| `players` | uids, Reihenfolge = Beitritt |
| `info` | `{uid:{name, avatar}}` |
| `invited` | uids, die im Hub eine Einladung sehen |
| `status` | `lobby` → `laeuft` → `fertig` / `abgebrochen` |
| `code` | 4 Großbuchstaben ohne Verwechsler (kein I, O, 0, 1), zum Beitreten am Tisch |
| `weg` | uids, die gegangen sind |
| `createdAt`, `updatedAt` | ms |
| `winner` | uid / Teamname / `remis` |

- **Beitreten am Tisch:** großer Raum-Code im Warteraum, Eingabefeld „Mit Code beitreten“ im Menü (Abfrage `where('code','==',X)`, dann Status `lobby` filtern), außerdem Knopf „Link teilen“ (`navigator.share`, sonst Kopieren) mit `…/<kennung>/#tisch-<id>`. Der Hub verlinkt Einladungen ebenfalls auf `#tisch-<id>`.
- **Online einladen:** wie Kritzelclash (Liste der Freunde online → `invited`).
- **Beitreten** per Transaktion, nur bei `status=='lobby'` und unter 16 Spielern (die Datenbankregel erlaubt für diese drei Spiele bis 16).
- **Spielleitung:** Nur der Client mit `uid==leiter` treibt den Ablauf (Takt alle 500–1000 ms: prüft Zeiten, schreibt **nur bei Phasenwechsel**, per Transaktion). Alle anderen zeigen nur an. Keine Schreibzugriffe pro Sekunde, keine Countdowns in der Datenbank – nur `phaseBis` (ms).
- **Spielleitung weg** (in `weg` oder seit 20 s keine Phase weitergeschaltet, obwohl `phaseBis` vorbei ist): der erste aktive Spieler setzt `leiter` auf sich (Transaktion) und macht weiter.
- **Geheimes:** `geheim/{uid}` = was nur dieser Spieler wissen darf (Rolle, Ort, Rudelmitglieder …). Schreiben darf nur die Spielleitung, lesen der Spieler selbst und die Spielleitung. Nie Geheimes ins Raum-Dokument schreiben. (Die Spielleitung kennt technisch alles – unter Freunden in Ordnung, steht so in der Doku.)
- **Verdeckte Eingaben:** `aktionen/{uid}` (Schätzung, Nachtaktion, geheime Stimme). Schreibt nur der Spieler selbst, lesen er und die Spielleitung. Die Spielleitung wertet aus und schreibt das **Ergebnis** öffentlich ins Raum-Dokument.
- **Offene Abstimmungen** (z. B. Tag-Abstimmung) dürfen ins Raum-Dokument (`stimmen.{uid}`).
- **Kein Chat** (Entscheidung von Maximilian, 10.12.2026): Partyspiele werden am Tisch gespielt, darum gibt es weder Chat noch Sprechblasen noch Emoji-Reihe. Die Fläche gehört großen, übersichtlichen Bedienelementen. Das gilt auch für kommende Partyspiele (Brettspiel, Casino …).
- **Ansichtswechsel:** Bei neuer Ansicht oder Phase springt die Seite nach oben; den Scroll nur behalten, wenn Ansicht und Phase gleich bleiben.
- Neu laden mitten im Spiel muss gehen (Zustand kommt komplett aus Raum + eigenem `geheim`-Dokument).

## 4. Speichern, Punkte, Münzen

`spielstand/<kennung>/spieler/{uid}`, jeder nur sein eigenes Dokument, `set(…,{merge:true})`.
Eine Partie wird genau einmal verbucht (`gezaehlt: [partieIds]` wie Puttclash, gekürzt auf die letzten 50).

Münzen (Hub-Regel): nur Live-Partien mit Freunden, **Sieg 5, sonst 1**. Offline-Modi geben keine Münzen und keine Hub-Punkte.
Hub-Punkte: etwa 30–120 pro Live-Partie, Feld `punkte`.

Pflichtfelder im Spielstand (der Hub liest sie in `shared/games.js` und `shared/erfolge.js`):

| Spiel | Felder |
|---|---|
| Agentenclash | `punkte, muenzen, siege, spiele, alsAgent` (Runden als Agent), `agentSiege` (Runden als Agent gewonnen), `enttarnt` (Agenten mit enttarnt) |
| Nachtclash | `punkte, muenzen, siege, spiele, alsWolf, wolfSiege` (Siege als Werwolf), `dorfSiege`, `ueberlebt` (Partien bis zum Ende überlebt) |
| Schätzclash | `punkte, muenzen, siege, spiele, volltreffer` (höchstens 2 % daneben), `fragen` (beantwortet), `rekord` (bestes Solo-Training) |

## 5. Handy zuerst

- Hochkant ab 360 px Breite, Querformat darf nicht kaputt gehen. `viewport-fit=cover`, Safe-Area-Ränder.
- Tippflächen mindestens 44 px, nichts nur per Hover. Eingabefelder 16 px Schrift (sonst zoomt das iPhone). Zahlen-Eingabe mit `inputmode="decimal"` und eigenem großen Ziffernblock, wo es passt.
- Bildschirm wach halten, solange eine Partie läuft (`navigator.wakeLock`, Fehler ignorieren).
- Geheime Infos nur nach „Gedrückt halten zum Ansehen“ (oder Antippen zum Aufdecken / Verdecken), damit der Nachbar nicht mitliest.
- Vibration und kurze erzeugte Töne (WebAudio, keine Downloads), Ton aus/an merken.
- Arcade-Look wie die anderen Hub-Spiele: kräftige Verläufe, weiche Schatten, Konfetti am Ende (`confetti()` aus core.js), Animationen mit `prefers-reduced-motion` abschwächen.

## 6. Tests

- `node <kennung>/logik.test.js` und `node <kennung>/inhalte.test.js` müssen grün sein.
- Seite im Browser mit `node tools/lokal-testen.js` → `http://localhost:8080/<kennung>/?demo`.
- Live-Test mit zwei Testspielern wie bei Puttclash (Browser + REST-Skript), danach alle Testdaten löschen.
