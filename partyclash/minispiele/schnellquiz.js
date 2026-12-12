/* ==========================================================================
   PARTYCLASH · MINISPIEL „SCHNELLQUIZ“ ❓ (minispiele/schnellquiz.js)
   --------------------------------------------------------------------------
   Was:       Kneipenquiz im Schnelldurchlauf. 6 Fragen nacheinander, je Frage
              4 Antworten und höchstens 6 Sekunden. Welche 6 Fragen aus dem
              Katalog kommen und in welcher Reihenfolge die Antworten stehen,
              kommt aus dem Seed – alle Handys bekommen dasselbe Quiz.
   Steuerung: 4 große Antwortknöpfe untereinander (Daumenzone).
              Laptop: Tasten 1–4 (Reihenfolge wie die Knöpfe).
   Wertung:   richtig = 100 Punkte + Zeitbonus (bis 100: Antwort in der ersten
              Sekunde = volle 100, danach weniger, bei 6 s = 0). Falsch oder
              zu langsam = 0. Wert = Summe der Punkte (0–1200) – HOCH ist besser.
   Dauer:     42 s (6 × (6 s Frage + 0,9 s Auflösung) ≈ 41,4 s im schlimmsten
              Fall; wer schnell antwortet, ist nach ≈ 15–25 s durch).
   Zeitleiste: Oben läuft je Frage die eigene 6-Sekunden-Leiste.
   Töne:      countdown, los, tick (letzte 2 s einer Frage), gut (richtig),
              super (richtig und sehr schnell), schlecht (falsch/zu langsam), ende.
   Bot:       Trefferchance 45 % (schwach) bis 95 % (stark), Antwortzeit
              ≈ 3,6 s (schwach) bis ≈ 1,4 s (stark), mit Streuung; über 6 s = 0.

   SO FÜGST DU EINE FRAGE HINZU
     Unten in FRAGEN eine Zeile ergänzen:
       ['Fragetext?', 'RICHTIGE Antwort', 'falsch 1', 'falsch 2', 'falsch 3'],
     - Die richtige Antwort steht IMMER an zweiter Stelle (die Reihenfolge auf
       dem Handy wird per Seed gemischt).
     - Alle vier Antworten verschieden, kurz (≤ 22 Zeichen passen gut).
     - Nur sicher richtige, zeitlose Fakten (keine „aktuellen“ Rekorde,
       Amtsinhaber, Meister …), eindeutig, leicht bis mittel. Keine Fragen zu
       Alkoholmengen/Promille.
     - Alle Handys müssen dieselbe Dateiversion haben (sonst andere Fragen).

   SO ÄNDERST DU …
     Zeit je Frage:      FRAGE_S (dann DEF.dauer ≈ 6 × (FRAGE_S + PAUSE_MS/1000) anpassen)
     Anzahl Fragen:      PRO_SPIEL (dauer ebenso anpassen, bereich passt sich an)
     Zeitbonus:          BONUS_MAX und VOLL_S (bis VOLL_S Sekunden gibt es den vollen Bonus)
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='schnellquiz';
const PRO_SPIEL=6;        // Fragen pro Spiel
const FRAGE_S=6;          // Sekunden je Frage
const PAUSE_MS=900;       // Auflösung zeigen, dann nächste Frage
const PUNKTE_RICHTIG=100;
const BONUS_MAX=100;      // Zeitbonus bei sofortiger Antwort
const VOLL_S=1;           // bis hierhin voller Bonus, dann linear bis FRAGE_S auf 0

/* Fragenkatalog: [Frage, RICHTIG, falsch, falsch, falsch] */
const FRAGEN=[
  // Spiele & Kneipe
  ['Wie viele Augen hat ein normaler Spielwürfel zusammen?','21','18','24','20'],
  ['Welche Zahl liegt auf einem Würfel gegenüber der 6?','1','2','3','5'],
  ['Wie viele Karten hat ein Skatblatt?','32','52','36','40'],
  ['Wie viele Karten hat ein Pokerblatt ohne Joker?','52','32','48','54'],
  ['Wie viele Spieler spielen in einer Skatrunde aktiv mit?','3','4','2','5'],
  ['Welche Farbe gibt es im französischen Kartenblatt NICHT?','Eichel','Herz','Pik','Kreuz'],
  ['Wie viele Pins stehen beim Bowling?','10','9','12','8'],
  ['Wie heißt es beim Bowling, wenn der erste Wurf alle Pins umwirft?','Strike','Spare','Split','Gutter'],
  ['Was ist die höchste Punktzahl mit EINEM Dartpfeil?','60','50','100','25'],
  ['Wie viele Punkte gibt das Bullseye (Mitte) beim Darts?','50','25','100','60'],
  ['Wie viele Kugeln liegen beim 8-Ball-Billard samt weißer Kugel auf dem Tisch?','16','15','10','22'],
  ['Welche Farbe hat die 8 beim Pool-Billard?','Schwarz','Rot','Gelb','Blau'],
  ['Wie viele Felder hat ein Schachbrett?','64','32','81','100'],
  ['Wie viele Figuren hat jeder beim Schach zu Beginn?','16','12','18','20'],
  ['Welche Schachfigur zieht nur schräg?','Läufer','Turm','Springer','König'],
  ['Wie viele Steine hat jeder Spieler bei Mühle?','9','12','7','10'],
  ['Wie viele Figuren hat jeder bei „Mensch ärgere Dich nicht“?','4','3','5','6'],
  ['Wie viele Felder hat ein Tic-Tac-Toe-Spiel?','9','6','12','16'],
  ['Bei welchem Kartenspiel ruft man „Mau“?','Mau-Mau','Skat','Poker','Rommé'],
  ['Wie sagt man „Prost“ auf Spanisch?','Salud','Skål','Santé','Cin cin'],
  ['Wie sagt man „Prost“ auf Schwedisch?','Skål','Salud','Santé','Kanpai'],
  ['Wie sagt man „Danke“ auf Italienisch?','Grazie','Gracias','Merci','Obrigado'],
  ['Was bedeutet „Bon appétit“?','Guten Appetit','Gute Nacht','Viel Glück','Zum Wohl'],
  ['Aus welcher Stadt kommt das Kölsch?','Köln','Düsseldorf','Bonn','Aachen'],
  ['In welcher Stadt findet das Oktoberfest statt?','München','Stuttgart','Nürnberg','Augsburg'],
  ['Aus welcher Pflanze wird Tequila gemacht?','Agave','Kaktus','Zuckerrohr','Mais'],
  ['Woraus wird Rum hergestellt?','Zuckerrohr','Kartoffeln','Gerste','Trauben'],
  ['Aus welcher Frucht wird Champagner gemacht?','Trauben','Äpfel','Birnen','Kirschen'],
  // Essen & Alltag
  ['Aus welchem Land kommt Sushi?','Japan','China','Korea','Thailand'],
  ['Was ist die Hauptzutat von Guacamole?','Avocado','Erbsen','Gurke','Zucchini'],
  ['Woraus wird Hummus gemacht?','Kichererbsen','Linsen','Bohnen','Erbsen'],
  ['Woraus wird Tofu gemacht?','Sojabohnen','Kichererbsen','Reis','Linsen'],
  ['Welche Nuss steckt in Nutella?','Haselnuss','Walnuss','Mandel','Erdnuss'],
  ['Aus welchem Getreide macht man Popcorn?','Mais','Weizen','Reis','Hafer'],
  ['Welche Frucht trägt ihre Samen außen?','Erdbeere','Himbeere','Kiwi','Banane'],
  ['Wie viele Gramm hat ein Kilogramm?','1.000','100','10.000','500'],
  ['Wie viele Milliliter hat ein Liter?','1.000','100','10','500'],
  ['Wie viel ist ein Dutzend?','12','10','20','6'],
  ['Wie viele Nullen hat eine Million?','6','5','7','9'],
  ['Was ergibt 7 × 8?','56','54','64','48'],
  ['Was ergibt 12 × 12?','144','124','132','148'],
  ['Was sind 15 % von 200?','30','15','20','35'],
  ['Welche Zahl steht für das römische X?','10','5','50','100'],
  ['Welche römische Zahl steht für 50?','L','C','D','V'],
  ['Was ist die kleinste Primzahl?','2','1','3','0'],
  ['Wie viele Grad hat ein rechter Winkel?','90','45','180','60'],
  ['Wie viele Grad hat ein voller Kreis?','360','180','100','400'],
  ['Wie viele Ecken hat ein Würfel?','8','6','12','4'],
  ['Wie viele Kanten hat ein Würfel?','12','8','6','10'],
  ['Welche Form hat ein Stoppschild?','Achteck','Sechseck','Dreieck','Kreis'],
  ['Welche Nummer hat in Deutschland der Notruf für Feuerwehr und Rettung?','112','110','911','117'],
  ['Welche Nummer hat in Deutschland der Polizei-Notruf?','110','112','119','911'],
  ['Wie viele Sekunden hat eine Stunde?','3.600','360','6.000','1.440'],
  ['Wie viele Minuten hat ein Tag?','1.440','1.240','3.600','2.400'],
  ['Wie viele Tage hat ein Schaltjahr?','366','365','364','360'],
  ['Wie viele Monate haben 31 Tage?','7','6','5','8'],
  ['Welcher Monat hat die wenigsten Tage?','Februar','April','November','Juni'],
  ['Wann ist Nikolaustag?','6. Dezember','24. Dezember','1. Dezember','11. November'],
  ['An welchem Tag beginnt traditionell die Karnevalssession?','11. November','1. Januar','6. Dezember','31. Oktober'],
  ['Welche Hochzeit feiert man nach 25 Ehejahren?','Silberne','Goldene','Diamantene','Eiserne'],
  ['Welche Hochzeit feiert man nach 50 Ehejahren?','Goldene','Silberne','Diamantene','Eiserne'],
  ['Wie viele Bits hat ein Byte?','8','4','10','16'],
  ['Wie viele Buchstaben hat das Alphabet ohne Ä, Ö, Ü und ß?','26','24','28','30'],
  ['Welcher Buchstabe kommt in deutschen Texten am häufigsten vor?','E','A','N','S'],
  ['Welches Wort ist ein Palindrom (vorwärts wie rückwärts gleich)?','Rentner','Lager','Anker','Kerze'],
  // Natur & Wissen
  ['Wie viele Beine hat eine Spinne?','8','6','10','12'],
  ['Wie viele Beine hat ein Insekt?','6','8','4','10'],
  ['Wie viele Herzen hat ein Oktopus?','3','1','2','8'],
  ['Wie viele Flügel hat eine Honigbiene?','4','2','6','8'],
  ['Welches ist das größte Tier der Welt?','Blauwal','Elefant','Pottwal','Walhai'],
  ['Welches Landtier ist am schnellsten?','Gepard','Löwe','Pferd','Windhund'],
  ['Wie heißt das Junge vom Pferd?','Fohlen','Kalb','Ferkel','Lamm'],
  ['Wie heißt ein männliches Schwein?','Eber','Bulle','Hengst','Widder'],
  ['Was ist ein Kater im Tierreich?','männliche Katze','junge Katze','weibliche Katze','Wildkatze'],
  ['Welches Tier ist ein Säugetier, legt aber Eier?','Schnabeltier','Pinguin','Delfin','Fledermaus'],
  ['Welches dieser Tiere ist KEIN Säugetier?','Pinguin','Wal','Fledermaus','Delfin'],
  ['Welche Farbe hat die Haut eines Eisbären?','Schwarz','Weiß','Rosa','Hellgrau'],
  ['Wie viele Magenabschnitte hat eine Kuh?','4','1','2','6'],
  ['Welches Tier ist das Wappentier Deutschlands?','Adler','Löwe','Bär','Hirsch'],
  ['Bei wie viel Grad Celsius kocht Wasser auf Meereshöhe?','100','90','120','80'],
  ['Bei wie viel Grad Celsius gefriert Wasser?','0','−10','4','10'],
  ['Wie viele Planeten hat unser Sonnensystem?','8','9','7','10'],
  ['Welcher Planet ist der Sonne am nächsten?','Merkur','Venus','Mars','Erde'],
  ['Welcher ist der größte Planet unseres Sonnensystems?','Jupiter','Saturn','Neptun','Uranus'],
  ['Welcher Planet wird „der Rote Planet“ genannt?','Mars','Venus','Jupiter','Merkur'],
  ['Welches Metall ist bei Zimmertemperatur flüssig?','Quecksilber','Blei','Zinn','Aluminium'],
  ['Was ist das chemische Zeichen für Gold?','Au','Go','Gd','Ag'],
  ['Wofür steht H₂O?','Wasser','Salz','Sauerstoff','Zucker'],
  ['Was ist der härteste natürliche Stoff?','Diamant','Rubin','Saphir','Granit'],
  ['Welche Farbe hat ein Smaragd?','Grün','Rot','Blau','Gelb'],
  ['Was misst ein Barometer?','Luftdruck','Temperatur','Luftfeuchte','Windstärke'],
  ['Was misst man in Dezibel?','Lautstärke','Helligkeit','Temperatur','Gewicht'],
  ['Welches Vitamin bildet der Körper mithilfe von Sonnenlicht?','Vitamin D','Vitamin C','Vitamin A','Vitamin B12'],
  ['Wie viele Zähne hat ein Erwachsener mit Weisheitszähnen?','32','28','30','36'],
  ['Wie viele Knochen hat ein erwachsener Mensch?','206','106','306','186'],
  ['Welche Blutgruppe gilt als Universalspender?','0 negativ','AB positiv','A positiv','B negativ'],
  ['Welche Farbe mischt man aus Blau und Gelb?','Grün','Lila','Orange','Braun'],
  ['Welche Farbe mischt man aus Rot und Weiß?','Rosa','Orange','Lila','Gelb'],
  ['Was ist der Hauptbestandteil von Glas?','Sand','Salz','Ton','Asche'],
  ['Wann ist auf der Nordhalbkugel die längste Nacht?','im Dezember','im Juni','im März','im September'],
  // Erdkunde
  ['Was ist die Hauptstadt von Australien?','Canberra','Sydney','Melbourne','Perth'],
  ['Was ist die Hauptstadt von Kanada?','Ottawa','Toronto','Montreal','Vancouver'],
  ['In welcher Stadt sitzt die Schweizer Regierung?','Bern','Zürich','Genf','Basel'],
  ['Was ist die Hauptstadt von Österreich?','Wien','Salzburg','Graz','Innsbruck'],
  ['Was ist die Landeshauptstadt von Bayern?','München','Nürnberg','Augsburg','Regensburg'],
  ['Was ist die Landeshauptstadt von Nordrhein-Westfalen?','Düsseldorf','Köln','Dortmund','Bonn'],
  ['Was ist die Landeshauptstadt von Niedersachsen?','Hannover','Braunschweig','Osnabrück','Oldenburg'],
  ['Welcher Fluss fließt durch Köln?','Rhein','Main','Elbe','Donau'],
  ['Welcher Fluss fließt durch Hamburg?','Elbe','Weser','Rhein','Spree'],
  ['Welcher Fluss fließt durch Wien?','Donau','Rhein','Inn','Elbe'],
  ['In welcher Stadt steht das Brandenburger Tor?','Berlin','Leipzig','Brandenburg','Hamburg'],
  ['Welche Stadt nennt man „Elbflorenz“?','Dresden','Hamburg','Magdeburg','Meißen'],
  ['In welcher Stadt liegt die Reeperbahn?','Hamburg','Bremen','Kiel','Rostock'],
  ['Wie heißt der höchste Berg Deutschlands?','Zugspitze','Watzmann','Brocken','Feldberg'],
  ['Welche ist die größte Insel Deutschlands?','Rügen','Usedom','Sylt','Fehmarn'],
  ['Welche dieser Inseln gehört zu Deutschland?','Sylt','Mallorca','Texel','Bornholm'],
  ['Wie heißt der höchste Berg der Erde?','Mount Everest','K2','Kilimandscharo','Mont Blanc'],
  ['Welcher ist der größte Ozean?','Pazifik','Atlantik','Indischer Ozean','Nordpolarmeer'],
  ['Welches Land hat die Form eines Stiefels?','Italien','Griechenland','Portugal','Chile'],
  ['In welchem Land stehen die Pyramiden von Gizeh?','Ägypten','Mexiko','Marokko','Peru'],
  ['In welcher Stadt steht der Eiffelturm?','Paris','Lyon','Marseille','Brüssel'],
  ['Welche Stadt wird „Big Apple“ genannt?','New York','Los Angeles','Chicago','London'],
  ['In welcher Stadt steht die Freiheitsstatue?','New York','Washington','Boston','San Francisco'],
  ['Welche Sprache spricht man in Brasilien?','Portugiesisch','Spanisch','Französisch','Italienisch'],
  ['Welche Währung hat Japan?','Yen','Won','Yuan','Baht'],
  ['Wessen Flagge zeigt ein rotes Ahornblatt?','Kanada','USA','Schweden','Norwegen'],
  ['Wessen Flagge zeigt einen roten Kreis auf Weiß?','Japan','China','Korea','Vietnam'],
  ['Wie viele Streifen hat die Flagge der USA?','13','50','12','15'],
  ['Wie viele Sterne sind auf der Europaflagge?','12','10','15','27'],
  ['Welche Farben hat die deutsche Flagge von oben nach unten?','Schwarz-Rot-Gold','Rot-Schwarz-Gold','Schwarz-Gold-Rot','Gold-Rot-Schwarz'],
  // Sport
  ['Wie viele Spieler hat eine Fußballmannschaft auf dem Platz?','11','10','12','9'],
  ['Wie viele Minuten dauert ein Fußballspiel ohne Nachspielzeit?','90','80','100','60'],
  ['Wie viele Spieler stehen beim Basketball je Team auf dem Feld?','5','6','7','4'],
  ['Wie viele Spieler stehen beim Hallen-Volleyball je Team auf dem Feld?','6','5','7','4'],
  ['Wie viele Spieler stehen beim Handball je Team auf dem Feld?','7','6','11','5'],
  ['Wie heißt die Scheibe beim Eishockey?','Puck','Ball','Stein','Chip'],
  ['Wie viele Ringe hat die olympische Flagge?','5','4','6','7'],
  ['Wie oft finden Olympische Sommerspiele normalerweise statt?','alle 4 Jahre','alle 2 Jahre','jedes Jahr','alle 5 Jahre'],
  ['Wie lang ist ein Marathon?','42,195 km','40 km','21,1 km','50 km'],
  ['Wie viele Löcher hat eine normale Golfrunde?','18','9','12','24'],
  // Kultur & Geschichte
  ['Wer malte die „Mona Lisa“?','Leonardo da Vinci','Michelangelo','Picasso','Van Gogh'],
  ['Wer komponierte die „Mondscheinsonate“?','Beethoven','Mozart','Bach','Chopin'],
  ['Wer schrieb „Faust“?','Goethe','Schiller','Lessing','Kafka'],
  ['Welche Band sang „Yellow Submarine“?','The Beatles','The Rolling Stones','Queen','ABBA'],
  ['Aus welchem Land kommt die Band ABBA?','Schweden','Norwegen','Dänemark','Finnland'],
  ['Wie heißt der Bär im „Dschungelbuch“?','Balu','Baghira','Shir Khan','Kaa'],
  ['Wie viele Zwerge leben bei Schneewittchen?','7','5','6','9'],
  ['Wie heißt das Rentier mit der roten Nase?','Rudolph','Bambi','Sven','Bruno'],
  ['Wie viele Tasten hat ein normales Klavier?','88','76','96','64'],
  ['Wie viele Saiten hat eine normale Gitarre?','6','4','5','7'],
  ['Wer entwickelte die Relativitätstheorie?','Albert Einstein','Isaac Newton','Max Planck','Niels Bohr'],
  ['Wer erfand in Europa den Buchdruck mit beweglichen Lettern?','Gutenberg','Luther','Dürer','Kopernikus'],
  ['Wer betrat als erster Mensch den Mond?','Neil Armstrong','Buzz Aldrin','Juri Gagarin','Michael Collins'],
  ['In welchem Jahr fiel die Berliner Mauer?','1989','1990','1987','1991'],
  ['Wie viele Sternzeichen hat der Tierkreis?','12','10','13','9']
];

/* Zeitbonus für eine Antwort nach t Sekunden. */
const bonusVon=t=>Math.round(BONUS_MAX*H.klemm((FRAGE_S-t)/(FRAGE_S-VOLL_S),0,1));

/* Aufgabe: 6 Fragen aus dem Katalog, Antworten gemischt. Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const idx=H.mischen(r,FRAGEN.map((_,i)=>i)).slice(0,PRO_SPIEL);
  const fragen=idx.map(i=>{
    const z=FRAGEN[i],ord=H.mischen(r,[0,1,2,3]);
    return {nr:i,frage:z[0],antworten:ord.map(j=>z[1+j]),richtig:ord.indexOf(0)};
  });
  return {fragen};
}
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Punkt':' Punkte')};
const MAX=PRO_SPIEL*(PUNKTE_RICHTIG+BONUS_MAX);

const DEF={
  id:ID,name:'Schnellquiz',emoji:'❓',
  arten:['alle','team','einer'],
  dauer:42,besser:'hoch',
  regel:'Tipp die richtige Antwort – je schneller, desto mehr Punkte!',
  anleitung:'Sechs Fragen, je vier Antworten und nur sechs Sekunden Zeit. Richtig gibt 100 Punkte plus bis zu 100 Tempobonus, falsch gibt nichts.',
  schlechtester:0,
  bereich:[0,MAX],
  format:fmt,
  aufgabe,
  _fragen:FRAGEN,       // für Prüfungen (Anzahl, doppelte Antworten)

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-schnellquiz{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(255,197,61,.30),rgba(255,197,61,0) 70%),radial-gradient(70% 40% at 0% 80%,rgba(255,79,160,.25),rgba(255,79,160,0) 70%),linear-gradient(180deg,#3A1F6E 0%,#1E1450 60%,#0E1A2B 100%)}
.sq-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}
.sq-oben{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px}
.sq-punkte{font-family:var(--font-display,${H.SCHRIFT});font-size:30px;line-height:1;color:#FFC53D;text-shadow:0 3px 0 #6E4600;font-variant-numeric:tabular-nums}
.sq-pillen{display:flex;gap:6px}
.sq-pillen i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:900;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.22)}
.sq-pillen i.jetzt{border-color:#FFC53D;box-shadow:0 0 10px rgba(255,197,61,.6)}
.sq-pillen i.ok{background:#3DDC97;border-color:#3DDC97;color:#0E3A26}
.sq-pillen i.nein{background:#FF6B57;border-color:#FF6B57;color:#4A1008}
.sq-mitte{flex:1;min-height:0;display:grid;place-items:center}
.sq-karte{width:min(100%,400px);max-height:100%;border-radius:22px;padding:14px 16px 16px;display:flex;flex-direction:column;gap:8px;
 background:linear-gradient(170deg,#FFF6E0,#F3E2BC);color:#2A1840;border:4px solid #FFC53D;box-shadow:0 8px 0 rgba(0,0,0,.35),0 0 30px rgba(255,197,61,.25)}
.sq-karte.neu{animation:pcmPop .28s cubic-bezier(.2,1.6,.4,1)}
.sq-nr{font-size:13px;font-weight:900;letter-spacing:1px;text-transform:uppercase;color:#B0408A}
.sq-frage{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:clamp(20px,6.2vw,27px);line-height:1.18;overflow-wrap:break-word;hyphens:auto}
.sq-antworten{flex:none;display:flex;flex-direction:column;gap:9px}
.sq-antwort.pcm-knopf{min-height:56px;padding:8px 12px 8px 8px;justify-content:flex-start;gap:12px;font-size:clamp(18px,5.4vw,22px);line-height:1.1;text-align:left;
 background:linear-gradient(180deg,#7B5CFF,#4B2FC4);border-radius:18px;text-shadow:0 2px 0 rgba(0,0,0,.3);transition:transform .06s,box-shadow .06s,background .12s,opacity .12s}
.sq-bst{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.2);font-size:20px}
.sq-text{flex:1;min-width:0;overflow-wrap:break-word}
.sq-antworten.zu .sq-antwort{opacity:.55}
.sq-antworten.zu .sq-antwort.ok,.sq-antworten.zu .sq-antwort.nein{opacity:1}
.sq-antwort.ok{background:linear-gradient(180deg,#3DDC97,#178A5A)}
.sq-antwort.nein{background:linear-gradient(180deg,#FF6B57,#B43A28);animation:pcmWackel .35s}`);

    const wrap=H.el('div','sq-wrap',s.feld);
    const oben=H.el('div','sq-oben',wrap);
    const punkteEl=H.el('div','sq-punkte',oben,'0');
    const pillenBox=H.el('div','sq-pillen',oben);
    const pillen=[];for(let i=0;i<PRO_SPIEL;i++)pillen.push(H.el('i','',pillenBox,''));
    const mitte=H.el('div','sq-mitte',wrap);
    const karte=H.el('div','sq-karte',mitte);
    const nrEl=H.el('div','sq-nr',karte,'Schnellquiz');
    const frageEl=H.el('div','sq-frage',karte,'Gleich geht’s los …');
    const box=H.el('div','sq-antworten zu',wrap);
    const texte=[];
    const knoepfe=[0,1,2,3].map(i=>{
      const k=H.el('div','pcm-knopf sq-antwort',box);
      H.el('span','sq-bst',k,'ABCD'[i]);texte.push(H.el('span','sq-text',k,'…'));
      s.zeiger(k,{runter(){k.classList.add('druck');antwort(i)},hoch(){k.classList.remove('druck')}});
      return k;
    });

    let phase='start';   // start | frage | pause | aus
    let nr=0,punkte=0,tStart=0,letzterTick=99,sicher=0,richtigeAnz=0;
    const ergebnis=[];   // je Frage 'ok' | 'nein'
    s.notwert=()=>punkte;

    function zeigePillen(){
      pillen.forEach((p,i)=>{p.className=ergebnis[i]||(i===nr&&phase==='frage'?'jetzt':'');p.textContent=ergebnis[i]==='ok'?'✓':ergebnis[i]==='nein'?'✗':''});
    }
    function zeigeFrage(){
      if(phase==='aus')return;
      if(nr>=PRO_SPIEL){fertigMachen();return}
      const f=A.fragen[nr];
      phase='frage';
      s.info('Frage '+(nr+1)+'/'+PRO_SPIEL);
      nrEl.textContent='Frage '+(nr+1)+' von '+PRO_SPIEL;
      frageEl.textContent=f.frage;
      knoepfe.forEach((k,i)=>{texte[i].textContent=f.antworten[i];k.classList.remove('ok','nein','druck')});
      box.classList.remove('zu');
      karte.classList.remove('neu');void karte.offsetWidth;karte.classList.add('neu');
      tStart=s.jetzt();letzterTick=99;
      s.zeit(FRAGE_S,FRAGE_S);s.wurzel.classList.remove('knapp');
      sicher=s.nach(FRAGE_S*1000+40,()=>{if(phase==='frage')aufloesen(-1)});   // falls rAF im Hintergrund pausiert
      zeigePillen();
    }
    function antwort(i){if(phase==='frage')aufloesen(i)}
    /* i = getippte Antwort, −1 = Zeit um */
    function aufloesen(i){
      phase='pause';s.abbrechen(sicher);box.classList.add('zu');s.wurzel.classList.remove('knapp');
      const f=A.fragen[nr],t=(s.jetzt()-tStart)/1000;
      const knopf=knoepfe[i>=0?i:f.richtig];
      const r=knopf.getBoundingClientRect(),fb=s.feld.getBoundingClientRect();
      const x=r.left-fb.left+r.width/2,y=r.top-fb.top;
      knoepfe[f.richtig].classList.add('ok');
      if(i===f.richtig){
        const bonus=bonusVon(t),p=PUNKTE_RICHTIG+bonus;
        punkte+=p;richtigeAnz++;ergebnis[nr]='ok';
        s.ton(bonus>=80?'super':'gut');s.schwebe('+'+p,x,y,'#3DDC97');
      }else{
        ergebnis[nr]='nein';
        if(i>=0)knoepfe[i].classList.add('nein');
        else s.ansage('Zeit um!',{klein:true,farbe:'#FF6B57',ms:850});
        s.ton('schlecht');s.vibrieren(80);
      }
      punkteEl.textContent=String(punkte);
      nr++;zeigePillen();
      s.nach(PAUSE_MS,zeigeFrage);
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';stoppSchleife();box.classList.add('zu');s.wurzel.classList.remove('knapp');
      s.ende(punkte,{titel:richtigeAnz>=6?'Quizkönig! 👑':richtigeAnz>=4?'Kluges Köpfchen!':richtigeAnz>0?'Knapp daneben 😅':'Nix gewusst!',
        text:fmt(punkte),unter:richtigeAnz+' von '+PRO_SPIEL+' richtig',gut:punkte>0});
    }

    /* Zeitleiste je Frage + Ticken in den letzten 2 s */
    const stoppSchleife=s.schleife(()=>{
      if(phase!=='frage')return;
      const rest=Math.max(0,FRAGE_S-(s.jetzt()-tStart)/1000);
      s.zeit(rest,FRAGE_S);s.wurzel.classList.toggle('knapp',rest<=2&&rest>0);
      if(rest<=2&&rest>0){const k=Math.ceil(rest);if(k<letzterTick){letzterTick=k;s.ton('tick')}}
      if(rest<=0)aufloesen(-1);
    });

    /* Laptop: Tasten 1–4 */
    if(typeof window!=='undefined'){
      const taste=e=>{const n='1234'.indexOf(e.key);if(n<0||e.repeat)return;e.preventDefault();antwort(n)};
      window.addEventListener('keydown',taste);s.beimStopp(()=>window.removeEventListener('keydown',taste));
    }

    s.zeit(FRAGE_S,FRAGE_S);zeigePillen();
    s.countdown(zeigeFrage);
    return {stopp:s.stopp};
  },

  /* Bot: Trefferchance 45 % (schwach) bis 95 % (stark); Antwortzeit um
     3,6 s (schwach) bis 1,4 s (stark) mit ±30 % Streuung. Über 6 s = 0. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let p=0;
    for(let i=0;i<PRO_SPIEL;i++){
      const t=(3.6-2.2*k)*(0.7+r()*0.6)+H.normal(r)*0.25;
      const richtig=r()<0.45+0.5*k;
      if(richtig&&t<FRAGE_S)p+=PUNKTE_RICHTIG+bonusVon(Math.max(0.4,t));
    }
    return p;
  }
};
PCM.registrieren(DEF);
})(this);
