/* Prüft die Casinoclash-Spiele ohne Browser.
   Start:  node casinoclash/spiele/spiele.test.js        (dauert ≈ 10–20 s)
   Schneller (nur 100.000 Züge je Quote, z. B. beim Basteln):
           node casinoclash/spiele/spiele.test.js schnell

   Was geprüft wird:
     - alle .js-Dateien in spiele/ und ../toene.js: node --check, laden ohne DOM
     - jede Spiel-Datei registriert genau ein Spiel, Dateiname = id
     - Vertragsfelder (docs/casinoclash-schnittstellen.md, Abschnitt 3), Register
       weist kaputte/doppelte Spiele ab
     - Tonnamen: CCSpiele.TOENE = Liste im Vertrag (Abschnitt 6) = CCToene.NAMEN,
       jeder Ton hat einen Klang, jede ton('…')-Stelle in den Spielen ist erlaubt
     - kein Math.random in den Spiel-Dateien; simulieren/bot laufen auch, wenn
       Math.random eine Ausnahme wirft
     - simulieren: gleicher Zufall = gleiche Ergebnisse
     - Auszahlungsquoten über 1 Mio. simulierte Züge je Variante in den Bändern
       (Automat 94–97 % je Thema, Blackjack 98–100 %, Roulette 97,3 %, Kugelfall
       96–98 % je Risiko); gewinn ganzzahlig, ≥ 0, ≤ einsatz × maxQuote
     - Bots: deterministisch, Einsätze passen zu den Chips, Gewinne gedeckelt,
       Schnitt plausibel; ohne Chips kein Zug
     - Roulette: Drehplan (Abstände 30 s, letzte ≥ 3 s vor Ende, gleicher Seed =
       gleiche Zahlen) und Kasse (Wetten werden bei der Drehung genau einmal
       abgerechnet, Extras je Drehung nur einmal, Rundenende rechnet alles ab)
     - test.html lädt register.js, alle Spiele und ../toene.js
   oeffnen() wird hier NICHT aufgerufen (braucht einen Browser → test.html).

   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ORDNER=__dirname,CC_ORDNER=path.join(__dirname,'..'),DOCS=path.join(__dirname,'..','..','docs');
const SCHNELL=process.argv.includes('schnell');
// Im Schnelltest (100.000 Runden) streuen die seltenen Großgewinne stärker –
// deshalb ist das Band der SIMULIERTEN Quoten dort weiter (TOL).
const TOL=SCHNELL?.025:0;
const N=SCHNELL?100000:1000000;
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+info:''))}};
const info=t=>console.log('  · '+t);
const prozent=x=>(x*100).toFixed(2)+' %';
const t0=Date.now();

/* ---------- Dateien ---------- */
const alle=fs.readdirSync(ORDNER).filter(f=>f.endsWith('.js')).sort();
const spielDateien=alle.filter(f=>f!=='register.js'&&!f.endsWith('.test.js'));
pruefe('register.js vorhanden',alle.indexOf('register.js')>=0);
pruefe('vier Spiel-Dateien',['automat.js','blackjack.js','roulette.js','kugelfall.js'].every(f=>spielDateien.indexOf(f)>=0),spielDateien.join(','));
for(const f of alle.map(f=>path.join(ORDNER,f)).concat([path.join(CC_ORDNER,'toene.js')])){
  let fehler='';try{execFileSync(process.execPath,['--check',f],{stdio:'pipe'})}catch(e){fehler=String(e.stderr||e.message)}
  pruefe('node --check '+path.basename(f),!fehler,fehler);
}

/* ---------- Laden ohne DOM ---------- */
pruefe('kein DOM in Node',typeof document==='undefined'&&typeof window==='undefined');
const CC=require('./register.js');
pruefe('API vollständig',['registrieren','liste','hole','helfer','TOENE','EINSAETZE','_pruefeDef'].every(k=>CC[k]!==undefined));
for(const f of spielDateien){
  const vorher=CC.liste().length;let fehler='';
  try{require('./'+f)}catch(e){fehler=e.stack}
  pruefe('lädt ohne DOM: '+f,!fehler,fehler);
  const neu=CC.liste().slice(vorher);
  pruefe(f+' registriert genau ein Spiel',neu.length===1,neu.length);
  if(neu[0])pruefe(f+' heißt wie seine id',f===neu[0].id+'.js',neu[0].id);
}
const L=CC.liste();
info('registriert: '+L.map(d=>d.emoji+' '+d.id).join(', '));
const T=require('../toene.js');
pruefe('toene.js lädt ohne DOM, API vollständig',['spielen','musik','stumm','musikStumm','NAMEN','bereit'].every(k=>T[k]!==undefined));
let still=true;try{T.spielen('jackpot');T.musik(true,{schnell:true});T.musik(false);T.stumm(true);T.stumm(false);T.musikStumm(true)}catch(e){still=false}
pruefe('toene.js: Aufrufe in Node werfen nicht',still);

/* ---------- Register weist Fehler ab ---------- */
{
  const gut=()=>({id:'probe-x',name:'Probe',emoji:'🧪',regel:'r',anleitung:'a',minEinsatz:10,maxEinsatz:null,maxQuote:2,gemeinsam:false,
    oeffnen(){return{schliessen(){},rundenende(){}}},rundenende(){},simulieren(){return{gewinn:0,extra:{}}},bot(){return []}});
  const wirft=d=>{try{CC.registrieren(d);return false}catch(e){return true}};
  pruefe('ohne id → Fehler',wirft(Object.assign(gut(),{id:''})));
  pruefe('maxQuote 0 → Fehler',wirft(Object.assign(gut(),{maxQuote:0})));
  pruefe('minEinsatz fehlt → Fehler',wirft(Object.assign(gut(),{minEinsatz:undefined})));
  pruefe('ohne simulieren → Fehler',wirft(Object.assign(gut(),{simulieren:undefined})));
  pruefe('ohne rundenende → Fehler',wirft(Object.assign(gut(),{rundenende:undefined})));
  pruefe('gemeinsam ohne drehungen → Fehler',wirft(Object.assign(gut(),{gemeinsam:true})));
  pruefe('doppelte id → Fehler',wirft(Object.assign(gut(),{id:'automat'})));
  pruefe('Register unverändert nach Fehlversuchen',CC.liste().length===L.length);
}

/* ---------- Vertragsfelder ---------- */
const ERWARTET={automat:{maxQuote:500,gemeinsam:false},blackjack:{maxQuote:2.5,gemeinsam:false},roulette:{maxQuote:36,gemeinsam:true},kugelfall:{maxQuote:50,gemeinsam:false}};
for(const d of L){
  const n=d.id;
  pruefe(n+': Prüfung des Registers',CC._pruefeDef(d)==='',CC._pruefeDef(d));
  pruefe(n+': hole(id)',CC.hole(n)===d);
  pruefe(n+': regel ist ein Satz (≤ 80 Zeichen)',d.regel.length<=80,d.regel.length);
  pruefe(n+': anleitung 2–3 Sätze (40–300 Zeichen)',d.anleitung.length>=40&&d.anleitung.length<=300,d.anleitung.length);
  pruefe(n+': minEinsatz 10',d.minEinsatz===10,d.minEinsatz);
  pruefe(n+': maxEinsatz null (alles erlaubt)',d.maxEinsatz===null,d.maxEinsatz);
  if(ERWARTET[n]){pruefe(n+': maxQuote '+ERWARTET[n].maxQuote,d.maxQuote===ERWARTET[n].maxQuote,d.maxQuote);pruefe(n+': gemeinsam '+ERWARTET[n].gemeinsam,d.gemeinsam===ERWARTET[n].gemeinsam)}
  pruefe(n+': oeffnen hat 2 Parameter (el, opt)',d.oeffnen.length===2,d.oeffnen.length);
  pruefe(n+': simulieren hat 3 Parameter',d.simulieren.length===3,d.simulieren.length);
  pruefe(n+': bot hat 3 Parameter',d.bot.length>=2&&d.bot.length<=3,d.bot.length);
  let wirft=false;try{d.rundenende()}catch(e){wirft=e.message}
  pruefe(n+': def.rundenende() ohne offene Platte geht',!wirft,wirft);
}

/* ---------- Zufall ---------- */
{
  const H=CC.helfer;
  const a=H.zufall(42,'x',1),b=H.zufall(42,'x',1),c=H.zufall(42,'x',2),d=H.zufall(43,'x',1);
  const fa=[a(),a(),a()],fb=[b(),b(),b()],fc=[c(),c(),c()],fd=[d(),d(),d()];
  pruefe('zufall: gleicher seed+salz = gleiche Folge',JSON.stringify(fa)===JSON.stringify(fb));
  pruefe('zufall: anderes salz = andere Folge',JSON.stringify(fa)!==JSON.stringify(fc));
  pruefe('zufall: anderer seed = andere Folge',JSON.stringify(fa)!==JSON.stringify(fd));
  pruefe('zufall: Werte 0…1',fa.concat(fc,fd).every(x=>x>=0&&x<1));
  pruefe('zufall: Text-Seed geht',H.zufall('abc','x')()===H.zufall('abc','x')());
  pruefe('zahl deutsch',H.zahl(1234.5,1)==='1.234,5'&&H.chipsText(1250)==='1.250',H.zahl(1234.5,1));
  pruefe('kurz',H.kurz(950)==='950'&&H.kurz(1200)==='1,2k'&&H.kurz(25000)==='25k',[H.kurz(950),H.kurz(1200),H.kurz(25000)].join(' '));
  pruefe('gewichtet trifft nur gültige Indizes',(()=>{const r=H.zufall(1);for(let i=0;i<1000;i++){const x=H.gewichtet(r,[3,0,1]);if(x!==0&&x!==2)return false}return true})());
  const bz=[];for(let i=1;i<200;i++){const e=H.botEinsatz(H.zufall(i),1000,10,null);bz.push(e)}
  pruefe('botEinsatz: 10 … Chips, im Chip-Raster',bz.every(e=>e>=10&&e<=1000&&e%10===0),bz.join(','));
  pruefe('botEinsatz: unter Mindesteinsatz → 0',H.botEinsatz(H.zufall(1),9,10,null)===0);
}

/* ---------- Töne ---------- */
{
  const doc=fs.readFileSync(path.join(DOCS,'casinoclash-schnittstellen.md'),'utf8');
  const m=doc.match(/Namen \(= `CCSpiele\.TOENE`\):\s*`([^`]+)`/);
  const vertrag=m?m[1].split(/[,\s]+/).filter(Boolean):[];
  const toene=Object.keys(CC.TOENE);
  pruefe('Vertrag nennt Tonnamen',vertrag.length>=15,vertrag.length);
  pruefe('TOENE = Liste im Vertrag',JSON.stringify(toene.slice().sort())===JSON.stringify(vertrag.slice().sort()),toene.join(',')+' vs '+vertrag.join(','));
  pruefe('CCToene.NAMEN = TOENE',JSON.stringify(T.NAMEN.slice().sort())===JSON.stringify(toene.slice().sort()));
  for(const n of toene)pruefe('Klang vorhanden: '+n,typeof T._klaenge[n]==='function');
  const benutzt=new Set();
  for(const f of spielDateien.concat(['register.js'])){
    const src=fs.readFileSync(path.join(ORDNER,f),'utf8');
    const re=/\.ton\('([A-Za-z]+)'/g;let x;while((x=re.exec(src)))benutzt.add(x[1]);
    pruefe(f+': kein Math.random',src.indexOf('Math.random')<0);
  }
  for(const n of benutzt)pruefe('Ton "'+n+'" ist erlaubt',CC.TOENE[n]!==undefined);
  info('Töne benutzt: '+[...benutzt].sort().join(', '));
}

/* Math.random während simulieren/bot sperren */
const echtRandom=Math.random;
const sperren=()=>{Math.random=()=>{throw new Error('Math.random in simulieren/bot!')}};
const freigeben=()=>{Math.random=echtRandom};

/* ---------- simulieren: deterministisch ---------- */
const H=CC.helfer;
const WAHL={automat:[{thema:'frucht'},{thema:'gold'},{thema:'weltall'}],blackjack:[{}],roulette:[{art:'rot'},{art:'zahl',n:17},{art:'d2'}],kugelfall:[{risiko:'niedrig'},{risiko:'mittel'},{risiko:'hoch'}]};
for(const d of L){
  const lauf=(seed,w)=>{const r=H.zufall(seed,'det');const out=[];for(let i=0;i<300;i++)out.push(d.simulieren(r,100,w));return JSON.stringify(out)};
  let fehler='';sperren();
  try{for(const w of WAHL[d.id]||[{}]){pruefe(d.id+': simulieren deterministisch '+JSON.stringify(w),lauf(5,w)===lauf(5,w));pruefe(d.id+': anderer Zufall → andere Ergebnisse '+JSON.stringify(w),lauf(5,w)!==lauf(6,w))}}
  catch(e){fehler=e.message}freigeben();
  pruefe(d.id+': simulieren ohne Math.random',!fehler,fehler);
  const r=d.simulieren(H.zufall(1),100,(WAHL[d.id]||[{}])[0]);
  pruefe(d.id+': simulieren → {gewinn, extra}',typeof r.gewinn==='number'&&r.extra&&typeof r.extra==='object');
  pruefe(d.id+': extra ist JSON-fähig',JSON.stringify(JSON.parse(JSON.stringify(r.extra)))===JSON.stringify(r.extra));
}

/* ---------- Auszahlungsquoten ---------- */
function quote(d,wahl,n,einsatz){
  const r=H.zufall(20261212,d.id,JSON.stringify(wahl));let ges=0,aus=0,maxF=0,fehler='',treffer=0;const extras={};
  for(let i=0;i<n;i++){
    const w=typeof wahl==='function'?wahl(i,r):wahl;
    const x=d.simulieren(r,einsatz,w);const e=x.einsatz||einsatz;
    ges+=e;aus+=x.gewinn;if(x.gewinn>0)treffer++;
    if(!fehler&&(!Number.isInteger(x.gewinn)||x.gewinn<0||x.gewinn>e*d.maxQuote+1e-9))fehler='gewinn '+x.gewinn+' bei einsatz '+einsatz;
    const f=x.gewinn/einsatz;if(f>maxF)maxF=f;
    for(const k in x.extra)if(x.extra[k]===true)extras[k]=(extras[k]||0)+1;
  }
  return {q:aus/ges,maxF,fehler,treffer:treffer/n,extras};
}
sperren();
try{
  const A=CC.hole('automat');
  for(const th of Object.keys(A.THEMEN)){
    const ex=A._quote(th);const s=quote(A,{thema:th},N,100);
    info('Automat '+th+': '+prozent(s.q)+' simuliert ('+N.toLocaleString('de-DE')+' Drehs), exakt '+prozent(ex)+', Dreh mit Gewinn '+prozent(s.treffer)+', Jackpots '+(s.extras.jackpot||0)+', höchster Faktor '+s.maxF);
    pruefe('Automat '+th+': exakte Quote 94–97 %',ex>=.94&&ex<=.97,prozent(ex));
    pruefe('Automat '+th+': simulierte Quote 94–97 %',s.q>=.94-TOL&&s.q<=.97+TOL,prozent(s.q));
    pruefe('Automat '+th+': Gewinne gültig',!s.fehler,s.fehler);
  }
  /* Volatilität: Frucht trifft öfter als Weltall */
  const fr=quote(A,{thema:'frucht'},50000,100),we=quote(A,{thema:'weltall'},50000,100);
  pruefe('Automat: Fruchtgold trifft öfter als Sternenfall',fr.treffer>we.treffer*1.5,prozent(fr.treffer)+' vs '+prozent(we.treffer));
  /* Gewinn bei kleinem Einsatz ganzzahlig */
  const k=quote(A,{thema:'frucht'},20000,10);pruefe('Automat: Einsatz 10 → ganze Chips',!k.fehler,k.fehler);

  const B=CC.hole('blackjack');
  const sb=quote(B,{},N,100);
  info('Blackjack (Grundstrategie): '+prozent(sb.q)+' je gesetztem Chip ('+N.toLocaleString('de-DE')+' Hände), Blackjacks '+prozent((sb.extras.blackjack||0)/N)+', verdoppelt '+prozent((sb.extras.verdoppelt||0)/N));
  pruefe('Blackjack: Quote 98–100 %',sb.q>=.98&&sb.q<=1,prozent(sb.q));
  pruefe('Blackjack: Gewinne gültig',!sb.fehler,sb.fehler);
  pruefe('Blackjack: ≈ 4,5 % Blackjacks',(sb.extras.blackjack||0)/N>.04&&(sb.extras.blackjack||0)/N<.05,(sb.extras.blackjack||0)/N);

  const R=CC.hole('roulette');const arten=Object.keys(R.WETTEN);
  const sr=quote(R,(i,r)=>{const art=arten[i%arten.length];return {art,n:art==='zahl'?Math.floor(r()*37):null}},N,100);
  info('Roulette (alle Wetten gemischt): '+prozent(sr.q)+' ('+N.toLocaleString('de-DE')+' Wetten), exakt 97,30 %');
  pruefe('Roulette: Quote 97,3 % (± 0,4)',Math.abs(sr.q-36/37)<.004+TOL,prozent(sr.q));
  pruefe('Roulette: Gewinne gültig',!sr.fehler,sr.fehler);
  for(const art of arten){let tr=0;for(let z=0;z<=36;z++)tr+=R.WETTEN[art].trifft(z,art==='zahl'?7:null)?1:0;
    pruefe('Roulette '+art+': exakte Quote 36/37',Math.abs(tr*R.WETTEN[art].quote/37-36/37)<1e-9,tr+' Treffer × '+R.WETTEN[art].quote)}
  pruefe('Roulette: Null verliert Rot/Schwarz/Gerade/Ungerade',['rot','schwarz','gerade','ungerade','tief','hoch','d1','d2','d3'].every(a=>!R.WETTEN[a].trifft(0,null)));
  pruefe('Roulette: 18 Rote, 18 Schwarze',(()=>{let r=0,s=0;for(let z=1;z<=36;z++){if(R.WETTEN.rot.trifft(z))r++;if(R.WETTEN.schwarz.trifft(z))s++}return r===18&&s===18})());
  pruefe('Roulette: Kessel hat 37 verschiedene Zahlen',new Set(R.KESSEL).size===37&&R.KESSEL.every(z=>z>=0&&z<=36));

  const K=CC.hole('kugelfall');
  for(const rs of Object.keys(K.RISIKO)){
    const ex=K._quote(rs);const s=quote(K,{risiko:rs},N,100);
    info('Kugelfall '+rs+': '+prozent(s.q)+' simuliert, exakt '+prozent(ex)+', höchster Faktor '+s.maxF+', ≥10× '+(s.extras.gross||0)+'-mal');
    pruefe('Kugelfall '+rs+': exakte Quote 96–98 %',ex>=.96&&ex<=.98,prozent(ex));
    pruefe('Kugelfall '+rs+': simulierte Quote 96–98 %',s.q>=.96-TOL&&s.q<=.98+TOL,prozent(s.q));
    pruefe('Kugelfall '+rs+': Gewinne gültig',!s.fehler,s.fehler);
    pruefe('Kugelfall '+rs+': 13 symmetrische Fächer',K.RISIKO[rs].faecher.length===13&&K.RISIKO[rs].faecher.every((f,i,a)=>f===a[12-i]));
  }
  pruefe('Kugelfall: Fächer 0,2× … 50×',Math.min.apply(null,K.RISIKO.hoch.faecher)===.2&&Math.max.apply(null,K.RISIKO.hoch.faecher)===50&&Math.max.apply(null,K.RISIKO.mittel.faecher)===10);
}catch(e){pruefe('Quoten ohne Math.random',false,e.stack)}
freigeben();

/* ---------- Bots ---------- */
const RUNDE={nr:1,seed:777,start:1.7e12,ende:1.7e12+180000};
const ctxFuer=(d,i)=>({runde:RUNDE,jetzt:RUNDE.start+(i*7919)%170000,station:d.id==='automat'?{id:'automat-1',spiel:'automat',thema:['frucht','gold','weltall'][i%3]}:{id:d.id+'-1',spiel:d.id}});
sperren();
try{
  for(const d of L){
    let det=true,form=true,passt=true,deckel=true,leer=0,ges=0,aus=0,beispiel='',json=true;
    for(let i=0;i<4000;i++){
      const chips=[10,40,100,1000,5000,23456][i%6];
      const a=d.bot(H.zufall(i,'bot'),chips,ctxFuer(d,i)),b=d.bot(H.zufall(i,'bot'),chips,ctxFuer(d,i));
      if(JSON.stringify(a)!==JSON.stringify(b))det=false;
      if(!Array.isArray(a)){form=false;continue}
      if(!a.length){leer++;continue}
      let summe=0;
      for(const z of a){
        if(!(Number.isInteger(z.einsatz)&&z.einsatz>=d.minEinsatz&&Number.isInteger(z.gewinn)&&z.gewinn>=0&&z.extra&&typeof z.extra==='object')){form=false;beispiel=JSON.stringify(z)}
        if(z.gewinn>z.einsatz*d.maxQuote+1e-9){deckel=false;beispiel=JSON.stringify(z)}
        try{if(JSON.stringify(JSON.parse(JSON.stringify(z.extra)))!==JSON.stringify(z.extra))json=false}catch(e){json=false}
        summe+=z.einsatz;ges+=z.einsatz;aus+=z.gewinn;
      }
      if(summe>chips){passt=false;beispiel=chips+' Chips, gesetzt '+summe}
    }
    pruefe(d.id+': bot deterministisch',det);
    pruefe(d.id+': bot liefert [{einsatz, gewinn, extra}]',form,beispiel);
    pruefe(d.id+': bot setzt nie mehr als seine Chips',passt,beispiel);
    pruefe(d.id+': bot-Gewinn ≤ einsatz × maxQuote',deckel,beispiel);
    pruefe(d.id+': bot-extra JSON-fähig',json);
    pruefe(d.id+': bot mit 0 Chips spielt nicht',d.bot(H.zufall(1),0,ctxFuer(d,1)).length===0&&d.bot(H.zufall(1),5,ctxFuer(d,1)).length===0);
    const q=aus/Math.max(1,ges);
    info(d.id+' Bots: '+prozent(q)+' Rückfluss über '+ges.toLocaleString('de-DE')+' Chips, '+leer+' Leerzüge von 4000');
    pruefe(d.id+': bot-Rückfluss plausibel (60–140 %)',q>.6&&q<1.4,prozent(q));
  }
  /* Roulette-Bot: nur auf offene Drehungen, faellig = Drehzeit */
  const R=CC.hole('roulette');const D=R.drehungen(RUNDE);
  let fOk=true,leerSpaet=true;
  for(let i=0;i<500;i++){const jetzt=RUNDE.start+i*360;const z=R.bot(H.zufall(i),1000,{runde:RUNDE,jetzt});
    const offen=D.find(d=>jetzt<d.schluss);
    if(!offen){if(z.length)leerSpaet=false;continue}
    for(const x of z)if(x.faellig!==offen.dreh||x.drehung!==offen.k)fOk=false}
  pruefe('roulette: bot wettet auf die nächste offene Drehung (faellig = dreh)',fOk);
  pruefe('roulette: bot nach der letzten Annahme → kein Zug',leerSpaet);
  const B=CC.hole('blackjack');let dop=0;
  for(let i=0;i<3000;i++){const z=B.bot(H.zufall(i,'d'),1000,{});if(z.length===2){dop++;if(z[1].einsatz!==z[0].einsatz||z[1].gewinn!==z[0].gewinn)fOk=false}}
  pruefe('blackjack: Verdoppeln = zweiter gleicher Eintrag',fOk&&dop>100,dop);
}catch(e){pruefe('Bots ohne Math.random',false,e.stack)}
freigeben();

/* ---------- Roulette: Drehplan ---------- */
{
  const R=CC.hole('roulette');const D=R.drehungen(RUNDE);
  pruefe('Drehplan: 3-Minuten-Runde hat 5 Drehungen',D.length===5,D.length);
  pruefe('Drehplan: erste Drehung 30 s nach Start',D[0].dreh-RUNDE.start===30000,D[0].dreh-RUNDE.start);
  pruefe('Drehplan: Abstand 30 s',D.every((d,i)=>!i||d.dreh-D[i-1].dreh===30000));
  pruefe('Drehplan: letzte ≥ 3 s vor Ende',D[D.length-1].dreh<=RUNDE.ende-3000);
  pruefe('Drehplan: Schluss vor der Drehung, nach Rundenstart',D.every(d=>d.schluss<d.dreh&&d.schluss>RUNDE.start));
  pruefe('Drehplan: k = 1, 2, 3 …',D.every((d,i)=>d.k===i+1));
  pruefe('Drehplan: Zahlen 0–36',D.every(d=>Number.isInteger(d.zahl)&&d.zahl>=0&&d.zahl<=36));
  pruefe('Drehplan: Zahl = helfer.zufall(seed, roulette, k)',D.every(d=>d.zahl===Math.floor(H.zufall(RUNDE.seed,'roulette',d.k)()*37)));
  const D2=R.drehungen(Object.assign({},RUNDE));
  pruefe('Drehplan: gleicher seed = gleiche Zahlen',JSON.stringify(D)===JSON.stringify(D2));
  const D3=R.drehungen(Object.assign({},RUNDE,{seed:778}));
  pruefe('Drehplan: anderer seed = andere Zahlen',JSON.stringify(D.map(d=>d.zahl))!==JSON.stringify(D3.map(d=>d.zahl)));
  for(const sek of [33,60,95,120,183,300]){const r={nr:2,seed:5,start:1000,ende:1000+sek*1000};const d=R.drehungen(r);
    pruefe('Drehplan '+sek+' s: Abstände/Rand',d.length===Math.floor((sek-3-30)/30)+1&&d.every((x,i)=>x.dreh===1000+30000*(i+1))&&(!d.length||d[d.length-1].dreh<=r.ende-3000),d.length)}
  pruefe('Drehplan: Runde < 33 s → keine Drehung',R.drehungen({nr:1,seed:1,start:0,ende:32000}).length===0);
  /* Verteilung der Zahlen über viele Seeds */
  const zaehl=new Array(37).fill(0);for(let s=0;s<37000;s++)zaehl[R.drehungen({nr:1,seed:s,start:0,ende:180000})[0].zahl]++;
  pruefe('Drehplan: Zahlen gleichverteilt (± 15 %)',zaehl.every(n=>n>850&&n<1150),Math.min.apply(null,zaehl)+'…'+Math.max.apply(null,zaehl));
}

/* ---------- Roulette: Kasse (Wetten bleiben stehen, genau einmal abgerechnet) ---------- */
{
  const R=CC.hole('roulette');const runde={nr:9,seed:4242,start:5e12,ende:5e12+180000};const D=R.drehungen(runde);
  let uhr=runde.start+1000;const K=R._kasse.fuer(runde,()=>uhr);
  const aufrufe=[];const zug=(name)=>({fertig(g,x){aufrufe.push({name,g,x})}});
  const d1=D[0],z1=d1.zahl;
  const andere=(z1+1)%37;
  const wette=(k,art,n,e,name)=>K.wetten.push({k,art,n,einsatz:e,zug:zug(name),fertig:false,gewinn:0,meins:true});
  wette(1,'zahl',z1,10,'voll1');wette(1,'zahl',z1,20,'voll2');wette(1,'zahl',andere,10,'daneben');
  wette(1,'rot',null,50,'rot');wette(2,'schwarz',null,30,'spaeter');
  R._kasse.takt();
  pruefe('Kasse: vor der Drehung nichts abgerechnet',aufrufe.length===0,aufrufe.length);
  uhr=d1.dreh+1;R._kasse.takt();R._kasse.takt();
  const a=n=>aufrufe.filter(x=>x.name===n);
  pruefe('Kasse: Drehung 1 genau einmal je Wette',['voll1','voll2','daneben','rot'].every(n=>a(n).length===1)&&a('spaeter').length===0,JSON.stringify(aufrufe));
  pruefe('Kasse: Volltreffer zahlt 36×',a('voll1')[0].g===360&&a('voll2')[0].g===720);
  pruefe('Kasse: volltreffer-Extra nur einmal je Drehung',aufrufe.filter(x=>x.x.volltreffer).length===1);
  pruefe('Kasse: daneben = 0',a('daneben')[0].g===0);
  pruefe('Kasse: Rot richtig ausgewertet',a('rot')[0].g===(R.WETTEN.rot.trifft(z1)?100:0));
  pruefe('Kasse: null-Extra höchstens einmal',aufrufe.filter(x=>x.x.null).length===(z1===0?1:0));
  R._kasse.alle();
  pruefe('Kasse: Rundenende rechnet offene Wetten ab',a('spaeter').length===1&&a('spaeter')[0].g===(R.WETTEN.schwarz.trifft(D[1].zahl)?60:0),JSON.stringify(a('spaeter')));
  R._kasse.alle();R._kasse.takt();
  pruefe('Kasse: nichts doppelt nach erneutem Rundenende',aufrufe.length===5,aufrufe.length);
  /* Null-Fall künstlich */
  const rn={nr:10,seed:0,start:0,ende:180000};const Dn=R.drehungen(rn);let sNull=null;
  for(let s=1;s<5000&&sNull==null;s++){const dd=R.drehungen({nr:10,seed:s,start:0,ende:180000});if(dd[0].zahl===0)sNull=s}
  if(sNull!=null){const rr={nr:11,seed:sNull,start:0,ende:180000};let u2=0;const K2=R._kasse.fuer(rr,()=>u2);const ruf=[];
    for(const art of ['rot','schwarz','gerade'])K2.wetten.push({k:1,art,n:null,einsatz:10,zug:{fertig(g,x){ruf.push({g,x})}},fertig:false,gewinn:0,meins:true});
    u2=30001;R._kasse.takt();
    pruefe('Kasse: Kugel auf 0 → alle verlieren, null-Extra genau einmal',ruf.length===3&&ruf.every(x=>x.g===0)&&ruf.filter(x=>x.x.null).length===1,JSON.stringify(ruf))}
  void Dn;
}

/* ---------- Blackjack-Regeln ---------- */
{
  const B=CC.hole('blackjack');
  const k=(r,f)=>(f||0)*13+r;   // r: 0=A, 1..9=2..10, 10..12=B/D/K
  pruefe('Blackjack: A+K = 21 weich',B._wert([k(0),k(12)]).summe===21);
  pruefe('Blackjack: A+A+9 = 21',B._wert([k(0),k(0),k(8)]).summe===21);
  pruefe('Blackjack: K+D+2 = 22',B._wert([k(12),k(11),k(1)]).summe===22);
  pruefe('Blackjack: Blackjack zahlt 2,5×',B._auswerten([k(0),k(12)],[k(9),k(8)]).faktor===2.5);
  pruefe('Blackjack: beide Blackjack = Einsatz zurück',B._auswerten([k(0),k(12)],[k(0),k(10)]).faktor===1);
  pruefe('Blackjack: 21 aus drei Karten schlägt Geber-BJ nicht',B._auswerten([k(6),k(6),k(5)],[k(0),k(12)]).faktor===0);
  pruefe('Blackjack: Geber überkauft → 2×',B._auswerten([k(9),k(6)],[k(9),k(4),k(9)]).faktor===2);
  pruefe('Blackjack: Strategie 11 gegen 6 = verdoppeln',B._strategie([k(5),k(4)],6,true)==='D');
  pruefe('Blackjack: Strategie 16 gegen 10 = Karte',B._strategie([k(9),k(5)],10,true)==='H');
  pruefe('Blackjack: Strategie Soft 18 gegen 9 = Karte',B._strategie([k(0),k(6)],9,true)==='H');
}

/* ---------- test.html ---------- */
{
  const html=fs.readFileSync(path.join(ORDNER,'test.html'),'utf8');
  pruefe('test.html lädt register.js',/src="register\.js"/.test(html));
  for(const f of spielDateien)pruefe('test.html lädt '+f+' nach register.js',html.indexOf('src="'+f+'"')>html.indexOf('src="register.js"'));
  pruefe('test.html lädt ../toene.js',html.indexOf('src="../toene.js"')>=0);
  pruefe('test.html bindet theme.css ein',html.indexOf('../../shared/theme.css')>=0);
}

console.log((bad?'❌ ':'✅ ')+ok+' Prüfungen ok, '+bad+' Fehler ('+((Date.now()-t0)/1000).toFixed(1)+' s)');
process.exit(bad?1:0);
