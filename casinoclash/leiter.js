/* ==========================================================================
   CASINOCLASH · LEITER-TAKT (leiter.js)
   --------------------------------------------------------------------------
   Alles, was die Spielleitung (das Handy mit uid == raum.leiter) tut – ohne
   Bildschirm, damit es in Node getestet werden kann. index.html ruft nur
   CCLeiter.leiten(...) im Takt (≈ 450 ms) auf.
   Braucht: logik.js (CCLogik), karte.js (CCKarte, für Bots und Startplätze),
            spiele/*.js (CCSpiele, für Bot-Spielzüge) – im Browser VOR leiter.js laden.
   Vertrag: docs/casinoclash-schnittstellen.md Abschnitt 5 (Raum, aktionen/{uid}).

   Bereitgestellt (global CCLeiter bzw. module.exports):
     ZEIT, MUENZEN                         Abstände/Fristen (ms), Hub-Münzen
     raumCode(rng)                         4 Buchstaben ohne Verwechsler
     neuerSpeicher()                       → mem  (Gedächtnis der Leitung: letzte Schreibzeit, Bots)
     startPatch(R, {jetzt, seed, quoten, zeiten})  → Patch zum Spielstart (status 'laeuft')
     takt(R, akt, jetzt, opt)              → {patch, ereignisse} | null   (REIN bis auf opt.mem)
     leiten(fs, ref, R, akt, jetzt, opt)   → Promise<{patch, ereignisse} | null>  (takt + 1 Transaktion)
     neuerLeiter(R, jetzt), uebernehmen(fs, ref, uid, jetzt)
     neuStand(), punkteFuer(o), verbuchen(stand, R, uid) → {stand, erg} | null
     istBot(uid)

   SPARSAM SCHREIBEN (Firebase-Gratistarif, alle spielen gleichzeitig!)
     - Die Leitung schreibt höchstens alle ZEIT.schreibAbstand (3 s).
     - Ausnahmen: Phasenwechsel sofort; Schluck-Sachen (verteilen, Züge mit Extras)
       nach ZEIT.schluckAbstand (0,8 s), damit Trinkbefehle schnell ankommen.
     - Ohne Änderung höchstens alle ZEIT.herzschlag (8 s) ein Lebenszeichen
       (leiterZeit), damit die anderen merken, dass die Leitung noch da ist.
     - Bots spielen nur in Takten, in denen ohnehin geschrieben wird (gebündelt).

   RAUM-FELDER (zusätzlich zu den Pflichtfeldern aller Partyspiele)
     einst {runden, haerte, ohneAlkohol}, spiel (S aus CCLogik), seq, verarbeitet {uid:n},
     fehler {uid:{n,text}}, ev [{n, l:[ereignisse]}] (letzte 6), evN, leiterZeit, leiterSeit,
     fig {uid:{x,y,vx,vy,t,tun}}   Figuren (t = Uhr der Leitung)

   EINGABEN: aktionen/{uid} = {l:[{n,e}], lage:{x,y,vx,vy,tun}, at}
     l = noch nicht bestätigte Eingaben; verarbeitet wird jede mit n > verarbeitet[uid]
     genau einmal, in der Reihenfolge von n.

   SO ÄNDERST DU, WIE OFT GESCHRIEBEN WIRD: ZEIT unten.
   SO ÄNDERST DU DAS BOT-VERHALTEN: botBewegen()/botSpielen() unten.
   ========================================================================== */
(function(root){
'use strict';

/* Bausteine holen: im Browser global, in Node per require (Spiele: Node-Tests setzen
   globalThis.CCSpiele, nachdem sie spiele/register.js und die Spiel-Dateien geladen haben). */
function hol(glob,datei){
 if(root&&root[glob])return root[glob];
 if(typeof globalThis!=='undefined'&&globalThis[glob])return globalThis[glob];
 if(datei&&typeof require==='function'){try{return require(datei)}catch(e){return null}}
 return null;
}
const CCL=()=>{const L=hol('CCLogik','./logik.js');if(!L)throw new Error('CCLogik fehlt – logik.js vor leiter.js laden');return L};
const CCK=()=>hol('CCKarte','./karte.js');
const CCS=()=>hol('CCSpiele',null);

/* ---------- Zeiten (ms) ---------- */
const ZEIT={
 schreibAbstand:3000,   // normaler Abstand zwischen zwei Schreibvorgängen der Leitung
 schluckAbstand:800,    // schneller, wenn Schlucke im Spiel sind
 herzschlag:8000,       // Lebenszeichen ohne Änderung
 leiterFrist:16000,     // so lange ohne Lebenszeichen → jemand anderes übernimmt
 botPause:[2200,5200],  // Bot: Abstand zwischen zwei Spielzügen
 botZuege:[3,7],        // Bot: so viele Züge an einer Station, dann weiter
 botVerteilen:0.35,     // Bot: Wahrscheinlichkeit je Schreib-Takt, Guthaben zu verteilen
 botLaden:0.3           // Bot: Wahrscheinlichkeit je Schreib-Takt, im Laden einzukaufen (Shop-Phase)
};
const MUENZEN={sieg:5,sonst:1};
const CODE_ZEICHEN='ABCDEFGHJKLMNPQRSTUVWXYZ';
const EV_MAX=6;

const kopie=o=>JSON.parse(JSON.stringify(o));
const istBot=uid=>/^bot-/.test(String(uid||''));
function strHash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rngAus(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rund=x=>Math.round(x*100)/100;
function raumCode(rng){rng=rng||Math.random;let s='';for(let i=0;i<4;i++)s+=CODE_ZEICHEN[Math.floor(rng()*CODE_ZEICHEN.length)];return s}
function neuerSpeicher(){return{letzte:0,bots:{},lageAt:{}}}

/* Startplätze am Eingang (leicht verteilt). */
function startLage(i,n,jetzt){
 const K=CCK();const s=(K&&K.KARTE&&K.KARTE.start)||{x:0,y:0};
 const reihe=Math.min(n,5),zeile=Math.floor(i/5),spalte=i%5;
 let x=s.x+(spalte-(reihe-1)/2)*0.9,y=s.y-zeile*0.9;
 if(K&&K.frei&&!K.frei(x,y)){x=s.x;y=s.y}
 return{x:rund(x),y:rund(y),vx:0,vy:0,t:jetzt,tun:''};
}

/* ---------- Spielstart ---------- */
function startPatch(R,o){
 o=o||{};const jetzt=o.jetzt!=null?o.jetzt:Date.now();const e=R.einst||{};const weg=R.weg||[];
 const spieler=(R.players||[]).filter(u=>!weg.includes(u)).map(uid=>{const i=(R.info||{})[uid]||{};return{uid,name:i.name||'?',avatar:i.avatar||null}});
 const S=CCL().neuesSpiel({spieler,runden:e.runden,haerte:e.haerte,ohneAlkohol:!!e.ohneAlkohol,seed:o.seed,jetzt,quoten:o.quoten||{},zeiten:o.zeiten});
 const fig={};spieler.forEach((p,i)=>{fig[p.uid]=startLage(i,spieler.length,jetzt)});
 return{status:'laeuft',spiel:S,seq:(R.seq||0)+1,evN:0,ev:[],verarbeitet:{},fehler:{},fig,
  leiter:R.host,leiterSeit:jetzt,leiterZeit:jetzt,updatedAt:jetzt,winner:null};
}

/* ---------- Bots (nur ?demo) ---------- */
function botZustand(mem,uid,R,jetzt){
 let b=mem.bots[uid];
 if(!b){const f=(R.fig||{})[uid]||{x:0,y:0};b=mem.bots[uid]={x:f.x,y:f.y,vx:0,vy:0,weg:[],station:null,zuege:0,naechster:jetzt+1500+(strHash(uid)%2500),rng:rngAus(strHash(uid)^jetzt)}}
 return b;
}
/* Neues Ziel wählen: zufällige Station (Automaten öfter, weil es mehr davon gibt). */
function botZiel(b,uid){
 const K=CCK();if(!K||!K.KARTE)return;
 const st=K.KARTE.stationen.filter(s=>s.id!==b.station);if(!st.length)return;
 const z=st[Math.floor(b.rng()*st.length)];
 const w=K.weg?K.weg({x:b.x,y:b.y},z.platz):[z.platz];
 b.station=z.id;b.weg=(w&&w.length?w:[z.platz]).map(p=>({x:p.x,y:p.y}));b.zuege=0;
 b.ziel=ZEIT.botZuege[0]+Math.floor(b.rng()*(ZEIT.botZuege[1]-ZEIT.botZuege[0]+1));
}
/* Bot ein Stück laufen lassen (dt in s). Gibt true zurück, wenn er an seiner Station steht. */
function botBewegen(b,dt){
 const K=CCK();const tempo=(K&&K.TEMPO)||4;
 if(!b.weg.length){b.vx=0;b.vy=0;return!!b.station}
 let rest=tempo*dt*0.85;
 while(rest>0&&b.weg.length){
  const p=b.weg[0];const dx=p.x-b.x,dy=p.y-b.y;const d=Math.hypot(dx,dy);
  if(d<=rest){b.x=p.x;b.y=p.y;rest-=d;b.weg.shift();continue}
  b.vx=dx/d*tempo*0.85;b.vy=dy/d*tempo*0.85;b.x+=dx/d*rest;b.y+=dy/d*rest;rest=0;
 }
 if(!b.weg.length){b.vx=0;b.vy=0}
 return!b.weg.length&&!!b.station;
}
/* Ein Bot-Spielzug an seiner Station → Eingaben für CCLogik. */
function botSpielen(b,uid,S,jetzt){
 const K=CCK(),SP=CCS();const st=K&&K.station?K.station(b.station):null;
 const p=S.spieler[uid];if(!st||!p)return[];
 const def=SP&&SP.hole?SP.hole(st.spiel):null;
 let zuege=[];
 if(def&&def.bot){try{zuege=def.bot(b.rng,p.chips,{runde:S.rundeInfo,jetzt,station:st})||[]}catch(e){zuege=[]}}
 else{const e=Math.max(1,Math.min(p.chips,10*(1+Math.floor(b.rng()*10))));zuege=[{einsatz:e,gewinn:b.rng()<.45?e*2:0,extra:{}}]}
 return zuege.filter(z=>z&&Number.isInteger(z.einsatz)&&z.einsatz>0)
  .map(z=>({art:'zug',spiel:st.spiel,station:st.id,einsatz:z.einsatz,gewinn:Math.max(0,Math.round(z.gewinn||0)),extra:z.extra||{},r:S.runde,
   faellig:typeof z.faellig==='number'?z.faellig:0}));   // faellig: Roulette – erst bei der Drehung buchen
}

/* ---------- Der Takt ----------
   R   = Raum, akt = {uid: {l, lage, at}} aus aktionen/{uid}
   opt = {bots:[uid], mem: neuerSpeicher(), dt (s seit letztem Takt)}
   → {patch, ereignisse} oder null (nichts zu schreiben). */
function takt(R,akt,jetzt,opt){
 opt=opt||{};const L=CCL();const mem=opt.mem||neuerSpeicher();
 if(!R||R.status!=='laeuft'||!R.spiel)return null;
 let S=R.spiel;const ev=[];const verarbeitet=Object.assign({},R.verarbeitet||{});const fehler={};
 const weg=R.weg||[];const fig=Object.assign({},R.fig||{});
 let geaendert=false,eilig=false,figNeu=false;
 const anwenden=(uid,e)=>{const r=L.eingabe(S,uid,e,jetzt);if(r.fehler)return r.fehler;S=r.S;for(const x of r.ereignisse)ev.push(x);return null};
 const seitLetzt=jetzt-(mem.letzte||0);
 const dran=seitLetzt>=ZEIT.schreibAbstand;

 /* Bots laufen immer weiter (Gedächtnis), schreiben aber nur mit. */
 const bots=(opt.bots||[]).filter(u=>S.spieler[u]&&!weg.includes(u));
 const dt=Math.min(1,Math.max(0,(opt.dt||0.45)));
 for(const uid of bots){
  const b=botZustand(mem,uid,R,jetzt);
  if(S.phase==='runde'){if(!b.station&&!b.weg.length)botZiel(b,uid);botBewegen(b,dt)}
  else{b.vx=0;b.vy=0}
 }

 /* 1. Eingaben echter Spieler (in n-Reihenfolge) */
 for(const uid of R.players||[]){
  if(weg.includes(uid)||!S.spieler[uid])continue;
  const a=(akt||{})[uid];if(!a)continue;
  const offen=(Array.isArray(a.l)?a.l:[]).filter(x=>x&&typeof x.n==='number'&&x.n>(verarbeitet[uid]||0)).sort((x,y)=>x.n-y.n);
  for(const x of offen){
   verarbeitet[uid]=x.n;geaendert=true;
   const e=x.e&&typeof x.e==='object'?x.e:null;
   if(e&&(e.art==='verteilen'||e.art==='kaufen'||e.art==='schild'||(e.art==='zug'&&e.extra&&Object.keys(e.extra).some(k=>e.extra[k]===true))))eilig=true;
   const f=e?anwenden(uid,e):'Ungültige Eingabe';
   if(f)fehler[uid]={n:x.n,text:String(f)};
  }
  /* Lage der Figur übernehmen (nur wenn sich etwas getan hat) */
  if(a.lage&&typeof a.lage.x==='number'&&a.at!==mem.lageAt[uid]){
   mem.lageAt[uid]=a.at;const g=a.lage;
   fig[uid]={x:rund(g.x),y:rund(g.y),vx:rund(g.vx||0),vy:rund(g.vy||0),t:jetzt,tun:typeof g.tun==='string'?g.tun:''};
   figNeu=true;
  }
 }

 /* 2. Bots spielen – nur in Takten, in denen sowieso geschrieben wird */
 if(dran&&(S.phase==='runde'||S.phase==='kasse')){
  for(const uid of bots){
   const b=mem.bots[uid];
   const da=!b.weg.length&&b.station;
   /* Roulette-Wetten warten auf ihre Drehung (faellig), alles andere wird sofort gebucht */
   if(b.warte&&b.warte.length){const jetztDran=b.warte.filter(e=>e.faellig<=jetzt);b.warte=b.warte.filter(e=>e.faellig>jetzt);
    for(const e of jetztDran){const z=Object.assign({},e);delete z.faellig;if(z.r===S.runde&&!anwenden(uid,z))geaendert=true}}
   if(S.phase==='runde'&&da&&jetzt>=b.naechster){
    for(const e of botSpielen(b,uid,S,jetzt)){if(e.faellig>jetzt){(b.warte=b.warte||[]).push(e);continue}const z=Object.assign({},e);delete z.faellig;if(!anwenden(uid,z))geaendert=true}
    b.zuege++;b.naechster=jetzt+ZEIT.botPause[0]+b.rng()*(ZEIT.botPause[1]-ZEIT.botPause[0]);
    if(b.zuege>=b.ziel){b.station=null;b.weg=[]}
   }
  }
 }
 if(dran)for(const uid of bots){
  const b=mem.bots[uid];
  if(b.rng()<ZEIT.botVerteilen){const e=L.botGuthaben(S,uid);if(e&&!anwenden(uid,e))geaendert=true}
  if(S.phase==='abrechnung'&&b.rng()<ZEIT.botLaden){const e=L.botShop(S,uid);if(e&&!anwenden(uid,e))geaendert=true}   // Shop-Phase
  const f=fig[uid]||{};const tun=!b.weg.length&&b.station?b.station:'';
  if(f.x!==rund(b.x)||f.y!==rund(b.y)||f.tun!==tun||f.vx!==rund(b.vx)||f.vy!==rund(b.vy)){
   fig[uid]={x:rund(b.x),y:rund(b.y),vx:rund(b.vx),vy:rund(b.vy),t:jetzt,tun};figNeu=true;
  }
 }

 /* 3. Phasenwechsel */
 let phaseNeu=false;
 for(let i=0;i<3;i++){const w=L.weiter(S,jetzt);if(!w)break;S=w.S;for(const x of w.ereignisse)ev.push(x);phaseNeu=true;geaendert=true}
 for(const u of Object.keys(fig))if(!S.spieler[u]||weg.includes(u)){delete fig[u];figNeu=true}

 /* 4. Schreiben? */
 const herz=jetzt-(R.leiterZeit||0)>=ZEIT.herzschlag;
 const schreiben=phaseNeu||(eilig&&seitLetzt>=ZEIT.schluckAbstand)||(dran&&(geaendert||figNeu))||herz;
 if(!schreiben)return null;
 const patch={seq:(R.seq||0)+1,leiterZeit:jetzt,updatedAt:jetzt};
 if(geaendert){patch.spiel=S;patch.verarbeitet=verarbeitet;patch.fehler=fehler}
 if(figNeu)patch.fig=fig;
 if(ev.length){const n=(R.evN||0)+1;patch.evN=n;patch.ev=(R.ev||[]).concat([{n,l:kopie(ev)}]).slice(-EV_MAX)}
 if(S.phase==='ende'){patch.status='fertig';patch.winner=S.sieger||'remis'}
 return{patch,ereignisse:ev};
}

/* Takt + EIN Schreibvorgang (Transaktion: nur wenn seq gleich und ich noch leite). opt.ich Pflicht. */
async function leiten(fs,ref,R,akt,jetzt,opt){
 const r=takt(R,akt,jetzt,opt);if(!r)return null;
 const ok=await fs.runTransaction(async tx=>{
  const s=await tx.get(ref);const d=s.exists?s.data():null;
  if(!d||d.status!=='laeuft'||d.leiter!==opt.ich||(d.seq||0)!==(R.seq||0))return false;
  tx.update(ref,r.patch);return true;
 });
 if(ok&&opt.mem)opt.mem.letzte=jetzt;
 return ok?r:null;
}

/* ---------- Leiterwechsel ----------
   Leitung weg → erster aktiver echter Spieler. Leitung hängt (seit leiterFrist kein
   Lebenszeichen) → der nächste aktive Spieler nach ihr. Bots leiten nie. */
function neuerLeiter(R,jetzt,frist){
 if(!R||R.status!=='laeuft')return null;frist=frist==null?ZEIT.leiterFrist:frist;
 const weg=R.weg||[];const akt=(R.players||[]).filter(p=>!weg.includes(p)&&!istBot(p));if(!akt.length)return null;
 const L=R.leiter||R.host;
 if(!akt.includes(L))return akt[0];
 const seit=Math.max(R.leiterZeit||0,R.leiterSeit||0);
 if(jetzt>seit+frist&&akt.length>1){
  const reihe=(R.players||[]).filter(p=>akt.includes(p)||p===L);const i=reihe.indexOf(L);
  for(let k=1;k<=reihe.length;k++){const p=reihe[(i+k)%reihe.length];if(p!==L&&akt.includes(p))return p}
 }
 return null;
}
async function uebernehmen(fs,ref,uid,jetzt){
 return fs.runTransaction(async tx=>{
  const s=await tx.get(ref);const d=s.exists?s.data():null;
  if(!d||neuerLeiter(d,jetzt)!==uid)return false;
  tx.update(ref,{leiter:uid,leiterSeit:jetzt,leiterZeit:jetzt,updatedAt:jetzt});return true;
 });
}

/* ---------- Hub: Spielstand verbuchen ----------
   spielstand/casinoclash/spieler/{uid}: punkte, muenzen, siege, spiele, jackpots,
   besterGewinn, rundenSiege, schluckeVerteilt, gezaehlt (letzte 50 Partie-ids),
   rekordChips (bester Endstand), comebacks (Siege nach Pleite), abgewehrt (Schlucke per 🛡️ abgewehrt).
   So fügst du einen Wert hinzu: hier in neuStand und in verbuchen eintragen, Erfolg in shared/erfolge.js. */
const neuStand=()=>({punkte:0,muenzen:0,siege:0,spiele:0,jackpots:0,besterGewinn:0,rundenSiege:0,schluckeVerteilt:0,
 rekordChips:0,comebacks:0,abgewehrt:0,gezaehlt:[]});
/* Hub-Punkte: 30 Grundwert, Sieg +50, je Rundensieg +5 (max 20), je Jackpot +10 (max 20). Höchstens 120. */
function punkteFuer(o){return Math.min(120,30+(o.sieg?50:0)+Math.min(20,5*(o.rundenSiege||0))+Math.min(20,10*(o.jackpots||0)))}
function verbuchen(stand0,R,uid){
 const st=Object.assign(neuStand(),stand0||{});st.gezaehlt=(st.gezaehlt||[]).slice();
 const S=R&&R.spiel;
 if(!R||R.status!=='fertig'||!S||!S.spieler||!S.spieler[uid]||(R.weg||[]).includes(uid)||st.gezaehlt.includes(R.id))return null;
 const p=S.spieler[uid];const sieg=S.sieger===uid;const s=p.statistik||{};
 const platz=(CCL().rangliste(S).find(x=>x.uid===uid)||{}).platz||0;
 const pts=punkteFuer({sieg,rundenSiege:s.rundenSiege,jackpots:s.jackpots});const coins=sieg?MUENZEN.sieg:MUENZEN.sonst;
 st.spiele++;st.punkte+=pts;st.muenzen+=coins;if(sieg)st.siege++;
 st.jackpots+=s.jackpots||0;st.rundenSiege+=s.rundenSiege||0;st.schluckeVerteilt+=p.verteilt||0;
 st.besterGewinn=Math.max(st.besterGewinn||0,s.besterZug||0);
 st.rekordChips=Math.max(st.rekordChips||0,CCL().vermoegen(p));
 if(sieg&&(p.pleiten||0)>0)st.comebacks=(st.comebacks||0)+1;
 st.abgewehrt=(st.abgewehrt||0)+(s.abgewehrt||0);
 st.gezaehlt=st.gezaehlt.concat([R.id]).slice(-50);
 return{stand:st,erg:{pts,coins,sieg,platz,vermoegen:CCL().vermoegen(p)}};
}

const CCLeiter={ZEIT,MUENZEN,CODE_ZEICHEN,raumCode,neuerSpeicher,startLage,startPatch,takt,leiten,
 neuerLeiter,uebernehmen,neuStand,punkteFuer,verbuchen,istBot};
if(typeof module!=='undefined'&&module.exports)module.exports=CCLeiter;else root.CCLeiter=CCLeiter;
})(this);
