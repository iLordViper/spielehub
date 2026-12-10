/* ==========================================================================
   NACHTCLASH · INHALTE (inhalte.js)
   --------------------------------------------------------------------------
   Alles, was man liest oder hört: Rollen (Name, Text, Kartenlook),
   Nachtaufgaben, Sprachansagen (mehrere Varianten), Träume, Zeitleisten-Texte.
   Die REGELN der Rollen stehen in logik.js – beide Dateien müssen dieselben
   Rollen-IDs haben (prüft node nachtclash/inhalte.test.js).

   Platzhalter in Texten: {name} {namen} {rolle} {anzahl} {a} {b}
   text(vorlage, werte) setzt sie ein, ansage(schluessel, werte, rng) wählt
   zufällig eine Variante.

   So fügst du Ansagetexte hinzu: einfach einen weiteren String in die Liste
   unter ANSAGEN.<schluessel> schreiben. Mindestens 3 Varianten je Schlüssel
   (prüft der Test). Kurz halten – das Handy liest sie laut vor.
   ========================================================================== */
(function(root){
'use strict';

/* ---------- 1. Rollen ----------
   id       wie in logik.js REGELN
   name     Anzeige
   emoji    großes Symbol der Karte
   kurz     eine Zeile (Warteraum, Übersicht)
   text     Regeltext auf der Karte
   ziel     Wofür spielst du?
   karte    Look der Rollenkarte: [Farbe oben, Farbe unten, Akzent], muster = CSS-Klasse
            (mond, krallen, sterne, kessel, kimme, herzen, schild, narr, wolke, laterne, dorf) */
const ROLLEN={
 werwolf:{name:'Werwolf',emoji:'🐺',kurz:'Frisst nachts mit dem Rudel einen Dorfbewohner.',
  text:'Jede Nacht wählt ihr Wölfe gemeinsam ein Opfer. Du siehst dein Rudel und wen die anderen wählen. Bei Gleichstand entscheidet der Zufall. Tagsüber tust du ganz unschuldig.',
  ziel:'Gewinnt, wenn mindestens so viele Wölfe wie andere leben.',karte:['#3A0D12','#120406','#FF4D4D'],muster:'krallen'},
 dorf:{name:'Dorfbewohner',emoji:'🧑‍🌾',kurz:'Keine Fähigkeit – nur Bauchgefühl und eine laute Stimme.',
  text:'Du hast keine besondere Fähigkeit. Nachts tippst du an, wen du verdächtigst – das fließt anonym in den Morgenbericht. Tagsüber diskutierst du mit und stimmst ab.',
  ziel:'Gewinnt, wenn alle Werwölfe tot sind.',karte:['#5A4220','#2A1C0C','#FFC53D'],muster:'dorf'},
 seherin:{name:'Seherin',emoji:'🔮',kurz:'Sieht jede Nacht die Rolle eines Spielers.',
  text:'Jede Nacht blickst du in deine Kugel und siehst die genaue Rolle eines Mitspielers. Verrate dich nicht zu früh – die Wölfe hätten dich gern zum Frühstück.',
  ziel:'Spielt fürs Dorf.',karte:['#3B1C6E','#140733','#C9A2FF'],muster:'sterne'},
 hexe:{name:'Hexe',emoji:'🧪',kurz:'Ein Heiltrank, ein Gifttrank – je einmal pro Spiel.',
  text:'Nach den Wölfen erfährst du, wen sie erwischt haben. Mit deinem Heiltrank rettest du ihn (auch dich selbst), mit dem Gifttrank tötest du jemanden. Jeder Trank wirkt nur einmal im Spiel.',
  ziel:'Spielt fürs Dorf.',karte:['#0F4A3A','#05201A','#3DDC97'],muster:'kessel'},
 jaeger:{name:'Jäger',emoji:'🏹',kurz:'Stirbt er, nimmt er jemanden mit.',
  text:'Wenn du stirbst – egal ob nachts oder am Tag – legst du ein letztes Mal an und nimmst einen Mitspieler mit ins Grab.',
  ziel:'Spielt fürs Dorf.',karte:['#2F4A1A','#121F08','#B5E655'],muster:'kimme'},
 amor:{name:'Amor',emoji:'💘',kurz:'Verliebt in Nacht 1 zwei Spieler.',
  text:'In der ersten Nacht schießt du zwei Pfeile: Die beiden sind ab jetzt unsterblich verliebt. Stirbt einer, stirbt der andere vor Kummer. Sind sie Wolf und Dorf, spielen sie nur noch füreinander.',
  ziel:'Spielt fürs Dorf (danach ganz normal).',karte:['#7A1846','#2E0619','#FF8AC0'],muster:'herzen'},
 beschuetzer:{name:'Beschützer',emoji:'🛡️',kurz:'Schützt nachts jemanden vor den Wölfen.',
  text:'Jede Nacht stellst du dich vor ein Haus – auch dein eigenes. Greifen die Wölfe dort an, passiert nichts. Zweimal hintereinander denselben schützen geht nicht. Gegen Gift hilfst du nicht.',
  ziel:'Spielt fürs Dorf.',karte:['#1C3F78','#081733','#7FC4FF'],muster:'schild'},
 dorftrottel:{name:'Dorftrottel',emoji:'🤪',kurz:'Überlebt seine Hinrichtung – darf aber nie wieder abstimmen.',
  text:'Wählt das Dorf dich am Tag zur Hinrichtung, wird deine Karte gezeigt, alle lachen und lassen dich laufen. Ab dann darfst du nicht mehr abstimmen (nur noch reden). Beim zweiten Mal hilft das nicht mehr. Nachts stirbst du ganz normal.',
  ziel:'Spielt fürs Dorf.',karte:['#7A5A00','#2E2100','#FFE14D'],muster:'narr'},
 schlafwandler:{name:'Schlafwandler',emoji:'🛌',kurz:'Wandert nachts in ein fremdes Haus.',
  text:'Jede Nacht schlafwandelst du in ein anderes Haus. Greifen die Wölfe dich an, bist du nicht daheim und überlebst. Greifen sie aber genau das Haus an, in dem du liegst, erwischt es dich gleich mit.',
  ziel:'Spielt fürs Dorf.',karte:['#2B3550','#0C1020','#A9B8E0'],muster:'wolke'},
 nachtwaechter:{name:'Nachtwächter',emoji:'🏮',kurz:'Sieht, in welchem Haus nachts Licht brennt.',
  text:'Jede Nacht beobachtest du ein Haus. Am Morgen weißt du: Brannte Licht (dort hat jemand eine echte Nachtaufgabe – Wolf, Seherin, Beschützer …), war es dunkel, oder war das Haus leer (der Schlafwandler war unterwegs)?',
  ziel:'Spielt fürs Dorf.',karte:['#6B3A0A','#241203','#FFB347'],muster:'laterne'}
};
const TEAMS={dorf:{name:'Das Dorf',emoji:'🏘️'},wolf:{name:'Die Werwölfe',emoji:'🐺'},liebe:{name:'Das Liebespaar',emoji:'💘'}};

/* ---------- 2. Nachtaufgaben (was jeder Spieler nachts auf dem Handy sieht) ----------
   titel / frage = Überschrift und Anweisung, knopf = Bestätigen-Text.
   Für „verdacht“ gibt es mehrere Fragen, die Nacht wählt eine aus. */
const AUFGABEN={
 woelfe:{titel:'Das Rudel jagt',frage:'Wen holt ihr euch heute Nacht?',knopf:'Zuschlagen'},
 seherin:{titel:'Deine Kristallkugel',frage:'Wessen Rolle willst du sehen?',knopf:'Hineinsehen'},
 beschuetzer:{titel:'Wache halten',frage:'Vor wessen Haus stellst du dich?',knopf:'Beschützen'},
 amor:{titel:'Amors Pfeile',frage:'Wähle zwei, die sich verlieben.',knopf:'Pfeile los'},
 schlafwandler:{titel:'Schlafwandeln',frage:'In welches Haus wandelst du heute?',knopf:'Losschlurfen'},
 nachtwaechter:{titel:'Nachtrunde',frage:'Welches Haus beobachtest du?',knopf:'Beobachten'},
 verdacht:{titel:'Schlaflos im Dorf',frage:'Wen verdächtigst du?',knopf:'Merken'},
 hexe:{titel:'Dein Hexenkessel',frage:'Heilen? Vergiften? Oder lieber nichts?',knopf:'Fertig'},
 traum:{titel:'Tiefer Schlaf',frage:'Wovon träumst du?',knopf:'Weiterträumen'},
 jaeger:{titel:'Letzter Schuss',frage:'Wen nimmst du mit?',knopf:'Abdrücken'}
};
const VERDACHT_FRAGEN=['Wen verdächtigst du?','Wem traust du heute nicht über den Weg?','Wer hat vorhin komisch geguckt?','Wer riecht ein bisschen nach nassem Hund?','Wessen Ausrede war am dünnsten?','Wen würdest du heute nicht zum Essen einladen?'];
/* Träume in der Hexen-Phase (alle außer der Hexe tippen einen an). */
const TRAEUME=[
 {id:'kuchen',emoji:'🍰',name:'Kuchen'},{id:'schafe',emoji:'🐑',name:'Schafe'},{id:'mond',emoji:'🌕',name:'Vollmond'},
 {id:'burg',emoji:'🏰',name:'Eine Burg'},{id:'frosch',emoji:'🐸',name:'Ein Frosch'},{id:'wirtshaus',emoji:'🍺',name:'Das Wirtshaus'}
];
const WAECHTER_ERGEBNIS={licht:'🕯️ Licht brannte',dunkel:'🌑 Alles dunkel',leer:'🚪 Das Haus war leer'};

/* ---------- 3. Sprachansagen ----------
   Mehrere Varianten je Schlüssel, ansage() wählt zufällig. Live spricht nur das Handy
   der Spielleitung, offline das Erzähler-Handy. */
const ANSAGEN={
 verteilen:['Willkommen im Dorf. Haltet eure Karte gedrückt und merkt euch eure Rolle. Niemandem zeigen!','Jeder bekommt jetzt eine geheime Rolle. Gedrückt halten, ansehen, Klappe halten.','Die Karten sind verteilt. Schaut sie euch heimlich an – und macht ein Pokerface.'],
 nacht:['Die Nacht bricht herein, das Dorf schläft ein. Alle Augen zu – nur die Handys bleiben wach.','Die Sonne versinkt hinter dem Kirchturm. Das Dorf schläft ein. Jeder tippt jetzt still auf sein Handy.','Es wird dunkel im Dorf. Die Fensterläden klappern, die Kerzen gehen aus. Gute Nacht – und tippt leise.','Nacht {anzahl}. Der Mond steht über den Dächern, und irgendwo heult etwas. Alle schlafen ein.','Ein kalter Wind zieht durchs Dorf. Zeit zu schlafen – oder zu jagen. Jeder macht seine Nachtaufgabe.'],
 hexe:['Die Hexe erwacht. Sie sieht, wen die Wölfe erwischt haben, und greift zu ihren Tränken.','Im Hexenhaus blubbert der Kessel. Die Hexe überlegt, ob sie heute rettet oder vergiftet.','Die Wölfe sind satt. Jetzt ist die Hexe dran – alle anderen träumen weiter.'],
 morgen:['Die Kirchenglocke läutet. Das Dorf erwacht.','Ein Hahn kräht. Die Sonne geht auf, und das Dorf reibt sich die Augen.','Der Morgen graut über den Feldern. Alle wachen auf – fast alle.'],
 morgenTot:['Heute Nacht hat es {name} erwischt.','Leider wacht {name} nicht mehr auf.','Vor dem Haus von {name} findet man nur noch Pfotenabdrücke.','Für {name} war das die letzte Nacht.'],
 morgenTote:['Eine schwarze Nacht: {namen} sind nicht mehr unter uns.','Gleich {anzahl} Plätze bleiben heute leer: {namen}.','Das Dorf trauert um {namen}.'],
 morgenKeiner:['Wunder über Wunder: Heute Nacht ist niemand gestorben.','Alle sind noch da! Die Wölfe gehen heute leer aus.','Eine ruhige Nacht. Niemand fehlt beim Frühstück.'],
 diskussion:['Jetzt wird diskutiert. Wer war es? Ihr habt {anzahl} Minuten.','Zeit für Anschuldigungen! Redet miteinander – {anzahl} Minuten.','Die Dorfversammlung ist eröffnet. Wer benimmt sich verdächtig?'],
 abstimmung:['Die Zeit ist um. Stimmt jetzt ab: Wer soll gehen?','Abstimmung! Jeder tippt an, wen das Dorf verbannen soll.','Genug geredet. Jetzt wird abgestimmt – offen und ehrlich.'],
 stichwahl:['Gleichstand! Stichwahl zwischen {namen}.','Das Dorf ist sich uneinig. Noch einmal abstimmen: {namen}.','Patt! Jetzt nur noch {namen} zur Wahl.'],
 urteil:['Das Dorf hat entschieden: {name} muss gehen.','Das Urteil ist gefallen. {name} wird aus dem Dorf gejagt.','{name}, das Dorf hat gesprochen. Leb wohl.'],
 urteilRolle:['{name} war {rolle}.','Die Karte wird umgedreht: {name} war {rolle}.','Und siehe da: {rolle}.'],
 urteilNiemand:['Das Dorf kann sich nicht einigen. Heute muss niemand gehen.','Keine Mehrheit – heute bleibt der Galgen leer.','Niemand wird verbannt. Hoffentlich rächt sich das nicht.'],
 trottel:['Moment! {name} ist der Dorftrottel. Alle lachen – und lassen ihn laufen. Abstimmen darf er aber nie wieder.','{name} grinst nur blöd. Der Dorftrottel! Er darf bleiben, hat aber nichts mehr zu melden.','Halt, das ist ja nur der Dorftrottel! {name} überlebt, verliert aber sein Stimmrecht.'],
 jaeger:['{name} war der Jäger und legt ein letztes Mal an.','Ein Gewehr wird gespannt: {name}, der Jäger, nimmt jemanden mit.','Der Jäger {name} hat noch einen Schuss.'],
 jaegerSchuss:['Ein Schuss hallt durchs Dorf. {name} fällt.','Peng! {name} hat es erwischt.','Der Jäger zielt genau: {name} ist tot.'],
 jaegerDaneben:['Der Jäger zögert zu lange – der Schuss geht in den Himmel.','Kein Schuss. Der Jäger nimmt sein Geheimnis mit.','Der Jäger lässt das Gewehr sinken.'],
 siegDorf:['Der letzte Wolf ist besiegt! Das Dorf hat gewonnen.','Endlich Ruhe im Dorf: Alle Werwölfe sind tot. Sieg für die Dorfbewohner!','Die Glocken läuten zum Fest – das Dorf hat gewonnen!'],
 siegWoelfe:['Die Wölfe sind in der Überzahl. Das Dorf gehört jetzt ihnen.','Ein letztes Heulen über den Dächern: Die Werwölfe haben gewonnen.','Zu spät! Das Rudel hat das Dorf übernommen.'],
 siegLiebe:['Nur noch die zwei Verliebten sind übrig. Die Liebe hat gesiegt!','Wolf und Mensch, Hand in Hand: Das Liebespaar gewinnt.','Alle anderen sind fort – das Liebespaar lebt glücklich bis ans Ende.'],
 siegRemis:['Niemand ist mehr übrig. Das Dorf ist leer.','Stille. Kein Mensch, kein Wolf. Unentschieden.','Am Ende hat keiner überlebt.'],
 /* Erzähler-Modus: Schritte der Nacht (der Moderator tippt, das Handy spricht) */
 e_einschlafen:['Die Nacht bricht herein. Alle schließen die Augen.','Das Dorf schläft ein. Augen zu, alle miteinander.','Es wird Nacht. Alle Köpfe runter, Augen zu.'],
 e_amor:['Amor erwacht und schießt zwei Pfeile. Zeig mir die zwei Verliebten.','Amor, wach auf! Wen verkuppelst du heute?','Amor öffnet die Augen und sucht sich zwei Herzen aus.'],
 e_verliebte:['Amor schläft wieder ein. Ich tippe die Verliebten an – sie öffnen kurz die Augen und sehen sich an.','Die Verliebten erwachen, schauen sich tief in die Augen – und schlafen wieder ein.','Zwei Herzen schlagen jetzt im Gleichtakt. Verliebte, schaut euch an, dann wieder schlafen.'],
 e_beschuetzer:['Der Beschützer erwacht. Vor wessen Haus hältst du Wache?','Beschützer, wach auf. Wen beschützt du heute Nacht?','Der Beschützer greift zum Schild. Wen bewachst du?'],
 e_schlafwandler:['Der Schlafwandler steht auf. In welches Haus wandelst du?','Schlafwandler, wohin führen dich deine Füße heute?','Der Schlafwandler schlurft los. Zeig mir das Haus.'],
 e_seherin:['Die Seherin erwacht. Zeig auf jemanden, dessen Rolle du sehen willst.','Seherin, öffne die Augen. Wen soll deine Kugel durchleuchten?','Die Seherin blickt in ihre Kugel. Auf wen zeigst du?'],
 e_nachtwaechter:['Der Nachtwächter macht seine Runde. Welches Haus beobachtest du?','Nachtwächter, wach auf. Wo schaust du heute ins Fenster?','Die Laterne des Nachtwächters flackert. Welches Haus?'],
 e_woelfe:['Die Werwölfe erwachen und suchen sich ein Opfer.','Werwölfe, öffnet die Augen. Wer wird heute gefressen?','Ein Heulen in der Nacht. Die Wölfe erwachen und einigen sich still.'],
 e_hexe:['Die Wölfe schlafen wieder. Die Hexe erwacht. Ich zeige dir das Opfer.','Hexe, wach auf. Willst du heilen? Willst du vergiften?','Die Hexe rührt in ihrem Kessel. Ich zeige dir, wen es getroffen hat.'],
 e_schlaf:['{rolle} – zurück ins Bett.','{rolle}, Augen wieder zu.','Danke, {rolle}. Weiterschlafen.']
};

/* ---------- 4. Zeitleiste (Ende der Partie) ----------
   Ereignisse aus logik.js nachtAufloesen() u. a. → Symbol + Text. n = Name zu uid. */
const VERLAUF={
 amor:(e,n)=>['💘',`Amor verliebte ${n(e.a)} und ${n(e.b)}.`],
 seher:(e,n,r)=>['🔮',`Die Seherin sah ${n(e.ziel)}: ${r(e.rolle)}.`],
 schutz:(e,n)=>['🛡️',`Der Beschützer bewachte ${n(e.ziel)}.`],
 schlafwandel:(e,n)=>['🛌',`Der Schlafwandler schlief bei ${n(e.ziel)}.`],
 waechter:(e,n)=>['🏮',`Der Nachtwächter beobachtete ${n(e.ziel)}: ${WAECHTER_ERGEBNIS[e.ergebnis]||e.ergebnis}.`],
 wolf:(e,n)=>['🐺',`Die Wölfe griffen ${n(e.ziel)} an.`],
 keinOpfer:()=>['🐾','Die Wölfe gingen leer aus.'],
 unterwegs:(e,n)=>['🌙',`${n(e.ziel)} war gar nicht daheim – Glück gehabt.`],
 geschuetzt:(e,n)=>['✨',`Der Beschützer rettete ${n(e.ziel)}.`],
 geheilt:(e,n)=>['🧪',`Die Hexe heilte ${n(e.ziel)}.`],
 gift:(e,n)=>['☠️',`Die Hexe vergiftete ${n(e.ziel)}.`],
 liebe:(e,n)=>['💔',`${n(e.ziel)} starb vor Kummer.`],
 tot:(e,n)=>['⚰️',`${n(e.ziel)} starb.`],
 jaeger:(e,n)=>['🏹',`Der Jäger ${n(e.von)} nahm ${n(e.ziel)} mit.`],
 jaegerDaneben:(e,n)=>['🏹',`Der Jäger ${n(e.von)} schoss daneben.`],
 urteil:(e,n)=>['⚖️',`Das Dorf richtete ${n(e.ziel)} hin.`],
 trottel:(e,n)=>['🤪',`${n(e.ziel)} wurde verurteilt – aber nur der Dorftrottel.`],
 niemand:()=>['🤷','Das Dorf verbannte niemanden.'],
 weg:(e,n)=>['🚪',`${n(e.ziel)} hat das Dorf verlassen.`]
};
const GRUND={wolf:'von Wölfen gefressen',gift:'vergiftet',liebe:'vor Kummer gestorben',jaeger:'vom Jäger erschossen',dorf:'vom Dorf hingerichtet',schlafwandel:'im falschen Haus geschlafen',weg:'hat das Dorf verlassen'};

/* ---------- 5. Hilfen ---------- */
function text(v,w){w=w||{};return String(v).replace(/\{(\w+)\}/g,(m,k)=>w[k]!=null?String(w[k]):m)}
function ansage(k,w,rng){const l=ANSAGEN[k];if(!l||!l.length)return'';return text(l[Math.floor((rng||Math.random)()*l.length)],w)}
/* Namen zu einer Aufzählung: „Anna, Ben und Cem“. */
function liste(namen){namen=(namen||[]).filter(Boolean);return namen.length<2?(namen[0]||''):namen.slice(0,-1).join(', ')+' und '+namen[namen.length-1]}
/* Rolle mit Artikel für die Ansage: „der Jäger“, „die Hexe“, „ein Werwolf“. */
const ARTIKEL={werwolf:'ein Werwolf',dorf:'ein Dorfbewohner',seherin:'die Seherin',hexe:'die Hexe',jaeger:'der Jäger',amor:'Amor',beschuetzer:'der Beschützer',dorftrottel:'der Dorftrottel',schlafwandler:'der Schlafwandler',nachtwaechter:'der Nachtwächter'};
const mitArtikel=r=>ARTIKEL[r]||(ROLLEN[r]||{}).name||r;

const NACHT_INHALTE={ROLLEN,TEAMS,AUFGABEN,VERDACHT_FRAGEN,TRAEUME,WAECHTER_ERGEBNIS,ANSAGEN,VERLAUF,GRUND,ARTIKEL,text,ansage,liste,mitArtikel};
if(typeof module!=='undefined'&&module.exports)module.exports=NACHT_INHALTE;else root.NACHT_INHALTE=NACHT_INHALTE;
})(this);
