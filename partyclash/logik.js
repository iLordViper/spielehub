/* ==========================================================================
   PARTYCLASH · SPIELREGELN (logik.js)
   --------------------------------------------------------------------------
   Der komplette Regelkern des Brett-Trinkspiels – rein funktional, ohne
   Bildschirm, ohne Datenbank, ohne Math.random. index.html (Leiter-Takt,
   Bots, Demo) ruft nur diese Funktionen auf.
   Prüfen:  node partyclash/logik.test.js
   Vertrag: docs/partyclash-schnittstellen.md (Spielstand S, Eingaben, Ereignisse)
   Braucht: bretter.js (PCBretter) – im Browser VOR logik.js laden.

   Bereitgestellt (global PCLogik bzw. module.exports):
     KONST                         alle Zahlen und Listen (Preise, Härtegrade, Gegenstände …)
     WIRKUNGEN                     Bausteine für Brett-Ereignisse (siehe bretter.js)
     neuesSpiel(opt)               → S        opt = {brett, spieler:[{uid,name,avatar}], runden,
                                               haerte, ohneAlkohol, seed, minispiele:[{id,arten,besser}],
                                               bonuspokale}
     eingabe(S, uid, e)            → {S, ereignisse} | {fehler}   (S selbst bleibt unverändert)
     wartetAuf(S)                  → [uid]    wessen Eingabe gerade gebraucht wird
     botEingabe(S, uid)            → e | null sinnvolle Eingabe für einen Bot (verändert S nicht)
     zeitAbgelaufen(S, uid)        → e | null Standard-Eingabe, wenn das Zeitlimit abläuft
     minispielWerten(S)            → {S, ereignisse} | {fehler}  (Zeit um: fehlende Werte = schlechtester)
     rangliste(S)                  → [{uid, platz, pokale, taler}]
     ehrungen(S)                   → [{id, uids, wert}]  (Durstigster, Wirt, Rachsüchtigster …)
     zufall(S)                     → 0…1 (erhöht S.zaehler – nur auf eigener Kopie benutzen!)
     verteilBedarf(S, uid)         → wie viele Schlucke uid gerade verteilen kann (Guthaben, locker gedeckelt)
     botGuthaben(S, uid)           → Verteil-Eingabe für einen Bot mit Guthaben mitten im Spiel | null
     entfernung(brett, von, nach)  → kleinste Schrittzahl (für Bots, Goldwürfel-Hilfe)

   ABLAUF (S.phase)
     reihenfolge  alle würfeln gleichzeitig (W10), höchster beginnt (Gleichstand: Zufall)
     zug          reihum: würfeln (vorher evtl. 1 Gegenstand) → Feld für Feld laufen
                  (Kreuzung = offen.art 'weg'; Pokal/Laden im Vorbeigehen = 'pokal'/'laden';
                  Bank im Vorbeigehen zahlt 2 Taler) → Feld auslösen → nächster Spieler.
                  Verdiente Schlucke landen im SCHLUCK-GUTHABEN (p.zuVerteilen) und blockieren
                  den Zug NICHT: der Spieler verteilt sie, wann er will (Eingabe 'verteilen' in
                  den Phasen zug/minispiel, auch nur einen Teil), der Rest am Rundenende.
     minispiel    wenn alle gezogen haben (Art nach Feldfarben) – ODER mitten im Zug als
                  Duell vom Duellfeld (danach geht der Zug weiter/zu Ende)
     verteilen    alle mit Guthaben (Minispiel-Belohnung + Reste aus den Zügen) verteilen gleichzeitig
     → nächste Runde (Rundenereignis, Endspurt) oder ende (Bonuspokale, Sieger)

   REGELENTSCHEIDUNGEN (hier festgelegt, im Bericht/Doku erklärt)
     - Würfel W10 (Goldwürfel 1–10, Doppel 2–20, Dreifach 3–30).
     - Laden, Bank, Pokal zählen als normaler Schritt; das Anhalten zum Kaufen kostet nichts.
       Laden/Pokal werden beim Betreten angeboten (auch beim Landen), Bank zahlt nur im
       Vorbeigehen, wer genau landet, kassiert die ganze Bank.
     - Pokal 20 Taler, max. 1 Kauf pro Vorbeigehen; danach wandert er auf einen anderen
       zufälligen Kandidaten.
     - Duell SOFORT: Gegner wählen → Duell-Minispiel (nur die zwei spielen) → Verlierer zahlt
       dem Sieger 5 Taler und trinkt 2 (vom Sieger, Schild/Spiegel wirken) → Zug endet.
     - Minispiel „alle“: Platz 1/2/3 bekommen 10/5/3 Taler und 4/2/1 Schlucke zum Verteilen,
       der Letzte (wenn nicht alle gleich) trinkt 1 und bekommt keine Belohnung.
       Gleicher Wert = gleicher Platz. Kein Ergebnis = schlechter als jeder Wert.
       „team“: Schnitt je Team; Sieger je 10 Taler + 2 Schlucke, Verlierer trinken je 1.
       „einer“: Einzelner gegen den Schnitt der Gruppe; Einzelner gewinnt → 10 Taler + 4,
       Gruppe trinkt je 1; Gruppe gewinnt → je 5 Taler + 1, Einzelner trinkt 1.
     - Schluckschild/Spiegel wirken nur gegen Befehle von MITSPIELERN (nicht gegen rote
       Felder & Co.). Spiegel geht vor Schild; gespiegelte Befehle werden nicht erneut
       gespiegelt (Schild des Absenders blockt aber).
     - Härte: locker = halbe Schlucke (aufgerundet), höchstens 2 pro Befehl (auch beim Verteilen je Person), Shotfeld = nichts;
       normal = Shotrad mit 2 Schlucken; eskalation = alle Schlucke ×2, Shotrad mit echtem
       Shot (zählt als 3), Ex (zählt als 5), Ex-Runde und Happy Hour öfter.
     - ohneAlkohol: gleiche Zahlen; Befehle bekommen strafe:true und karte (Aufgaben-Karte).
     - Endspurt = letzte 3 Runden: blau/rot doppelt, Letzte(r) bekommt einmal 10 Taler.
       Bonuspokale am Ende (abschaltbar): meiste Minispielsiege, meiste Felder, meiste
       verteilte Schlucke – bei Gleichstand bekommen alle Gleichen einen.

   ZUFALL: nur zufall(S) – mulberry32 mit (seed, zaehler). Gleicher Stand + gleiche Eingabe
   ergibt immer dasselbe. Bots benutzen einen eigenen, davon abgeleiteten Zufall, der S nicht
   verändert.

   ======================================================================
   SO FÜGST DU EINEN FELDTYP HINZU
     1. Typ in PCBretter.FELDTYPEN (bretter.js) und KONST.FELDTYPEN eintragen.
     2. Wirkung in landen() (unten, switch über f.typ) einbauen.
     3. Text in inhalte.js FELDTYPEN, Farbe in thema.felder des Bretts, Symbol in grafik.js.
     4. Tests: node partyclash/logik.test.js (dort einen kleinen Test mit Test-Brett ergänzen).
   SO FÜGST DU EINEN GEGENSTAND HINZU
     1. Eintrag in KONST.GEGENSTAENDE {name, emoji, preis, ziel:null|'zahl'|'feld'|'spieler', text}.
     2. Wirkung in gegenstandBenutzen() einbauen (ziel prüfen in zielFehler()).
     3. Bot-Verhalten in botWuerfeln(), ggf. Laden-Sortiment in bretter.js ergänzen.
   SO FÜGST DU EIN RUNDENEREIGNIS HINZU
     1. id in KONST.RUNDEN_EREIGNISSE, Wirkung in rundeStarten() oder dort, wo
        S.rundenEreignis abgefragt wird. 2. Text in inhalte.js. 3. Test.
   SO FÜGST DU EIN BRETT-EREIGNIS HINZU
     Nur Daten: bretter.js (ereignisse + wirkungen) und inhalte.js (Text). Ein neuer
     Wirkungs-Baustein kommt in WIRKUNGEN und wirkungAnwenden().
   SO FÜGST DU EIN GLÜCKS-/PECHRAD-FELD HINZU
     id in KONST.GLUECKSRAD/PECHRAD, Wirkung in radAnwenden(), Text in inhalte.js.
   ========================================================================== */
(function(root){
'use strict';

/* Bretter holen: im Browser global PCBretter, in Node per require. */
function PCB(){
 if(root&&root.PCBretter)return root.PCBretter;
 if(typeof require==='function')return require('./bretter.js');
 throw new Error('PCBretter fehlt – bretter.js vor logik.js laden');
}

/* ---------- Zahlen & Listen ---------- */
const KONST={
 POKAL_PREIS:20,BEUTEL_MAX:3,START_TALER:10,RUNDEN:[10,15,20,30],RUNDEN_STANDARD:15,
 MIN_SPIELER:2,MAX_SPIELER:10,WUERFEL:10,
 MINI_TALER:[10,5,3],MINI_SCHLUCKE:[4,2,1],LETZTER_TRINKT:1,
 TEAM:{taler:10,schlucke:2},EINER:{taler:10,schlucke:4},GRUPPE:{taler:5,schlucke:1},
 DUELL:{taler:5,schlucke:2},
 BLAU:3,ROT:3,ROT_TRINKT:1,SCHLUCKFELD:3,SHOT_NORMAL:2,SHOT_WERT:3,EX_WERT:5,
 BANK_EINZAHLUNG:2,FALLE:{schlucke:3,taler:5},MAGNET:[5,10],SCHUTZ_MAX:3,
 GLUECK_TALER:[5,10],GLUECK_VERTEILEN:5,PECH_TALER_JE:2,PECH_VERLUST:5,PECH_TRINKEN:2,
 ENDSPURT_RUNDEN:3,ENDSPURT_FAKTOR:2,LETZTER_BONUS:10,TALERREGEN:5,
 WASSERPAUSE:20,BEFEHLE_MAX:30,LOG_MAX:40,
 /* Härtegrade: faktor = Schluck-Multiplikator, max = höchstens so viele pro Befehl (0 = egal),
    shotfeld = 'aus' | 'schlucke' | 'shot', ex = Ex-Wirkungen echt, abstand = Runden zwischen Rundenereignissen */
 HAERTE:{
  locker:{name:'Locker',faktor:0.5,max:2,shotfeld:'aus',ex:false,abstand:[3,4]},
  normal:{name:'Normal',faktor:1,max:0,shotfeld:'schlucke',ex:false,abstand:[3,4]},
  eskalation:{name:'Eskalation',faktor:2,max:0,shotfeld:'shot',ex:true,abstand:[2,3]}
 },
 /* ziel: null = keins, 'zahl' = 1–10 (Goldwürfel), 'feld' = Feld-id (Falle), 'spieler' = uid (Magnet) */
 GEGENSTAENDE:{
  doppelwuerfel:{name:'Doppelwürfel',emoji:'🎲',preis:5,ziel:null,wuerfel:2,text:'Würfle mit 2 Würfeln (2–20).'},
  dreifachwuerfel:{name:'Dreifachwürfel',emoji:'🎲',preis:10,ziel:null,wuerfel:3,text:'Würfle mit 3 Würfeln (3–30).'},
  goldwuerfel:{name:'Goldwürfel',emoji:'✨',preis:12,ziel:'zahl',wuerfel:0,text:'Du bestimmst die Zahl (1–10).'},
  schild:{name:'Schluckschild',emoji:'🛡️',preis:6,ziel:null,text:'Blockt den nächsten Schluck-Befehl eines Mitspielers gegen dich.'},
  spiegel:{name:'Spiegel',emoji:'🪞',preis:8,ziel:null,text:'Der nächste Schluck-Befehl gegen dich geht an den Absender zurück.'},
  falle:{name:'Bierdeckel-Falle',emoji:'🪤',preis:6,ziel:'feld',text:'Auf ein Feld legen: Wer dort landet, trinkt 3 und zahlt dir 5 Taler.'},
  magnet:{name:'Talermagnet',emoji:'🧲',preis:10,ziel:'spieler',text:'Klaue einem Spieler deiner Wahl 5–10 Taler.'},
  schluessel:{name:'Pokalschlüssel',emoji:'🗝️',preis:15,ziel:null,text:'Teleportiert dich direkt vor das Pokalfeld.'},
  lokalrunde:{name:'Lokalrunde',emoji:'🍻',preis:7,ziel:null,text:'Alle anderen trinken 1.'}
 },
 RUNDEN_EREIGNISSE:['happyhour','platztausch','grosszuegig','eiszeit','talerregen','exrunde'],
 GLUECKSRAD:['taler5','taler10','gegenstand','verteilen5','teleportPokal','schild'],
 PECHRAD:['talerAnAlle','platztausch','alleAnDich','talerVerlust','trinken2','taschendieb'],
 SHOTRAD:['du','nachbar','alle'],
 FELDTYPEN:['start','blau','rot','schluck','shot','ereignis','glueck','pech','duell','laden','bank','teleport'],
 /* Gründe (befehl.grund) – Texte in PCInhalte.GRUENDE */
 GRUENDE:['rot','maut','falle','ereignis','glueck','pech','shot','shotrad','ex','letzter','duell','lokalrunde','zug','minispiel'],
 /* Nur Ersatz, falls neuesSpiel keine Liste bekommt (Tests). index.html übergibt
    PCMinispiele.liste().map(m=>({id:m.id, arten:m.arten, besser:m.besser})). */
 MINISPIELE_STANDARD:[
  {id:'zapfmeister',arten:['alle','team','duell'],besser:'niedrig'},
  {id:'ampelstart',arten:['alle','duell','einer'],besser:'niedrig'},
  {id:'bierdeckelturm',arten:['alle','team'],besser:'hoch'},
  {id:'farbchaos',arten:['alle','team','einer'],besser:'hoch'},
  {id:'mutprobe',arten:['alle','duell'],besser:'hoch'},
  {id:'tauziehen',arten:['alle','team','einer'],besser:'hoch'}
 ]
};
/* Bausteine für Brett-Ereignisse (bretter.js → wirkungen). */
const WIRKUNGEN=['taler','trinken','verteilen','sperre','teleport','pokalWandert','gegenstand','vomFuehrenden','schild','spiegel','ex','rad'];

/* ---------- Zufall (mulberry32 über seed + zaehler) ---------- */
function hash01(x){let t=x|0;t=Math.imul(t^(t>>>15),1|t);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}
function zufall(S){const x=((S.seed|0)+Math.imul(((S.zaehler|0)+1),0x6D2B79F5))|0;S.zaehler=(S.zaehler||0)+1;return hash01(x)}
const zz=(S,n)=>Math.floor(zufall(S)*n);                 // ganze Zahl 0…n-1
const waehle=(S,a)=>a.length?a[zz(S,a.length)]:null;      // zufälliges Element
function strHash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h|0}
/* Bot-Zufall: abgeleitet aus Stand + uid, verändert S NICHT. */
const botZ=(S,uid,k)=>hash01(((S.seed|0)^strHash(uid))+Math.imul((S.zaehler|0)*13+(k|0)+7,0x6D2B79F5));

/* ---------- Kleine Helfer ---------- */
const kopie=o=>JSON.parse(JSON.stringify(o));
const brettVon=S=>{const b=PCB().hole(S.brett);if(!b)throw new Error('Unbekanntes Brett '+S.brett);return b};
const feldVon=(S,id)=>PCB().feld(brettVon(S),id);
const ids=S=>S.reihenfolge.slice();
const andere=(S,uid)=>S.reihenfolge.filter(u=>u!==uid);
const name=(S,uid)=>(S.spieler[uid]&&S.spieler[uid].name)||uid;
const haerte=S=>KONST.HAERTE[S.haerte]||KONST.HAERTE.normal;
const endspurtAb=S=>Math.max(1,S.runden-KONST.ENDSPURT_RUNDEN+1);
const istEndspurt=S=>S.runde>=endspurtAb(S);
const wort=(S,n)=>S.ohneAlkohol?(n===1?'1 Strafpunkt':n+' Strafpunkte'):(n===1?'1 Schluck':n+' Schlucke');
/* Schluckmenge nach Härte und Happy Hour (Shots/Ex werden NICHT verdoppelt). */
const menge=(S,basis)=>Math.max(0,Math.round(basis*haerte(S).faktor*(S.rundenEreignis==='happyhour'?2:1)));

/* Ereignisprotokoll (letzte 40). */
function log(S,text,art){S.n=(S.n||0)+1;S.log.push({n:S.n,text:String(text),art:art||'info'});if(S.log.length>KONST.LOG_MAX)S.log=S.log.slice(-KONST.LOG_MAX)}
function phaseSetzen(S,ev,ph){S.phase=ph;ev.push({art:'phase',phase:ph})}

/* Taler ändern (nie unter 0). Gibt die echte Änderung zurück. */
function taler(S,ev,uid,delta,grund){
 const p=S.spieler[uid];if(!p)return 0;
 delta=Math.round(delta);if(delta<0)delta=-Math.min(p.taler,-delta);
 if(!delta)return 0;
 p.taler+=delta;ev.push({art:'taler',uid,delta,grund:grund||null});
 return delta;
}
/* Taler von → an (so viel wie da ist). */
function zahlen(S,ev,von,an,betrag,grund){const weg=-taler(S,ev,von,-betrag,grund);if(weg>0)taler(S,ev,an,weg,grund);return weg}

/* ---------- Schluck-Befehle ----------
   von = uid (Mitspieler) oder null (Spiel/Feld). Schild/Spiegel nur gegen Mitspieler.
   opt.roh = Menge unverändert lassen (Shots/Ex), opt.gespiegelt = schon einmal gespiegelt. */
function trinken(S,ev,von,an,anzahl,grund,opt){
 opt=opt||{};const ziel=S.spieler[an];if(!ziel)return 0;
 if(von===an||!S.spieler[von])von=null;
 anzahl=Math.max(0,Math.round(anzahl));
 const max=haerte(S).max;if(max&&!opt.roh)anzahl=Math.min(anzahl,max);
 if(!anzahl)return 0;
 if(von){
  if(ziel.spiegel>0&&!opt.gespiegelt){
   ziel.spiegel--;ev.push({art:'spiegel',uid:an,von,anzahl});
   log(S,`🪞 ${name(S,an)} spiegelt ${wort(S,anzahl)} zurück an ${name(S,von)}!`,'schutz');
   return trinken(S,ev,an,von,anzahl,grund,{roh:opt.roh,gespiegelt:true});
  }
  if(ziel.schild>0){
   ziel.schild--;ev.push({art:'schild',uid:an,von,anzahl});
   log(S,`🛡️ ${name(S,an)} blockt ${wort(S,anzahl)} von ${name(S,von)}.`,'schutz');
   return 0;
  }
 }
 S.n=(S.n||0)+1;
 const b={n:S.n,von,an,anzahl,grund};
 if(S.ohneAlkohol){b.strafe=true;b.karte=zz(S,1000)}
 if(ziel.aussetzer)b.wasser=true;
 if(opt.gespiegelt)b.gespiegelt=true;
 S.befehle.push(b);if(S.befehle.length>KONST.BEFEHLE_MAX)S.befehle=S.befehle.slice(-KONST.BEFEHLE_MAX);
 const vorher=ziel.getrunken;ziel.getrunken+=anzahl;
 if(von){const q=S.spieler[von];q.verteilt+=anzahl;q.statistik.an[an]=(q.statistik.an[an]||0)+anzahl}
 else ziel.statistik.selbst+=anzahl;
 ev.push({art:'trink',n:b.n,von,an,anzahl,grund,strafe:!!S.ohneAlkohol,karte:b.karte===undefined?null:b.karte,wasser:!!b.wasser});
 const W=KONST.WASSERPAUSE;
 if(!S.ohneAlkohol&&Math.floor(vorher/W)<Math.floor(ziel.getrunken/W)){ev.push({art:'wasserpause',uid:an});log(S,`💧 ${name(S,an)}: Zeit für ein Glas Wasser!`,'hinweis')}
 return anzahl;
}
/* Wie viele Schlucke uid jetzt verteilen muss (locker: höchstens 2 je Mitspieler, Rest verfällt). */
function verteilBedarf(S,uid){
 const p=S.spieler[uid];if(!p)return 0;const max=haerte(S).max;
 return max?Math.min(p.zuVerteilen,max*andere(S,uid).length):p.zuVerteilen;
}

/* ---------- Spiel anlegen ---------- */
function neuesSpiel(o){
 o=o||{};const B=PCB().hole(o.brett||'partyinsel');
 if(!B)throw new Error('Unbekanntes Brett: '+o.brett);
 const liste=(o.spieler||[]).filter(p=>p&&p.uid);
 if(liste.length<KONST.MIN_SPIELER||liste.length>KONST.MAX_SPIELER)throw new Error('Partyclash braucht 2–10 Spieler');
 if(new Set(liste.map(p=>p.uid)).size!==liste.length)throw new Error('uid doppelt');
 const runden=Number.isInteger(o.runden)&&o.runden>=1&&o.runden<=99?o.runden:KONST.RUNDEN_STANDARD;
 const mini=(Array.isArray(o.minispiele)&&o.minispiele.length?o.minispiele:KONST.MINISPIELE_STANDARD)
  .filter(m=>m&&m.id).map(m=>({id:String(m.id),arten:(Array.isArray(m.arten)&&m.arten.length?m.arten:['alle']).map(String),besser:m.besser==='niedrig'?'niedrig':'hoch'}));
 const S={
  v:1,brett:B.id,seed:Math.floor(Math.abs(Number(o.seed)||0))%4294967296,zaehler:0,
  runde:0,runden,haerte:KONST.HAERTE[o.haerte]?o.haerte:'normal',ohneAlkohol:!!o.ohneAlkohol,
  bonuspokale:o.bonuspokale!==false,
  phase:'reihenfolge',reihenfolge:liste.map(p=>p.uid),dran:0,startWurf:{},
  spieler:{},pokalFeld:null,fallen:{},sperren:{},bank:0,
  rundenEreignis:null,naechstesEreignis:0,
  offen:null,zug:null,minispiel:null,letztesMinispiel:null,minispielListe:mini,minispielVerlauf:[],
  befehle:[],log:[],n:0,bonus:[],sieger:null
 };
 for(const p of liste)S.spieler[p.uid]={
  name:String(p.name||p.uid),avatar:p.avatar===undefined?null:p.avatar,feld:B.start,
  taler:KONST.START_TALER,pokale:0,beutel:[],schild:0,spiegel:0,zuVerteilen:0,getrunken:0,verteilt:0,
  farbe:'neutral',aussetzer:false,
  statistik:{felder:0,minispielSiege:0,duelleGewonnen:0,pokaleGekauft:0,selbst:0,an:{}}
 };
 S.pokalFeld=waehle(S,B.pokalKandidaten);
 const ab=haerte(S).abstand;S.naechstesEreignis=ab[0]+zz(S,ab[1]-ab[0]+1);
 log(S,'Partyclash startet! Alle würfeln um die Reihenfolge.','start');
 return S;
}

/* ---------- Runden ---------- */
function rundeStarten(S,ev){
 S.rundenEreignis=null;
 for(const f of Object.keys(S.sperren))if(S.sperren[f]<=S.runde)delete S.sperren[f];
 const h=haerte(S);
 if(S.runde>=S.naechstesEreignis&&S.runde>1){
  const pool=['happyhour','platztausch','grosszuegig','eiszeit','talerregen'];
  if(h.ex)pool.push('exrunde','happyhour');
  S.rundenEreignis=waehle(S,pool);
  S.naechstesEreignis=S.runde+h.abstand[0]+zz(S,h.abstand[1]-h.abstand[0]+1);
 }
 const endspurt=istEndspurt(S);
 ev.push({art:'runde',runde:S.runde,ereignis:S.rundenEreignis,endspurt});
 log(S,`Runde ${S.runde} von ${S.runden}`+(S.rundenEreignis?` – ${S.rundenEreignis}`:''),'runde');
 if(endspurt&&S.runde===endspurtAb(S)&&S.runden>KONST.ENDSPURT_RUNDEN){
  ev.push({art:'endspurt'});log(S,'🔥 Endspurt! Blaue und rote Felder zählen doppelt.','runde');
  const r=rangliste(S);const letzter=r[r.length-1].platz;
  if(r[0].platz!==letzter)for(const e of r.filter(x=>x.platz===letzter)){taler(S,ev,e.uid,KONST.LETZTER_BONUS,'endspurt');log(S,`${name(S,e.uid)} bekommt ${KONST.LETZTER_BONUS} Taler Rückenwind.`,'taler')}
 }
 if(S.rundenEreignis==='platztausch'){
  const a=waehle(S,ids(S));const b=waehle(S,andere(S,a));
  const fa=S.spieler[a].feld;S.spieler[a].feld=S.spieler[b].feld;S.spieler[b].feld=fa;
  ev.push({art:'tausch',a,b});log(S,`🔄 ${name(S,a)} und ${name(S,b)} tauschen die Plätze.`,'ereignis');
 }
 if(S.rundenEreignis==='talerregen')for(const u of ids(S))taler(S,ev,u,KONST.TALERREGEN,'talerregen');
 phaseSetzen(S,ev,'zug');S.dran=0;zugStarten(S,ev);
}
function rundeBeenden(S,ev){
 if(S.runde>=S.runden)return spielEnde(S,ev);
 S.runde++;rundeStarten(S,ev);
}

/* ---------- Zug ---------- */
/* Gegenstände, die uid vor dem Würfeln benutzen darf (Eiszeit: keine). */
function nutzbar(S,uid){
 if(S.rundenEreignis==='eiszeit')return[];
 const p=S.spieler[uid];const r=[];
 for(const g of p.beutel)if(!r.includes(g)&&KONST.GEGENSTAENDE[g]){
  if(g==='falle'&&!freieFallenFelder(S).length)continue;
  if(g==='magnet'&&!andere(S,uid).length)continue;
  r.push(g);
 }
 return r;
}
const freieFallenFelder=S=>brettVon(S).felder.filter(f=>f.typ!=='start'&&!S.fallen[f.id]).map(f=>f.id);
function zugStarten(S,ev){
 const uid=S.reihenfolge[S.dran];
 S.zug={uid,wurf:0,rest:0,pfad:[],stufe:'wuerfeln',pruefen:[]};
 S.offen={uid,art:'wuerfeln',optionen:nutzbar(S,uid),bis:null};
 ev.push({art:'dran',uid});
}
function zugBeenden(S,ev){
 const uid=S.zug.uid;ev.push({art:'zugEnde',uid});
 S.zug=null;S.offen=null;S.dran++;
 if(S.dran>=S.reihenfolge.length)minispielStarten(S,ev);
 else zugStarten(S,ev);
}
/* Mögliche nächste Felder (gesperrte und unbezahlbare Maut-Felder fallen weg, solange es eine Alternative gibt). */
function wegOptionen(S,uid){
 const f=feldVon(S,S.spieler[uid].feld);let o=(f.nach||[]).slice();
 const offen=o.filter(n=>!(S.sperren[n]>S.runde));if(offen.length)o=offen;
 const p=S.spieler[uid];
 const bezahlbar=o.filter(n=>{const m=feldVon(S,n).maut;return !(m&&m.taler&&p.taler<m.taler)});if(bezahlbar.length)o=bezahlbar;
 return o;
}
/* Ein Schritt auf das Feld nach. Maut beim Betreten, danach Vorbeigeh-Prüfungen merken. */
function schritt(S,ev,nach){
 const z=S.zug,uid=z.uid,p=S.spieler[uid],f=feldVon(S,nach);
 p.feld=nach;z.rest--;z.pfad.push(nach);p.statistik.felder++;
 ev.push({art:'schritt',uid,feld:nach,rest:z.rest});
 if(f.maut){
  ev.push({art:'maut',uid,feld:nach});
  if(f.maut.schlucke){trinken(S,ev,null,uid,menge(S,f.maut.schlucke),'maut');log(S,`🌉 ${name(S,uid)} zahlt Maut: ${wort(S,menge(S,f.maut.schlucke))}.`,'trink')}
  if(f.maut.taler){const t=-taler(S,ev,uid,-f.maut.taler,'maut');S.bank+=t}
 }
 z.pruefen=[];
 if(S.pokalFeld===nach)z.pruefen.push('pokal');
 if(f.typ==='laden')z.pruefen.push('laden');
 if(f.typ==='bank'&&z.rest>0)z.pruefen.push('bank');
}
/* Laden-Angebot: Sortiment des Feldes (oder alle), bezahlbar, Beutel nicht voll. */
function ladenAngebot(S,uid){
 const p=S.spieler[uid],f=feldVon(S,p.feld);
 if(p.beutel.length>=KONST.BEUTEL_MAX)return[];
 const sort=Array.isArray(f.sortiment)&&f.sortiment.length?f.sortiment:Object.keys(KONST.GEGENSTAENDE);
 return sort.filter(g=>KONST.GEGENSTAENDE[g]&&KONST.GEGENSTAENDE[g].preis<=p.taler);
}
/* Prüfung beim Betreten eines Feldes (Pokal, Laden, Bank im Vorbeigehen). */
function vorbei(S,ev,art){
 const uid=S.zug.uid,p=S.spieler[uid];
 if(art==='pokal'){
  if(p.taler>=KONST.POKAL_PREIS)S.offen={uid,art:'pokal',optionen:[true,false],preis:KONST.POKAL_PREIS,bis:null};
  else{ev.push({art:'pokalZuTeuer',uid});log(S,`${name(S,uid)} läuft am Pokal vorbei – zu wenig Taler.`,'pokal')}
 }else if(art==='laden'){
  const a=ladenAngebot(S,uid);
  if(a.length)S.offen={uid,art:'laden',optionen:a,bis:null};
  else ev.push({art:'ladenZu',uid,grund:p.beutel.length>=KONST.BEUTEL_MAX?'voll':'pleite'});
 }else if(art==='bank'){
  const t=-taler(S,ev,uid,-KONST.BANK_EINZAHLUNG,'bank');
  if(t>0){S.bank+=t;ev.push({art:'bank',uid,delta:-t,bank:S.bank})}
 }
}
/* Der Zug läuft weiter, bis eine Entscheidung gebraucht wird (S.offen) oder er endet. */
function fortsetzen(S,ev){
 for(let schutz=0;schutz<1000;schutz++){
  if(S.phase!=='zug'||!S.zug||S.offen)return;
  const z=S.zug,p=S.spieler[z.uid];
  /* Schluck-Guthaben blockiert den Zug nicht mehr (seit 12.12.2026) – nur verfallene Reste (locker) löschen. */
  if(p.zuVerteilen>0&&verteilBedarf(S,z.uid)<=0)p.zuVerteilen=0;
  if(z.stufe==='laufen'){
   if(z.pruefen.length){vorbei(S,ev,z.pruefen.shift());continue}
   if(z.rest<=0){z.stufe='feld';continue}
   const o=wegOptionen(S,z.uid);
   if(o.length>1){S.offen={uid:z.uid,art:'weg',optionen:o,bis:null};return}
   schritt(S,ev,o[0]);continue;
  }
  if(z.stufe==='feld'){z.stufe='ende';landen(S,ev);continue}
  if(z.stufe==='ende'){zugBeenden(S,ev);return}
  return;
 }
 throw new Error('fortsetzen: Endlosschleife');
}

/* ---------- Felder ---------- */
function teleportieren(S,ev,uid,nach,grund){
 const von=S.spieler[uid].feld;S.spieler[uid].feld=nach;
 ev.push({art:'teleport',uid,von,nach,grund:grund||null});
}
/* Zufälliges Ziel (nicht Start, nicht Teleporter, nicht das eigene Feld), optional nur in einem Bereich. */
function zufallsFeld(S,uid,bereich){
 const hier=S.spieler[uid].feld;
 let k=brettVon(S).felder.filter(f=>f.typ!=='start'&&f.typ!=='teleport'&&f.id!==hier);
 if(bereich){const b=k.filter(f=>f.bereich===bereich);if(b.length)k=b}
 return waehle(S,k.map(f=>f.id));
}
/* Direkt vor das Pokalfeld (ein Vorgänger des Pokalfelds). */
function vorPokal(S,ev,uid){
 const v=PCB().vorgaenger(brettVon(S),S.pokalFeld);
 teleportieren(S,ev,uid,v.length?waehle(S,v):S.pokalFeld,'pokal');
}
function pokalWandern(S,ev){
 const k=brettVon(S).pokalKandidaten.filter(f=>f!==S.pokalFeld);
 if(!k.length)return;
 S.pokalFeld=waehle(S,k);ev.push({art:'pokalWandert',feld:S.pokalFeld});
 log(S,'🏆 Der Pokal wandert weiter …','pokal');
}
function gegenstandGeben(S,ev,uid,id){
 const p=S.spieler[uid];id=id||waehle(S,Object.keys(KONST.GEGENSTAENDE));
 if(p.beutel.length>=KONST.BEUTEL_MAX){taler(S,ev,uid,5,'beutelVoll');ev.push({art:'beutelVoll',uid,id});return null}
 p.beutel.push(id);ev.push({art:'gegenstandErhalten',uid,id});return id;
}
/* Feld auslösen, auf dem der Zug endet. */
function landen(S,ev){
 const z=S.zug,uid=z.uid,p=S.spieler[uid],f=feldVon(S,p.feld),end=istEndspurt(S)?KONST.ENDSPURT_FAKTOR:1;
 ev.push({art:'feld',uid,feld:f.id,typ:f.typ});
 p.farbe=f.typ==='blau'?'blau':f.typ==='rot'?'rot':'neutral';
 const fb=S.fallen[f.id];
 if(fb&&fb!==uid&&S.spieler[fb]){
  delete S.fallen[f.id];ev.push({art:'falle',uid,von:fb,feld:f.id});
  log(S,`🪤 ${name(S,uid)} tappt in die Falle von ${name(S,fb)}!`,'falle');
  trinken(S,ev,fb,uid,menge(S,KONST.FALLE.schlucke),'falle');zahlen(S,ev,uid,fb,KONST.FALLE.taler,'falle');
 }
 switch(f.typ){
  case 'blau':
   taler(S,ev,uid,KONST.BLAU*end,'blau');
   if(S.rundenEreignis==='grosszuegig')p.zuVerteilen+=menge(S,1);
   break;
  case 'rot':
   taler(S,ev,uid,-KONST.ROT*end,'rot');trinken(S,ev,null,uid,menge(S,KONST.ROT_TRINKT),'rot');break;
  case 'schluck':p.zuVerteilen+=menge(S,KONST.SCHLUCKFELD);break;
  case 'shot':
   if(haerte(S).shotfeld==='aus'){ev.push({art:'wasserfeld',uid});log(S,`💧 ${name(S,uid)} landet auf dem Shotfeld – heute nur Wasser.`,'feld')}
   else S.offen={uid,art:'rad',quelle:'shot',optionen:KONST.SHOTRAD.slice(),bis:null};
   break;
  case 'ereignis':brettEreignis(S,ev,uid);break;
  case 'glueck':S.offen={uid,art:'rad',quelle:'glueck',optionen:KONST.GLUECKSRAD.slice(),bis:null};break;
  case 'pech':S.offen={uid,art:'rad',quelle:'pech',optionen:KONST.PECHRAD.slice(),bis:null};break;
  case 'duell':{const o=andere(S,uid);if(o.length)S.offen={uid,art:'duellGegner',optionen:o,bis:null};break}
  case 'bank':{
   const t=S.bank;S.bank=0;if(t>0)taler(S,ev,uid,t,'bank');ev.push({art:'bankKassiert',uid,taler:t});
   log(S,`💰 ${name(S,uid)} kassiert die Bank: ${t} Taler!`,'taler');break}
  case 'teleport':teleportieren(S,ev,uid,zufallsFeld(S,uid),'teleporter');break;
  default:break; // start, laden: nichts weiter
 }
}

/* ---------- Brett-Ereignisse ---------- */
function brettEreignis(S,ev,uid){
 const B=brettVon(S);const id=waehle(S,B.ereignisse||[]);if(!id)return;
 ev.push({art:'brettEreignis',uid,id});log(S,`❗ Ereignis: ${id} (${name(S,uid)})`,'ereignis');
 for(const w of ((B.wirkungen||{})[id]||[]))wirkungAnwenden(S,ev,uid,w);
}
function werVon(S,uid,w){
 if(w.wer==='alle')return ids(S);
 if(w.wer==='andere')return andere(S,uid);
 if(w.wer==='bereich')return ids(S).filter(u=>{const f=feldVon(S,S.spieler[u].feld);return f&&f.bereich===w.bereich});
 return[uid];
}
function wirkungAnwenden(S,ev,uid,w){
 const p=S.spieler[uid];
 switch(w.art){
  case 'taler':for(const u of werVon(S,uid,w)){const d=taler(S,ev,u,w.delta||0,'ereignis');if(d<0&&w.zurBank)S.bank+=-d}break;
  case 'trinken':for(const u of werVon(S,uid,w))trinken(S,ev,null,u,menge(S,w.anzahl||1),'ereignis');break;
  case 'verteilen':p.zuVerteilen+=menge(S,w.anzahl||1);break;
  case 'sperre':for(const f of (w.felder||[])){S.sperren[f]=S.runde+(w.runden||1);ev.push({art:'sperre',feld:f,bis:S.sperren[f]})}break;
  case 'teleport':{const n=zufallsFeld(S,uid,w.bereich||null);if(n)teleportieren(S,ev,uid,n,'ereignis');break}
  case 'pokalWandert':pokalWandern(S,ev);break;
  case 'gegenstand':gegenstandGeben(S,ev,uid,w.id||null);break;
  case 'vomFuehrenden':{const f=rangliste(S).find(r=>r.uid!==uid);if(f)zahlen(S,ev,f.uid,uid,w.taler||5,'ereignis');break}
  case 'schild':p.schild=Math.min(KONST.SCHUTZ_MAX,p.schild+1);ev.push({art:'schutz',uid,schild:p.schild,spiegel:p.spiegel});break;
  case 'spiegel':p.spiegel=Math.min(KONST.SCHUTZ_MAX,p.spiegel+1);ev.push({art:'schutz',uid,schild:p.schild,spiegel:p.spiegel});break;
  case 'ex':
   if(haerte(S).ex)trinken(S,ev,null,uid,KONST.EX_WERT,'ex',{roh:true});
   else trinken(S,ev,null,uid,menge(S,w.sonst||2),'ereignis');
   break;
  case 'rad':{const q=w.quelle==='pech'?'pech':'glueck';S.offen={uid,art:'rad',quelle:q,optionen:(q==='pech'?KONST.PECHRAD:KONST.GLUECKSRAD).slice(),bis:null};break}
  default:break;
 }
}

/* ---------- Glücksrad / Pechrad / Shotrad ---------- */
function radAnwenden(S,ev,uid,quelle,erg){
 const p=S.spieler[uid];
 if(quelle==='glueck'){
  if(erg==='taler5')taler(S,ev,uid,KONST.GLUECK_TALER[0],'glueck');
  else if(erg==='taler10')taler(S,ev,uid,KONST.GLUECK_TALER[1],'glueck');
  else if(erg==='gegenstand')gegenstandGeben(S,ev,uid,null);
  else if(erg==='verteilen5')p.zuVerteilen+=menge(S,KONST.GLUECK_VERTEILEN);
  else if(erg==='teleportPokal')vorPokal(S,ev,uid);
  else if(erg==='schild'){p.schild=Math.min(KONST.SCHUTZ_MAX,p.schild+1);ev.push({art:'schutz',uid,schild:p.schild,spiegel:p.spiegel})}
 }else if(quelle==='pech'){
  if(erg==='talerAnAlle')for(const u of andere(S,uid))zahlen(S,ev,uid,u,KONST.PECH_TALER_JE,'pech');
  else if(erg==='platztausch'){const b=waehle(S,andere(S,uid));const f=p.feld;p.feld=S.spieler[b].feld;S.spieler[b].feld=f;ev.push({art:'tausch',a:uid,b})}
  else if(erg==='alleAnDich')for(const u of andere(S,uid))trinken(S,ev,u,uid,menge(S,1),'pech');
  else if(erg==='talerVerlust'){const t=-taler(S,ev,uid,-KONST.PECH_VERLUST,'pech');S.bank+=t}
  else if(erg==='trinken2')trinken(S,ev,null,uid,menge(S,KONST.PECH_TRINKEN),'pech');
  else if(erg==='taschendieb'){
   if(p.beutel.length){const i=zz(S,p.beutel.length);const g=p.beutel.splice(i,1)[0];ev.push({art:'gegenstandWeg',uid,id:g})}
   else trinken(S,ev,null,uid,menge(S,1),'pech');
  }
 }else if(quelle==='shot'){
  const i=S.reihenfolge.indexOf(uid);
  const wer=erg==='alle'?ids(S):erg==='nachbar'?[S.reihenfolge[(i+1)%S.reihenfolge.length]]:[uid];
  for(const u of wer){
   if(haerte(S).shotfeld==='shot')trinken(S,ev,null,u,KONST.SHOT_WERT,'shot',{roh:true});
   else trinken(S,ev,null,u,menge(S,KONST.SHOT_NORMAL),'shotrad');
  }
 }
}

/* ---------- Gegenstände ---------- */
/* Fehlertext, wenn das Ziel für den Gegenstand nicht passt (sonst null). */
function zielFehler(S,uid,g,ziel){
 const d=KONST.GEGENSTAENDE[g];
 if(d.ziel==='zahl')return Number.isInteger(ziel)&&ziel>=1&&ziel<=KONST.WUERFEL?null:'Goldwürfel: Zahl 1–10 wählen';
 if(d.ziel==='spieler')return typeof ziel==='string'&&ziel!==uid&&S.spieler[ziel]?null:'Ziel-Spieler wählen';
 if(d.ziel==='feld')return typeof ziel==='string'&&freieFallenFelder(S).includes(ziel)?null:'Freies Feld für die Falle wählen';
 return null;
}
/* Wirkung beim Benutzen vor dem Würfeln (Würfel-Gegenstände wirken im Wurf selbst). */
function gegenstandBenutzen(S,ev,uid,g,ziel){
 const p=S.spieler[uid];p.beutel.splice(p.beutel.indexOf(g),1);
 ev.push({art:'gegenstand',uid,id:g,ziel:ziel===undefined?null:ziel});
 log(S,`${KONST.GEGENSTAENDE[g].emoji} ${name(S,uid)} benutzt ${KONST.GEGENSTAENDE[g].name}.`,'gegenstand');
 if(g==='schild')p.schild=Math.min(KONST.SCHUTZ_MAX,p.schild+1);
 else if(g==='spiegel')p.spiegel=Math.min(KONST.SCHUTZ_MAX,p.spiegel+1);
 else if(g==='falle')S.fallen[ziel]=uid;
 else if(g==='magnet'){const b=KONST.MAGNET[0]+zz(S,KONST.MAGNET[1]-KONST.MAGNET[0]+1);zahlen(S,ev,ziel,uid,b,'magnet')}
 else if(g==='schluessel')vorPokal(S,ev,uid);
 else if(g==='lokalrunde')for(const u of andere(S,uid))trinken(S,ev,uid,u,menge(S,1),'lokalrunde');
 if(g==='schild'||g==='spiegel')ev.push({art:'schutz',uid,schild:p.schild,spiegel:p.spiegel});
}

/* ---------- Minispiele ---------- */
function minispielWaehlen(S,art){
 let l=S.minispielListe.filter(m=>m.arten.includes(art));
 if(!l.length)l=S.minispielListe.filter(m=>m.arten.includes('alle'));
 if(!l.length)l=S.minispielListe.slice();
 const frisch=l.filter(m=>!S.minispielVerlauf.includes(m.id));
 return waehle(S,frisch.length?frisch:l);
}
const hatArt=(S,art)=>S.minispielListe.some(m=>m.arten.includes(art));
/* Art nach Feldfarben: 1 Farbe allein gegen den Rest → einer, beide Farben → team, sonst alle. */
function minispielArt(S){
 const r=S.reihenfolge;if(r.length<3)return{art:'alle',teams:null,einer:null};
 const B=r.filter(u=>S.spieler[u].farbe==='blau'),R=r.filter(u=>S.spieler[u].farbe==='rot'),N=r.filter(u=>S.spieler[u].farbe!=='blau'&&S.spieler[u].farbe!=='rot');
 if(!B.length||!R.length)return{art:'alle',teams:null,einer:null};
 for(const u of N)(B.length<=R.length?B:R).push(u);
 if(Math.min(B.length,R.length)===1&&hatArt(S,'einer'))return{art:'einer',teams:{blau:B,rot:R},einer:B.length===1?B[0]:R[0]};
 if(Math.min(B.length,R.length)>=2&&hatArt(S,'team'))return{art:'team',teams:{blau:B,rot:R},einer:null};
 return{art:'alle',teams:null,einer:null};
}
function minispielStarten(S,ev){
 const a=minispielArt(S);const m=minispielWaehlen(S,a.art);
 S.minispiel={id:m.id,art:a.art,besser:m.besser,seed:zz(S,1000000000),teams:a.teams,einer:a.einer,
  teilnehmer:S.reihenfolge.slice(),ergebnisse:{},einsatz:null};
 S.offen=null;phaseSetzen(S,ev,'minispiel');
 ev.push({art:'minispielStart',id:m.id,art2:a.art,teams:a.teams,einer:a.einer,teilnehmer:S.minispiel.teilnehmer.slice()});
 log(S,`🎮 Minispiel: ${m.id} (${a.art})`,'minispiel');
}
function duellStarten(S,ev,a,b){
 const m=minispielWaehlen(S,'duell');
 S.minispiel={id:m.id,art:'duell',besser:m.besser,seed:zz(S,1000000000),teams:null,einer:null,
  teilnehmer:[a,b],ergebnisse:{},einsatz:{taler:KONST.DUELL.taler,schlucke:menge(S,KONST.DUELL.schlucke)}};
 S.offen=null;phaseSetzen(S,ev,'minispiel');
 ev.push({art:'duell',uid:a,gegner:b});
 ev.push({art:'minispielStart',id:m.id,art2:'duell',teams:null,einer:null,teilnehmer:[a,b]});
 log(S,`⚔️ ${name(S,a)} fordert ${name(S,b)} zum Duell!`,'duell');
}
/* Wert eines Teilnehmers (null = kein Ergebnis). */
const wertVon=(m,u)=>{const v=m.ergebnisse[u];return typeof v==='number'&&isFinite(v)?v:null};
/* a besser als b? (null ist immer am schlechtesten) */
const besserAls=(m,a,b)=>a===null?false:b===null?true:m.besser==='niedrig'?a<b:a>b;
const schnitt=(m,l)=>{const w=l.map(u=>wertVon(m,u)).filter(v=>v!==null);return w.length?w.reduce((x,y)=>x+y,0)/w.length:null};
/* Plätze: gleicher Wert = gleicher Platz (1,1,3 …). */
function plaetze(m,teil){return teil.map(u=>{const w=wertVon(m,u);const vor=teil.filter(v=>besserAls(m,wertVon(m,v),w)).length;return{uid:u,platz:vor+1,wert:w}}).sort((a,b)=>a.platz-b.platz)}
function letzterTrinkt(S,ev,uid){
 if(S.rundenEreignis==='exrunde'&&haerte(S).ex)trinken(S,ev,null,uid,KONST.EX_WERT,'ex',{roh:true});
 else trinken(S,ev,null,uid,menge(S,KONST.LETZTER_TRINKT),'letzter');
}
function minispielWertenIntern(S,ev){
 const m=S.minispiel;let platzierung=[];
 const sieg=u=>{S.spieler[u].statistik.minispielSiege++};
 const belohnen=(u,t,s)=>{taler(S,ev,u,t,'minispiel');S.spieler[u].zuVerteilen+=menge(S,s)};
 if(m.art==='alle'){
  platzierung=plaetze(m,m.teilnehmer);const letzter=Math.max(...platzierung.map(p=>p.platz));
  for(const p of platzierung){
   if(p.platz===letzter&&letzter>1){letzterTrinkt(S,ev,p.uid);continue}
   if(p.platz<=3)belohnen(p.uid,KONST.MINI_TALER[p.platz-1],KONST.MINI_SCHLUCKE[p.platz-1]);
   if(p.platz===1)sieg(p.uid);
  }
 }else if(m.art==='team'||m.art==='einer'){
  const A=m.art==='einer'?[m.einer]:m.teams.blau,Bt=m.art==='einer'?m.teilnehmer.filter(u=>u!==m.einer):m.teams.rot;
  const wa=m.art==='einer'?wertVon(m,m.einer):schnitt(m,A),wb=schnitt(m,Bt);
  const aGew=besserAls(m,wa,wb),bGew=besserAls(m,wb,wa);
  const pl=(l,p)=>l.map(u=>({uid:u,platz:p,wert:wertVon(m,u)}));
  platzierung=aGew?pl(A,1).concat(pl(Bt,2)):bGew?pl(Bt,1).concat(pl(A,2)):pl(A,1).concat(pl(Bt,1));
  if(aGew||bGew){
   const sieger=aGew?A:Bt,verlierer=aGew?Bt:A;
   const bel=m.art==='team'?KONST.TEAM:(aGew?KONST.EINER:KONST.GRUPPE);
   for(const u of sieger){belohnen(u,bel.taler,bel.schlucke);sieg(u)}
   for(const u of verlierer)letzterTrinkt(S,ev,u);
  }
 }else if(m.art==='duell'){
  const [a,b]=m.teilnehmer;const wa=wertVon(m,a),wb=wertVon(m,b);
  const g=besserAls(m,wa,wb)?a:besserAls(m,wb,wa)?b:null;
  platzierung=g?[{uid:g,platz:1,wert:wertVon(m,g)},{uid:g===a?b:a,platz:2,wert:wertVon(m,g===a?b:a)}]:[{uid:a,platz:1,wert:wa},{uid:b,platz:1,wert:wb}];
  if(g){
   const v=g===a?b:a;sieg(g);S.spieler[g].statistik.duelleGewonnen++;
   zahlen(S,ev,v,g,m.einsatz.taler,'duell');trinken(S,ev,g,v,m.einsatz.schlucke,'duell');
   log(S,`⚔️ ${name(S,g)} gewinnt das Duell gegen ${name(S,v)}!`,'duell');
  }else log(S,'⚔️ Duell unentschieden.','duell');
 }
 ev.push({art:'minispielErgebnis',id:m.id,art2:m.art,platzierung});
 S.letztesMinispiel={id:m.id,art:m.art,platzierung};
 S.minispielVerlauf=S.minispielVerlauf.concat([m.id]).slice(-3);
 S.minispiel=null;
 if(m.art==='duell'){phaseSetzen(S,ev,'zug');fortsetzen(S,ev);return}
 for(const u of ids(S))if(S.spieler[u].zuVerteilen>0&&verteilBedarf(S,u)<=0)S.spieler[u].zuVerteilen=0;
 if(ids(S).some(u=>S.spieler[u].zuVerteilen>0))phaseSetzen(S,ev,'verteilen');
 else rundeBeenden(S,ev);
}

/* ---------- Verteilen ---------- */
function verteilFehler(S,uid,an){
 if(!an||typeof an!=='object'||Array.isArray(an))return 'Verteilung fehlt';
 const bedarf=verteilBedarf(S,uid),max=haerte(S).max;let summe=0;
 for(const k of Object.keys(an)){
  const n=an[k];
  if(!S.spieler[k])return 'Unbekannter Empfänger';
  if(k===uid)return 'Nicht an dich selbst';
  if(!Number.isInteger(n)||n<0)return 'Ungültige Anzahl';
  if(max&&n>max)return `Locker: höchstens ${max} pro Person`;
  summe+=n;
 }
 /* Teilweise verteilen ist erlaubt (Rest bleibt im Guthaben) – so geht auch nichts schief, wenn
    das Guthaben wächst, während jemand noch am Verteilen ist. */
 if(summe<1)return 'Mindestens 1 verteilen';
 if(summe>bedarf)return `Höchstens ${bedarf} verteilen`;
 return null;
}
function verteilenAusfuehren(S,ev,uid,an,grund){
 const p=S.spieler[uid];let summe=0;for(const k of Object.keys(an))summe+=an[k]||0;
 /* Rest = Bedarf − verteilt: bei „locker“ verfällt alles über dem Deckel (höchstens 2 je Person), auch
    wenn in mehreren Teilen verteilt wird. */
 p.zuVerteilen=Math.max(0,verteilBedarf(S,uid)-summe);
 for(const u of S.reihenfolge)if(an[u]>0)trinken(S,ev,uid,u,an[u],grund);
 ev.push({art:'verteilt',uid,an:Object.assign({},an)});
}

/* ---------- Ende ---------- */
function spielEnde(S,ev){
 S.offen=null;S.zug=null;S.minispiel=null;S.bonus=[];
 if(S.bonuspokale){
  const arten=[['minispiel',u=>S.spieler[u].statistik.minispielSiege],['laeufer',u=>S.spieler[u].statistik.felder],['wirt',u=>S.spieler[u].verteilt]];
  for(const [art,f] of arten){
   const max=Math.max(...ids(S).map(f));if(max<=0)continue;
   const uids=ids(S).filter(u=>f(u)===max);
   for(const u of uids)S.spieler[u].pokale++;
   S.bonus.push({bonus:art,uids,wert:max});ev.push({art:'bonuspokal',bonus:art,uids:uids.slice(),wert:max});
  }
 }
 const r=rangliste(S);const erste=r.filter(x=>x.platz===1);
 S.sieger=erste.length===1?erste[0].uid:'remis';
 phaseSetzen(S,ev,'ende');ev.push({art:'ende',sieger:S.sieger});
 log(S,S.sieger==='remis'?'Unentschieden an der Spitze!':`🏆 ${name(S,S.sieger)} gewinnt Partyclash!`,'ende');
}

/* ---------- Eingaben ---------- */
function eingabeReihenfolge(S,uid,e,ev){
 if(e.art!=='wuerfeln')return 'Erst um die Reihenfolge würfeln';
 if(S.startWurf[uid]!==undefined)return 'Du hast schon gewürfelt';
 const zahl=1+zz(S,KONST.WUERFEL);S.startWurf[uid]=zahl;
 ev.push({art:'wurf',uid,zahl,wuerfel:[zahl],zweck:'reihenfolge'});
 if(S.reihenfolge.every(u=>S.startWurf[u]!==undefined)){
  const tb={};for(const u of S.reihenfolge)tb[u]=zufall(S);
  S.reihenfolge=S.reihenfolge.slice().sort((a,b)=>S.startWurf[b]-S.startWurf[a]||tb[b]-tb[a]);
  ev.push({art:'reihenfolge',reihenfolge:S.reihenfolge.slice()});
  log(S,'Reihenfolge: '+S.reihenfolge.map(u=>name(S,u)).join(', '),'start');
  S.runde=1;rundeStarten(S,ev);
 }
 return null;
}
function eingabeZug(S,uid,e,ev){
 const o=S.offen;
 if(!o)return 'Gerade gibt es nichts zu entscheiden';
 if(o.uid!==uid)return 'Du bist nicht dran';
 if(e.art!==o.art)return 'Erwartet wird: '+o.art;
 const p=S.spieler[uid];
 if(o.art==='wuerfeln'){
  const g=e.gegenstand||null;let ziel=e.ziel===undefined?null:e.ziel;
  if(g){
   if(!KONST.GEGENSTAENDE[g])return 'Unbekannter Gegenstand';
   if(S.rundenEreignis==='eiszeit')return 'Eiszeit: keine Gegenstände in dieser Runde';
   if(!p.beutel.includes(g))return 'Gegenstand nicht im Beutel';
   if(!o.optionen.includes(g))return 'Gegenstand gerade nicht nutzbar';
   const zf=zielFehler(S,uid,g,ziel);if(zf)return zf;
   gegenstandBenutzen(S,ev,uid,g,ziel);
  }
  const d=g?KONST.GEGENSTAENDE[g]:null;let wuerfel=[];
  if(g==='goldwuerfel')wuerfel=[ziel];
  else{const n=d&&d.wuerfel?d.wuerfel:1;for(let i=0;i<n;i++)wuerfel.push(1+zz(S,KONST.WUERFEL))}
  const wurf=wuerfel.reduce((a,b)=>a+b,0);
  S.offen=null;Object.assign(S.zug,{wurf,rest:wurf,stufe:'laufen',pruefen:[]});
  ev.push({art:'wurf',uid,zahl:wurf,wuerfel,zweck:'zug'});
  log(S,`🎲 ${name(S,uid)} würfelt ${wurf}.`,'wurf');
  fortsetzen(S,ev);return null;
 }
 if(o.art==='weg'){
  if(!o.optionen.includes(e.nach))return 'Diesen Weg gibt es hier nicht';
  S.offen=null;schritt(S,ev,e.nach);fortsetzen(S,ev);return null;
 }
 if(o.art==='laden'){
  const k=e.kauf===undefined?null:e.kauf;
  if(k!==null&&!o.optionen.includes(k))return 'Das gibt es hier nicht (oder zu teuer)';
  S.offen=null;
  if(k){const pr=KONST.GEGENSTAENDE[k].preis;taler(S,ev,uid,-pr,'laden');p.beutel.push(k);ev.push({art:'kauf',uid,id:k,preis:pr});log(S,`🛒 ${name(S,uid)} kauft ${KONST.GEGENSTAENDE[k].name}.`,'laden')}
  fortsetzen(S,ev);return null;
 }
 if(o.art==='pokal'){
  if(typeof e.kaufen!=='boolean')return 'kaufen: true oder false';
  S.offen=null;
  if(e.kaufen){
   if(p.taler<KONST.POKAL_PREIS)return 'Zu wenig Taler';
   taler(S,ev,uid,-KONST.POKAL_PREIS,'pokal');p.pokale++;p.statistik.pokaleGekauft++;
   ev.push({art:'pokal',uid});log(S,`🏆 ${name(S,uid)} kauft einen Pokal!`,'pokal');
   pokalWandern(S,ev);
  }
  fortsetzen(S,ev);return null;
 }
 if(o.art==='verteilen'){
  const f=verteilFehler(S,uid,e.an);if(f)return f;
  S.offen=null;verteilenAusfuehren(S,ev,uid,e.an,'zug');fortsetzen(S,ev);return null;
 }
 if(o.art==='duellGegner'){
  if(!o.optionen.includes(e.uid))return 'Gegner wählen';
  S.offen=null;duellStarten(S,ev,uid,e.uid);return null;
 }
 if(o.art==='rad'){
  const erg=o.optionen[zz(S,o.optionen.length)],quelle=o.quelle;
  S.offen=null;ev.push({art:'rad',uid,quelle,ergebnis:erg});
  log(S,`🎡 ${name(S,uid)} dreht das ${quelle==='glueck'?'Glücksrad':quelle==='pech'?'Pechrad':'Shotrad'}: ${erg}`,'rad');
  radAnwenden(S,ev,uid,quelle,erg);fortsetzen(S,ev);return null;
 }
 return 'Unbekannte Entscheidung';
}
function eingabeMinispiel(S,uid,e,ev){
 const m=S.minispiel;
 if(e.art!=='minispiel')return 'Jetzt läuft ein Minispiel';
 if(!m.teilnehmer.includes(uid))return 'Du spielst dieses Minispiel nicht mit';
 if(Object.prototype.hasOwnProperty.call(m.ergebnisse,uid))return 'Ergebnis schon abgegeben';
 const w=e.wert;
 if(w!==null&&!(typeof w==='number'&&isFinite(w)))return 'Wert muss eine Zahl sein';
 m.ergebnisse[uid]=w;ev.push({art:'minispielWert',uid});
 if(m.teilnehmer.every(u=>Object.prototype.hasOwnProperty.call(m.ergebnisse,u)))minispielWertenIntern(S,ev);
 return null;
}
function eingabeVerteilen(S,uid,e,ev){
 if(e.art!=='verteilen')return 'Jetzt wird verteilt';
 if(!(S.spieler[uid].zuVerteilen>0))return 'Du hast nichts zu verteilen';
 const f=verteilFehler(S,uid,e.an);if(f)return f;
 verteilenAusfuehren(S,ev,uid,e.an,'minispiel');
 if(!ids(S).some(u=>S.spieler[u].zuVerteilen>0))rundeBeenden(S,ev);
 return null;
}
/* Guthaben verteilen mitten im Spiel (Phase zug oder minispiel) – blockiert nichts. */
function eingabeGuthaben(S,uid,e,ev){
 if(!(S.spieler[uid].zuVerteilen>0)||verteilBedarf(S,uid)<=0)return 'Du hast nichts zu verteilen';
 const f=verteilFehler(S,uid,e.an);if(f)return f;
 verteilenAusfuehren(S,ev,uid,e.an,'zug');
 return null;
}
/* Haupteingang: gibt einen NEUEN Stand zurück (S bleibt unverändert) oder {fehler}. */
function eingabe(S0,uid,e){
 if(!S0||typeof S0!=='object'||!S0.spieler)return{fehler:'Kein Spielstand'};
 if(!e||typeof e!=='object'||typeof e.art!=='string')return{fehler:'Ungültige Eingabe'};
 if(!Object.prototype.hasOwnProperty.call(S0.spieler,uid))return{fehler:'Unbekannter Spieler'};
 const S=kopie(S0),ev=[];let f=null;
 if(e.art==='aussetzen'){
  S.spieler[uid].aussetzer=!!e.an;ev.push({art:'aussetzen',uid,an:!!e.an});
  log(S,e.an?`💧 ${name(S,uid)} setzt aus – Wasser statt Schluck.`:`${name(S,uid)} trinkt wieder mit.`,'hinweis');
 }
 else if(e.art==='weiter'){/* Ansage bestätigt – ändert nichts */}
 else if(S.phase==='ende')f='Die Partie ist vorbei';
 else if(e.art==='verteilen'&&(S.phase==='zug'||S.phase==='minispiel')&&!(S.offen&&S.offen.art==='verteilen'&&S.offen.uid===uid))f=eingabeGuthaben(S,uid,e,ev);
 else if(S.phase==='reihenfolge')f=eingabeReihenfolge(S,uid,e,ev);
 else if(S.phase==='zug')f=eingabeZug(S,uid,e,ev);
 else if(S.phase==='minispiel')f=eingabeMinispiel(S,uid,e,ev);
 else if(S.phase==='verteilen')f=eingabeVerteilen(S,uid,e,ev);
 else f='Unbekannte Phase';
 if(f)return{fehler:f};
 return{S,ereignisse:ev};
}
/* Minispiel auswerten, auch wenn noch Werte fehlen (Zeit um). */
function minispielWerten(S0){
 if(!S0||S0.phase!=='minispiel'||!S0.minispiel)return{fehler:'Kein Minispiel offen'};
 const S=kopie(S0),ev=[];minispielWertenIntern(S,ev);return{S,ereignisse:ev};
}

/* ---------- Abfragen ---------- */
function wartetAuf(S){
 if(!S)return[];
 if(S.phase==='reihenfolge')return S.reihenfolge.filter(u=>S.startWurf[u]===undefined);
 if(S.phase==='zug')return S.offen?[S.offen.uid]:[];
 if(S.phase==='minispiel'&&S.minispiel)return S.minispiel.teilnehmer.filter(u=>!Object.prototype.hasOwnProperty.call(S.minispiel.ergebnisse,u));
 if(S.phase==='verteilen')return S.reihenfolge.filter(u=>S.spieler[u].zuVerteilen>0);
 return[];
}
/* Rangliste: Pokale, dann Taler. Gleichstand = gleicher Platz. */
function rangliste(S){
 const l=S.reihenfolge.map(u=>({uid:u,pokale:S.spieler[u].pokale,taler:S.spieler[u].taler}));
 l.sort((a,b)=>b.pokale-a.pokale||b.taler-a.taler);
 return l.map(x=>({uid:x.uid,platz:1+l.filter(y=>y.pokale>x.pokale||(y.pokale===x.pokale&&y.taler>x.taler)).length,pokale:x.pokale,taler:x.taler}));
}
/* Ehrungen am Ende (alle Gleichen bekommen sie, nur wenn Wert > 0). */
function ehrungen(S){
 const r=[];const u=ids(S);
 const add=(id,f)=>{const max=Math.max(...u.map(f));if(max>0)r.push({id,uids:u.filter(x=>f(x)===max),wert:max})};
 add('durstig',x=>S.spieler[x].getrunken);add('wirt',x=>S.spieler[x].verteilt);
 add('rache',x=>Math.max(0,...Object.values(S.spieler[x].statistik.an)));
 add('pokaljaeger',x=>S.spieler[x].statistik.pokaleGekauft);add('duellant',x=>S.spieler[x].statistik.duelleGewonnen);
 return r;
}
/* Kleinste Schrittzahl von → nach (Breitensuche, ohne Sperren). -1 = unerreichbar. */
function entfernung(brett,von,nach){
 const B=typeof brett==='string'?PCB().hole(brett):brett;if(von===nach)return 0;
 const d={[von]:0},q=[von];
 while(q.length){const a=q.shift();const f=PCB().feld(B,a);for(const n of (f&&f.nach)||[])if(d[n]===undefined){d[n]=d[a]+1;if(n===nach)return d[n];q.push(n)}}
 return -1;
}

/* ---------- Bots & Zeitlimit ---------- */
/* Eine Verteilung von n Schlucken: Reihenfolge der Ziele wird zyklisch befüllt (locker: max je Person). */
function verteilungBauen(S,uid,n,ziele){
 const an={},max=haerte(S).max;let i=0,schutz=0;
 while(n>0&&ziele.length&&schutz++<1000){const z=ziele[i%ziele.length];if(!max||(an[z]||0)<max){an[z]=(an[z]||0)+1;n--}i++}
 return an;
}
function botWuerfeln(S,uid){
 const p=S.spieler[uid],o=S.offen.optionen,r=k=>botZ(S,uid,k);
 const B=brettVon(S);const dist=entfernung(B,p.feld,S.pokalFeld);
 const reich=p.taler>=KONST.POKAL_PREIS;
 if(o.includes('goldwuerfel')&&reich&&dist>=1&&dist<=KONST.WUERFEL)return{art:'wuerfeln',gegenstand:'goldwuerfel',ziel:dist};
 if(o.includes('schluessel')&&reich&&dist>KONST.WUERFEL)return{art:'wuerfeln',gegenstand:'schluessel'};
 if(r(1)<0.6){
  const w=o.filter(g=>g==='dreifachwuerfel'||g==='doppelwuerfel');
  if(w.length&&(!reich||dist>8))return{art:'wuerfeln',gegenstand:w[0]};
  if(o.includes('schild')&&p.schild===0)return{art:'wuerfeln',gegenstand:'schild'};
  if(o.includes('spiegel')&&p.spiegel===0)return{art:'wuerfeln',gegenstand:'spiegel'};
  if(o.includes('lokalrunde'))return{art:'wuerfeln',gegenstand:'lokalrunde'};
  if(o.includes('magnet')){const reichster=andere(S,uid).sort((a,b)=>S.spieler[b].taler-S.spieler[a].taler)[0];if(reichster&&S.spieler[reichster].taler>0)return{art:'wuerfeln',gegenstand:'magnet',ziel:reichster}}
  if(o.includes('falle')){const fr=freieFallenFelder(S);if(fr.length)return{art:'wuerfeln',gegenstand:'falle',ziel:fr[Math.floor(r(2)*fr.length)]}}
 }
 return{art:'wuerfeln'};
}
/* Bot verteilt sein ganzes Guthaben (halb an den Führenden, sonst gemischt). */
function botVerteilen(S,uid){
 const r=k=>botZ(S,uid,k);const n=verteilBedarf(S,uid),o=andere(S,uid);let ziele;
 if(r(4)<0.5){const f=rangliste(S).find(x=>x.uid!==uid).uid;ziele=[f].concat(o.filter(u=>u!==f))}
 else{ziele=o.slice().sort((a,b)=>botZ(S,uid+a,5)-botZ(S,uid+b,5))}
 return{art:'verteilen',an:verteilungBauen(S,uid,n,ziele)};
}
/* Guthaben-Eingabe für Bots mitten im Spiel (Phase zug/minispiel), sonst null. Nutzt leiter.js. */
function botGuthaben(S,uid){
 if(!S||(S.phase!=='zug'&&S.phase!=='minispiel')||!S.spieler[uid]||!(S.spieler[uid].zuVerteilen>0)||verteilBedarf(S,uid)<=0)return null;
 if(S.offen&&S.offen.art==='verteilen')return null;
 return botVerteilen(S,uid);
}
function botEingabe(S,uid){
 if(!S||!wartetAuf(S).includes(uid))return null;
 const r=k=>botZ(S,uid,k),p=S.spieler[uid];
 if(S.phase==='reihenfolge')return{art:'wuerfeln'};
 if(S.phase==='minispiel')return{art:'minispiel',wert:Math.round(r(3)*1000)/10};
 if(S.phase==='verteilen'||(S.offen&&S.offen.art==='verteilen'))return botVerteilen(S,uid);
 const o=S.offen;
 switch(o.art){
  case 'wuerfeln':return botWuerfeln(S,uid);
  case 'weg':{
   if(p.taler>=KONST.POKAL_PREIS-5){let best=o.optionen[0],bd=1e9;for(const n of o.optionen){const d=entfernung(S.brett,n,S.pokalFeld);if(d>=0&&d<bd){bd=d;best=n}}return{art:'weg',nach:best}}
   return{art:'weg',nach:o.optionen[Math.floor(r(6)*o.optionen.length)]};
  }
  case 'laden':{
   const k=o.optionen.filter(g=>p.taler-KONST.GEGENSTAENDE[g].preis>=KONST.POKAL_PREIS||r(7)<0.25);
   return{art:'laden',kauf:k.length?k[Math.floor(r(8)*k.length)]:null};
  }
  case 'pokal':return{art:'pokal',kaufen:p.taler>=KONST.POKAL_PREIS};
  case 'duellGegner':{const reich=o.optionen.slice().sort((a,b)=>S.spieler[b].taler-S.spieler[a].taler);return{art:'duellGegner',uid:r(9)<0.5?reich[0]:o.optionen[Math.floor(r(10)*o.optionen.length)]}}
  case 'rad':return{art:'rad'};
  default:return null;
 }
}
/* Standard-Eingabe bei abgelaufenem Zeitlimit (immer gültig). */
function zeitAbgelaufen(S,uid){
 if(!S||!wartetAuf(S).includes(uid))return null;
 if(S.phase==='reihenfolge')return{art:'wuerfeln'};
 if(S.phase==='minispiel')return{art:'minispiel',wert:null};
 if(S.phase==='verteilen'||(S.offen&&S.offen.art==='verteilen')){
  const i=S.reihenfolge.indexOf(uid);const ziele=S.reihenfolge.slice(i+1).concat(S.reihenfolge.slice(0,i));
  return{art:'verteilen',an:verteilungBauen(S,uid,verteilBedarf(S,uid),ziele)};
 }
 const o=S.offen;
 switch(o.art){
  case 'wuerfeln':return{art:'wuerfeln'};
  case 'weg':return{art:'weg',nach:o.optionen[0]};
  case 'laden':return{art:'laden',kauf:null};
  case 'pokal':return{art:'pokal',kaufen:S.spieler[uid].taler>=KONST.POKAL_PREIS};
  case 'duellGegner':return{art:'duellGegner',uid:o.optionen[0]};
  case 'rad':return{art:'rad'};
  default:return null;
 }
}

const PCLogik={KONST,WIRKUNGEN,neuesSpiel,eingabe,wartetAuf,botEingabe,botGuthaben,zeitAbgelaufen,minispielWerten,
 rangliste,ehrungen,zufall,verteilBedarf,entfernung,
 _intern:{hash01,menge,wegOptionen,minispielArt,plaetze,istEndspurt,endspurtAb}};
if(typeof module!=='undefined'&&module.exports)module.exports=PCLogik;else root.PCLogik=PCLogik;
})(this);
