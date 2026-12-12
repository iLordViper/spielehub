/* Prüft die Spielleitung von Casinoclash (leiter.js).  Start:  node casinoclash/leiter.test.js
   Geprüft:
     - startPatch: Status, Figuren für alle, Spielstand, Leitung
     - ganze Partien im Takt (450 ms) mit 1 echten Spieler + Bots bis 'fertig':
       Eingaben genau einmal und in Reihenfolge, Chips stimmen, Bots laufen und spielen,
       Schreib-Abstände (sparsam!), Herzschlag, Ereignis-Pakete (höchstens 6),
       Firestore-taugliche Patches, Figuren der Bots bleiben auf freien Feldern
     - Lage-Übernahme nur bei neuem „at“, verlassene Spieler verlieren ihre Figur
     - neuerLeiter / uebernehmen-Regeln, verbuchen genau einmal, Punkte-Deckel
     - leiten() mit DemoDB (Transaktion: seq passt / passt nicht)
   Die Casino-Spiele (spiele/*.js) werden mitgeladen, wenn sie da sind – dann spielen die
   Bots mit def.bot(), sonst mit dem Münzwurf-Ersatz aus leiter.js. Beides wird geprüft.
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
'use strict';
const fs=require('fs'),path=require('path');
globalThis.CCLogik=require('./logik.js');
globalThis.CCKarte=require('./karte.js');
const CL=require('./leiter.js');
const L=globalThis.CCLogik,KA=globalThis.CCKarte;
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info).slice(0,400):''))}};
const kopie=o=>JSON.parse(JSON.stringify(o));
function fsFehler(o,pfad,inArray){
 if(o===undefined)return pfad+' ist undefined';
 if(typeof o==='function')return pfad+' ist Funktion';
 if(typeof o==='number'&&!isFinite(o))return pfad+' ist keine endliche Zahl';
 if(Array.isArray(o)){if(inArray)return pfad+' Array in Array';for(let i=0;i<o.length;i++){const f=fsFehler(o[i],pfad+'['+i+']',true);if(f)return f}return null}
 if(o&&typeof o==='object'){for(const k of Object.keys(o)){const f=fsFehler(o[k],pfad+'.'+k,false);if(f)return f}}
 return null;
}

/* Casino-Spiele laden, falls vorhanden (Reihenfolge wie im Browser). */
function spieleLaden(){
 const reg=path.join(__dirname,'spiele','register.js');if(!fs.existsSync(reg))return null;
 try{
  const SP=require(reg);globalThis.CCSpiele=globalThis.CCSpiele||SP;
  for(const f of ['automat','blackjack','roulette','kugelfall']){const p=path.join(__dirname,'spiele',f+'.js');if(fs.existsSync(p))require(p)}
  const S=globalThis.CCSpiele;return S&&S.liste&&S.liste().length?S:null;
 }catch(e){console.log('Hinweis: Spiele nicht ladbar ('+e.message+') – Bots nutzen den Ersatz.');return null}
}

const ZEITEN={einlass:2000,runde:30000,kasse:1500,abrechnung:12000};   // abrechnung = Shop-Phase
function raum(nBots,o){
 const players=['ich',...Array.from({length:nBots},(_,i)=>'bot-'+i)];
 const info={};players.forEach((u,i)=>info[u]={name:u==='ich'?'Ich':'Bot '+i,avatar:null});
 return Object.assign({id:'r'+nBots,host:'ich',leiter:'ich',players,info,status:'lobby',weg:[],einst:{runden:3,haerte:'normal',ohneAlkohol:false}},o||{});
}

/* ---------- startPatch ---------- */
{
 const R=raum(4);const p=CL.startPatch(R,{jetzt:1000,seed:7,quoten:{automat:500},zeiten:ZEITEN});
 pruefe('start: status laeuft',p.status==='laeuft');
 pruefe('start: Figur für alle',Object.keys(p.fig).length===5,Object.keys(p.fig));
 pruefe('start: Figuren auf freien Feldern',Object.values(p.fig).every(f=>KA.frei(f.x,f.y)),p.fig);
 pruefe('start: Spielstand mit 5 Spielern',Object.keys(p.spiel.spieler).length===5);
 pruefe('start: Leitung = Host',p.leiter==='ich'&&p.leiterZeit===1000);
 pruefe('start: Firestore-tauglich',!fsFehler(p,'patch'),fsFehler(p,'patch'));
 const R2=raum(2,{weg:['bot-1']});const p2=CL.startPatch(R2,{jetzt:0,seed:1,zeiten:ZEITEN});
 pruefe('start: wer weg ist, spielt nicht mit',!p2.spiel.spieler['bot-1']&&!p2.fig['bot-1']);
}

/* ---------- ganze Partie im Takt ---------- */
function partie(nBots,seed,mitSpielen){
 const R0=raum(nBots);let R=Object.assign(kopie(R0),CL.startPatch(R0,{jetzt:0,seed,quoten:{automat:500,blackjack:3,roulette:36,kugelfall:50},zeiten:ZEITEN}));
 R.seq=1;
 const mem=CL.neuerSpeicher();const bots=R.players.filter(CL.istBot);
 const liste=[];let n=0;let gesendet=0;let netto=0;const schreibZeiten=[];let maxEv=0;let fsF=null;let figAusserhalb=null;
 let lageAt=0,lage={x:R.fig.ich.x,y:R.fig.ich.y,vx:0,vy:0,tun:''};
 let rng=seed>>>0;const zufall=()=>{rng=(rng*1103515245+12345)>>>0;return rng/4294967296};
 let jetzt=0;let ende=false;let schritte=0;const phasen=[];
 while(!ende&&schritte<4000){
  jetzt+=450;schritte++;
  const S=R.spiel;
  /* echter Spieler: alle ~2 s ein Zug in der Runde, ab und zu laufen, Guthaben verteilen */
  if(S.phase==='runde'&&jetzt-gesendet>=2000){
   gesendet=jetzt;const p=S.spieler.ich;const off=liste.reduce((a,x)=>a+(x.e.art==='zug'?x.e.gewinn-x.e.einsatz:0),0);
   const chips=p.chips+off;
   if(chips>=10){const e=Math.min(chips,10+Math.floor(zufall()*40));const g=zufall()<.45?e*2:0;n++;liste.push({n,e:{art:'zug',spiel:'automat',station:'x',einsatz:e,gewinn:g,extra:{},r:S.runde}});netto+=g-e}
   lage={x:lage.x,y:lage.y,vx:zufall()<.5?1:0,vy:0,tun:''};lageAt=jetzt;
  }
  const bed=L.verteilBedarf(S,'ich');
  if(bed>0&&!liste.some(x=>x.e.art==='verteilen')){n++;liste.push({n,e:{art:'verteilen',an:{'bot-0':bed}}})}
  const akt={ich:{l:liste.slice(),lage,at:lageAt}};
  const r=CL.takt(R,akt,jetzt,{bots,mem,dt:.45});
  if(r){
   const f=fsFehler(r.patch,'patch');if(f&&!fsF)fsF=f;
   R=Object.assign({},R,r.patch);mem.letzte=jetzt;schreibZeiten.push({t:jetzt,phase:!!r.ereignisse.some(e=>/runde|kasse|abrechnung|ende/.test(e.art)),eilig:!!r.patch.verarbeitet});
   maxEv=Math.max(maxEv,(R.ev||[]).length);
   const v=(R.verarbeitet||{}).ich||0;for(let i=liste.length-1;i>=0;i--)if(liste[i].n<=v)liste.splice(i,1);
   for(const [u,fg] of Object.entries(R.fig||{}))if(CL.istBot(u)&&!KA.frei(fg.x,fg.y)&&!figAusserhalb)figAusserhalb={u,fg};
  }
  if(!phasen.length||phasen[phasen.length-1]!==R.spiel.phase)phasen.push(R.spiel.phase);
  if(R.status==='fertig')ende=true;
 }
 return{R,schritte,schreibZeiten,maxEv,fsF,figAusserhalb,netto,phasen,jetzt,liste,mitSpielen};
}

function partieTesten(tag,nBots,seed){
 const e=partie(nBots,seed);const R=e.R,S=R.spiel;
 pruefe(tag+' endet mit status fertig',R.status==='fertig',{phase:S.phase,schritte:e.schritte});
 pruefe(tag+' Gewinner gesetzt',R.winner===S.sieger&&!!R.winner);
 pruefe(tag+' Phasen in richtiger Reihenfolge',e.phasen.join(',').startsWith('einlass,runde,kasse,abrechnung,runde'),e.phasen);
 pruefe(tag+' alle Eingaben verarbeitet',e.liste.length===0,e.liste);
 pruefe(tag+' Firestore-taugliche Patches',!e.fsF,e.fsF);
 pruefe(tag+' höchstens 6 Ereignis-Pakete',e.maxEv<=6,e.maxEv);
 pruefe(tag+' Bot-Figuren auf freien Feldern',!e.figAusserhalb,e.figAusserhalb);
 const p=S.spieler.ich;
 pruefe(tag+' meine Chips stimmen (Start + Netto, ohne Pleite)',p.pleiten>0||p.chips===1000+e.netto,{chips:p.chips,netto:e.netto,pleiten:p.pleiten});
 pruefe(tag+' meine Züge gezählt',p.statistik.zuege>5,p.statistik.zuege);
 const botZuege=Object.values(S.spieler).filter(x=>CL.istBot(x.uid)).map(x=>x.statistik.zuege);
 pruefe(tag+' jeder Bot hat gespielt',botZuege.every(z=>z>0),botZuege);
 const laden=Object.values(S.spieler).reduce((n,x)=>n+x.statistik.gekauft+x.statistik.schilde,0);
 pruefe(tag+' Bots kaufen im Laden (Schlucke/Schilde)',laden>0,laden);
 /* Schreib-Abstände: normale Schreibvorgänge ≥ 3 s, eilige ≥ 0,8 s, Phasenwechsel sofort */
 let zuKnapp=null;for(let i=1;i<e.schreibZeiten.length;i++){const a=e.schreibZeiten[i-1],b=e.schreibZeiten[i];if(b.t-a.t<800&&!b.phase&&!zuKnapp)zuKnapp={a,b}}
 pruefe(tag+' kein Schreiben schneller als 0,8 s (außer Phasenwechsel)',!zuKnapp,zuKnapp);
 const proMin=e.schreibZeiten.length/(e.jetzt/60000);
 pruefe(tag+' sparsam: höchstens 30 Schreibvorgänge pro Minute',proMin<=30,Math.round(proMin));
 let luecke=0;for(let i=1;i<e.schreibZeiten.length;i++)luecke=Math.max(luecke,e.schreibZeiten[i].t-e.schreibZeiten[i-1].t);
 pruefe(tag+' Herzschlag: nie länger als 8,5 s still',luecke<=8500,luecke);
 /* verbuchen */
 const v1=CL.verbuchen(null,R,'ich');
 pruefe(tag+' verbuchen liefert Ergebnis',v1&&v1.erg.pts>=30&&v1.erg.pts<=120&&v1.stand.spiele===1,v1&&v1.erg);
 pruefe(tag+' verbuchen nur einmal',CL.verbuchen(v1.stand,R,'ich')===null);
 pruefe(tag+' Sieger bekommt 5 Münzen',S.sieger!=='ich'||v1.erg.coins===5);
 return e;
}

const SPIELE=spieleLaden();
console.log(SPIELE?'Casino-Spiele geladen: '+SPIELE.liste().map(d=>d.id).join(', '):'Casino-Spiele fehlen noch – Bots nutzen den Ersatz.');
partieTesten('[ohne Spiele 1+3]',3,11);
if(SPIELE){
 partieTesten('[mit Spielen 1+4]',4,12);
 partieTesten('[mit Spielen 1+9]',9,13);
}else{
 const merk=globalThis.CCSpiele;delete globalThis.CCSpiele;partieTesten('[ohne Spiele 1+9]',9,13);globalThis.CCSpiele=merk;
}

/* ---------- Lage, Verlassen ---------- */
{
 const R0=raum(1);let R=Object.assign(kopie(R0),CL.startPatch(R0,{jetzt:0,seed:3,zeiten:ZEITEN}));R.seq=1;
 const mem=CL.neuerSpeicher();
 let r=CL.takt(R,{ich:{l:[],lage:{x:5,y:5,vx:1,vy:0,tun:''},at:111}},9000,{mem});
 pruefe('lage: neue Lage wird übernommen',r&&r.patch.fig&&r.patch.fig.ich.x===5&&r.patch.fig.ich.vx===1,r&&r.patch.fig);
 R=Object.assign({},R,r.patch);mem.letzte=9000;
 r=CL.takt(R,{ich:{l:[],lage:{x:6,y:5,vx:1,vy:0,tun:''},at:111}},12500,{mem});
 pruefe('lage: gleiches „at“ → nichts Neues',!r||!r.patch.fig);
 R.weg=['bot-0'];
 r=CL.takt(R,{},20000,{mem});
 pruefe('verlassen: Figur verschwindet',r&&r.patch.fig&&!r.patch.fig['bot-0'],r&&r.patch.fig);
 pruefe('kein Takt außerhalb laufender Partie',CL.takt(Object.assign({},R,{status:'fertig'}),{},30000,{mem})===null);
}

/* ---------- Leiterwechsel ---------- */
{
 const R={status:'laeuft',players:['a','b','bot-1','c'],weg:[],leiter:'a',leiterZeit:1000,leiterSeit:0};
 pruefe('leiter: alles gut → niemand',CL.neuerLeiter(R,5000)===null);
 pruefe('leiter: hängt → der Nächste',CL.neuerLeiter(R,1000+CL.ZEIT.leiterFrist+1)==='b');
 pruefe('leiter: weg → erster Aktive',CL.neuerLeiter(Object.assign({},R,{weg:['a']}),2000)==='b');
 pruefe('leiter: Bots leiten nie',CL.neuerLeiter(Object.assign({},R,{leiter:'c',players:['c','bot-1'],weg:['c']}),2000)===null);
 pruefe('leiter: Nächster überspringt Bots',CL.neuerLeiter(Object.assign({},R,{leiter:'b'}),1000+CL.ZEIT.leiterFrist+1)==='c');
 pruefe('punkte: Deckel 120',CL.punkteFuer({sieg:true,rundenSiege:9,jackpots:9})===120);
 pruefe('punkte: Grundwert 30',CL.punkteFuer({})===30);
 pruefe('raumCode: 4 erlaubte Buchstaben',/^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(CL.raumCode()));
}

/* ---------- leiten() mit DemoDB (echte Transaktion) ---------- */
(async()=>{
 try{
  const vm=require('vm');const code=fs.readFileSync(path.join(__dirname,'demo-db.js'),'utf8');
  const ctx={console,setTimeout,clearTimeout,Promise,Date,Math,JSON};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
  const DemoDB=ctx.DemoDB||ctx.window.DemoDB;
  if(!DemoDB){pruefe('DemoDB geladen',false);return fertig()}
  const db=DemoDB.neu();const ref=db.doc('partien/casinoclash/liste/t1');
  const R0=raum(2);const R=Object.assign(kopie(R0),CL.startPatch(R0,{jetzt:0,seed:5,zeiten:ZEITEN}));R.seq=1;R.leiter='ich';
  await ref.set(R);
  const mem=CL.neuerSpeicher();
  const r1=await CL.leiten(db,ref,R,{},2500,{ich:'ich',mem,bots:['bot-0','bot-1'],dt:.45});
  const s1=(await ref.get()).data();
  pruefe('leiten: schreibt bei Phasenwechsel',r1&&s1.spiel.phase==='runde'&&s1.seq===2,{r:!!r1,phase:s1.spiel.phase,seq:s1.seq});
  pruefe('leiten: merkt sich die Schreibzeit',mem.letzte===2500);
  const r2=await CL.leiten(db,ref,R,{},12000,{ich:'ich',mem,bots:[],dt:.45});
  pruefe('leiten: veralteter Stand (seq) → nichts geschrieben',r2===null&&(await ref.get()).data().seq===2);
  const r3=await CL.leiten(db,ref,Object.assign({},s1),{},12000,{ich:'jemand',mem,bots:[],dt:.45});
  pruefe('leiten: nur die Leitung darf schreiben',r3===null);
  const u=await CL.uebernehmen(db,ref,'bot-0',99999);
  pruefe('uebernehmen: Bot darf nicht',u===false);
 }catch(e){pruefe('DemoDB-Teil ohne Absturz',false,String(e&&e.stack||e))}
 fertig();
})();
function fertig(){console.log(`\nleiter.test: ${ok} bestanden, ${bad} fehlgeschlagen`);process.exitCode=bad?1:0}
