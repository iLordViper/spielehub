/* ==========================================================================
   CASINOCLASH · SPIELREGELN (logik.js)
   --------------------------------------------------------------------------
   Der Regelkern des Casino-Trinkspiels – rein funktional, ohne Bildschirm,
   ohne Datenbank, ohne Math.random. Die Spielleitung (leiter.js) ruft nur
   diese Funktionen auf; index.html liest den Stand S nur zum Anzeigen.
   Prüfen:  node casinoclash/logik.test.js
   Vertrag: docs/casinoclash-schnittstellen.md (Abschnitt 4: Spielstand S, Eingaben)
   Plan:    docs/casinoclash-plan.md (Abschnitt 3: Schlucke)

   WICHTIG: Die Casino-Spiele selbst (Automat, Blackjack …) laufen auf den
   Handys (spiele/*.js). Hier kommt nur das ERGEBNIS eines Spielzugs an
   ({art:'zug', einsatz, gewinn, extra}) – die Logik bucht Chips, zählt den
   Rundengewinn, macht aus Extras Schlucke und wertet die Runden aus.

   Bereitgestellt (global CCLogik bzw. module.exports):
     KONST                          alle Zahlen (Zeiten, Chips, Schluck-Tabellen, Härtegrade)
     neuesSpiel(opt)                → S   opt = {spieler:[{uid,name,avatar}], runden, haerte,
                                               ohneAlkohol, seed, jetzt, quoten:{spiel:maxQuote}, zeiten:{…}}
     eingabe(S, uid, e, jetzt)      → {S, ereignisse} | {fehler}   (S selbst bleibt unverändert)
     weiter(S, jetzt)               → {S, ereignisse} | null       Phasenwechsel, wenn phaseBis vorbei
     vermoegen(p)                   → chips − kredit
     verteilBedarf(S, uid)          → so viele Schlucke kann uid gerade verteilen (locker gedeckelt)
     botGuthaben(S, uid)            → Verteil-Eingabe für einen Bot | null (verändert S nicht)
     rangliste(S)                   → [{uid, platz, vermoegen, chips, kredit}]
     ehrungen(S)                    → [{id, uids, wert}]
     zufall(S)                      → 0…1 (erhöht S.zaehler – nur auf eigener Kopie benutzen!)

   ABLAUF (S.phase)
     einlass     ein paar Sekunden Countdown, alle erscheinen am Eingang
     runde       3 Minuten gamblen (S.rundeInfo.ende), Züge kommen von den Handys
     kasse       kurzer Kassensturz (3 s): späte Züge der Runde zählen noch mit
     abrechnung  Siegertreppchen der Runde, Schlucke (≈ 18 s) → nächste Runde oder ende
     ende        Gesamtsieger nach Vermögen (chips − kredit)

   SCHLUCK-REGELN (Plan Abschnitt 3, Entscheidung 12.12.2026 „beides“)
     - Rundenwertung nach Netto-Gewinn der Runde: Platz 1/2/3 → 4/2/1 zum Verteilen
       (gleicher Gewinn = gleicher Platz; der Letzte bekommt nichts, wenn nicht alle gleich).
     - Gewinn-Bonus: je volle 500 Chips Rundengewinn +1 zum Verteilen, höchstens +4.
     - Größter Verlierer (kleinster Gewinn, nur wenn < 0 und nicht alle gleich) trinkt 2.
     - Letzte Runde = „Highroller-Runde“: Platz-Schlucke doppelt.
     - Sofort beim Zug: Jackpot 5, Blackjack 1, Roulette-Volltreffer 3, Kugelfall ≥ 10× 2
       zum Verteilen; Roulette-0 trinkt 1; Pleite (unter 10 Chips) trinkt 2 + Notkredit 300.
     - Verdiente Schlucke landen im SCHLUCK-GUTHABEN (p.zuVerteilen) und werden verteilt,
       wann man will (Eingabe 'verteilen', auch in Teilen) – niemand wartet.
     - Härte: locker = halbe Schlucke (aufgerundet), höchstens 2 je Befehl und je Person
       beim Verteilen; normal = wie oben; eskalation = ×1,5 (aufgerundet).
     - ohneAlkohol: gleiche Zahlen, Befehle bekommen strafe:true (Strafpunkte).

   SO ÄNDERST DU EINE SCHLUCK-REGEL: KONST unten (PLATZ_SCHLUCKE, BONUS_JE, EXTRA_SCHLUCKE …).
   SO FÜGST DU EIN NEUES EXTRA HINZU (z. B. „Royal Flush“ beim Poker):
     1. Das Spiel meldet es in zug.fertig(gewinn, {royal:true}).
     2. Eintrag in KONST.EXTRA_SCHLUCKE {royal:{verteilen:4, text:'Royal Flush'}}
        (oder trinken:n für Strafen) – fertig, zugAnwenden() liest die Tabelle.
     3. Test in logik.test.js ergänzen.
   SO FÜGST DU EINE EHRUNG HINZU: Eintrag in EHRUNGEN unten (id, wert(p)), Text in index.html.
   ========================================================================== */
(function(root){
'use strict';

/* ---------- Zahlen ---------- */
const KONST={
 MIN_SPIELER:2,MAX_SPIELER:10,
 RUNDEN:[3,5,8],RUNDEN_STANDARD:5,
 START_CHIPS:1000,MIN_CHIPS:10,NOTKREDIT:300,PLEITE_TRINKT:2,
 /* Zeiten je Phase (ms). Für Tests/Demo über opt.zeiten überschreibbar. */
 ZEIT:{einlass:6000,runde:180000,kasse:3000,abrechnung:18000},
 SCHLUSS_MS:30000,                       // letzte 30 s: Lichter blinken, Musik schneller
 PLATZ_SCHLUCKE:[4,2,1],BONUS_JE:500,BONUS_MAX:4,VERLIERER_TRINKT:2,HIGHROLLER_FAKTOR:2,
 /* Extras aus den Spielen → Schlucke. verteilen = ins Guthaben, trinken = selbst trinken. */
 EXTRA_SCHLUCKE:{
  jackpot:{verteilen:5,text:'Jackpot'},
  blackjack:{verteilen:1,text:'Blackjack'},
  volltreffer:{verteilen:3,text:'Volltreffer'},
  gross:{verteilen:2,text:'Kugelfall-Volltreffer'},
  null:{trinken:1,text:'Kugel auf Null'}
 },
 MAX_QUOTE_STD:1000,                     // wenn ein Spiel keine maxQuote meldet
 HAERTE:{
  locker:{name:'Locker',faktor:0.5,max:2},
  normal:{name:'Normal',faktor:1,max:0},
  eskalation:{name:'Eskalation',faktor:1.5,max:0}
 },
 WASSERPAUSE:20,BEFEHLE_MAX:30,LOG_MAX:40
};
/* Gründe (befehl.grund / guthaben.grund) – Anzeige-Texte stehen in index.html. */
const GRUENDE=['platz','bonus','verlierer','jackpot','blackjack','volltreffer','gross','null','pleite','verteilt'];

/* ---------- Helfer ---------- */
const kopie=o=>JSON.parse(JSON.stringify(o));
function mulberry(a){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function zufall(S){const z=mulberry((S.seed>>>0)+Math.imul(S.zaehler+1,2654435761));S.zaehler++;return z}
const zz=(S,n)=>Math.floor(zufall(S)*n);
function strHash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const ids=S=>S.reihenfolge.filter(u=>S.spieler[u]);
const andere=(S,uid)=>ids(S).filter(u=>u!==uid);
const name=(S,u)=>(S.spieler[u]&&S.spieler[u].name)||'?';
const haerte=S=>KONST.HAERTE[S.haerte]||KONST.HAERTE.normal;
const vermoegen=p=>p?(p.chips||0)-(p.kredit||0):0;
const wort=(S,n)=>S.ohneAlkohol?(n===1?'1 Strafpunkt':n+' Strafpunkte'):(n===1?'1 Schluck':n+' Schlucke');
const chipsText=n=>(n<0?'−':'')+String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
function log(S,t,art){S.log.push({t,art:art||'info'});if(S.log.length>KONST.LOG_MAX)S.log=S.log.slice(-KONST.LOG_MAX)}
/* Schluck-Menge nach Härtegrad (aufgerundet, mindestens 1 wenn n > 0). */
function menge(S,n){if(n<=0)return 0;return Math.max(1,Math.ceil(n*haerte(S).faktor))}
function zeiten(S){return Object.assign({},KONST.ZEIT,S.zeiten||{})}

/* ---------- Schlucke ---------- */
/* Trinkbefehl: von = uid (Mitspieler) oder null (Casino). anzahl ist schon nach Härte gerechnet. */
function trinken(S,ev,von,an,anzahl,grund){
 const ziel=S.spieler[an];if(!ziel)return 0;
 if(von===an||!S.spieler[von])von=null;
 anzahl=Math.max(0,Math.round(anzahl));
 const max=haerte(S).max;if(max)anzahl=Math.min(anzahl,max);
 if(!anzahl)return 0;
 S.n=(S.n||0)+1;
 const b={n:S.n,von,an,anzahl,grund};if(S.ohneAlkohol)b.strafe=true;
 S.befehle.push(b);if(S.befehle.length>KONST.BEFEHLE_MAX)S.befehle=S.befehle.slice(-KONST.BEFEHLE_MAX);
 const vorher=ziel.getrunken;ziel.getrunken+=anzahl;
 if(von){const q=S.spieler[von];q.verteilt+=anzahl;q.statistik.an[an]=(q.statistik.an[an]||0)+anzahl}
 else ziel.statistik.selbst+=anzahl;
 ev.push({art:'trink',n:b.n,von,an,anzahl,grund,strafe:!!S.ohneAlkohol});
 const W=KONST.WASSERPAUSE;
 if(!S.ohneAlkohol&&Math.floor(vorher/W)<Math.floor(ziel.getrunken/W))ev.push({art:'wasserpause',uid:an});
 return anzahl;
}
/* Schlucke ins Guthaben (zum Verteilen). anzahl = Grundmenge, Härte wird hier gerechnet. */
function guthaben(S,ev,uid,anzahl,grund){
 const p=S.spieler[uid];const n=menge(S,anzahl);if(!p||!n)return 0;
 p.zuVerteilen+=n;ev.push({art:'guthaben',uid,anzahl:n,grund});return n;
}
function verteilBedarf(S,uid){
 const p=S.spieler[uid];if(!p)return 0;const max=haerte(S).max;
 return max?Math.min(p.zuVerteilen,max*andere(S,uid).length):p.zuVerteilen;
}
function verteilFehler(S,uid,an){
 if(!an||typeof an!=='object'||Array.isArray(an))return 'Verteilung fehlt';
 const bedarf=verteilBedarf(S,uid),max=haerte(S).max;let summe=0;
 if(bedarf<=0)return 'Du hast nichts zu verteilen';
 for(const k of Object.keys(an)){
  const n=an[k];
  if(!S.spieler[k])return 'Unbekannter Empfänger';
  if(k===uid)return 'Nicht an dich selbst';
  if(!Number.isInteger(n)||n<0)return 'Ungültige Anzahl';
  if(max&&n>max)return `Locker: höchstens ${max} pro Person`;
  summe+=n;
 }
 if(summe<1)return 'Mindestens 1 verteilen';
 if(summe>bedarf)return `Höchstens ${bedarf} verteilen`;
 return null;
}
function verteilenAusfuehren(S,ev,uid,an){
 const p=S.spieler[uid];let summe=0;for(const k of Object.keys(an))summe+=an[k]||0;
 /* Rest = Bedarf − verteilt: bei „locker“ verfällt alles über dem Deckel. */
 p.zuVerteilen=Math.max(0,verteilBedarf(S,uid)-summe);
 for(const u of S.reihenfolge)if(an[u]>0)trinken(S,ev,uid,u,an[u],'verteilt');
 ev.push({art:'verteilt',uid,an:Object.assign({},an)});
}

/* ---------- Spiel anlegen ---------- */
function neuesSpiel(o){
 o=o||{};
 const liste=(o.spieler||[]).filter(p=>p&&p.uid);
 if(liste.length<KONST.MIN_SPIELER||liste.length>KONST.MAX_SPIELER)throw new Error('Casinoclash braucht 2–10 Spieler');
 if(new Set(liste.map(p=>p.uid)).size!==liste.length)throw new Error('uid doppelt');
 const runden=Number.isInteger(o.runden)&&o.runden>=1&&o.runden<=20?o.runden:KONST.RUNDEN_STANDARD;
 const jetzt=Number(o.jetzt)||0;
 const quoten={};for(const k of Object.keys(o.quoten||{})){const q=Number(o.quoten[k]);if(q>0)quoten[k]=q}
 const z={};for(const k of Object.keys(KONST.ZEIT))if(o.zeiten&&Number(o.zeiten[k])>0)z[k]=Math.round(Number(o.zeiten[k]));
 const S={
  v:1,seed:Math.floor(Math.abs(Number(o.seed)||0))%4294967296,zaehler:0,
  runde:0,runden,haerte:KONST.HAERTE[o.haerte]?o.haerte:'normal',ohneAlkohol:!!o.ohneAlkohol,
  quoten,zeiten:z,
  phase:'einlass',phaseBis:0,rundeInfo:null,
  reihenfolge:liste.map(p=>p.uid),spieler:{},
  rundenErgebnis:null,befehle:[],log:[],n:0,sieger:null
 };
 S.phaseBis=jetzt+zeiten(S).einlass;
 for(const p of liste)S.spieler[p.uid]={
  name:String(p.name||p.uid),avatar:p.avatar===undefined?null:p.avatar,
  chips:KONST.START_CHIPS,kredit:0,rundeStart:KONST.START_CHIPS,gewinn:0,
  zuVerteilen:0,getrunken:0,verteilt:0,pleiten:0,
  statistik:{zuege:0,einsatz:0,auszahlung:0,jackpots:0,blackjacks:0,volltreffer:0,besterZug:0,rundenSiege:0,selbst:0,an:{}}
 };
 log(S,'Casinoclash öffnet die Türen! Jeder hat 1.000 Chips.','start');
 return S;
}

/* ---------- Runden ---------- */
function rundeStarten(S,ev,jetzt){
 S.runde++;const z=zeiten(S);
 S.rundeInfo={nr:S.runde,seed:Math.floor(zufall(S)*4294967296),start:jetzt,ende:jetzt+z.runde};
 S.phase='runde';S.phaseBis=S.rundeInfo.ende;S.rundenErgebnis=null;
 for(const u of ids(S)){const p=S.spieler[u];p.rundeStart=vermoegen(p);p.gewinn=0}
 const highroller=S.runde===S.runden&&S.runden>1;
 ev.push({art:'rundeStart',nr:S.runde,runden:S.runden,highroller});
 log(S,highroller?`💎 Highroller-Runde ${S.runde}/${S.runden}: Platz-Schlucke doppelt!`:`🎰 Runde ${S.runde}/${S.runden} – 3 Minuten, viel Glück!`,'runde');
}
/* Platzierung mit Gleichstand (gleicher Wert = gleicher Platz). */
function plaetze(liste,wert){
 const w=liste.map(u=>[u,wert(u)]);
 return w.map(([u,x])=>({uid:u,wert:x,platz:1+w.filter(([,y])=>y>x).length}));
}
function rundeWerten(S,ev){
 const alle=ids(S);const K=KONST;
 const pl=plaetze(alle,u=>S.spieler[u].gewinn);
 const alleGleich=pl.every(x=>x.wert===pl[0].wert);
 const letzter=Math.max(...pl.map(x=>x.platz));
 const minWert=Math.min(...pl.map(x=>x.wert));
 const highroller=S.runde===S.runden&&S.runden>1;
 const erg=[];
 for(const x of pl.sort((a,b)=>a.platz-b.platz)){
  const p=S.spieler[x.uid];let verteilen=0,trinkt=0;
  if(!alleGleich&&x.platz<=K.PLATZ_SCHLUCKE.length&&x.platz<letzter){
   let n=K.PLATZ_SCHLUCKE[x.platz-1];if(highroller)n*=K.HIGHROLLER_FAKTOR;
   verteilen+=guthaben(S,ev,x.uid,n,'platz');
  }
  if(x.wert>0){const b=Math.min(K.BONUS_MAX,Math.floor(x.wert/K.BONUS_JE));if(b>0)verteilen+=guthaben(S,ev,x.uid,b,'bonus')}
  if(!alleGleich&&x.wert<0&&x.wert===minWert)trinkt+=trinken(S,ev,null,x.uid,menge(S,K.VERLIERER_TRINKT),'verlierer');
  if(x.platz===1&&!alleGleich)p.statistik.rundenSiege++;
  erg.push({uid:x.uid,gewinn:x.wert,platz:x.platz,verteilen,trinken:trinkt});
 }
 S.rundenErgebnis=erg;
 ev.push({art:'abrechnung',nr:S.runde,ergebnis:kopie(erg),highroller});
 const erster=erg.filter(e=>e.platz===1);
 if(!alleGleich)log(S,`🏆 Runde ${S.runde}: ${erster.map(e=>name(S,e.uid)).join(' & ')} mit ${erster[0].gewinn>=0?'+':''}${chipsText(erster[0].gewinn)} Chips`,'abrechnung');
 for(const u of alle)if(S.spieler[u].zuVerteilen>0&&verteilBedarf(S,u)<=0)S.spieler[u].zuVerteilen=0;
}
function spielEnde(S,ev){
 const r=rangliste(S);const erste=r.filter(x=>x.platz===1);
 S.sieger=erste.length===1?erste[0].uid:'remis';
 S.phase='ende';S.phaseBis=0;
 ev.push({art:'ende',sieger:S.sieger});
 log(S,S.sieger==='remis'?'Unentschieden an der Spitze!':`👑 ${name(S,S.sieger)} sprengt die Bank!`,'ende');
}
/* Phasenwechsel, wenn die Zeit um ist. */
function weiter(S0,jetzt){
 if(!S0||S0.phase==='ende'||jetzt<S0.phaseBis)return null;
 const S=kopie(S0);const ev=[];const z=zeiten(S);
 if(S.phase==='einlass')rundeStarten(S,ev,jetzt);
 else if(S.phase==='runde'){S.phase='kasse';S.phaseBis=jetzt+z.kasse;ev.push({art:'phase',phase:'kasse'})}
 else if(S.phase==='kasse'){rundeWerten(S,ev);S.phase='abrechnung';S.phaseBis=jetzt+z.abrechnung;ev.push({art:'phase',phase:'abrechnung'})}
 else if(S.phase==='abrechnung'){if(S.runde>=S.runden)spielEnde(S,ev);else rundeStarten(S,ev,jetzt)}
 return{S,ereignisse:ev};
}

/* ---------- Züge ---------- */
function zugFehler(S,uid,e){
 const p=S.spieler[uid];
 if(S.phase==='einlass')return 'Das Casino öffnet gleich';
 if(S.phase==='ende')return 'Die Partie ist vorbei';
 if(typeof e.spiel!=='string'||!e.spiel)return 'Spiel fehlt';
 if(!Number.isInteger(e.einsatz)||e.einsatz<1)return 'Ungültiger Einsatz';
 if(!Number.isInteger(e.gewinn)||e.gewinn<0)return 'Ungültiger Gewinn';
 if(e.einsatz>p.chips)return 'Zu wenig Chips';
 return null;
}
function zugAnwenden(S,ev,uid,e){
 const p=S.spieler[uid];const st=p.statistik;
 const maxQ=S.quoten[e.spiel]||KONST.MAX_QUOTE_STD;
 const gewinn=Math.min(e.gewinn,Math.floor(e.einsatz*maxQ));
 const netto=gewinn-e.einsatz;
 p.chips+=netto;if(p.chips<0)p.chips=0;
 st.zuege++;st.einsatz+=e.einsatz;st.auszahlung+=gewinn;if(netto>st.besterZug)st.besterZug=netto;
 /* Zum Rundengewinn zählt nur, was in DIESER Runde gespielt wurde (Phase runde/kasse). */
 const zaehlt=(S.phase==='runde'||S.phase==='kasse')&&(e.r===undefined||e.r===S.runde);
 if(zaehlt)p.gewinn+=netto;
 const x=e.extra&&typeof e.extra==='object'?e.extra:{};
 ev.push({art:'zug',uid,spiel:e.spiel,station:typeof e.station==='string'?e.station:null,einsatz:e.einsatz,gewinn,netto,
  extra:{jackpot:!!x.jackpot,blackjack:!!x.blackjack,volltreffer:!!x.volltreffer,gross:!!x.gross,null:!!x.null,faktor:typeof x.faktor==='number'?x.faktor:null}});
 if(x.jackpot)st.jackpots++;if(x.blackjack)st.blackjacks++;if(x.volltreffer)st.volltreffer++;
 for(const k of Object.keys(KONST.EXTRA_SCHLUCKE)){
  if(!x[k])continue;const t=KONST.EXTRA_SCHLUCKE[k];
  if(t.verteilen)guthaben(S,ev,uid,t.verteilen,k);
  if(t.trinken)trinken(S,ev,null,uid,menge(S,t.trinken),k);
 }
 if(x.jackpot){ev.push({art:'jackpot',uid,gewinn,station:e.station||null});log(S,`💰 JACKPOT für ${name(S,uid)}: ${chipsText(gewinn)} Chips!`,'jackpot')}
 else if(netto>=2000)log(S,`🤑 ${name(S,uid)} gewinnt ${chipsText(netto)} Chips!`,'gewinn');
 if(p.chips<KONST.MIN_CHIPS){
  p.kredit+=KONST.NOTKREDIT;p.chips+=KONST.NOTKREDIT;p.pleiten++;
  ev.push({art:'pleite',uid,kredit:p.kredit});
  trinken(S,ev,null,uid,menge(S,KONST.PLEITE_TRINKT),'pleite');
  log(S,`💸 ${name(S,uid)} ist pleite – Notkredit über ${KONST.NOTKREDIT} Chips.`,'pleite');
 }
}

/* ---------- Eingaben ---------- */
function eingabe(S0,uid,e){
 if(!S0||!S0.spieler||!S0.spieler[uid])return{fehler:'Du spielst nicht mit'};
 if(!e||typeof e!=='object')return{fehler:'Ungültige Eingabe'};
 const S=kopie(S0);const ev=[];let f=null;
 if(e.art==='zug'){f=zugFehler(S,uid,e);if(!f)zugAnwenden(S,ev,uid,e)}
 else if(e.art==='verteilen'){f=verteilFehler(S,uid,e.an);if(!f)verteilenAusfuehren(S,ev,uid,e.an)}
 else f='Unbekannte Eingabe';
 return f?{fehler:f}:{S,ereignisse:ev};
}

/* ---------- Bots ---------- */
/* Bot verteilt sein Guthaben (zufällig, deterministisch aus dem Stand, verändert S nicht). */
function botGuthaben(S,uid){
 if(!S||S.phase==='einlass')return null;
 const bedarf=verteilBedarf(S,uid);if(bedarf<=0)return null;
 const ziele=andere(S,uid);if(!ziele.length)return null;
 const max=haerte(S).max;const an={};let h=strHash(uid+'|'+S.n+'|'+S.zaehler+'|'+bedarf);
 for(let i=0;i<bedarf;i++){
  for(let k=0;k<ziele.length;k++){
   h=Math.imul(h^(h>>>15),2246822507)>>>0;const u=ziele[(h+k)%ziele.length];
   if(!max||(an[u]||0)<max){an[u]=(an[u]||0)+1;break}
  }
 }
 return Object.keys(an).length?{art:'verteilen',an}:null;
}

/* ---------- Auswertung ---------- */
function rangliste(S){
 return plaetze(ids(S),u=>vermoegen(S.spieler[u])).sort((a,b)=>a.platz-b.platz)
  .map(x=>{const p=S.spieler[x.uid];return{uid:x.uid,platz:x.platz,vermoegen:x.wert,chips:p.chips,kredit:p.kredit}});
}
const EHRUNGEN=[
 {id:'highroller',wert:p=>p.statistik.besterZug},     // größter Einzelgewinn
 {id:'jackpotjaeger',wert:p=>p.statistik.jackpots},
 {id:'pechvogel',wert:p=>p.pleiten},                   // meiste Pleiten
 {id:'wirt',wert:p=>p.verteilt},                       // meiste verteilte Schlucke
 {id:'durstig',wert:p=>p.getrunken},                   // meiste getrunkene Schlucke
 {id:'zocker',wert:p=>p.statistik.einsatz}             // meiste Chips eingesetzt
];
function ehrungen(S){
 const r=[];
 for(const h of EHRUNGEN){
  const w=ids(S).map(u=>[u,h.wert(S.spieler[u])||0]);const max=Math.max(...w.map(x=>x[1]));
  if(max>0)r.push({id:h.id,uids:w.filter(x=>x[1]===max).map(x=>x[0]),wert:max});
 }
 return r;
}

const CCLogik={KONST,GRUENDE,EHRUNGEN,neuesSpiel,eingabe,weiter,vermoegen,verteilBedarf,botGuthaben,
 rangliste,ehrungen,zufall,chipsText};
if(typeof module!=='undefined'&&module.exports)module.exports=CCLogik;else root.CCLogik=CCLogik;
})(this);
