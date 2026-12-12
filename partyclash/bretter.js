/* ==========================================================================
   PARTYCLASH · BRETTER (bretter.js)
   --------------------------------------------------------------------------
   Alle Spielbretter als reine DATEN (kein Bildschirm, keine Datenbank, kein
   Zufall). logik.js liest hier Felder und Wege, grafik.js zeichnet daraus
   Insel, Felder und Deko.  Prüfen:  node partyclash/bretter.test.js
   Vertrag: docs/partyclash-schnittstellen.md, Abschnitt 4 „PCBretter“.

   Bereitgestellt (global PCBretter bzw. module.exports):
     PCBretter.liste              → [{id, name, emoji, beschreibung}]  (Eigenschaft, keine Funktion)
     PCBretter.hole(id)           → Brett-Objekt (siehe unten) | null – NICHT verändern!
     PCBretter.registrieren(b)    → legt ein weiteres Brett an (z. B. Test-Bretter in logik.test.js)
     PCBretter.feld(brett, id)    → Feld-Objekt | null (schnell, mit Index)
     PCBretter.vorgaenger(brett, id) → [Feld-ids, deren „nach“ auf id zeigt]
     PCBretter.FELDTYPEN          → alle erlaubten Feldtypen
     PCBretter.DEKO_ARTEN         → alle Deko-Arten, die grafik.js zeichnen muss
     PCBretter.STILE              → Brett-Stile, die grafik.js kennt ('insel', 'stadt')

   Aufbau eines Bretts:
     id, name, emoji, beschreibung
     stil:      'insel' (Standard, wenn weggelassen) | 'stadt' – welcher Untergrund in grafik.js
                  insel: Meer, Strand, Gras aus dem umriss
                  stadt: Nacht-Asphalt mit Häuserblöcken, beleuchtetes Viertel = umriss,
                         Gewässer aus gewaesser, Wege als Straßen mit Gehweg und Mittellinie
     groesse:   {b, h}          Weltkoordinaten (Partyinsel 2400 × 1800, y zeigt nach unten)
     thema:     Farben für grafik.js (wasser, sand, gras …, felder:{typ:farbe})
                  stadt zusätzlich: asphalt, fahrbahn, block, dach, fenster, kai, wegLicht,
                  neon:[Farben], wegBereich:{bereich:Farbe der Mittellinie}
     umriss:    [{x,y}, …]      Inselumriss als Vieleck (grafik.js darf ihn weich zeichnen);
                                bei stil 'stadt' der Rand des beleuchteten Viertels
     gewaesser: nur stil 'stadt' (optional): [{name, weich, punkte:[{x,y}, …]}] Fluss/Becken
     mautSymbol: optional, Emoji für Maut-Anzeigen (Standard 🌉)
     start:     Feld-id des Startfelds
     felder:    [{id, x, y, typ, nach:[ids], bereich, name?, maut?, sortiment?}]
                  nach      mögliche nächste Felder (Einbahn!). Mehr als ein Eintrag = Kreuzung.
                  bereich   Gegend auf dem Brett (für Brett-Ereignisse „alle im Bereich …“)
                  name      Anzeigename für besondere Felder (Strandbar, Teleporter-Fass …)
                  maut      {schlucke:n} und/oder {taler:n} – wer das Feld BETRITT, zahlt
                            (so ist die Hängebrücke gebaut: Maut liegt auf ihrem ersten Feld)
                  sortiment nur bei typ 'laden': Gegenstand-ids, die es hier gibt (sonst alle)
     pokalKandidaten: Feld-ids (nur blaue Felder), auf die der Pokal wandern kann
     bereiche:  {id:{name, emoji}}  Namen der Gegenden (für Ansagen)
     deko:      [{art, x, y, g, text?}]  nur Grafik, g = Größe (1 = normal),
                                text = Aufschrift (neonschild, kiosk, bar; sonst wählt grafik.js)
     ereignisse: [ids]              Brett-Ereignisse (Texte in PCInhalte.BRETT_EREIGNISSE)
     wirkungen: {id:[wirkung, …]}   was ein Brett-Ereignis tut (Bausteine siehe PCLogik.WIRKUNGEN):
                  {art:'taler', wer:'selbst'|'alle'|'andere'|'bereich', bereich?, delta, zurBank?}
                  {art:'trinken', wer:…, bereich?, anzahl}
                  {art:'verteilen', anzahl}          {art:'sperre', felder:[ids], runden}
                  {art:'teleport', bereich?}         {art:'pokalWandert'}
                  {art:'gegenstand', id?}            {art:'vomFuehrenden', taler}
                  {art:'schild'} {art:'spiegel'}     {art:'ex', sonst}   {art:'rad', quelle:'glueck'|'pech'}

   Feldtypen (Wirkung steht in logik.js):
     start, blau, rot, schluck, shot, ereignis, glueck, pech, duell, laden, bank, teleport
     Das Pokalfeld ist KEIN Feldtyp: der Pokal liegt auf einem blauen Feld aus pokalKandidaten.
     Kreuzungen sind kein eigener Typ: ein Feld mit mehreren nach-Einträgen.

   Die Partyinsel (116 Felder) – Wege:
     Hauptrunde f0–f58   im Uhrzeigersinn: Bootssteg → Strand (Strandbar, Strandkiosk) →
                          Dschungel → Nordküste → Dorf (Dorfladen) → Hafen (Hafenwirt = Bank) → Start
     Piratenbucht f59–f71  Umweg an der Lagune mit Piratenschiff, Teleporter-Fass (f66)
                          Kreuzung f8 → zurück auf die Hauptrunde bei f17 (5 Felder länger)
     Hängebrücke f72–f89 Abkürzung quer über die Insel (13 Felder kürzer), Maut 1 Schluck auf f72
                          Kreuzung f14 → zurück bei f46
     Vulkanpfad f90–f103 gefährlicher Weg am Krater vorbei (viel Rot, Shots, Ereignisse),
                          Kreuzung f20 → zurück bei f34; das Ereignis „vulkan“ sperrt f90 für 2 Runden
     Leuchtturm f104–f115 Umweg über die Landzunge mit Leuchtturm und Club Leuchtfeuer
                          Kreuzung f37 → zurück bei f43 (7 Felder länger, viele Schluck-/Shotfelder)

   Die Neon-Stadt (112 Felder, stil 'stadt') – Wege:
     Hauptrunde f0–f57   im Uhrzeigersinn um das Viertel: Marktbrunnen (Start) → Kneipenmeile
                          (Kiosk, Eckkneipe) → Altstadt → Neonboulevard (Cocktailbar, Späti,
                          Shotbar) → Vergnügungsviertel (Spielhalle = Bank) → Nachtmarkt → Start
     Uferpromenade f58–f68 Umweg am Fluss mit Partyboot und Hafenbrücke über das Hafenbecken
                          Kreuzung f5 → zurück auf die Hauptrunde bei f11 (6 Felder länger)
     Taxi-Abkürzung f69–f86 quer durch die Mitte (13 Felder kürzer), Maut 3 Taler auf dem Taxistand f69
                          Kreuzung f13 → zurück bei f45; „Polizeikontrolle“ sperrt f69 für 1 Runde
     Hinterhöfe f87–f98  Umweg im Westen mit U-Bahn-Station (Teleporter, f93) und Kellerbar
                          Kreuzung f16 → zurück bei f23 (6 Felder länger)
     Club-Meile f99–f111 Umweg um den Club Nachtfalter (viele Schluck-/Shotfelder)
                          Kreuzung f35 → zurück bei f41 (8 Felder länger); „Türsteher“ sperrt f99 2 Runden

   ======================================================================
   SO FÜGST DU EIN FELD HINZU
     1. Neue Zeile in felder: {id:'f116', x, y, typ, nach:[…], bereich}. ids nie
        umnummern (sie stehen in laufenden Spielständen), neue ids hinten anhängen.
     2. Beim Vorgänger-Feld die neue id in nach eintragen (oder ersetzen).
     3. Abstand zu den Nachbarn ≈ 70–90 Einheiten, zu allen anderen Feldern ≥ 60.
     4. node partyclash/bretter.test.js – prüft Erreichbarkeit, Sackgassen, Abstände.
   SO FÜGST DU EIN BRETT-EREIGNIS HINZU
     1. id in ereignisse eintragen und die Wirkung in wirkungen beschreiben
        (nur Bausteine aus PCLogik.WIRKUNGEN – neue Bausteine baust du in logik.js
        in der Funktion wirkungAnwenden).
     2. Text in partyclash/inhalte.js unter BRETT_EREIGNISSE (titel, emoji, text, textOhne).
     3. node partyclash/bretter.test.js und node partyclash/inhalte.test.js.
   SO FÜGST DU EIN BRETT HINZU
     1. Unten ein neues Objekt wie PARTYINSEL anlegen und mit registrieren(…) eintragen.
        Felder kann man sich mit einem kleinen Skript entlang von Wegpunkten
        erzeugen lassen (so ist die Partyinsel entstanden) und dann von Hand verfeinern.
     2. Pflicht: start, mind. 1 Laden, 1 Bank, ≥ 8 pokalKandidaten (blau), ≥ 8 ereignisse,
        jedes Feld erreichbar und von jedem Feld zurück zum Start.
     3. In bretter.test.js das Brett zur Liste der geprüften Bretter hinzufügen
        (geprüft werden automatisch alle Bretter aus PCBretter.liste).
     4. grafik.js: neue Deko-Arten (DEKO_ARTEN) zeichnen. Passenden stil wählen ('insel'/'stadt');
        ein ganz neuer Untergrund = neuer Stil (in STILE eintragen, grafik.js „SO FÜGST DU EINEN
        BRETT-STIL HINZU“).
     5. Ereignis-Texte in inhalte.js (BRETT_EREIGNISSE, brett:'<id>'), ids mit eigenem Präfix
        (Neon-Stadt: ns_…), damit sie nicht mit anderen Brettern kollidieren.
   ========================================================================== */
(function(root){
'use strict';

const FELDTYPEN=['start','blau','rot','schluck','shot','ereignis','glueck','pech','duell','laden','bank','teleport'];
/* Deko-Arten, die grafik.js kennen muss (erste Zeile: Partyinsel, ab 'hochhaus': Neon-Stadt). */
const DEKO_ARTEN=['palme','vulkan','leuchtturm','club','strandbar','lagune','schiff','schlucht','huette','steg',
 'felsen','sonnenschirm','schatzkiste','busch',
 'hochhaus','neonschild','laterne','taxi','kiosk','nachtclub','bar','baum','brunnen','ubahn','bruecke','spielhalle','partyboot'];
/* Brett-Stile (grafik.js zeichnet je Stil einen anderen Untergrund): ohne stil = 'insel'. */
const STILE=['insel','stadt'];

/* ---------------------------------------------------------------------------
   BRETT 1: PARTYINSEL 🏝️
   --------------------------------------------------------------------------- */
const PARTYINSEL={
 id:'partyinsel',name:'Partyinsel',emoji:'🏝️',
 beschreibung:'Tropeninsel mit Strandbar, Vulkan, Piratenbucht, Hängebrücke und Club am Leuchtturm.',
 groesse:{b:2400,h:1800},
 thema:{
  wasser:'#1fb5d6',wasserTief:'#0a6fa8',schaum:'#e8fbff',sand:'#f6d98f',sandDunkel:'#e0b866',
  gras:'#5cc65a',grasDunkel:'#2f9446',fels:'#8b8178',lava:'#ff5a1f',holz:'#a0673a',weg:'#fff3d6',
  himmel:'#7fd8ff',nacht:'#1b2a4a',
  felder:{start:'#ffffff',blau:'#2f7bff',rot:'#ff3b4e',schluck:'#ffb21f',shot:'#b03bff',ereignis:'#ffd23f',
   glueck:'#2fd27a',pech:'#4a3b5c',duell:'#ff7a1f',laden:'#19c3b3',bank:'#e2b13c',teleport:'#7a5cff'}
 },
 umriss:[{x:2380,y:930},{x:2333,y:1130},{x:2191,y:1291},{x:2074,y:1435},{x:1938,y:1549},{x:1793,y:1637},{x:1641,y:1694},{x:1490,y:1726},{x:1343,y:1742},{x:1200,y:1774},{x:1048,y:1785},{x:884,y:1785},{x:714,y:1772},{x:525,y:1735},{x:336,y:1655},{x:171,y:1524},{x:77,y:1339},{x:23,y:1138},{x:20,y:930},{x:38,y:725},{x:130,y:541},{x:329,y:427},{x:532,y:369},{x:652,y:277},{x:783,y:208},{x:921,y:164},{x:1060,y:137},{x:1200,y:113},{x:1345,y:106},{x:1502,y:100},{x:1712,y:42},{x:1963,y:20},{x:2239,y:58},{x:2374,y:252},{x:2380,y:466},{x:2380,y:698}],
 start:'f0',
 bereiche:{
  strand:{name:'Sonnenstrand',emoji:'🏖️'},dschungel:{name:'Dschungel',emoji:'🌴'},nordkueste:{name:'Nordküste',emoji:'🌊'},
  dorf:{name:'Inseldorf',emoji:'🛖'},hafen:{name:'Hafen',emoji:'⚓'},bucht:{name:'Piratenbucht',emoji:'🏴‍☠️'},
  bruecke:{name:'Hängebrücke',emoji:'🌉'},vulkan:{name:'Vulkan',emoji:'🌋'},leuchtturm:{name:'Leuchtturm',emoji:'🗼'}
 },
 felder:[
  /* Hauptrunde (im Uhrzeigersinn): Bootssteg, Sonnenstrand mit Strandbar und Strandkiosk */
{id:'f0', x:1150, y:1600, typ:'start', nach:['f1'], bereich:'strand', name:'Bootssteg (Start)'},
  {id:'f1', x:1065, y:1607, typ:'blau', nach:['f2'], bereich:'strand'},
  {id:'f2', x:980, y:1614, typ:'blau', nach:['f3'], bereich:'strand'},
  {id:'f3', x:894, y:1621, typ:'schluck', nach:['f4'], bereich:'strand', name:'Strandbar'},
  {id:'f4', x:810, y:1615, typ:'blau', nach:['f5'], bereich:'strand'},
  {id:'f5', x:727, y:1596, typ:'rot', nach:['f6'], bereich:'strand'},
  {id:'f6', x:644, y:1576, typ:'laden', nach:['f7'], bereich:'strand', name:'Strandkiosk', sortiment:['doppelwuerfel','dreifachwuerfel','schild','lokalrunde','falle']},
  {id:'f7', x:571, y:1533, typ:'blau', nach:['f8'], bereich:'strand'},
  {id:'f8', x:503, y:1482, typ:'ereignis', nach:['f9','f59'], bereich:'strand'},
  /* Dschungel – f8 ist Kreuzung zur Piratenbucht, f14 Kreuzung zur Hängebrücke */
  {id:'f9', x:507, y:1398, typ:'blau', nach:['f10'], bereich:'dschungel'},
  {id:'f10', x:515, y:1313, typ:'rot', nach:['f11'], bereich:'dschungel'},
  {id:'f11', x:516, y:1228, typ:'blau', nach:['f12'], bereich:'dschungel'},
  {id:'f12', x:499, y:1144, typ:'glueck', nach:['f13'], bereich:'dschungel'},
  {id:'f13', x:482, y:1060, typ:'blau', nach:['f14'], bereich:'dschungel'},
  {id:'f14', x:470, y:976, typ:'blau', nach:['f15','f72'], bereich:'dschungel'},
  {id:'f15', x:470, y:890, typ:'rot', nach:['f16'], bereich:'dschungel'},
  {id:'f16', x:470, y:805, typ:'blau', nach:['f17'], bereich:'dschungel'},
  {id:'f17', x:484, y:722, typ:'ereignis', nach:['f18'], bereich:'dschungel'},
  {id:'f18', x:514, y:642, typ:'blau', nach:['f19'], bereich:'dschungel'},
  {id:'f19', x:544, y:562, typ:'pech', nach:['f20'], bereich:'dschungel'},
  /* Nordküste – f20 ist Kreuzung zum Vulkanpfad */
  {id:'f20', x:593, y:495, typ:'blau', nach:['f21','f90'], bereich:'nordkueste'},
  {id:'f21', x:661, y:444, typ:'blau', nach:['f22'], bereich:'nordkueste'},
  {id:'f22', x:730, y:393, typ:'schluck', nach:['f23'], bereich:'nordkueste'},
  {id:'f23', x:798, y:341, typ:'blau', nach:['f24'], bereich:'nordkueste'},
  {id:'f24', x:880, y:319, typ:'rot', nach:['f25'], bereich:'nordkueste'},
  {id:'f25', x:963, y:296, typ:'blau', nach:['f26'], bereich:'nordkueste'},
  {id:'f26', x:1046, y:274, typ:'ereignis', nach:['f27'], bereich:'nordkueste'},
  {id:'f27', x:1129, y:260, typ:'blau', nach:['f28'], bereich:'nordkueste'},
  {id:'f28', x:1215, y:258, typ:'duell', nach:['f29'], bereich:'nordkueste'},
  {id:'f29', x:1300, y:257, typ:'blau', nach:['f30'], bereich:'nordkueste'},
  {id:'f30', x:1386, y:255, typ:'glueck', nach:['f31'], bereich:'nordkueste'},
  {id:'f31', x:1471, y:266, typ:'rot', nach:['f32'], bereich:'nordkueste'},
  {id:'f32', x:1555, y:278, typ:'blau', nach:['f33'], bereich:'nordkueste'},
  {id:'f33', x:1640, y:291, typ:'shot', nach:['f34'], bereich:'nordkueste'},
  {id:'f34', x:1722, y:311, typ:'blau', nach:['f35'], bereich:'nordkueste'},
  {id:'f35', x:1799, y:348, typ:'pech', nach:['f36'], bereich:'nordkueste'},
  {id:'f36', x:1877, y:385, typ:'blau', nach:['f37'], bereich:'nordkueste'},
  /* Inseldorf – f37 ist Kreuzung zum Leuchtturm, f44 Dorfladen */
  {id:'f37', x:1952, y:423, typ:'blau', nach:['f38','f104'], bereich:'dorf'},
  {id:'f38', x:1999, y:495, typ:'rot', nach:['f39'], bereich:'dorf'},
  {id:'f39', x:2046, y:567, typ:'blau', nach:['f40'], bereich:'dorf'},
  {id:'f40', x:2092, y:638, typ:'ereignis', nach:['f41'], bereich:'dorf'},
  {id:'f41', x:2114, y:720, typ:'blau', nach:['f42'], bereich:'dorf'},
  {id:'f42', x:2131, y:804, typ:'schluck', nach:['f43'], bereich:'dorf'},
  {id:'f43', x:2148, y:888, typ:'blau', nach:['f44'], bereich:'dorf'},
  {id:'f44', x:2139, y:973, typ:'laden', nach:['f45'], bereich:'dorf', name:'Dorfladen', sortiment:['goldwuerfel','spiegel','magnet','schluessel','doppelwuerfel']},
  {id:'f45', x:2126, y:1057, typ:'blau', nach:['f46'], bereich:'dorf'},
  {id:'f46', x:2095, y:1134, typ:'rot', nach:['f47'], bereich:'dorf'},
  /* Hafen – f52 Hafenwirt (Bank), dann zurück zum Bootssteg */
  {id:'f47', x:2044, y:1203, typ:'blau', nach:['f48'], bereich:'hafen'},
  {id:'f48', x:1993, y:1272, typ:'glueck', nach:['f49'], bereich:'hafen'},
  {id:'f49', x:1939, y:1337, typ:'duell', nach:['f50'], bereich:'hafen'},
  {id:'f50', x:1869, y:1385, typ:'schluck', nach:['f51'], bereich:'hafen'},
  {id:'f51', x:1798, y:1433, typ:'blau', nach:['f52'], bereich:'hafen'},
  {id:'f52', x:1727, y:1481, typ:'bank', nach:['f53'], bereich:'hafen', name:'Hafenwirt'},
  {id:'f53', x:1650, y:1518, typ:'rot', nach:['f54'], bereich:'hafen'},
  {id:'f54', x:1570, y:1547, typ:'blau', nach:['f55'], bereich:'hafen'},
  {id:'f55', x:1490, y:1576, typ:'ereignis', nach:['f56'], bereich:'hafen'},
  {id:'f56', x:1406, y:1591, typ:'blau', nach:['f57'], bereich:'hafen'},
  {id:'f57', x:1321, y:1594, typ:'pech', nach:['f58'], bereich:'hafen'},
  {id:'f58', x:1235, y:1597, typ:'blau', nach:['f0'], bereich:'hafen'},
  /* Piratenbucht (Umweg an der Lagune, ab f8, zurück bei f17) – f66 Teleporter-Fass */
  {id:'f59', x:416, y:1461, typ:'blau', nach:['f60'], bereich:'bucht'},
  {id:'f60', x:330, y:1440, typ:'rot', nach:['f61'], bereich:'bucht'},
  {id:'f61', x:271, y:1373, typ:'blau', nach:['f62'], bereich:'bucht'},
  {id:'f62', x:213, y:1306, typ:'ereignis', nach:['f63'], bereich:'bucht'},
  {id:'f63', x:174, y:1228, typ:'blau', nach:['f64'], bereich:'bucht'},
  {id:'f64', x:149, y:1142, typ:'glueck', nach:['f65'], bereich:'bucht'},
  {id:'f65', x:132, y:1056, typ:'blau', nach:['f66'], bereich:'bucht'},
  {id:'f66', x:141, y:968, typ:'teleport', nach:['f67'], bereich:'bucht', name:'Teleporter-Fass'},
  {id:'f67', x:150, y:879, typ:'blau', nach:['f68'], bereich:'bucht'},
  {id:'f68', x:190, y:799, typ:'schluck', nach:['f69'], bereich:'bucht', name:'Rumfass'},
  {id:'f69', x:230, y:720, typ:'duell', nach:['f70'], bereich:'bucht'},
  {id:'f70', x:307, y:706, typ:'blau', nach:['f71'], bereich:'bucht'},
  {id:'f71', x:395, y:714, typ:'rot', nach:['f17'], bereich:'bucht'},
  /* Hängebrücke (Abkürzung ab f14, zurück bei f46) – Maut 1 Schluck auf f72 */
  {id:'f72', x:551, y:1007, typ:'blau', nach:['f73'], bereich:'bruecke', name:'Brückenkopf', maut:{schlucke:1}},
  {id:'f73', x:633, y:1037, typ:'rot', nach:['f74'], bereich:'bruecke', name:'Hängebrücke'},
  {id:'f74', x:717, y:1059, typ:'blau', nach:['f75'], bereich:'bruecke', name:'Hängebrücke'},
  {id:'f75', x:801, y:1080, typ:'pech', nach:['f76'], bereich:'bruecke', name:'Hängebrücke'},
  {id:'f76', x:886, y:1096, typ:'blau', nach:['f77'], bereich:'bruecke', name:'Hängebrücke'},
  {id:'f77', x:972, y:1110, typ:'ereignis', nach:['f78'], bereich:'bruecke'},
  {id:'f78', x:1058, y:1118, typ:'blau', nach:['f79'], bereich:'bruecke'},
  {id:'f79', x:1145, y:1122, typ:'rot', nach:['f80'], bereich:'bruecke'},
  {id:'f80', x:1232, y:1123, typ:'blau', nach:['f81'], bereich:'bruecke'},
  {id:'f81', x:1318, y:1116, typ:'shot', nach:['f82'], bereich:'bruecke'},
  {id:'f82', x:1405, y:1109, typ:'blau', nach:['f83'], bereich:'bruecke'},
  {id:'f83', x:1492, y:1101, typ:'glueck', nach:['f84'], bereich:'bruecke'},
  {id:'f84', x:1578, y:1092, typ:'blau', nach:['f85'], bereich:'bruecke'},
  {id:'f85', x:1665, y:1088, typ:'duell', nach:['f86'], bereich:'bruecke'},
  {id:'f86', x:1752, y:1086, typ:'blau', nach:['f87'], bereich:'bruecke'},
  {id:'f87', x:1838, y:1091, typ:'schluck', nach:['f88'], bereich:'bruecke'},
  {id:'f88', x:1924, y:1106, typ:'blau', nach:['f89'], bereich:'bruecke'},
  {id:'f89', x:2009, y:1120, typ:'rot', nach:['f46'], bereich:'bruecke'},
  /* Vulkanpfad (ab f20, zurück bei f34) – heiß, rot, gefährlich */
  {id:'f90', x:663, y:547, typ:'rot', nach:['f91'], bereich:'vulkan', name:'Vulkanpfad'},
  {id:'f91', x:733, y:599, typ:'blau', nach:['f92'], bereich:'vulkan'},
  {id:'f92', x:810, y:638, typ:'ereignis', nach:['f93'], bereich:'vulkan'},
  {id:'f93', x:892, y:668, typ:'rot', nach:['f94'], bereich:'vulkan'},
  {id:'f94', x:974, y:698, typ:'shot', nach:['f95'], bereich:'vulkan'},
  {id:'f95', x:1059, y:686, typ:'blau', nach:['f96'], bereich:'vulkan'},
  {id:'f96', x:1145, y:670, typ:'ereignis', nach:['f97'], bereich:'vulkan', name:'Kraterrand'},
  {id:'f97', x:1229, y:649, typ:'rot', nach:['f98'], bereich:'vulkan'},
  {id:'f98', x:1311, y:620, typ:'pech', nach:['f99'], bereich:'vulkan'},
  {id:'f99', x:1393, y:590, typ:'blau', nach:['f100'], bereich:'vulkan'},
  {id:'f100', x:1467, y:546, typ:'schluck', nach:['f101'], bereich:'vulkan'},
  {id:'f101', x:1538, y:495, typ:'pech', nach:['f102'], bereich:'vulkan'},
  {id:'f102', x:1607, y:442, typ:'glueck', nach:['f103'], bereich:'vulkan'},
  {id:'f103', x:1665, y:377, typ:'blau', nach:['f34'], bereich:'vulkan'},
  /* Leuchtturm-Landzunge (ab f37, zurück bei f43) – Club Leuchtfeuer */
  {id:'f104', x:2005, y:359, typ:'blau', nach:['f105'], bereich:'leuchtturm'},
  {id:'f105', x:2058, y:295, typ:'schluck', nach:['f106'], bereich:'leuchtturm'},
  {id:'f106', x:2133, y:267, typ:'blau', nach:['f107'], bereich:'leuchtturm'},
  {id:'f107', x:2215, y:251, typ:'shot', nach:['f108'], bereich:'leuchtturm', name:'Leuchtturm'},
  {id:'f108', x:2263, y:315, typ:'duell', nach:['f109'], bereich:'leuchtturm'},
  {id:'f109', x:2309, y:384, typ:'blau', nach:['f110'], bereich:'leuchtturm'},
  {id:'f110', x:2323, y:464, typ:'schluck', nach:['f111'], bereich:'leuchtturm', name:'Club Leuchtfeuer'},
  {id:'f111', x:2327, y:547, typ:'shot', nach:['f112'], bereich:'leuchtturm', name:'Club Leuchtfeuer'},
  {id:'f112', x:2323, y:629, typ:'glueck', nach:['f113'], bereich:'leuchtturm'},
  {id:'f113', x:2305, y:710, typ:'rot', nach:['f114'], bereich:'leuchtturm'},
  {id:'f114', x:2280, y:787, typ:'ereignis', nach:['f115'], bereich:'leuchtturm'},
  {id:'f115', x:2214, y:838, typ:'blau', nach:['f43'], bereich:'leuchtturm'}
 ],
 /* Pokal-Kandidaten: nur blaue Felder, über alle Gegenden verteilt (auch auf Abkürzungen). */
 pokalKandidaten:['f9','f13','f23','f29','f36','f41','f47','f56','f63','f70','f78','f84','f95','f109'],
 deko:[
  {art:'vulkan',x:1150,y:470,g:1.4},{art:'leuchtturm',x:2190,y:165,g:1},{art:'club',x:2215,y:515,g:1},
  {art:'strandbar',x:880,y:1710,g:1},{art:'lagune',x:330,y:1090,g:1},{art:'schiff',x:330,y:1080,g:0.8},
  {art:'schlucht',x:800,y:1000,g:1},{art:'steg',x:1150,y:1705,g:1},
  {art:'huette',x:1960,y:770,g:1},{art:'huette',x:1985,y:900,g:0.9},{art:'huette',x:1900,y:1000,g:0.9},{art:'huette',x:640,y:1690,g:0.8},
  {art:'palme',x:1000,y:1705,g:1},{art:'palme',x:1300,y:1690,g:1},{art:'palme',x:1480,y:1680,g:0.9},{art:'palme',x:1650,y:1610,g:1},
  {art:'palme',x:540,y:1640,g:0.9},{art:'palme',x:300,y:1560,g:1},{art:'palme',x:60,y:1250,g:0.9},{art:'palme',x:60,y:800,g:1},
  {art:'palme',x:380,y:600,g:0.9},{art:'palme',x:700,y:230,g:1},{art:'palme',x:1400,y:160,g:0.9},{art:'palme',x:1850,y:240,g:1},
  {art:'palme',x:2260,y:1000,g:1},{art:'palme',x:2200,y:1260,g:0.9},{art:'palme',x:1300,y:1400,g:1},{art:'palme',x:900,y:1350,g:0.9},
  {art:'palme',x:620,y:900,g:0.8},{art:'palme',x:1800,y:800,g:0.9},
  {art:'felsen',x:1650,y:720,g:1},{art:'felsen',x:1500,y:880,g:0.8},{art:'felsen',x:950,y:880,g:0.9},{art:'felsen',x:2310,y:1110,g:0.8},
  {art:'felsen',x:230,y:400,g:0.8},
  {art:'sonnenschirm',x:1060,y:1690,g:1},{art:'sonnenschirm',x:760,y:1690,g:1},{art:'schatzkiste',x:250,y:1000,g:0.8},
  {art:'busch',x:700,y:1250,g:1},{art:'busch',x:350,y:760,g:0.9},{art:'busch',x:1100,y:1260,g:1},{art:'busch',x:1600,y:1250,g:0.9},
  {art:'busch',x:800,y:500,g:1}
 ],
 ereignisse:['vulkan','flaschenpost','kokosnuss','schatz','papagei','flut','strandparty','sturm','haie','limbo',
  'schildkroete','rumfass','muschelgeld','affenbande'],
 wirkungen:{
  vulkan:[{art:'trinken',wer:'bereich',bereich:'vulkan',anzahl:2},{art:'sperre',felder:['f90'],runden:2}],
  flaschenpost:[{art:'trinken',wer:'alle',anzahl:1}],
  kokosnuss:[{art:'trinken',wer:'selbst',anzahl:1},{art:'taler',wer:'selbst',delta:5}],
  schatz:[{art:'taler',wer:'selbst',delta:10}],
  papagei:[{art:'vomFuehrenden',taler:5}],
  flut:[{art:'trinken',wer:'bereich',bereich:'strand',anzahl:1},{art:'teleport',bereich:'bucht'}],
  strandparty:[{art:'verteilen',anzahl:3}],
  sturm:[{art:'pokalWandert'}],
  haie:[{art:'trinken',wer:'bereich',bereich:'bucht',anzahl:2}],
  limbo:[{art:'rad',quelle:'glueck'}],
  schildkroete:[{art:'schild'}],
  rumfass:[{art:'ex',sonst:2}],
  muschelgeld:[{art:'taler',wer:'alle',delta:3}],
  affenbande:[{art:'taler',wer:'selbst',delta:-5,zurBank:true}]
 }
};

/* ---------------------------------------------------------------------------
   BRETT 2: NEON-STADT 🌃  (stil 'stadt' – grafik.js zeichnet Asphalt, Häuserblöcke,
   Fluss und Hafenbecken statt Meer und Insel)
   --------------------------------------------------------------------------- */
const NEONSTADT={
 id:'neonstadt',name:'Neon-Stadt',emoji:'🌃',stil:'stadt',
 beschreibung:'Kneipenviertel bei Nacht mit Bars, Späti, Taxi-Abkürzung, Club mit Türsteher und Spielhalle am Fluss.',
 groesse:{b:2400,h:1800},
 /* Symbol für Maut-Felder (Anzeige in grafik.js; ohne Angabe 🌉) */
 mautSymbol:'🚕',
 thema:{
  /* Pflichtfarben (bretter.test.js): wasser = Fluss, sand = Gehweg, gras = Park/Bäume */
  wasser:'#1f4a8a',wasserTief:'#0a1532',sand:'#5a5678',sandDunkel:'#3a3752',gras:'#2f6b4f',grasDunkel:'#1d4434',
  fels:'#6d6a86',holz:'#6d6a86',weg:'#ffd65a',himmel:'#2a1d4f',nacht:'#110e22',
  /* nur Stil 'stadt': */
  asphalt:'#1d1b30',fahrbahn:'#2a2840',block:'#25223d',dach:'#34305a',fenster:'#ffd98a',kai:'#4d4a6a',
  wegLicht:'#9a6bff',neon:['#ff3ea5','#00e5ff','#ffc53d','#b38cff','#3dff9e'],
  /* Farbe der Mittellinie je Bereich (sonst weg) */
  wegBereich:{taxi:'#ffc53d',club:'#ff5ec4',ufer:'#7fdcff'},
  felder:{start:'#ffffff',blau:'#2f7bff',rot:'#ff3b4e',schluck:'#ffb21f',shot:'#b03bff',ereignis:'#ffd23f',
   glueck:'#2fd27a',pech:'#6a4f8a',duell:'#ff7a1f',laden:'#19c3b3',bank:'#e2b13c',teleport:'#7a5cff'}
 },
 /* Umriss = das beleuchtete Viertel (außen: gedimmte Stadt); bei 'stadt' kein Meer drumherum */
 umriss:[{x:300,y:100},{x:800,y:95},{x:1300,y:100},{x:1800,y:95},{x:2200,y:100},{x:2330,y:170},{x:2350,y:500},{x:2350,y:900},
  {x:2350,y:1300},{x:2300,y:1560},{x:1800,y:1600},{x:1200,y:1610},{x:600,y:1600},{x:150,y:1570},{x:105,y:1200},{x:100,y:700},
  {x:110,y:250},{x:170,y:120}],
 /* Gewässer (nur Stil 'stadt'): Vielecke in Weltkoordinaten, weich = runde Ufer, sonst Kaimauern.
    Punkte dürfen über den Brettrand hinaus gehen (der Rand um das Brett wird mitgezeichnet). */
 gewaesser:[
  {name:'Fluss',weich:true,punkte:[{x:-260,y:1650},{x:300,y:1630},{x:800,y:1625},{x:1300,y:1652},{x:1800,y:1632},{x:2300,y:1648},
   {x:2660,y:1625},{x:2660,y:2100},{x:-260,y:2100}]},
  {name:'Hafenbecken',weich:false,punkte:[{x:427,y:1470},{x:537,y:1470},{x:537,y:1680},{x:427,y:1680}]}
 ],
 start:'f0',
 bereiche:{
  kneipenmeile:{name:'Kneipenmeile',emoji:'🍻'},altstadt:{name:'Altstadt',emoji:'🏮'},boulevard:{name:'Neonboulevard',emoji:'🌆'},
  vergnuegen:{name:'Vergnügungsviertel',emoji:'🎰'},nachtmarkt:{name:'Nachtmarkt',emoji:'🍢'},ufer:{name:'Uferpromenade',emoji:'🌉'},
  taxi:{name:'Taxi-Abkürzung',emoji:'🚕'},hinterhof:{name:'Hinterhöfe',emoji:'🚇'},club:{name:'Club-Meile',emoji:'🪩'}
 },
 felder:[
  /* Hauptrunde (im Uhrzeigersinn): Kneipenmeile mit Marktbrunnen (Start), Kiosk, Eckkneipe – f5 ist Kreuzung zur Uferpromenade */
  {id:'f0', x:1200, y:1400, typ:'start', nach:['f1'], bereich:'kneipenmeile', name:'Marktbrunnen (Start)'},
  {id:'f1', x:1113, y:1400, typ:'blau', nach:['f2'], bereich:'kneipenmeile'},
  {id:'f2', x:1026, y:1400, typ:'blau', nach:['f3'], bereich:'kneipenmeile'},
  {id:'f3', x:939, y:1400, typ:'laden', nach:['f4'], bereich:'kneipenmeile', name:'Kiosk', sortiment:['doppelwuerfel','schild','lokalrunde','falle','magnet']},
  {id:'f4', x:852, y:1400, typ:'rot', nach:['f5'], bereich:'kneipenmeile'},
  {id:'f5', x:765, y:1400, typ:'ereignis', nach:['f6','f58'], bereich:'kneipenmeile'},
  {id:'f6', x:678, y:1400, typ:'blau', nach:['f7'], bereich:'kneipenmeile'},
  {id:'f7', x:591, y:1400, typ:'schluck', nach:['f8'], bereich:'kneipenmeile', name:'Eckkneipe'},
  {id:'f8', x:508, y:1389, typ:'blau', nach:['f9'], bereich:'kneipenmeile'},
  /* Altstadt – f13 ist Kreuzung zur Taxi-Abkürzung, f16 Kreuzung zu den Hinterhöfen */
  {id:'f9', x:444, y:1331, typ:'glueck', nach:['f10'], bereich:'altstadt'},
  {id:'f10', x:400, y:1263, typ:'blau', nach:['f11'], bereich:'altstadt'},
  {id:'f11', x:400, y:1176, typ:'rot', nach:['f12'], bereich:'altstadt'},
  {id:'f12', x:400, y:1089, typ:'blau', nach:['f13'], bereich:'altstadt'},
  {id:'f13', x:400, y:1002, typ:'blau', nach:['f14','f69'], bereich:'altstadt'},
  {id:'f14', x:400, y:915, typ:'pech', nach:['f15'], bereich:'altstadt'},
  {id:'f15', x:400, y:828, typ:'blau', nach:['f16'], bereich:'altstadt'},
  {id:'f16', x:400, y:741, typ:'ereignis', nach:['f17','f87'], bereich:'altstadt'},
  {id:'f17', x:400, y:654, typ:'rot', nach:['f18'], bereich:'altstadt'},
  {id:'f18', x:400, y:567, typ:'duell', nach:['f19'], bereich:'altstadt'},
  {id:'f19', x:400, y:480, typ:'blau', nach:['f20'], bereich:'altstadt'},
  /* Neonboulevard – Cocktailbar, Späti (Laden), Shotbar; f35 ist Kreuzung zur Club-Meile */
  {id:'f20', x:447, y:413, typ:'rot', nach:['f21'], bereich:'boulevard'},
  {id:'f21', x:509, y:351, typ:'blau', nach:['f22'], bereich:'boulevard'},
  {id:'f22', x:591, y:340, typ:'schluck', nach:['f23'], bereich:'boulevard', name:'Cocktailbar'},
  {id:'f23', x:678, y:340, typ:'blau', nach:['f24'], bereich:'boulevard'},
  {id:'f24', x:765, y:340, typ:'glueck', nach:['f25'], bereich:'boulevard'},
  {id:'f25', x:852, y:340, typ:'blau', nach:['f26'], bereich:'boulevard'},
  {id:'f26', x:939, y:340, typ:'ereignis', nach:['f27'], bereich:'boulevard'},
  {id:'f27', x:1026, y:340, typ:'blau', nach:['f28'], bereich:'boulevard'},
  {id:'f28', x:1113, y:340, typ:'laden', nach:['f29'], bereich:'boulevard', name:'Späti', sortiment:['dreifachwuerfel','goldwuerfel','spiegel','schluessel','doppelwuerfel']},
  {id:'f29', x:1200, y:340, typ:'blau', nach:['f30'], bereich:'boulevard'},
  {id:'f30', x:1287, y:340, typ:'shot', nach:['f31'], bereich:'boulevard', name:'Shotbar'},
  {id:'f31', x:1374, y:340, typ:'rot', nach:['f32'], bereich:'boulevard'},
  {id:'f32', x:1461, y:340, typ:'blau', nach:['f33'], bereich:'boulevard'},
  {id:'f33', x:1548, y:340, typ:'pech', nach:['f34'], bereich:'boulevard'},
  {id:'f34', x:1635, y:340, typ:'blau', nach:['f35'], bereich:'boulevard'},
  {id:'f35', x:1722, y:340, typ:'blau', nach:['f36','f99'], bereich:'boulevard'},
  {id:'f36', x:1809, y:340, typ:'pech', nach:['f37'], bereich:'boulevard'},
  /* Vergnügungsviertel – f47 Spielhalle (Bank) */
  {id:'f37', x:1891, y:351, typ:'blau', nach:['f38'], bereich:'vergnuegen'},
  {id:'f38', x:1953, y:413, typ:'rot', nach:['f39'], bereich:'vergnuegen'},
  {id:'f39', x:2000, y:480, typ:'blau', nach:['f40'], bereich:'vergnuegen'},
  {id:'f40', x:2000, y:567, typ:'schluck', nach:['f41'], bereich:'vergnuegen'},
  {id:'f41', x:2000, y:654, typ:'blau', nach:['f42'], bereich:'vergnuegen'},
  {id:'f42', x:2000, y:741, typ:'ereignis', nach:['f43'], bereich:'vergnuegen'},
  {id:'f43', x:2000, y:828, typ:'blau', nach:['f44'], bereich:'vergnuegen'},
  {id:'f44', x:2000, y:915, typ:'duell', nach:['f45'], bereich:'vergnuegen'},
  {id:'f45', x:2000, y:1002, typ:'rot', nach:['f46'], bereich:'vergnuegen'},
  {id:'f46', x:2000, y:1089, typ:'blau', nach:['f47'], bereich:'vergnuegen'},
  {id:'f47', x:2000, y:1176, typ:'bank', nach:['f48'], bereich:'vergnuegen', name:'Spielhalle'},
  {id:'f48', x:2000, y:1263, typ:'rot', nach:['f49'], bereich:'vergnuegen'},
  {id:'f49', x:1956, y:1331, typ:'glueck', nach:['f50'], bereich:'vergnuegen'},
  {id:'f50', x:1892, y:1389, typ:'blau', nach:['f51'], bereich:'vergnuegen'},
  /* Nachtmarkt mit Biergarten, dann zurück zum Marktbrunnen */
  {id:'f51', x:1809, y:1400, typ:'ereignis', nach:['f52'], bereich:'nachtmarkt'},
  {id:'f52', x:1722, y:1400, typ:'blau', nach:['f53'], bereich:'nachtmarkt'},
  {id:'f53', x:1635, y:1400, typ:'rot', nach:['f54'], bereich:'nachtmarkt'},
  {id:'f54', x:1548, y:1400, typ:'schluck', nach:['f55'], bereich:'nachtmarkt', name:'Biergarten'},
  {id:'f55', x:1461, y:1400, typ:'blau', nach:['f56'], bereich:'nachtmarkt'},
  {id:'f56', x:1374, y:1400, typ:'pech', nach:['f57'], bereich:'nachtmarkt'},
  {id:'f57', x:1287, y:1400, typ:'blau', nach:['f0'], bereich:'nachtmarkt'},
  /* Uferpromenade (Umweg am Fluss, ab f5, zurück bei f11) – Partyboot, Hafenbrücke über das Hafenbecken */
  {id:'f58', x:738, y:1479, typ:'blau', nach:['f59'], bereich:'ufer', name:'Uferpromenade'},
  {id:'f59', x:690, y:1531, typ:'schluck', nach:['f60'], bereich:'ufer', name:'Partyboot'},
  {id:'f60', x:607, y:1534, typ:'rot', nach:['f61'], bereich:'ufer'},
  {id:'f61', x:523, y:1538, typ:'blau', nach:['f62'], bereich:'ufer', name:'Hafenbrücke'},
  {id:'f62', x:440, y:1541, typ:'blau', nach:['f63'], bereich:'ufer', name:'Hafenbrücke'},
  {id:'f63', x:356, y:1544, typ:'blau', nach:['f64'], bereich:'ufer'},
  {id:'f64', x:289, y:1504, typ:'ereignis', nach:['f65'], bereich:'ufer'},
  {id:'f65', x:265, y:1431, typ:'glueck', nach:['f66'], bereich:'ufer'},
  {id:'f66', x:265, y:1347, typ:'blau', nach:['f67'], bereich:'ufer'},
  {id:'f67', x:265, y:1263, typ:'duell', nach:['f68'], bereich:'ufer'},
  {id:'f68', x:327, y:1216, typ:'rot', nach:['f11'], bereich:'ufer'},
  /* Taxi-Abkürzung (ab f13, zurück bei f45) – Maut 3 Taler auf dem Taxistand f69 */
  {id:'f69', x:484, y:1002, typ:'blau', nach:['f70'], bereich:'taxi', name:'Taxistand', maut:{taler:3}},
  {id:'f70', x:568, y:1002, typ:'rot', nach:['f71'], bereich:'taxi'},
  {id:'f71', x:653, y:1002, typ:'blau', nach:['f72'], bereich:'taxi'},
  {id:'f72', x:737, y:1002, typ:'pech', nach:['f73'], bereich:'taxi'},
  {id:'f73', x:821, y:1002, typ:'blau', nach:['f74'], bereich:'taxi'},
  {id:'f74', x:905, y:1002, typ:'ereignis', nach:['f75'], bereich:'taxi'},
  {id:'f75', x:989, y:1002, typ:'blau', nach:['f76'], bereich:'taxi'},
  {id:'f76', x:1074, y:1002, typ:'shot', nach:['f77'], bereich:'taxi'},
  {id:'f77', x:1158, y:1002, typ:'blau', nach:['f78'], bereich:'taxi'},
  {id:'f78', x:1242, y:1002, typ:'glueck', nach:['f79'], bereich:'taxi'},
  {id:'f79', x:1326, y:1002, typ:'blau', nach:['f80'], bereich:'taxi'},
  {id:'f80', x:1411, y:1002, typ:'duell', nach:['f81'], bereich:'taxi'},
  {id:'f81', x:1495, y:1002, typ:'blau', nach:['f82'], bereich:'taxi'},
  {id:'f82', x:1579, y:1002, typ:'ereignis', nach:['f83'], bereich:'taxi'},
  {id:'f83', x:1663, y:1002, typ:'blau', nach:['f84'], bereich:'taxi'},
  {id:'f84', x:1747, y:1002, typ:'rot', nach:['f85'], bereich:'taxi'},
  {id:'f85', x:1832, y:1002, typ:'blau', nach:['f86'], bereich:'taxi'},
  {id:'f86', x:1916, y:1002, typ:'rot', nach:['f45'], bereich:'taxi'},
  /* Hinterhöfe (Umweg ab f16, zurück bei f23) – U-Bahn-Station (Teleporter) f93, Kellerbar */
  {id:'f87', x:320, y:711, typ:'blau', nach:['f88'], bereich:'hinterhof'},
  {id:'f88', x:260, y:655, typ:'rot', nach:['f89'], bereich:'hinterhof'},
  {id:'f89', x:230, y:579, typ:'blau', nach:['f90'], bereich:'hinterhof'},
  {id:'f90', x:230, y:493, typ:'ereignis', nach:['f91'], bereich:'hinterhof'},
  {id:'f91', x:230, y:408, typ:'blau', nach:['f92'], bereich:'hinterhof'},
  {id:'f92', x:230, y:322, typ:'glueck', nach:['f93'], bereich:'hinterhof'},
  {id:'f93', x:267, y:248, typ:'teleport', nach:['f94'], bereich:'hinterhof', name:'U-Bahn-Station'},
  {id:'f94', x:327, y:198, typ:'blau', nach:['f95'], bereich:'hinterhof'},
  {id:'f95', x:413, y:194, typ:'schluck', nach:['f96'], bereich:'hinterhof', name:'Kellerbar'},
  {id:'f96', x:498, y:189, typ:'pech', nach:['f97'], bereich:'hinterhof'},
  {id:'f97', x:574, y:204, typ:'blau', nach:['f98'], bereich:'hinterhof'},
  {id:'f98', x:626, y:272, typ:'rot', nach:['f23'], bereich:'hinterhof'},
  /* Club-Meile (Umweg ab f35, zurück bei f41) – Türsteher an der Warteschlange f99, viele Schluck-/Shotfelder */
  {id:'f99', x:1750, y:258, typ:'schluck', nach:['f100'], bereich:'club', name:'Warteschlange'},
  {id:'f100', x:1795, y:199, typ:'blau', nach:['f101'], bereich:'club'},
  {id:'f101', x:1882, y:197, typ:'shot', nach:['f102'], bereich:'club', name:'Club Nachtfalter'},
  {id:'f102', x:1968, y:195, typ:'schluck', nach:['f103'], bereich:'club'},
  {id:'f103', x:2055, y:193, typ:'rot', nach:['f104'], bereich:'club'},
  {id:'f104', x:2142, y:190, typ:'duell', nach:['f105'], bereich:'club'},
  {id:'f105', x:2208, y:238, typ:'shot', nach:['f106'], bereich:'club'},
  {id:'f106', x:2250, y:307, typ:'schluck', nach:['f107'], bereich:'club', name:'Tanzfläche'},
  {id:'f107', x:2250, y:394, typ:'blau', nach:['f108'], bereich:'club'},
  {id:'f108', x:2250, y:481, typ:'glueck', nach:['f109'], bereich:'club'},
  {id:'f109', x:2243, y:563, typ:'ereignis', nach:['f110'], bereich:'club'},
  {id:'f110', x:2162, y:593, typ:'shot', nach:['f111'], bereich:'club'},
  {id:'f111', x:2081, y:624, typ:'blau', nach:['f41'], bereich:'club'}
 ],
 /* Pokal-Kandidaten: nur blaue Felder, über alle Gegenden verteilt (auch auf Abkürzung und Umwegen). */
 pokalKandidaten:['f6','f15','f25','f32','f43','f50','f55','f63','f73','f81','f91','f100','f107'],
 /* Deko: text = Aufschrift (Leuchtreklame, Kiosk, Bar) – sonst wählt grafik.js eine. */
 deko:[
  {art:'hochhaus',x:700,y:930,g:1.1},{art:'hochhaus',x:1000,y:915,g:1.25},{art:'hochhaus',x:1300,y:930,g:1.4},{art:'hochhaus',x:1620,y:920,g:1.2},
  {art:'hochhaus',x:1860,y:930,g:0.95},{art:'neonschild',x:840,y:700,g:1,text:'HOTEL'},{art:'neonschild',x:1460,y:690,g:1,text:'KARAOKE'},{art:'bar',x:540,y:640,g:1,text:'JAZZ'},
  {art:'baum',x:1150,y:640,g:1},{art:'baum',x:1740,y:650,g:1},{art:'neonschild',x:1150,y:800,g:0.9,text:'LIVE'},{art:'kiosk',x:940,y:1320,g:1,text:'KIOSK'},
  {art:'bar',x:590,y:1320,g:1,text:'BAR'},{art:'brunnen',x:1200,y:1290,g:1.1},{art:'ubahn',x:1380,y:1320,g:0.9},{art:'baum',x:1510,y:1310,g:0.9},
  {art:'baum',x:1600,y:1300,g:0.9},{art:'taxi',x:520,y:1080,g:0.9},{art:'taxi',x:1880,y:1085,g:0.9},{art:'neonschild',x:1760,y:1320,g:0.9,text:'24/7'},
  {art:'laterne',x:720,y:1345,g:0.9},{art:'laterne',x:1075,y:1345,g:0.9},{art:'laterne',x:1300,y:1345,g:0.9},{art:'laterne',x:1680,y:1345,g:0.9},
  {art:'laterne',x:820,y:950,g:0.9},{art:'laterne',x:1130,y:950,g:0.9},{art:'laterne',x:1450,y:945,g:0.9},{art:'ubahn',x:140,y:260,g:1},
  {art:'hochhaus',x:110,y:640,g:0.85},{art:'baum',x:310,y:900,g:0.9},{art:'baum',x:150,y:1010,g:1},{art:'neonschild',x:160,y:800,g:0.9,text:'TATTOO'},
  {art:'laterne',x:330,y:1080,g:0.9},{art:'baum',x:130,y:1380,g:1},{art:'kiosk',x:1113,y:250,g:1,text:'SPÄTI'},{art:'bar',x:830,y:250,g:1,text:'COCKTAILS'},
  {art:'neonschild',x:1370,y:245,g:1,text:'OPEN'},{art:'hochhaus',x:1560,y:265,g:0.75},{art:'laterne',x:983,y:285,g:0.9},{art:'laterne',x:1243,y:285,g:0.9},
  {art:'nachtclub',x:2125,y:520,g:0.95},{art:'spielhalle',x:2190,y:1215,g:1},{art:'hochhaus',x:2280,y:1000,g:0.95},{art:'neonschild',x:2120,y:800,g:0.9,text:'CASINO'},
  {art:'taxi',x:2150,y:1370,g:0.9},{art:'partyboot',x:620,y:1705,g:1},{art:'bruecke',x:1680,y:1612,g:1},{art:'baum',x:1000,y:1550,g:0.9},
  {art:'baum',x:1330,y:1555,g:0.9},{art:'baum',x:1900,y:1550,g:0.9},{art:'laterne',x:1160,y:1525,g:0.9},{art:'laterne',x:1500,y:1525,g:0.9},
  {art:'laterne',x:2100,y:1525,g:0.9},{art:'laterne',x:830,y:1525,g:0.8}
 ],
 ereignisse:['ns_tuersteher','ns_polizei','ns_platzregen','ns_happyhour','ns_taxi','ns_letztebahn','ns_stromausfall','ns_karaoke',
  'ns_doener','ns_schaufenster','ns_flohmarkt','ns_rechnung','ns_strassenmusik','ns_aufshaus','ns_barkeeper','ns_rubbellos','ns_scherben'],
 wirkungen:{
  ns_tuersteher:[{art:'trinken',wer:'bereich',bereich:'club',anzahl:1},{art:'sperre',felder:['f99'],runden:2}],
  ns_polizei:[{art:'taler',wer:'bereich',bereich:'taxi',delta:-3,zurBank:true},{art:'sperre',felder:['f69'],runden:1}],
  ns_platzregen:[{art:'trinken',wer:'bereich',bereich:'ufer',anzahl:2}],
  ns_happyhour:[{art:'trinken',wer:'bereich',bereich:'kneipenmeile',anzahl:1},{art:'verteilen',anzahl:2}],
  ns_taxi:[{art:'taler',wer:'selbst',delta:-3,zurBank:true},{art:'teleport'}],
  ns_letztebahn:[{art:'teleport',bereich:'hinterhof'}],
  ns_stromausfall:[{art:'pokalWandert'}],
  ns_karaoke:[{art:'verteilen',anzahl:3}],
  ns_doener:[{art:'schild'}],
  ns_schaufenster:[{art:'spiegel'}],
  ns_flohmarkt:[{art:'gegenstand'}],
  ns_rechnung:[{art:'vomFuehrenden',taler:5}],
  ns_strassenmusik:[{art:'taler',wer:'selbst',delta:8}],
  ns_aufshaus:[{art:'trinken',wer:'alle',anzahl:1}],
  ns_barkeeper:[{art:'ex',sonst:2}],
  ns_rubbellos:[{art:'rad',quelle:'glueck'}],
  ns_scherben:[{art:'rad',quelle:'pech'}]
 }
};

/* ---------- Verwaltung ---------- */
const BRETTER={};const REIHE=[];const INDEX={};
/* Legt ein Brett an (überschreibt ein gleichnamiges). Baut den Feld-Index. */
function registrieren(b){
 if(!b||!b.id||!Array.isArray(b.felder))throw new Error('Brett braucht id und felder');
 if(!BRETTER[b.id])REIHE.push(b.id);
 BRETTER[b.id]=b;
 const idx={},vor={};
 for(const f of b.felder){idx[f.id]=f;vor[f.id]=vor[f.id]||[]}
 for(const f of b.felder)for(const n of (f.nach||[])){(vor[n]=vor[n]||[]).push(f.id)}
 INDEX[b.id]={idx,vor};
 return b;
}
const hole=id=>BRETTER[id]||null;
/* Feld eines Bretts per id (schnell). Funktioniert auch für nicht registrierte Bretter (langsam). */
function feld(b,id){const i=INDEX[b&&b.id];if(i&&BRETTER[b.id]===b)return i.idx[id]||null;return (b&&b.felder||[]).find(f=>f.id===id)||null}
/* Alle Felder, von denen man direkt auf id kommt. */
function vorgaenger(b,id){const i=INDEX[b&&b.id];if(i&&BRETTER[b.id]===b)return (i.vor[id]||[]).slice();return (b&&b.felder||[]).filter(f=>(f.nach||[]).includes(id)).map(f=>f.id)}

registrieren(PARTYINSEL);   // Reihenfolge = Reihenfolge in der Brettwahl
registrieren(NEONSTADT);

const PCBretter={
 FELDTYPEN,DEKO_ARTEN,STILE,
 get liste(){return REIHE.filter(id=>!BRETTER[id].test).map(id=>{const b=BRETTER[id];return{id:b.id,name:b.name,emoji:b.emoji,beschreibung:b.beschreibung}})},
 hole,registrieren,feld,vorgaenger
};
if(typeof module!=='undefined'&&module.exports)module.exports=PCBretter;else root.PCBretter=PCBretter;
})(this);
