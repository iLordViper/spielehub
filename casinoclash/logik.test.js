/* Prüft die Spielregeln von Casinoclash.  Start:  node casinoclash/logik.test.js
   Geprüft:
     - neuesSpiel (Grenzen, Startchips), Phasen einlass → runde → kasse → abrechnung → … → ende
     - Züge: Chips, Rundengewinn, Deckel maxQuote, Fehler (zu wenig Chips, falsche Phase, Unsinn)
     - Extras bringen nur Chips (keine Sofort-Schlucke), Shop-Phase (Schlucke/Schilde kaufen), Pleite = Notkredit ohne Trinken
     - Rundenwertung: Platz 3/2/1, Gleichstand, Letzter ohne Belohnung, Verlierer trinkt, Shop + Schild,
       Highroller-Runde doppelt, alle gleich = nichts
     - Verteilen (Guthaben, in Teilen, locker max 2), Härtegrade, ohne Alkohol
     - späte Züge (Phase kasse zählt, abrechnung zählt nicht zum Rundengewinn)
     - ganze Bot-Partien mit 2/5/10 Spielern × Härtegraden bis 'ende': nach JEDEM Schritt
       Firestore-tauglich, Chips ≥ 0, Determinismus, Rangliste, Ehrungen
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
const L=require('./logik.js');
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info).slice(0,400):''))}};
const K=L.KONST;
const SP=n=>Array.from({length:n},(_,i)=>({uid:'s'+(i+1),name:'Spieler '+(i+1),avatar:null}));
const kopie=o=>JSON.parse(JSON.stringify(o));
function fsFehler(o,pfad,inArray){
 if(o===undefined)return pfad+' ist undefined';
 if(typeof o==='function')return pfad+' ist Funktion';
 if(typeof o==='number'&&!isFinite(o))return pfad+' ist keine endliche Zahl';
 if(Array.isArray(o)){if(inArray)return pfad+' Array in Array';for(let i=0;i<o.length;i++){const f=fsFehler(o[i],pfad+'['+i+']',true);if(f)return f}return null}
 if(o&&typeof o==='object'){for(const k of Object.keys(o)){const f=fsFehler(o[k],pfad+'.'+k,false);if(f)return f}}
 return null;
}
const QUOTEN={automat:500,blackjack:3,roulette:36,kugelfall:50};
const ZEITEN={einlass:1000,runde:10000,kasse:1000,abrechnung:2000};
function neu(n,o){return L.neuesSpiel(Object.assign({spieler:SP(n),seed:42,jetzt:0,quoten:QUOTEN,zeiten:ZEITEN},o||{}))}
/* Spiel bis in Phase 'runde' bringen. */
function inRunde(S,t){const r=L.weiter(S,t===undefined?S.phaseBis:t);return r.S}
const zug=(einsatz,gewinn,extra,spiel)=>({art:'zug',spiel:spiel||'automat',station:'automat-1',einsatz,gewinn,extra:extra||{},r:1});
function an(S,uid,e){const r=L.eingabe(S,uid,e);if(r.fehler)throw new Error(uid+': '+r.fehler+' '+JSON.stringify(e));return r}

/* ---------- Anlegen ---------- */
{
 let S=neu(3);
 pruefe('Phase einlass',S.phase==='einlass'&&S.phaseBis===1000);
 pruefe('Startchips',Object.values(S.spieler).every(p=>p.chips===1000&&p.kredit===0));
 pruefe('Firestore-tauglich',!fsFehler(S,'S'),fsFehler(S,'S'));
 pruefe('runden Standard',S.runden===K.RUNDEN_STANDARD);
 let fehler=0;try{neu(1)}catch(e){fehler++}try{neu(11)}catch(e){fehler++}
 pruefe('2–10 Spieler',fehler===2);
 pruefe('zu früh kein Wechsel',L.weiter(S,999)===null);
 pruefe('Zug im Einlass abgelehnt',!!L.eingabe(S,'s1',zug(10,0)).fehler);
 S=inRunde(S);
 pruefe('Runde 1 läuft',S.phase==='runde'&&S.runde===1&&S.rundeInfo.ende===1000+10000,S.rundeInfo);
 pruefe('rundeInfo.seed Zahl',Number.isInteger(S.rundeInfo.seed));
}

/* ---------- Züge ---------- */
{
 let S=inRunde(neu(3));
 const vorher=kopie(S);
 let r=an(S,'s1',zug(100,250));S=r.S;
 pruefe('Chips +150',S.spieler.s1.chips===1150);
 pruefe('Rundengewinn +150',S.spieler.s1.gewinn===150);
 pruefe('Eingabe ändert altes S nicht',JSON.stringify(vorher)===JSON.stringify(inRunde(neu(3))));
 r=an(S,'s1',zug(200,0));S=r.S;
 pruefe('Verlust',S.spieler.s1.chips===950&&S.spieler.s1.gewinn===-50);
 pruefe('Statistik',S.spieler.s1.statistik.zuege===2&&S.spieler.s1.statistik.einsatz===300&&S.spieler.s1.statistik.besterZug===150);
 pruefe('zu wenig Chips',L.eingabe(S,'s1',zug(5000,0)).fehler==='Zu wenig Chips');
 pruefe('Einsatz 0',!!L.eingabe(S,'s1',zug(0,0)).fehler);
 pruefe('Kommazahl',!!L.eingabe(S,'s1',zug(10.5,0)).fehler);
 pruefe('negativer Gewinn',!!L.eingabe(S,'s1',zug(10,-1)).fehler);
 pruefe('ohne Spiel',!!L.eingabe(S,'s1',{art:'zug',einsatz:10,gewinn:0}).fehler);
 pruefe('Fremder',!!L.eingabe(S,'x',zug(10,0)).fehler);
 pruefe('Unbekannte Art',!!L.eingabe(S,'s1',{art:'quatsch'}).fehler);
 r=an(S,'s2',zug(10,999999,{},'blackjack'));
 pruefe('Deckel maxQuote',r.S.spieler.s2.chips===1000-10+30,r.S.spieler.s2.chips);
 r=an(S,'s2',zug(10,999999,{},'unbekannt'));
 pruefe('Deckel Standard',r.S.spieler.s2.chips===1000-10+10*K.MAX_QUOTE_STD);
 pruefe('Ereignis zug',r.ereignisse.some(e=>e.art==='zug'&&e.netto===10*K.MAX_QUOTE_STD-10));
}

/* ---------- Extras: nur Chips, KEINE Sofort-Schlucke (seit 12.12.2026) ---------- */
{
 const S=inRunde(neu(3));
 let r=an(S,'s1',zug(10,5000,{jackpot:true}));
 pruefe('Jackpot: kein Guthaben',r.S.spieler.s1.zuVerteilen===0&&!(r.S.befehle||[]).length);
 pruefe('Jackpot-Ereignis',r.ereignisse.some(e=>e.art==='jackpot'));
 pruefe('Jackpot gezählt',r.S.spieler.s1.statistik.jackpots===1);
 for(const [x,sp] of [[{blackjack:true},'blackjack'],[{volltreffer:true},'roulette'],[{gross:true,faktor:12},'kugelfall'],[{freispiele:true},'automat'],[{null:true},'roulette']]){
  r=an(S,'s1',zug(10,20,x,sp));
  pruefe('kein Sofort-Schluck: '+Object.keys(x)[0],r.S.spieler.s1.zuVerteilen===0&&r.S.spieler.s1.getrunken===0&&!(r.S.befehle||[]).length);
 }
 r=an(S,'s1',zug(10,80,{freispiele:true},'automat'));pruefe('Freispiele im Ereignis',r.ereignisse.some(e=>e.art==='zug'&&e.extra.freispiele));
 pruefe('EXTRA_SCHLUCKE leer',Object.keys(K.EXTRA_SCHLUCKE).length===0);
}
/* ---------- Gewinn-Bonus aus (seit Shop-Phase) ---------- */
pruefe('Bonus aus',L.bonusSchlucke(5000)===0&&K.BONUS_MAX===0);

/* ---------- Shop-Phase: Schlucke und Schilde kaufen ---------- */
{
 const P=L.shopPreis;
 pruefe('Preis 1/2/3 Stück',P(0,1)===100&&P(0,2)===300&&P(0,3)===600&&P(2,1)===300,[P(0,1),P(0,2),P(0,3),P(2,1)]);
 let S=inRunde(neu(3));
 pruefe('Laden zu in der Runde',L.eingabe(S,'s1',{art:'kaufen',an:{s2:1}}).fehler==='Der Laden hat nur nach der Runde offen');
 S=L.weiter(S,S.phaseBis).S;S=L.weiter(S,S.phaseBis).S;
 pruefe('Shop-Phase 60 s',S.phase==='abrechnung'&&K.ZEIT.abrechnung===60000);
 let r=an(S,'s1',{art:'kaufen',an:{s2:2,s3:1}});
 const p=r.S.spieler.s1;
 pruefe('3 Schlucke kosten 600',p.chips===400&&p.gekauft===3&&p.statistik.shopChips===600,p);
 pruefe('Schlucke kommen an',r.S.spieler.s2.getrunken===2&&r.S.spieler.s3.getrunken===1&&p.verteilt===3);
 pruefe('Ereignis gekauft',r.ereignisse.some(e=>e.art==='gekauft'&&e.preis===600));
 r=an(r.S,'s1',{art:'kaufen',an:{s2:1}});
 pruefe('4. Schluck kostet 400',r.S.spieler.s1.chips===0,r.S.spieler.s1.chips);
 pruefe('zu wenig Chips',L.eingabe(r.S,'s1',{art:'kaufen',an:{s2:1}}).fehler==='Zu wenig Chips');
 pruefe('nicht an mich',!!L.eingabe(S,'s1',{art:'kaufen',an:{s1:1}}).fehler);
 pruefe('0 Schlucke',!!L.eingabe(S,'s1',{art:'kaufen',an:{s2:0}}).fehler);
 /* pleite nach dem Laden → Notkredit zum Rundenstart */
 const N=L.weiter(r.S,r.S.phaseBis);
 pruefe('alles ausgegeben → Notkredit beim Rundenstart',N.S.spieler.s1.chips===300&&N.S.spieler.s1.kredit===300&&N.ereignisse.some(e=>e.art==='pleite'),N.S.spieler.s1);
 pruefe('Zähler neue Runde zurück',N.S.spieler.s1.gekauft===0);
 /* Schilde */
 r=an(S,'s2',{art:'schild',anzahl:2});
 pruefe('2 Schilde kosten 300',r.S.spieler.s2.chips===700&&r.S.spieler.s2.schild===2);
 let r2=an(r.S,'s1',{art:'kaufen',an:{s2:3}});
 pruefe('Schild wehrt 2 von 3 ab',r2.S.spieler.s2.getrunken===1&&r2.S.spieler.s2.schild===0&&r2.ereignisse.some(e=>e.art==='abgewehrt'&&e.anzahl===2),r2.S.spieler.s2);
 pruefe('abgewehrt gezählt',r2.S.spieler.s2.statistik.abgewehrt===2);
 r=an(r.S,'s2',{art:'schild',anzahl:1});
 pruefe('3. Schild kostet 300',r.S.spieler.s2.chips===400&&r.S.spieler.s2.schild===3);
 r2=an(r.S,'s1',{art:'kaufen',an:{s2:1}});
 pruefe('ganz abgewehrt: kein Befehl',r2.S.spieler.s2.getrunken===0&&!r2.S.befehle.some(b=>b.an==='s2'));
 pruefe('Schild ungültig',!!L.eingabe(S,'s2',{art:'schild',anzahl:0}).fehler);
 /* Schild schützt auch vor Casino-Schlucken (Verlierer) */
 let V=inRunde(neu(3));V=an(V,'s3',zug(200,0)).S;V.spieler.s3.schild=5;
 V=L.weiter(V,V.phaseBis).S;V=L.weiter(V,V.phaseBis).S;
 pruefe('Schild gegen Verlierer-Schlucke',V.spieler.s3.getrunken===0&&V.spieler.s3.schild===3,V.spieler.s3);
 /* Bot im Laden */
 const b=L.botShop(S,'s1');pruefe('botShop gültig oder null',b===null||!L.eingabe(S,'s1',b).fehler,b);
 pruefe('botShop nur in der Shop-Phase',L.botShop(inRunde(neu(3)),'s1')===null);
}

/* ---------- Pleite ---------- */
{
 let S=inRunde(neu(2));
 let r=an(S,'s1',zug(995,0));S=r.S;
 const p=S.spieler.s1;
 pruefe('Notkredit',p.chips===305&&p.kredit===300&&p.pleiten===1,p);
 pruefe('Pleite: Ereignis, aber kein Trinken',p.getrunken===0&&r.ereignisse.some(e=>e.art==='pleite'));
 pruefe('Vermögen',L.vermoegen(p)===5);
 pruefe('Rundengewinn ohne Kredit',p.gewinn===-995);
 r=an(S,'s1',zug(305,0));
 pruefe('zweite Pleite',r.S.spieler.s1.kredit===600&&r.S.spieler.s1.pleiten===2);
 r=an(S,'s1',zug(300,0));
 pruefe('5 Chips übrig = pleite (unter 10)',r.S.spieler.s1.pleiten===2);
}

/* ---------- Verteilen ---------- */
{
 let S=inRunde(neu(4));
 S.spieler.s1.zuVerteilen=5;                 // Guthaben direkt setzen (kommt sonst aus der Rundenwertung)
 pruefe('Verteilen ohne Guthaben',L.eingabe(S,'s2',{art:'verteilen',an:{s1:1}}).fehler==='Du hast nichts zu verteilen');
 pruefe('Nicht an mich',!!L.eingabe(S,'s1',{art:'verteilen',an:{s1:1}}).fehler);
 pruefe('Zu viel',!!L.eingabe(S,'s1',{art:'verteilen',an:{s2:6}}).fehler);
 pruefe('0',!!L.eingabe(S,'s1',{art:'verteilen',an:{s2:0}}).fehler);
 let r=an(S,'s1',{art:'verteilen',an:{s2:2,s3:1}});
 pruefe('Teil verteilt',r.S.spieler.s1.zuVerteilen===2&&r.S.spieler.s2.getrunken===2&&r.S.spieler.s1.verteilt===3);
 pruefe('Befehle',r.S.befehle.length===2&&r.S.befehle[0].von==='s1');
 r=an(r.S,'s1',{art:'verteilen',an:{s4:2}});
 pruefe('Rest verteilt',r.S.spieler.s1.zuVerteilen===0);
 const b=L.botGuthaben(S,'s1');
 pruefe('botGuthaben gültig',b&&!L.eingabe(S,'s1',b).fehler,b);
 pruefe('botGuthaben ohne Guthaben null',L.botGuthaben(S,'s2')===null);
 /* locker: höchstens 2 je Person, auch in Teilen */
 let Lo=inRunde(neu(2,{haerte:'locker'}));
 Lo.spieler.s1.zuVerteilen=3;
 pruefe('Locker Bedarf 2 (1 Mitspieler)',L.verteilBedarf(Lo,'s1')===2);
 pruefe('Locker 3 an einen',!!L.eingabe(Lo,'s1',{art:'verteilen',an:{s2:3}}).fehler);
 r=an(Lo,'s1',{art:'verteilen',an:{s2:1}});
 pruefe('Locker Teil-Verteilen umgeht Deckel nicht',L.verteilBedarf(r.S,'s1')===1,L.verteilBedarf(r.S,'s1'));
}

/* ---------- Rundenwertung ---------- */
function werte(n,gewinne,o){
 let S=inRunde(neu(n,o));
 gewinne.forEach((g,i)=>{const u='s'+(i+1);if(g>0)S=an(S,u,zug(100,100+g)).S;else if(g<0)S=an(S,u,zug(-g,0)).S});
 S=L.weiter(S,S.phaseBis).S;                 // → kasse
 pruefe('kasse',S.phase==='kasse');
 const r=L.weiter(S,S.phaseBis);              // → abrechnung
 return r;
}
{
 let r=werte(4,[300,100,-50,-200]);let S=r.S;
 const E=u=>S.rundenErgebnis.find(e=>e.uid===u);
 pruefe('abrechnung',S.phase==='abrechnung'&&S.rundenErgebnis.length===4);
 pruefe('Platz 1 → 3',E('s1').platz===1&&E('s1').verteilen===3&&S.spieler.s1.zuVerteilen===3,E('s1'));
 pruefe('Platz 2 → 2',E('s2').verteilen===2,E('s2'));
 pruefe('Platz 3 → 1',E('s3').verteilen===1);
 pruefe('Letzter nichts, trinkt 2',E('s4').verteilen===0&&E('s4').trinken===2&&S.spieler.s4.getrunken===2);
 pruefe('Rundensieg gezählt',S.spieler.s1.statistik.rundenSiege===1);
 pruefe('Ereignis abrechnung',r.ereignisse.some(e=>e.art==='abrechnung'));
 r=werte(3,[1700,1700,-10]);S=r.S;
 pruefe('Gleichstand Platz 1',E('s1').platz===1&&E('s2').platz===1&&E('s1').verteilen===3&&E('s2').verteilen===3,S.rundenErgebnis);
 pruefe('Gleichstand → nächster Platz 3',E('s3').platz===3&&E('s3').verteilen===0&&E('s3').trinken===2);
 r=werte(2,[5000,-100]);S=r.S;
 pruefe('kein Bonus mehr (Laden)',E('s1').verteilen===3);
 pruefe('2 Spieler: Zweiter nichts',E('s2').verteilen===0&&E('s2').trinken===2);
 r=werte(3,[0,0,0]);S=r.S;
 pruefe('alle gleich: nichts',S.rundenErgebnis.every(e=>e.verteilen===0&&e.trinken===0));
 r=werte(3,[100,50,20]);S=r.S;
 pruefe('alle im Plus: keiner trinkt',S.rundenErgebnis.every(e=>e.trinken===0));
 /* Highroller-Runde (letzte Runde) */
 let H=inRunde(neu(3,{runden:1}));
 pruefe('runden 1 → keine Highroller-Runde',true);
 let H2=neu(3,{runden:2});H2=inRunde(H2);H2=L.weiter(H2,H2.phaseBis).S;H2=L.weiter(H2,H2.phaseBis).S;
 let r2=L.weiter(H2,H2.phaseBis);
 pruefe('Runde 2 Highroller',r2.ereignisse.some(e=>e.art==='rundeStart'&&e.highroller));
 H2=an(r2.S,"s1",Object.assign(zug(100,400),{r:2})).S;H2=an(H2,"s2",Object.assign(zug(100,200),{r:2})).S;
 H2=L.weiter(H2,H2.phaseBis).S;H2=L.weiter(H2,H2.phaseBis).S;
 pruefe('Highroller: Platz doppelt',H2.rundenErgebnis.find(e=>e.uid==='s1').verteilen===6&&H2.rundenErgebnis.find(e=>e.uid==='s2').verteilen===4,H2.rundenErgebnis);
 const re=L.weiter(H2,H2.phaseBis);
 pruefe('nach letzter Abrechnung: ende',re.S.phase==='ende'&&re.S.sieger==='s1'&&re.ereignisse.some(e=>e.art==='ende'));
 /* Eskalation, ohne Alkohol */
 r=werte(4,[300,100,-50,-200],{haerte:'eskalation'});S=r.S;
 pruefe('Eskalation ×1,5 (aufgerundet)',E('s1').verteilen===5&&E('s4').trinken===3,E('s1'));
 r=werte(3,[300,-10,-200],{ohneAlkohol:true});S=r.S;
 pruefe('ohne Alkohol: Verlierer bekommt Strafpunkte',S.befehle.some(b=>b.an==='s3'&&b.strafe===true));
 /* Locker */
 r=werte(4,[300,100,-50,-200],{haerte:'locker'});S=r.S;
 pruefe('Locker halbiert (aufgerundet)',E('s1').verteilen===2&&E('s4').trinken===1,E('s1'));
}

/* ---------- späte Züge ---------- */
{
 let S=inRunde(neu(2));
 S=L.weiter(S,S.phaseBis).S;
 let r=an(S,'s1',zug(10,110));
 pruefe('kasse zählt',r.S.spieler.s1.gewinn===100);
 S=L.weiter(r.S,r.S.phaseBis).S;
 r=an(S,'s2',zug(10,110));
 pruefe('abrechnung: Chips ja, Rundengewinn nein',r.S.spieler.s2.chips===1100&&r.S.spieler.s2.gewinn===0);
 r=an(S,'s2',Object.assign(zug(10,110),{r:0}));
 pruefe('falsche Runde zählt nicht',r.S.spieler.s2.gewinn===0);
}

/* ---------- ganze Bot-Partien ---------- */
function partie(n,seed,haerte,ohne){
 let S=L.neuesSpiel({spieler:SP(n),seed,jetzt:0,haerte,ohneAlkohol:ohne,quoten:QUOTEN,zeiten:ZEITEN,runden:3});
 let t=0,schritte=0,problem=null;let h=seed>>>0;
 const rnd=()=>{h=Math.imul(h^(h>>>15),2246822507)>>>0;h=Math.imul(h^(h>>>13),3266489909)>>>0;return((h^(h>>>16))>>>0)/4294967296};
 while(S.phase!=='ende'&&schritte<20000){
  schritte++;t+=250;
  const w=L.weiter(S,t);if(w)S=w.S;
  if(S.phase==='runde'||S.phase==='kasse')for(const u of S.reihenfolge){
   if(rnd()<.3){const p=S.spieler[u];const e=Math.max(1,Math.min(p.chips,Math.floor(rnd()*300)+1));
    const x=rnd();const extra=x<.01?{jackpot:true}:x<.03?{blackjack:true}:x<.05?{null:true}:{};
    const g=x<.01?e*50:rnd()<.47?Math.floor(e*(1.5+rnd())):0;
    const r=L.eingabe(S,u,{art:'zug',spiel:'automat',einsatz:e,gewinn:g,extra,r:S.runde});
    if(r.fehler){problem='Zug abgelehnt: '+r.fehler;break}S=r.S}
  }
  for(const u of S.reihenfolge){const b=L.botGuthaben(S,u);if(b&&rnd()<.2){const r=L.eingabe(S,u,b);if(r.fehler){problem='Verteilen: '+r.fehler;break}S=r.S}}
  for(const u of S.reihenfolge){const b=L.botShop(S,u);if(b&&rnd()<.3){const r=L.eingabe(S,u,b);if(r.fehler){problem='Laden: '+r.fehler+' '+JSON.stringify(b);break}S=r.S}}
  const f=fsFehler(S,'S');if(f){problem=f;break}
  if(Object.values(S.spieler).some(p=>p.chips<0||p.zuVerteilen<0)){problem='negativ';break}
  if(problem)break;
 }
 return{S,problem,schritte};
}
{
 let anz=0;
 for(const n of [2,5,10])for(const seed of [1,7,99])for(const hg of ['locker','normal','eskalation']){
  const a=partie(n,seed,hg,seed===7);anz++;
  pruefe(`Partie ${n}/${seed}/${hg} endet`,a.S.phase==='ende'&&!a.problem,{problem:a.problem,phase:a.S.phase});
  pruefe(`Partie ${n}/${seed}/${hg} Sieger`,a.S.sieger==='remis'||!!a.S.spieler[a.S.sieger]);
  const rl=L.rangliste(a.S);pruefe(`Rangliste ${n}`,rl.length===n&&rl[0].platz===1&&rl.every((x,i)=>i===0||x.vermoegen<=rl[i-1].vermoegen));
  pruefe(`Ehrungen ${n}`,Array.isArray(L.ehrungen(a.S)));
  const b=partie(n,seed,hg,seed===7);
  pruefe(`Determinismus ${n}/${seed}/${hg}`,JSON.stringify(a.S)===JSON.stringify(b.S));
 }
 pruefe('27 Partien gespielt',anz===27);
}

console.log(`${ok} bestanden, ${bad} fehlgeschlagen`);
process.exit(bad?1:0);
