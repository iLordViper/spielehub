/* ==========================================================================
   PARTYCLASH · INHALTE (inhalte.js)
   --------------------------------------------------------------------------
   Alle Texte des Brett-Trinkspiels: Rundenereignisse, Brett-Ereignisse,
   Glücksrad/Pechrad/Shotrad, Gründe für Schluck-Befehle, Feldtypen,
   Aufgaben-Karten (Modus „ohne Alkohol“), Ansagen, Ehrungen.
   Nur Daten plus kleine Helfer – kein Bildschirm, keine Datenbank.
   Prüfen:  node partyclash/inhalte.test.js
   Vertrag: docs/partyclash-schnittstellen.md

   Bereitgestellt (global PCInhalte bzw. module.exports):
     RUNDEN_EREIGNISSE  {id:{titel, emoji, text, textOhne?}}   ids aus PCLogik.KONST.RUNDEN_EREIGNISSE
     BRETT_EREIGNISSE   {id:{titel, emoji, text, textOhne?, brett}}  ids aus brett.ereignisse
     GLUECKSRAD / PECHRAD / SHOTRAD  {id:{titel, emoji, text, textOhne?, textNormal?}}
                        ids = Segmente aus PCLogik.KONST.GLUECKSRAD / PECHRAD / SHOTRAD
     GRUENDE            {grund:{mit, ohne, emoji}}  Grund eines Schluck-Befehls (befehl.grund)
     FELDTYPEN          {typ:{name, emoji, text}}   Legende / Feld-Info
     BONUSPOKALE        {id:{titel, emoji, text}}
     EHRUNGEN           {id:{titel, emoji, text}}   (PCLogik.ehrungen(S))
     AUFGABEN           ['…']  Aufgaben-Karten für „ohne Alkohol“ (befehl.karte % AUFGABEN.length)
     ANSAGEN            {id:'Vorlage mit {platzhaltern}'}
     fuellen(vorlage, werte)      → Text, {name} usw. ersetzt
     schluckWort(n, ohneAlkohol)  → '1 Schluck' | '3 Schlucke' | '1 Strafpunkt' | '3 Strafpunkte'
     text(eintrag, S)             → passender Text (textOhne bei ohne Alkohol, textNormal/text je Härte)
     aufgabe(karte)               → Text der Aufgaben-Karte zur Zahl befehl.karte

   Platzhalter in Texten: {name} {von} {an} {n} {schlucke} {taler} {runde} {runden}
     {schlucke} wird je nach Modus zu „2 Schlucke“ oder „2 Strafpunkte“ (siehe fuellen).

   Ton: locker, witzig, kurz (passt auf ein Handy), deutsch, keine Markennamen,
   niemanden bloßstellen. Aufgaben-Karten: harmlos, im Sitzen/Stehen am Tisch machbar,
   nichts Gefährliches, nichts Peinliches über Körper oder Gesundheit.

   SO FÜGST DU EIN BRETT-EREIGNIS HINZU
     1. Hier in BRETT_EREIGNISSE: id:{titel, emoji, text, textOhne, brett:'<brett-id>'}.
     2. In bretter.js beim Brett: id in ereignisse, Wirkung in wirkungen.
     3. node partyclash/inhalte.test.js und node partyclash/bretter.test.js.
   SO FÜGST DU EIN RUNDENEREIGNIS HINZU
     1. id in logik.js (KONST.RUNDEN_EREIGNISSE) und Wirkung in logik.js (rundeStarten
        bzw. dort, wo S.rundenEreignis abgefragt wird) einbauen.
     2. Text hier in RUNDEN_EREIGNISSE. Test laufen lassen.
   SO FÜGST DU EINE AUFGABEN-KARTE HINZU
     Einfach eine Zeile in AUFGABEN anhängen (max. 90 Zeichen, keine Doppelten).
   ========================================================================== */
(function(root){
'use strict';

/* ---------- Rundenereignisse (Ansage zu Rundenbeginn) ---------- */
const RUNDEN_EREIGNISSE={
 happyhour:{titel:'Happy Hour',emoji:'🍹',text:'Diese Runde zählt jeder Schluck doppelt. Prost!',textOhne:'Diese Runde zählt jeder Strafpunkt doppelt!'},
 platztausch:{titel:'Platztausch',emoji:'🔄',text:'Zwei Leute tauschen ihre Plätze auf dem Brett. Hoffentlich nicht du … oder doch?'},
 grosszuegig:{titel:'Großzügige Runde',emoji:'🎁',text:'Wer auf einem blauen Feld landet, darf zusätzlich 1 Schluck verteilen.',textOhne:'Wer auf einem blauen Feld landet, darf zusätzlich 1 Strafpunkt verteilen.'},
 eiszeit:{titel:'Eiszeit',emoji:'🧊',text:'Alles eingefroren: Niemand darf diese Runde Gegenstände benutzen.'},
 talerregen:{titel:'Talerregen',emoji:'💰',text:'Es regnet Taler! Jeder bekommt 5 Taler geschenkt.'},
 exrunde:{titel:'Ex-Runde',emoji:'🥃',text:'Wer im Minispiel Letzter wird, trinkt diesmal ex!',textOhne:'Wer im Minispiel Letzter wird, zieht diesmal zwei Aufgaben-Karten!'}
};

/* ---------- Brett-Ereignisse (Ereignisfeld ❗) ---------- */
const BRETT_EREIGNISSE={
 /* Partyinsel 🏝️ */
 vulkan:{brett:'partyinsel',titel:'Der Vulkan bricht aus!',emoji:'🌋',text:'Lava! Alle am Vulkan trinken 2 Schlucke, der Vulkanpfad ist 2 Runden gesperrt.',textOhne:'Lava! Alle am Vulkan bekommen 2 Strafpunkte, der Vulkanpfad ist 2 Runden gesperrt.'},
 flaschenpost:{brett:'partyinsel',titel:'Flaschenpost',emoji:'🍾',text:'In der Flasche steht: „Alle trinken einen!“ Wer sind wir, uns zu widersetzen?',textOhne:'In der Flasche steht eine Aufgabe – und zwar für alle!'},
 kokosnuss:{brett:'partyinsel',titel:'Kokosnuss!',emoji:'🥥',text:'Bonk! Eine Kokosnuss auf den Kopf. Trink 1 auf den Schreck, verkauf die Nuss für 5 Taler.',textOhne:'Bonk! Eine Kokosnuss auf den Kopf: 1 Strafpunkt, aber du verkaufst sie für 5 Taler.'},
 schatz:{brett:'partyinsel',titel:'Piratenschatz',emoji:'🪙',text:'Du stolperst über eine halb vergrabene Truhe: +10 Taler!'},
 papagei:{brett:'partyinsel',titel:'Diebischer Papagei',emoji:'🦜',text:'Ein Papagei klaut dem Führenden 5 Taler und lässt sie bei dir fallen.'},
 flut:{brett:'partyinsel',titel:'Springflut',emoji:'🌊',text:'Alle am Strand trinken 1 – und dich spült es in die Piratenbucht.',textOhne:'Alle am Strand bekommen 1 Strafpunkt – und dich spült es in die Piratenbucht.'},
 strandparty:{brett:'partyinsel',titel:'Strandparty',emoji:'🎶',text:'Du schmeißt eine Runde am Strand: Verteile 3 Schlucke!',textOhne:'Du schmeißt eine Strandparty: Verteile 3 Strafpunkte!'},
 sturm:{brett:'partyinsel',titel:'Tropensturm',emoji:'🌪️',text:'Der Wind pustet den Pokal woandershin. Alle hinterher!'},
 haie:{brett:'partyinsel',titel:'Haialarm',emoji:'🦈',text:'Flossen in der Lagune! Alle in der Piratenbucht trinken 2 vor Schreck.',textOhne:'Flossen in der Lagune! Alle in der Piratenbucht bekommen 2 Strafpunkte.'},
 limbo:{brett:'partyinsel',titel:'Limbo-Wettbewerb',emoji:'🕺',text:'Wie tief kommst du? Dreh am Glücksrad!'},
 schildkroete:{brett:'partyinsel',titel:'Weise Schildkröte',emoji:'🐢',text:'Die alte Schildkröte schenkt dir ein Schluckschild. Langsam, aber sicher.',textOhne:'Die alte Schildkröte schenkt dir ein Schild gegen den nächsten Strafpunkt-Befehl.'},
 rumfass:{brett:'partyinsel',titel:'Rumfass angezapft',emoji:'🛢️',text:'Du findest das Fass der Piraten. Trink 2 Schlucke!',textEskalation:'Du findest das Fass der Piraten. EX!',textOhne:'Du findest das Fass der Piraten: 2 Strafpunkte!'},
 muschelgeld:{brett:'partyinsel',titel:'Muschelgeld',emoji:'🐚',text:'Der Strand ist voller Glücksmuscheln: Alle bekommen 3 Taler.'},
 affenbande:{brett:'partyinsel',titel:'Affenbande',emoji:'🐒',text:'Affen räumen deine Taschen aus: 5 Taler wandern in die Bank vom Hafenwirt.'},
 /* Neon-Stadt 🌃 (ids mit Präfix ns_) */
 ns_tuersteher:{brett:'neonstadt',titel:'Strenger Türsteher',emoji:'🕴️',text:'„Heute nicht!“ Alle auf der Club-Meile trinken 1 vor Frust, der Club-Eingang ist 2 Runden dicht.',textOhne:'„Heute nicht!“ Alle auf der Club-Meile bekommen 1 Strafpunkt, der Club-Eingang ist 2 Runden dicht.'},
 ns_polizei:{brett:'neonstadt',titel:'Polizeikontrolle',emoji:'🚓',text:'Pusten, bitte! Alle auf der Taxi-Abkürzung zahlen 3 Taler Knöllchen, sie ist 1 Runde gesperrt. Und du: erst mal ein Glas Wasser.'},
 ns_platzregen:{brett:'neonstadt',titel:'Platzregen',emoji:'🌧️',text:'Wolkenbruch über dem Fluss! Alle auf der Uferpromenade trinken 2 zum Aufwärmen.',textOhne:'Wolkenbruch über dem Fluss! Alle auf der Uferpromenade bekommen 2 Strafpunkte.'},
 ns_happyhour:{brett:'neonstadt',titel:'Happy-Hour-Bar',emoji:'🍸',text:'Zwei zum Preis von einem! Alle auf der Kneipenmeile trinken 1, und du verteilst 2 Schlucke.',textOhne:'Zwei zum Preis von einem! Alle auf der Kneipenmeile bekommen 1 Strafpunkt, du verteilst 2.'},
 ns_taxi:{brett:'neonstadt',titel:'Taxi, bitte!',emoji:'🚕',text:'Ein Taxi hält neben dir. 3 Taler wandern in die Spielhalle, und ab geht’s – irgendwohin in der Stadt.'},
 ns_letztebahn:{brett:'neonstadt',titel:'Letzte U-Bahn',emoji:'🚇',text:'Du erwischst die letzte Bahn – und steigst irgendwo in den Hinterhöfen wieder aus.'},
 ns_stromausfall:{brett:'neonstadt',titel:'Stromausfall',emoji:'🔌',text:'Zack, alle Lichter aus! Im Dunkeln wandert der Pokal woandershin.'},
 ns_karaoke:{brett:'neonstadt',titel:'Karaoke-Bar',emoji:'🎤',text:'Dein Auftritt reißt alle mit – Zugabe! Verteile 3 Schlucke.',textOhne:'Dein Auftritt reißt alle mit – Zugabe! Verteile 3 Strafpunkte.'},
 ns_doener:{brett:'neonstadt',titel:'Dönerbude um drei',emoji:'🥙',text:'Grundlage geschaffen! Du bekommst ein Schluckschild gegen den nächsten Befehl.',textOhne:'Grundlage geschaffen! Du bekommst ein Schild gegen den nächsten Strafpunkt-Befehl.'},
 ns_schaufenster:{brett:'neonstadt',titel:'Spiegelndes Schaufenster',emoji:'🪞',text:'Im Schaufenster blitzt ein Taschenspiegel. Er wirft den nächsten Befehl gegen dich zurück.'},
 ns_flohmarkt:{brett:'neonstadt',titel:'Nachtflohmarkt',emoji:'🧸',text:'Ein Händler drückt dir ein Schnäppchen in die Hand – gratis!'},
 ns_rechnung:{brett:'neonstadt',titel:'Die Rechnung, bitte!',emoji:'🧾',text:'Der Führende ruft großzügig „Ich zahl das!“ – 5 Taler von ihm an dich.'},
 ns_strassenmusik:{brett:'neonstadt',titel:'Straßenmusik',emoji:'🎷',text:'Du jammst spontan mit einem Straßenmusiker. Der Hut ist voll: +8 Taler!'},
 ns_aufshaus:{brett:'neonstadt',titel:'Runde aufs Haus',emoji:'🍻',text:'Der Wirt hat Geburtstag: Alle trinken einen mit!',textOhne:'Der Wirt hat Geburtstag: Alle bekommen 1 Strafpunkt!'},
 ns_barkeeper:{brett:'neonstadt',titel:'Spezialität des Hauses',emoji:'🍹',text:'Der Barkeeper mixt dir sein Geheimrezept. Trink 2 Schlucke!',textEskalation:'Der Barkeeper mixt dir sein Geheimrezept. EX!',textOhne:'Der Barkeeper mixt dir sein Geheimrezept: 2 Strafpunkte!'},
 ns_rubbellos:{brett:'neonstadt',titel:'Rubbellos',emoji:'🎟️',text:'Am Kiosk gekauft, mit einem Taler gerubbelt … Dreh am Glücksrad!'},
 ns_scherben:{brett:'neonstadt',titel:'Scherben bringen Glück?',emoji:'🧹',text:'Dir rutscht ein Glas aus der Hand. Ob Scherben wirklich Glück bringen? Dreh am Pechrad!'}
};

/* ---------- Glücksrad 🍀 / Pechrad 💀 / Shotrad 🥃 ---------- */
const GLUECKSRAD={
 taler5:{titel:'+5 Taler',emoji:'💰',text:'Kleiner Gewinn, großes Grinsen: +5 Taler.'},
 taler10:{titel:'+10 Taler',emoji:'💎',text:'Jackpot! +10 Taler.'},
 gegenstand:{titel:'Geschenk',emoji:'🎁',text:'Ein zufälliger Gegenstand für deinen Beutel (voll? Dann 5 Taler).'},
 verteilen5:{titel:'5 verteilen',emoji:'🍻',text:'Du darfst 5 Schlucke verteilen!',textOhne:'Du darfst 5 Strafpunkte verteilen!'},
 teleportPokal:{titel:'Zum Pokal',emoji:'🗝️',text:'Hui! Du landest direkt vor dem Pokal.'},
 schild:{titel:'Schluckschild',emoji:'🛡️',text:'Ein Schild, das den nächsten Befehl gegen dich blockt.'}
};
const PECHRAD={
 talerAnAlle:{titel:'Spendierhosen',emoji:'💸',text:'Du schenkst jedem Mitspieler 2 Taler. Wie großzügig von dir.'},
 platztausch:{titel:'Platztausch',emoji:'🔄',text:'Du tauschst den Platz mit jemand Zufälligem.'},
 alleAnDich:{titel:'Alle gegen dich',emoji:'🎯',text:'Jeder Mitspieler schickt dir 1 Schluck.',textOhne:'Jeder Mitspieler schickt dir 1 Strafpunkt.'},
 talerVerlust:{titel:'Loch in der Tasche',emoji:'🕳️',text:'5 Taler rutschen raus – direkt in die Bank.'},
 trinken2:{titel:'Pechsträhne',emoji:'🍺',text:'Einfach Pech: Trink 2 Schlucke.',textOhne:'Einfach Pech: 2 Strafpunkte.'},
 taschendieb:{titel:'Taschendieb',emoji:'🥷',text:'Ein Gegenstand aus deinem Beutel ist weg. Beutel leer? Dann trink 1.',textOhne:'Ein Gegenstand aus deinem Beutel ist weg. Beutel leer? Dann 1 Strafpunkt.'}
};
const SHOTRAD={
 du:{titel:'Du!',emoji:'🫵',text:'Shot für dich!',textNormal:'2 Schlucke für dich!',textOhne:'Doppel-Aufgabe für dich!'},
 nachbar:{titel:'Nachbar',emoji:'👉',text:'Shot für den nächsten in der Zugreihenfolge!',textNormal:'2 Schlucke für den nächsten in der Zugreihenfolge!',textOhne:'Doppel-Aufgabe für den nächsten in der Zugreihenfolge!'},
 alle:{titel:'Alle!',emoji:'🙌',text:'Shot für alle! Gläser hoch!',textNormal:'2 Schlucke für alle!',textOhne:'Doppel-Aufgabe für alle!'}
};

/* ---------- Gründe für Schluck-Befehle (befehl.grund) ---------- */
const GRUENDE={
 rot:{emoji:'🔴',mit:'Rotes Feld',ohne:'Rotes Feld'},
 maut:{emoji:'🌉',mit:'Maut',ohne:'Maut'},
 falle:{emoji:'🪤',mit:'In die Bierdeckel-Falle getappt',ohne:'In die Falle getappt'},
 ereignis:{emoji:'❗',mit:'Ereignis',ohne:'Ereignis'},
 glueck:{emoji:'🍀',mit:'Glücksrad',ohne:'Glücksrad'},
 pech:{emoji:'💀',mit:'Pechrad',ohne:'Pechrad'},
 shot:{emoji:'🥃',mit:'Shot!',ohne:'Doppel-Aufgabe'},
 shotrad:{emoji:'🥃',mit:'Shotrad',ohne:'Shotrad'},
 ex:{emoji:'🍺',mit:'EX!',ohne:'Doppel-Aufgabe'},
 letzter:{emoji:'🐢',mit:'Letzter im Minispiel',ohne:'Letzter im Minispiel'},
 duell:{emoji:'⚔️',mit:'Duell verloren',ohne:'Duell verloren'},
 lokalrunde:{emoji:'🍻',mit:'Lokalrunde',ohne:'Lokalrunde'},
 zug:{emoji:'🍺',mit:'Verteilt',ohne:'Verteilt'},
 minispiel:{emoji:'🏅',mit:'Minispiel-Belohnung',ohne:'Minispiel-Belohnung'}
};

/* ---------- Feldtypen (Legende, Feld-Info beim Antippen) ---------- */
const FELDTYPEN={
 start:{name:'Start',emoji:'🚩',text:'Hier geht’s los.'},
 blau:{name:'Blaues Feld',emoji:'🔵',text:'+3 Taler (im Endspurt +6).'},
 rot:{name:'Rotes Feld',emoji:'🔴',text:'−3 Taler und 1 Schluck selbst trinken (im Endspurt −6).'},
 schluck:{name:'Schluckfeld',emoji:'🍺',text:'Verteile 3 Schlucke.'},
 shot:{name:'Shotfeld',emoji:'🥃',text:'Shotrad: du, dein Nachbar oder alle (Locker: Wasserpause).'},
 ereignis:{name:'Ereignisfeld',emoji:'❗',text:'Ein Ereignis passiert – jedes Brett hat seine eigenen.'},
 glueck:{name:'Glücksfeld',emoji:'🍀',text:'Glücksrad mit guten Sachen.'},
 pech:{name:'Pechfeld',emoji:'💀',text:'Pechrad mit fiesen Sachen.'},
 duell:{name:'Duellfeld',emoji:'⚔️',text:'Fordere jemanden zum Duell: 5 Taler und 2 Schlucke Einsatz.'},
 laden:{name:'Laden',emoji:'🛒',text:'Im Vorbeigehen einkaufen (max. 3 Gegenstände).'},
 bank:{name:'Bank (Hafenwirt, Spielhalle …)',emoji:'🎰',text:'Vorbeilaufen kostet 2 Taler. Wer genau landet, kassiert alles!'},
 teleport:{name:'Teleporter',emoji:'🌀',text:'Bringt dich an ein zufälliges Feld.'}
};

/* ---------- Bonuspokale und Ehrungen am Ende ---------- */
const BONUSPOKALE={
 minispiel:{titel:'Minispielkönig',emoji:'🎮',text:'Meiste Minispielsiege'},
 laeufer:{titel:'Weltenbummler',emoji:'👟',text:'Meiste gelaufene Felder'},
 wirt:{titel:'Wirt des Abends',emoji:'🍻',text:'Meiste verteilte Schlucke'}
};
const EHRUNGEN={
 durstig:{titel:'Durstigster Spieler',emoji:'🍺',text:'Hat am meisten getrunken.',textOhne:'Hat die meisten Strafpunkte gesammelt.'},
 wirt:{titel:'Großzügigster Wirt',emoji:'🫗',text:'Hat am meisten verteilt.'},
 rache:{titel:'Rachsüchtigster',emoji:'😈',text:'Hat am meisten an dieselbe Person verteilt.'},
 pokaljaeger:{titel:'Pokaljäger',emoji:'🏆',text:'Hat die meisten Pokale gekauft.'},
 duellant:{titel:'Revolverheld',emoji:'⚔️',text:'Hat die meisten Duelle gewonnen.'}
};

/* ---------- Aufgaben-Karten (Modus ohne Alkohol) ---------- */
const AUFGABEN=[
 'Mach 10 Kniebeugen – die Runde zählt laut mit.',
 'Sing den Refrain eines Lieds, das alle kennen.',
 'Erzähl einen Witz. Wenn keiner lacht: noch einen.',
 'Sprich bis zu deinem nächsten Zug nur in Reimen.',
 'Mach 15 Sekunden lang die beste Roboter-Tanzeinlage.',
 'Imitiere ein Tier – die anderen müssen raten, welches.',
 'Halte 20 Sekunden lang eine Hand auf dem Kopf und reibe mit der anderen den Bauch.',
 'Sag das Alphabet rückwärts von M bis A.',
 'Mach ein Kompliment an jede Person am Tisch.',
 'Erzähl in 3 Sätzen von deinem peinlichsten Urlaubsmoment.',
 'Balanciere einen Bierdeckel 10 Sekunden auf dem Kopf.',
 'Sprich bis zu deinem nächsten Zug wie ein Nachrichtensprecher.',
 'Mach 10 Hampelmänner.',
 'Denk dir einen neuen Namen für diese Insel aus – mit Begründung.',
 'Nenne 5 Obstsorten in 10 Sekunden.',
 'Pfeife eine Melodie – die anderen raten das Lied.',
 'Stell pantomimisch einen Beruf dar, bis ihn jemand errät.',
 'Mach den Moderator: Kündige den nächsten Spieler groß an.',
 'Erfinde einen Werbeslogan für Kokosnüsse.',
 'Zähle in 10 Sekunden 8 Dinge auf, die blau sind.',
 'Halte 30 Sekunden lang die Luftgitarren-Pose deines Lebens.',
 'Erzähl, was du mit 1 Million Taler machen würdest – in einem Satz.',
 'Mach 5 Liegestütze (oder 10 an der Wand).',
 'Sag jeden Satz bis zu deinem nächsten Zug mit „Ahoi“ am Ende.',
 'Gib dem Spieler links von dir einen Spitznamen, der bis zum Spielende gilt.',
 'Verrate deinen liebsten Partysong und sing eine Zeile an.',
 'Tausche für eine Runde den Sitzplatz mit jemandem deiner Wahl.',
 'Mach 20 Sekunden lang Seiltänzer-Schritte durch den Raum.',
 'Erkläre die Regeln von Partyclash in 15 Sekunden.',
 'Halte bis zu deinem nächsten Zug den kleinen Finger abgespreizt.',
 'Mach drei verschiedene Grimassen für ein Gruppenfoto.',
 'Nenne in 10 Sekunden 5 Dinge, die man am Strand findet.',
 'Sprich wie ein Pirat, bis du wieder dran bist. Arrr!',
 'Stell dich auf ein Bein, bis der nächste Würfel gefallen ist.',
 'Lass die Runde ein Wort bestimmen, das du in jeden Satz einbauen musst.',
 'Trink ein Glas Wasser auf ex – Gesundheit!'
];

/* ---------- Ansagen ---------- */
const ANSAGEN={
 ab18:'Partyclash ist ein Trinkspiel ab 18. Trink nur, was dir guttut – Wasser zählt auch. „Ich setze aus 💧“ geht jederzeit.',
 ab18Ohne:'Ohne Alkohol: Statt Schlucken gibt es Strafpunkte und Aufgaben-Karten.',
 reihenfolge:'Alle würfeln gleichzeitig – wer am höchsten würfelt, fängt an!',
 runde:'Runde {runde} von {runden}',
 endspurt:'🔥 ENDSPURT! Die letzten 3 Runden: blaue und rote Felder zählen doppelt!',
 letzterBonus:'{name} liegt hinten und bekommt 10 Taler Rückenwind.',
 dran:'{name} ist dran!',
 duDran:'Du bist dran – würfeln!',
 gleichDran:'Gleich bist du dran …',
 kreuzung:'Kreuzung! Wohin?',
 pokalKaufen:'Pokal kaufen für 20 Taler?',
 pokalGekauft:'🏆 {name} kauft einen Pokal!',
 pokalWandert:'Der Pokal wandert weiter …',
 pokalZuTeuer:'{name} läuft am Pokal vorbei – zu wenig Taler!',
 laden:'Willkommen im Laden! Was darf’s sein?',
 bankZahlt:'{name} zahlt {taler} Taler in die Bank ({bank}) ein.',
 bankKassiert:'💰 {name} knackt die Bank ({bank}) und kassiert {taler} Taler!',
 trink:'🍺 Trink {n}! (von {von})',
 trinkSpiel:'🍺 Trink {n}!',
 strafe:'📝 {n} Strafpunkte! (von {von}) – zieh eine Aufgabe.',
 verteilen:'Verteile {schlucke}!',
 schild:'🛡️ {name} blockt den Befehl!',
 spiegel:'🪞 {name} spiegelt zurück an {von}!',
 falle:'🪤 {name} tappt in die Falle von {von}!',
 duell:'⚔️ {name} fordert {an} zum Duell!',
 minispiel:'Minispiel!',
 teamBlau:'Team Blau',
 teamRot:'Team Rot',
 einerGegenAlle:'{name} gegen alle!',
 wasserpause:'💧 {name}, Zeit für ein Glas Wasser!',
 aussetzer:'💧 {name} setzt aus – bei {name} wird aus Schluck Wasser.',
 sieger:'🏆 {name} gewinnt Partyclash!',
 remis:'Unentschieden an der Spitze!',
 gesperrt:'🚧 Der Weg ist gesperrt!'
};

/* ---------- Helfer ---------- */
/* Wort für Schluck-Mengen je nach Modus. */
function schluckWort(n,ohne){n=Number(n)||0;return ohne?(n===1?'1 Strafpunkt':n+' Strafpunkte'):(n===1?'1 Schluck':n+' Schlucke')}
/* Ersetzt {platzhalter}. {schlucke} wird aus werte.n (bzw. werte.schlucke) mit schluckWort gebaut. */
function fuellen(v,w){
 w=w||{};
 return String(v||'').replace(/\{(\w+)\}/g,(m,k)=>{
  if(k==='schlucke')return schluckWort(w.schlucke!==undefined?w.schlucke:w.n,!!w.ohneAlkohol);
  return w[k]!==undefined&&w[k]!==null?String(w[k]):m;
 });
}
/* Passender Text eines Eintrags für den Spielstand S (oder {ohneAlkohol, haerte}). */
function text(e,S){
 if(!e)return'';S=S||{};
 if(S.ohneAlkohol&&e.textOhne)return e.textOhne;
 if(S.haerte==='eskalation'&&e.textEskalation)return e.textEskalation;
 if(S.haerte!=='eskalation'&&e.textNormal)return e.textNormal;
 return e.text||'';
}
/* Aufgaben-Karte zur Zahl befehl.karte (0…999). */
const aufgabe=k=>AUFGABEN[Math.abs(Math.floor(Number(k)||0))%AUFGABEN.length];

const PCInhalte={RUNDEN_EREIGNISSE,BRETT_EREIGNISSE,GLUECKSRAD,PECHRAD,SHOTRAD,GRUENDE,FELDTYPEN,BONUSPOKALE,EHRUNGEN,
 AUFGABEN,ANSAGEN,fuellen,schluckWort,text,aufgabe};
if(typeof module!=='undefined'&&module.exports)module.exports=PCInhalte;else root.PCInhalte=PCInhalte;
})(this);
