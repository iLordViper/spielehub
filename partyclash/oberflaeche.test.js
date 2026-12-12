/* ==========================================================================
   PARTYCLASH · RAUCHTEST DER OBERFLÄCHE (oberflaeche.test.js)
   --------------------------------------------------------------------------
   Aufruf:  node partyclash/oberflaeche.test.js        (Ende: „alle grün“ oder Fehlerliste)
   Ohne Browser, ohne Pakete. Prüft:
     A. node --check für alle Partyclash-Skripte und den Inline-Block in index.html
     B. Ladereihenfolge der <script>-Tags in index.html
     C. Töne: jeder Name aus PCMinispiele.TOENE, die Brett-Töne und jeder ton('…')
        aus grafik.js hat ein Rezept in TOENE (index.html)
     D. Grafik: jede Deko-Art aus PCBretter.DEKO_ARTEN wird in grafik.js gezeichnet
     E. Aktionsbereich: jeder offen.art-Fall (wuerfeln, weg, laden, pokal, verteilen,
        duellGegner, rad) hat einen case in entscheidung() und einen Zuschau-Text
     F. Leitung rein (leiter.js + DemoDB): zwei echte Handys + Bots, Leiterwechsel,
        Weggehen, Fristen, Firestore-taugliche Patches, Hub-Verbuchen;
        1 Handy + 9 Bots: kein Bot verpasst ein Minispiel
     G. Die ECHTE Seite (index.html + grafik.js + alle Module) in einer Schein-
        Umgebung: DOM-Attrappe, Canvas-Attrappe, Schein-Uhr. „Ich“ spielt per
        Knopf-Aktionen (A.wuerfeln, A.weg …) eine ganze ?demo-Partie gegen Bots
        bis zur Ergebnis-Ansicht. Jede Aktionsbereich-Ansicht wird dabei gezeichnet.
        Danach darf keine Minispiel-Bildschleife mehr laufen (stopp nach fertig).
        TV-Variante: dieselbe Partie, aber nach dem Start auf 📺 umgeschaltet –
        Leiste/Seitenleiste zeichnen, Trink-Bild für alle, kein Minispiel am TV.
        TV-Start (?demo&tv=ABCD) ohne passenden Raum → Code-Eingabe mit Meldung.
   SO ERWEITERST DU DEN TEST: neue offen.art → Liste OFFEN_ARTEN unten;
   neuer Ton → BRETT_TOENE; Spielablauf → Funktion menschZug() in Teil G.
   ========================================================================== */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const {execFileSync}=require('child_process');
const DIR=__dirname,HUB=path.join(DIR,'..');
let fehler=0,ok=0;
function pruefe(name,bed,info){if(bed)ok++;else{fehler++;console.log('✗ '+name+(info!==undefined?' – '+(typeof info==='string'?info:JSON.stringify(info)):''))}}
const lies=f=>fs.readFileSync(path.join(DIR,f),'utf8');

/* ---------- A. Syntax ---------- */
const SKRIPTE=['bretter.js','inhalte.js','logik.js','leiter.js','grafik.js','demo-db.js','minispiele/register.js',
 'minispiele/zapfmeister.js','minispiele/ampelstart.js','minispiele/bierdeckelturm.js','minispiele/huetchenspiel.js','minispiele/farbchaos.js','minispiele/mutprobe.js',
 'minispiele/kronkorken.js','minispiele/kopfrechnen.js','minispiele/memoryblitz.js','minispiele/kreis.js','minispiele/dartpfeil.js','minispiele/revolverduell.js','minispiele/tauziehen.js','minispiele/stoppuhr.js','minispiele/zahlensuche.js','minispiele/bierpong.js','minispiele/fliegenklatsche.js','minispiele/fingerlabyrinth.js','minispiele/schnellquiz.js','minispiele/paare.js','minispiele/glaeserzaehlen.js','minispiele/rhythmus.js','minispiele/nuechterntest.js','minispiele/tresor.js','minispiele/schattenraetsel.js','minispiele/buchstabensalat.js','minispiele/tablett.js'];
for(const f of SKRIPTE){try{execFileSync(process.execPath,['--check',path.join(DIR,f)],{stdio:'pipe'});pruefe('node --check '+f,true)}catch(e){pruefe('node --check '+f,false,String(e.stderr||e.message).slice(0,300))}}
const HTML=lies('index.html');
const INLINE=(()=>{const m=[...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)];return m.length?m[m.length-1][1]:''})();
pruefe('Inline-Skript gefunden',INLINE.length>1000);
{const tmp=path.join(require('os').tmpdir(),'pc_inline_check_'+process.pid+'.js');fs.writeFileSync(tmp,INLINE);
 try{execFileSync(process.execPath,['--check',tmp],{stdio:'pipe'});pruefe('node --check index.html (Inline)',true)}catch(e){pruefe('node --check index.html (Inline)',false,String(e.stderr||e.message).slice(0,400))}
 try{fs.unlinkSync(tmp)}catch(e){}}

/* ---------- B. Ladereihenfolge ---------- */
const SRC=[...HTML.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
const SOLL=['../shared/core.js','../shared/firebase.js','../shared/games.js','bretter.js','inhalte.js','logik.js','minispiele/register.js',
 'minispiele/zapfmeister.js','minispiele/ampelstart.js','minispiele/bierdeckelturm.js','minispiele/huetchenspiel.js','minispiele/farbchaos.js','minispiele/mutprobe.js',
 'minispiele/kronkorken.js','minispiele/kopfrechnen.js','minispiele/memoryblitz.js','minispiele/kreis.js','minispiele/dartpfeil.js','minispiele/revolverduell.js','minispiele/tauziehen.js','minispiele/stoppuhr.js','minispiele/zahlensuche.js','minispiele/bierpong.js','minispiele/fliegenklatsche.js','minispiele/fingerlabyrinth.js','minispiele/schnellquiz.js','minispiele/paare.js','minispiele/glaeserzaehlen.js','minispiele/rhythmus.js','minispiele/nuechterntest.js','minispiele/tresor.js','minispiele/schattenraetsel.js','minispiele/buchstabensalat.js','minispiele/tablett.js',
 'leiter.js','grafik.js','demo-db.js'];
pruefe('Script-Reihenfolge in index.html',JSON.stringify(SRC)===JSON.stringify(SOLL),SRC);
for(const s of SRC){const p=s.startsWith('../')?path.join(DIR,s):path.join(DIR,s);pruefe('Datei existiert: '+s,fs.existsSync(p))}
const idx=n=>SRC.indexOf(n);
pruefe('logik.js vor leiter.js',idx('logik.js')<idx('leiter.js'));
pruefe('register.js vor den Minispielen',SRC.filter(s=>s.startsWith('minispiele/')&&s!=='minispiele/register.js').every(s=>idx(s)>idx('minispiele/register.js')));
pruefe('bretter/logik/inhalte/leiter vor grafik.js',['bretter.js','logik.js','inhalte.js','leiter.js'].every(s=>idx(s)<idx('grafik.js')));
pruefe('Inline-Block nach allen <script src>',HTML.lastIndexOf('<script src=')<HTML.lastIndexOf('<script>'));

/* Module für die reinen Prüfungen (Node require) */
const PCB=require('./bretter.js');const PCL=require('./logik.js');const PCI=require('./inhalte.js');
const PCM=require('./minispiele/register.js');
for(const f of ['zapfmeister','ampelstart','bierdeckelturm','huetchenspiel','farbchaos','mutprobe'])require('./minispiele/'+f+'.js');
const PL=require('./leiter.js');const PCG=require('./grafik.js');const DemoDB=require('./demo-db.js');

/* ---------- C. Töne ---------- */
const BRETT_TOENE=['wuerfel','schritt','taler','pokal','trink','rad','fanfare'];
const tonBlock=(INLINE.match(/const TOENE=\{([\s\S]*?)\n\};/)||[])[1]||'';
const TON_NAMEN=new Set([...tonBlock.matchAll(/^\s*([a-zA-Z]+):/gm)].map(m=>m[1]));
pruefe('TOENE-Block in index.html gefunden',TON_NAMEN.size>10,[...TON_NAMEN]);
for(const t of Object.keys(PCM.TOENE))pruefe('Minispiel-Ton hat Rezept: '+t,TON_NAMEN.has(t));
for(const t of BRETT_TOENE)pruefe('Brett-Ton hat Rezept: '+t,TON_NAMEN.has(t));
const GSRC=lies('grafik.js');
for(const m of GSRC.matchAll(/ton\('([a-zA-Z]+)'\)/g))pruefe('grafik.js-Ton hat Rezept: '+m[1],TON_NAMEN.has(m[1]));
for(const m of INLINE.matchAll(/ton\('([a-zA-Z]+)'\)/g))pruefe('index.html-Ton hat Rezept: '+m[1],TON_NAMEN.has(m[1]));

/* ---------- D. Deko ---------- */
for(const a of PCB.DEKO_ARTEN)pruefe('Deko-Art wird gezeichnet: '+a,typeof (PCG.DEKO[a]||{}).zeichne==='function');
for(const b of [PCB.hole('partyinsel')])for(const d of b.deko)pruefe('Deko im Brett bekannt: '+d.art,!!PCG.DEKO[d.art]);
for(const t of PCB.FELDTYPEN)pruefe('Feldtyp hat Symbol/Zeichnung: '+t,Object.prototype.hasOwnProperty.call(PCG.SYMBOL,t));

/* ---------- E. Aktionsbereich ---------- */
const OFFEN_ARTEN=['wuerfeln','weg','laden','pokal','verteilen','duellGegner','rad'];
const entsch=(INLINE.match(/function entscheidung\(S,o,p\)\{([\s\S]*?)\n\}/)||[])[1]||'';
pruefe('entscheidung() gefunden',entsch.length>200);
for(const a of OFFEN_ARTEN){pruefe(`offen.art '${a}' im Aktionsbereich`,entsch.includes(`case'${a}'`));pruefe(`Zuschau-Text für '${a}'`,new RegExp(`ARTEN_ZUSCHAUEN=\\{[^}]*\\b${a}:`).test(INLINE))}
for(const p of ['reihenfolge','zug','minispiel','verteilen'])pruefe(`Phase '${p}' im Aktionsbereich`,INLINE.includes(`case'${p}'`));
pruefe('Logik-Kommentar nennt dieselben Arten',/'wuerfeln' \| 'weg' \| 'laden' \| 'pokal' \| 'verteilen' \| 'duellGegner' \| 'rad'/.test(fs.readFileSync(path.join(HUB,'docs','partyclash-schnittstellen.md'),'utf8')));
/* jede Ereignis-Art, die logik.js kennt, darf die Grafik nicht zum Absturz bringen: Handler-Liste */
const EV_ARTEN=['wurf','reihenfolge','dran','schritt','maut','feld','taler','pokal','pokalWandert','pokalZuTeuer','kauf','ladenZu','bank','bankKassiert','trink','schild','spiegel','schutz','verteilt','wasserpause','rad','gegenstand','gegenstandErhalten','gegenstandWeg','beutelVoll','falle','teleport','tausch','brettEreignis','sperre','wasserfeld','duell','phase','runde','endspurt','minispielStart','minispielWert','minispielErgebnis','zugEnde','aussetzen','bonuspokal','ende'];
for(const a of EV_ARTEN)pruefe('Animationsdauer bekannt: '+a,Object.prototype.hasOwnProperty.call(PL.DAUER,a));

/* ---------- F. Leitung rein (leiter.js + DemoDB) ---------- */
function firestoreTauglich(o,pfad){
 if(o===undefined)return pfad+' ist undefined';
 if(Array.isArray(o)){for(let i=0;i<o.length;i++){if(Array.isArray(o[i]))return pfad+'['+i+'] Array in Array';const f=firestoreTauglich(o[i],pfad+'['+i+']');if(f)return f}return null}
 if(o&&typeof o==='object'){for(const k in o){const f=firestoreTauglich(o[k],pfad+'.'+k);if(f)return f}return null}
 if(typeof o==='number'&&!isFinite(o))return pfad+' ist keine endliche Zahl';
 return null;
}
async function teilF(){
 const db=DemoDB.neu();const ref=db.doc('partien/partyclash/liste/r1');
 let t=1e12;const jetzt=()=>t;
 const players=['ich','du','bot-a','bot-b','bot-c'];
 const R0={id:'r1',host:'ich',leiter:'ich',leiterSeit:0,players,info:{},invited:[],status:'lobby',code:PL.raumCode(),weg:[],createdAt:t,updatedAt:t,winner:null,
  einst:{runden:10,haerte:'eskalation',ohneAlkohol:false,bonuspokale:true,brett:'partyinsel'},spiel:null};
 players.forEach(p=>R0.info[p]={name:p,avatar:null});
 await ref.set(R0);
 const mini=PCM.liste().map(m=>({id:m.id,arten:m.arten,besser:m.besser}));
 const dauer=id=>(PCM.hole(id)||{}).dauer||45;
 const sp=PL.startPatch(R0,{jetzt:t,seed:7,minispiele:mini,minispielDauer:dauer});
 pruefe('startPatch Firestore-tauglich',!firestoreTauglich(sp,'patch'),firestoreTauglich(sp,'patch'));
 pruefe('startPatch setzt Frist',!!(sp.frist&&sp.frist.bis>t));
 await ref.update(sp);
 const opt=uid=>({ich:uid,bots:players.filter(PL.istBot),minispielDauer:dauer,botWert:(id,seed,u)=>PCM.hole(id).bot(seed,.5)});
 const akt=async()=>{const s=await ref.collection('aktionen').get();const m={};s.docs.forEach(d=>m[d.id]=d.data());return m};
 const nAkt={};
 let schreib=0,wechsel=0,schritte=0,fehlPatch=null,duWeg=false,abgelehnt=0;
 while(schritte++<40000){
  t+=300;
  const R={...(await ref.get()).data(),id:'r1'};
  if(R.status!=='laeuft')break;
  /* echte Spieler „tippen“: ich und du antworten mit der Bot-Logik, aber über aktionen/{uid} */
  for(const u of ['ich','du']){
   if((R.weg||[]).includes(u))continue;
   if(!PCL.wartetAuf(R.spiel).includes(u))continue;
   if((nAkt[u]||0)>((R.verarbeitet||{})[u]||0))continue;
   if(t<(R.ruheBis||0)+400)continue;
   let e=PCL.botEingabe(R.spiel,u);
   if(R.spiel.phase==='minispiel'){const m=R.spiel.minispiel;e={art:'minispiel',wert:PCM.hole(m.id).bot(m.seed,u==='ich'?.9:.2)}}
   if(!e)continue;
   nAkt[u]=t;await ref.collection('aktionen').doc(u).set({n:t,e,at:t});
  }
  /* nach Runde 4 geht „ich“ (der Leiter) weg → „du“ muss übernehmen */
  if(!duWeg&&R.spiel.runde>=4){duWeg=true;await ref.update({weg:['ich']});continue}
  const R2={...(await ref.get()).data(),id:'r1'};
  for(const u of ['ich','du']){
   if((R2.weg||[]).includes(u))continue;
   const nl=PL.neuerLeiter(R2,t);
   if(nl===u){if(await PL.uebernehmen(db,ref,u,t))wechsel++;continue}
   if(R2.leiter!==u)continue;
   const r=await PL.leiten(db,ref,R2,await akt(),t,opt(u));
   if(r){schreib++;const f=firestoreTauglich(r.patch,'patch');if(f&&!fehlPatch)fehlPatch=f;abgelehnt+=Object.keys(r.patch.fehler||{}).length}
  }
 }
 const R={...(await ref.get()).data(),id:'r1'};
 pruefe('Partie (2 Handys + 3 Bots) endet mit status fertig',R.status==='fertig',{status:R.status,phase:R.spiel&&R.spiel.phase,runde:R.spiel&&R.spiel.runde});
 pruefe('Sieger gesetzt',!!R.winner);
 pruefe('Leiterwechsel nach Weggehen der Leitung',wechsel>=1&&R.leiter==='du',{wechsel,leiter:R.leiter});
 pruefe('alle Patches Firestore-tauglich',!fehlPatch,fehlPatch);
 pruefe('Eingaben fast immer angenommen (≤ 3 abgelehnt)',abgelehnt<=3,abgelehnt);
 pruefe('Raum-Dokument < 200 KB',JSON.stringify(R).length<200000,JSON.stringify(R).length);
 pruefe('ev hält höchstens 4 Pakete',(R.ev||[]).length<=4);
 /* Verbuchen */
 const v=PL.verbuchen(null,R,'du');
 pruefe('verbuchen liefert Stand',!!(v&&v.stand.spiele===1&&v.stand.gezaehlt.includes('r1')),v);
 pruefe('verbuchen zählt nicht doppelt',PL.verbuchen(v.stand,R,'du')===null);
 pruefe('Weggegangene bekommen nichts',PL.verbuchen(null,R,'ich')===null);
 pruefe('Münzen: Sieger 5, sonst 1',v.stand.muenzen===(R.spiel.sieger==='du'?5:1));
 pruefe('Punkte 30…120',v.erg.pts>=30&&v.erg.pts<=120,v.erg.pts);
 /* Leiterwechsel bei hängender Leitung */
 const RH={status:'laeuft',players:['a','b','c'],weg:[],leiter:'a',host:'a',frist:{key:'x',bis:1000,ges:10000},ruheBis:0,leiterSeit:0};
 pruefe('hängende Leitung: noch nicht nach 10 s',PL.neuerLeiter(RH,1000+800+10000)===null);
 pruefe('hängende Leitung: nach 20 s der Nächste',PL.neuerLeiter(RH,1000+800+20001)==='b');
 pruefe('Leitung weg → erster Aktiver',PL.neuerLeiter({...RH,weg:['a']},5)==='b');
 pruefe('Bots leiten nie',PL.neuerLeiter({...RH,players:['a','bot-x'],weg:['a']},5)===null);
 pruefe('raumCode: 4 Zeichen ohne I/O',/^[A-HJ-NP-Z]{4}$/.test(PL.raumCode()));
 teilF9Bots(mini,dauer);
}
/* 1 Handy + 9 Bots, nur der reine Takt: Bots müssen in gleichzeitigen Phasen
   (Minispiel!) innerhalb der Frist abgeben, auch wenn ständig jemand abgibt.
   (Fehler bis 11.12.2026: jede Abgabe startete die Bot-Bedenkzeit neu.) */
function teilF9Bots(mini,dauer){
 let t=2e12;const players=['ich'];for(let i=1;i<=9;i++)players.push('bot-'+i);
 let R={id:'r9',host:'ich',leiter:'ich',leiterSeit:0,players,info:{},invited:[],status:'lobby',code:'ABCD',weg:[],createdAt:t,updatedAt:t,winner:null,
  einst:{runden:10,haerte:'normal',ohneAlkohol:false,bonuspokale:true,brett:'partyinsel'},spiel:null};
 players.forEach(p=>R.info[p]={name:p,avatar:null});
 R={...R,...PL.startPatch(R,{jetzt:t,seed:99,minispiele:mini,minispielDauer:dauer})};
 const opt={ich:'ich',bots:players.filter(PL.istBot),minispielDauer:dauer,botWert:(id,seed,u)=>PCM.hole(id).bot(seed,.5)};
 const akt={};let n=0,spiele=0,leer=0,schritte=0;
 while(R.status==='laeuft'&&schritte++<60000){
  t+=250;
  /* „ich“ antwortet sofort nach den Animationen (so schiebt jede Abgabe ruheBis) */
  if(PCL.wartetAuf(R.spiel).includes('ich')&&t>=(R.ruheBis||0)+300&&!(akt.ich&&akt.ich.n>((R.verarbeitet||{}).ich||0))){
   let e=PCL.botEingabe(R.spiel,'ich');if(R.spiel.phase==='minispiel')e={art:'minispiel',wert:1};
   if(e)akt.ich={n:++n,e,at:t};
  }
  const r=PL.takt(R,akt,t,opt);if(!r)continue;
  for(const e of r.ereignisse)if(e.art==='minispielErgebnis'){spiele++;leer+=e.platzierung.filter(p=>PL.istBot(p.uid)&&p.wert==null).length}
  R={...R,...r.patch};
 }
 pruefe('9 Bots: Partie endet',R.status==='fertig',{phase:R.spiel&&R.spiel.phase,runde:R.spiel&&R.spiel.runde});
 pruefe('9 Bots: es gab Minispiele',spiele>=8,spiele);
 pruefe('9 Bots: kein Bot verpasst ein Minispiel',leer===0,{leer,spiele});
}

/* ---------- G. Die echte Seite in einer Schein-Umgebung ---------- */
async function teilG(K){
 K=K||{};const N=K.bots==="9"?10:5;const P=s=>'['+(K.name||'locker')+'] '+s;
 const t0=Date.parse('2026-12-11T20:00:00Z');const uhr={t:t0};
 let tid=0;const timer=new Map();
 const fehlerG=[];
 const plan=(fn,ms,iv)=>{const id=++tid;timer.set(id,{id,t:uhr.t+Math.max(0,+ms||0),fn,iv:iv?Math.max(1,+ms||1):0});return id};
 const flush=()=>new Promise(r=>setImmediate(r));
 async function laufe(ms){
  const ziel=uhr.t+ms;
  for(;;){let n=null;for(const x of timer.values())if(x.t<=ziel&&(!n||x.t<n.t||(x.t===n.t&&x.id<n.id)))n=x;
   if(!n){uhr.t=ziel;break}
   uhr.t=n.t;if(n.iv)n.t+=n.iv;else timer.delete(n.id);
   try{n.fn()}catch(e){fehlerG.push('Timer: '+(e&&e.stack||e))}
   await flush();}
 }
 /* DOM-Attrappe */
 const ctx2d=()=>new Proxy({},{get(t,k){if(k in t)return t[k];if(k==='measureText')return()=>({width:10});if(typeof k==='string'&&k.startsWith('create'))return()=>({addColorStop(){}});if(k==='getImageData')return()=>({data:new Uint8ClampedArray(4)});return function(){}},set(t,k,v){t[k]=v;return true}});
 function el(tag){
  const e={tagName:String(tag||'div').toUpperCase(),_html:'',hidden:false,style:{setProperty(){},removeProperty(){},getPropertyValue(){return''}},dataset:{},className:'',textContent:'',value:'',scrollTop:0,width:300,height:150,firstChild:null,children:[],
   classList:{add(){},remove(){},toggle(){},contains(){return false}},
   set innerHTML(v){this._html=String(v)},get innerHTML(){return this._html},
   querySelector(){return null},querySelectorAll(){return[]},appendChild(c){this.children.push(c);return c},removeChild(){},remove(){},insertBefore(c){return c},
   addEventListener(){},removeEventListener(){},setAttribute(){},getAttribute(){return null},removeAttribute(){},focus(){},blur(){},click(){},
   getBoundingClientRect(){return{width:390,height:470,left:0,top:0,right:390,bottom:470}},getContext(){return ctx2d()},
   setPointerCapture(){},releasePointerCapture(){},closest(){return null},matches(){return false},contains(){return false},
   get offsetWidth(){return 390},get offsetHeight(){return 470},get clientWidth(){return 390},get clientHeight(){return 470}};
  return e;
 }
 const knoten=new Map();const q=sel=>{if(!knoten.has(sel))knoten.set(sel,el('div'));return knoten.get(sel)};
 const ls=new Map([['pc_ab18','true']]);
 let zufall=12345;const rnd=()=>{zufall=(zufall*1103515245+12345)%2147483648;return zufall/2147483648};
 const M=Object.create(Math);M.random=rnd;
 class SDate extends Date{constructor(...a){if(a.length)super(...a);else super(uhr.t)}static now(){return uhr.t}}
 const rafOffen=new Set();   // offene requestAnimationFrame-Aufrufe = laufende Bild-Schleifen
 const sandbox={
  console:{log(){},info(){},debug(){},warn(){},error(...a){fehlerG.push('console.error: '+a.map(x=>x&&x.stack||String(x)).join(' '))}},
  setTimeout:(f,ms)=>plan(f,ms,false),clearTimeout:id=>timer.delete(id),setInterval:(f,ms)=>plan(f,ms,true),clearInterval:id=>timer.delete(id),
  requestAnimationFrame:f=>{const id=plan(()=>{rafOffen.delete(id);f(uhr.t-t0)},50,false);rafOffen.add(id);return id},cancelAnimationFrame:id=>{rafOffen.delete(id);timer.delete(id)},
  queueMicrotask,URLSearchParams,URL,TextEncoder,TextDecoder,Date:SDate,Math:M,performance:{now:()=>uhr.t-t0},
  devicePixelRatio:3,matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),
  localStorage:{getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>ls.set(k,String(v)),removeItem:k=>ls.delete(k)},
  sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},
  navigator:{vibrate(){return true},userAgent:'node'},
  location:{search:K.search||'?demo',hash:'',origin:'http://localhost:8080',pathname:'/partyclash/',reload(){}},
  history:{replaceState(){}},
  Image:class{constructor(){this.complete=false;this.naturalWidth=0;this._src=''}set src(v){this._src=v;plan(()=>{this.complete=true;this.naturalWidth=120;if(this.onload)this.onload()},5,false)}get src(){return this._src}},
  addEventListener(){},removeEventListener(){},
  document:{body:el('body'),head:el('head'),documentElement:el('html'),hidden:false,visibilityState:'visible',activeElement:null,
   querySelector:q,querySelectorAll:()=>[],getElementById:id=>q('#'+id),createElement:el,createTextNode:()=>el('#text'),
   addEventListener(){},removeEventListener(){}}
 };
 sandbox.window=sandbox;sandbox.self=sandbox;
 const ctx=vm.createContext(sandbox);
 const ladeIn=(f,code)=>{try{vm.runInContext(code!=null?code:fs.readFileSync(f,'utf8'),ctx,{filename:f})}catch(e){fehlerG.push('Laden '+f+': '+(e&&e.stack||e))}};
 for(const s of SOLL)ladeIn(path.join(DIR,s));
 ladeIn('index.html#inline',INLINE);
 if(fehlerG.length)console.log('  Ladefehler:',fehlerG.map(s=>s.slice(0,500)));
 const ev=code=>vm.runInContext(code,ctx);
 await laufe(500);
 if(K.search){   // nur TV-Start prüfen
  await laufe(1500);
  pruefe('TV-Start: TV-Modus an, Code-Eingabe',ev('Z.tv')===true&&/tvForm/.test(ev('tvStartHTML()')));
  pruefe('TV-Start: Meldung bei unbekanntem Code',/Keine offene Party mit Code ABCD/.test(ev('tvStartHTML()')),ev('Z.tvMeldung'));
  pruefe('TV-Start: keine Fehler',fehlerG.length===0,fehlerG.slice(0,3));
  return}
 pruefe('Seite startet im Testmodus (Menü)',ev('Z.view.name')==='menu'&&ev('DEMO')===true,ev('Z.view.name'));
 pruefe('Menü-Ansicht zeichnet',ev('VIEWS.menu()').includes('PARTY'));
 ev('A.neueParty()');
 await laufe(2000);
 pruefe('Warteraum offen mit 3 Bots',ev('Z.view.name')==='raum'&&ev('Z.R&&Z.R.players.length')===4,{view:ev('Z.view.name'),n:ev('Z.R&&Z.R.players.length')});
 ev(`A.botsDazu(null,{dataset:{v:'${K.bots||'1'}'}})`);await laufe(3000);
 pruefe(P('Bots dazu'),ev('Z.R.players.length')===N,ev('Z.R.players.length'));
 ev(`A.einst(null,{dataset:{k:'runden',v:'10'}})`);ev(`A.einst(null,{dataset:{k:'haerte',v:'${K.haerte||'locker'}'}})`);if(K.ohne)ev(`A.einstTog(null,{dataset:{k:'ohneAlkohol'}})`);if(K.ohneBonus)ev(`A.einstTog(null,{dataset:{k:'bonuspokale'}})`);if(K.brett)ev(`A.einst(null,{dataset:{k:'brett',v:'${K.brett}'}})`);await laufe(300);
 if(K.brett)pruefe(P('Brett gewählt: '+K.brett),ev('Z.R.einst.brett')===K.brett&&ev('VIEWS.raum()').includes('Neon-Stadt'));
 pruefe(P('Einstellungen gespeichert'),ev('Z.R.einst.runden')===10&&ev('Z.R.einst.haerte')===(K.haerte||'locker')&&ev('Z.R.einst.ohneAlkohol')===!!K.ohne);
 pruefe('Warteraum-Ansicht zeichnet',ev('VIEWS.raum()').includes('Party starten'));
 ev('A.starten()');await laufe(1500);
 pruefe('Spiel läuft, Ansicht spiel',ev('Z.R.status')==='laeuft'&&ev('Z.view.name')==='spiel',{status:ev('Z.R.status'),view:ev('Z.view.name')});
 pruefe('Grafik läuft',ev('!!Z.G'));
 /* Rückstand: 60 Ereignisse auf einmal (≈ 21 s) → Grafik springt sofort auf den Stand (Live-Test 11.12.2026) */
 if(!K.tv)pruefe('Grafik spielt keinen Rückstand über 15 s nach',ev("Z.G.abspielen(Array.from({length:60},()=>({art:'dran',uid:'ich'})));Z.G.restDauer()")<=15000,ev('Z.G.restDauer()'));
 let tvTrink=0,tvMini=0;
 if(K.tv){ev('A.tvUmschalten()');await laufe(300);pruefe(P('TV-Ansicht an, Grafik neu gebaut'),ev('Z.tv')===true&&ev('!!Z.G'))}
 /* „Ich“ spiele über die Knöpfe */
 const menschZug=`(()=>{const R=Z.R;if(!R||!R.spiel||R.status!=='laeuft')return'';const S=R.spiel;
  const h=fussHTML();if(typeof h!=='string'||!h)throw new Error('fussHTML leer');renderBar();
  if(Z.trinkListe.length){A.trinkOk();return'trinkOk'}
  if(wartetAufLeitung())return'';
  /* Schluck-Guthaben nebenbei verteilen (auch während Animationen): erst 1 (Teil), dann den Rest */
  if((S.phase==='zug'||S.phase==='minispiel')&&S.spieler[Z.uid].zuVerteilen>0&&!PCLogik.wartetAuf(S).includes(Z.uid)&&/class="gutbox"/.test(h)){
   const E=v=>({dataset:{v}});const z=S.reihenfolge.find(u=>u!==Z.uid);const leer={target:{closest:()=>null}};
   if(!Z.vt.an[z])A.vtPlus(leer,E(z),leer);if(S.spieler[Z.uid].verteilt%2)A.vtZufall();A.verteilen();return'guthaben'}
  if(Z.G&&Z.G.laeuft())return'';
  if(!PCLogik.wartetAuf(S).includes(Z.uid))return'';
  if(S.phase==='minispiel')return'';
  const o=S.offen;const art=S.phase==='zug'?o.art:S.phase;const E=v=>({dataset:{v}});
  switch(art){
   case'reihenfolge':A.wuerfeln();break;
   case'wuerfeln':if(o.optionen.length&&!Z.wahl.g){A.gWahl(null,E(o.optionen[0]));const g=GG[Z.wahl.g];
     if(g.ziel==='zahl')A.zielZahl(null,E('7'));else if(g.ziel==='spieler')A.zielSpieler(null,E(S.reihenfolge.find(u=>u!==Z.uid)));else if(g.ziel==='feld'){Z.wahl.ziel=freieFallenFelder(S)[5];renderFuss()}}
     A.wuerfeln();break;
   case'weg':A.weg(null,E(o.optionen[o.optionen.length-1]));break;
   case'laden':{const id=o.optionen.find(id=>GG[id].preis<=S.spieler[Z.uid].taler);A.kaufen(null,E(id||''));break}
   case'pokal':A.pokal(null,E('1'));break;
   case'verteilen':{A.vtZufall();const u=Object.keys(Z.vt.an)[0];if(u){A.vtMinus(null,E(u));A.vtPlus({target:{closest:()=>null}},E(u),{target:{closest:()=>null}})}A.verteilen();break}
   case'duellGegner':A.duell(null,E(o.optionen[0]));break;
   case'rad':A.rad();break;
  }
  return art;})()`;
 const gesehen={};const phasen=new Set();let ausgesetzt=false,schritte=0,karten=0,fussFehler=null,gutDa=0;
 while(schritte++<30000){
  await laufe(250);
  let art='';
  if(K.tv){   // TV: nur zuschauen – Seitenleiste/Leiste zeichnen, Trink-Bild zählen
   try{if(!ev('tvPanelHTML()+tvBarHTML()'))throw new Error('TV-Ansicht leer')}catch(e){fussFehler=fussFehler||String(e&&e.stack||e)}
   if(/Prost|Strafpunkte!/.test(ev("document.getElementById('trink').innerHTML")))tvTrink++;
   if(ev('!!Z.mini'))tvMini++;
  }else
  try{art=ev(menschZug)}catch(e){fussFehler=fussFehler||String(e&&e.stack||e);}
  if(art)gesehen[art]=(gesehen[art]||0)+1;
  if(!K.tv&&ev("(()=>{const S=Z.R&&Z.R.spiel;const p=S&&S.spieler[Z.uid];return !!(p&&(S.phase==='zug'||S.phase==='minispiel')&&p.zuVerteilen>0)})()"))gutDa++;
  const st=ev('Z.R&&Z.R.spiel&&Z.R.spiel.phase');if(st)phasen.add(st);
  if(ev('Z.mini&&Z.mini.stufe')==='titel'){ev('A.miniLos()');karten++}
  if(!K.tv&&!ausgesetzt&&ev('Z.R&&Z.R.spiel&&Z.R.spiel.runde')>=3){ausgesetzt=true;ev('A.aussetzen()');ev('A.rangliste()');ev('A.spielMenue()');ev('A.closeOvl()');ev('A.ganz()');ev('A.ganz()');ev('A.skip()')}
  if(ev('Z.view.name')==='ende')break;
 }
 pruefe(P('kein Fehler beim Zeichnen des Aktionsbereichs'),!fussFehler,fussFehler);
 pruefe(P('Ergebnis-Ansicht erreicht'),ev('Z.view.name')==='ende',{view:ev('Z.view.name'),status:ev('Z.R&&Z.R.status'),phase:ev('Z.R&&Z.R.spiel&&Z.R.spiel.phase'),runde:ev('Z.R&&Z.R.spiel&&Z.R.spiel.runde')});
 for(const p of ['reihenfolge','zug','minispiel'])pruefe('Phase durchlaufen: '+p,phasen.has(p),[...phasen]);
 if(K.tv){
  pruefe(P('TV: Trink-Bild für alle gezeigt'),tvTrink>0,tvTrink);
  pruefe(P('TV: kein Minispiel am Fernseher'),tvMini===0,tvMini);
  pruefe(P('TV: Ergebnis-Ansicht ohne Nochmal-Knopf'),/Fernseher kommt automatisch/.test(ev('VIEWS.ende()'))&&!/data-a="nochmal"/.test(ev('VIEWS.ende()')));
  pruefe(P('keine Minispiel-Schleifen'),rafOffen.size<=1,rafOffen.size);
  pruefe(P('keine Fehler/Exceptions in der Seite'),fehlerG.length===0,fehlerG.slice(0,5).map(s=>s.slice(0,400)));
  return}
 for(const a of ['reihenfolge','wuerfeln'])pruefe('Knopf benutzt: '+a,!!gesehen[a],gesehen);
 pruefe(P('Minispiel-Titelkarte gezeigt'),karten>0);
 pruefe(P('Schluck-Guthaben nebenbei verteilt (blockiert nicht)'),!gutDa||!!gesehen.guthaben,{gutDa,gesehen});
 /* Nach dem Ende darf höchstens die Brett-Grafik noch eine Bild-Schleife haben – jedes
    Minispiel muss nach fertig() gestoppt sein (Fehler bis 11.12.2026: Schleifen liefen weiter). */
 pruefe(P('keine Minispiel-Schleifen mehr nach dem Ende'),rafOffen.size<=1,rafOffen.size);
 pruefe(P('Aussetzen angekommen'),ev('Z.R.spiel.spieler.ich.aussetzer')===true);
 pruefe('Ergebnis-Ansicht zeichnet',/Konto/.test(ev('VIEWS.ende()')));
 pruefe(P('Hub-Stand verbucht (Demo)'),ev('Z.stand.spiele')===1&&ev('Z.stand.gezaehlt.length')===1,ev('JSON.stringify(Z.stand)'));
 pruefe('Demo-Stand im Browser unter pc_demo_stand',ls.has('pc_demo_stand'));
 /* Nachtragen: fertige Party, deren Siegerehrung man verpasst hat (App zu) → beim nächsten Öffnen gutschreiben */
 if(!K.tv){
  ev("nachtragen({x:{...Z.R,id:'verpasst1',updatedAt:Date.now()},alt:{...Z.R,id:'uralt',updatedAt:Date.now()-5*864e5},z:Z.R})");
  pruefe(P('verpasste Party wird nachgetragen (nur die neue)'),ev('Z.stand.spiele')===2&&ev("Z.stand.gezaehlt.includes('verpasst1')&&!Z.stand.gezaehlt.includes('uralt')"),ev('JSON.stringify(Z.stand.gezaehlt)'));
  ev("nachtragen({x:{...Z.R,id:'verpasst1',updatedAt:Date.now()}})");
  pruefe(P('Nachtragen zählt nicht doppelt'),ev('Z.stand.spiele')===2);
 }
 pruefe(P('keine Fehler/Exceptions in der Seite'),fehlerG.length===0,fehlerG.slice(0,5).map(s=>s.slice(0,400)));
 console.log('  benutzte Knöpfe:',JSON.stringify(gesehen),'· Phasen:',[...phasen].join(','));
 /* Nochmal: neue Party mit denselben Bots */
 ev('A.nochmal()');await laufe(3000);
 pruefe(P('Nochmal öffnet neuen Warteraum mit Bots'),ev('Z.view.name')==='raum'&&ev('Z.R.players.length')===N&&ev('Z.R.einst.runden')===10,{view:ev('Z.view.name'),n:ev('Z.R&&Z.R.players.length')});
 ev('A.menue()');await laufe(300);
 pruefe('Zurück ins Menü',ev('Z.view.name')==='menu');
 pruefe('keine Fehler nach Nochmal/Menü',fehlerG.length===0,fehlerG.slice(0,3).map(s=>s.slice(0,300)));
}

(async()=>{
 const t=Date.now();
 try{await teilF()}catch(e){pruefe('Teil F ohne Absturz',false,String(e&&e.stack||e))}
 try{await teilG()}catch(e){pruefe('Teil G ohne Absturz',false,String(e&&e.stack||e))}
 try{await teilG({name:'10 Leute, Eskalation, ohne Alkohol',bots:'9',haerte:'eskalation',ohne:true,ohneBonus:true})}catch(e){pruefe('Teil G (10 Leute) ohne Absturz',false,String(e&&e.stack||e))}
 try{await teilG({name:'TV-Ansicht, 6 Leute',bots:'1',haerte:'normal',tv:true})}catch(e){pruefe('Teil G (TV) ohne Absturz',false,String(e&&e.stack||e))}
 try{await teilG({name:'Neon-Stadt, 6 Leute, TV',bots:'1',haerte:'normal',brett:'neonstadt',tv:true})}catch(e){pruefe('Teil G (Neon-Stadt TV) ohne Absturz',false,String(e&&e.stack||e))}
 try{await teilG({name:'Neon-Stadt, 10 Leute',bots:'9',haerte:'eskalation',brett:'neonstadt'})}catch(e){pruefe('Teil G (Neon-Stadt) ohne Absturz',false,String(e&&e.stack||e))}
 try{await teilG({name:'TV-Start',search:'?demo&tv=ABCD'})}catch(e){pruefe('Teil G (TV-Start) ohne Absturz',false,String(e&&e.stack||e))}
 console.log(`\n${ok} Prüfungen ok, ${fehler} Fehler (${((Date.now()-t)/1000).toFixed(1)} s)`);
 console.log(fehler?'❌ NICHT alle grün':'✅ alle grün');
 process.exit(fehler?1:0);
})();
