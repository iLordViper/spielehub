/* Prüft die Partyclash-Minispiele ohne Browser.
   Start:  node partyclash/minispiele/minispiele.test.js

   Was geprüft wird:
     - jede .js-Datei im Ordner ist syntaktisch in Ordnung (node --check)
     - alle Dateien laden ohne DOM (kein window/document in Node)
     - jede Minispiel-Datei registriert genau ein Minispiel
     - Pflichtfelder, eindeutige ids, besser hoch/niedrig, dauer 15–60,
       arten gültig, Register weist kaputte/doppelte Einträge ab
     - aufgabe(seed): gleicher seed = gleiche Aufgabe, andere seeds = andere
     - bot(seed, staerke): deterministisch, endliche Zahl im bereich,
       nicht schlechter als „schlechtester“, starke Bots im Schnitt besser
     - test.html bindet register.js und jede Minispiel-Datei ein
     - Tonnamen in den Dateien (s.ton('…')) stehen alle in PCMinispiele.TOENE
       und test.html kennt einen Klang für jeden Namen
   starten() wird hier NICHT aufgerufen (braucht einen Browser → test.html).

   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ORDNER=__dirname;
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+info:''))}};
const info=t=>console.log('  · '+t);

/* ---------- Dateien ---------- */
const alle=fs.readdirSync(ORDNER).filter(f=>f.endsWith('.js')).sort();
const spielDateien=alle.filter(f=>f!=='register.js'&&!f.endsWith('.test.js'));
pruefe('register.js vorhanden',alle.indexOf('register.js')>=0);
pruefe('mindestens 6 Minispiel-Dateien',spielDateien.length>=6,spielDateien.length);

for(const f of alle){
  let fehler='';
  try{execFileSync(process.execPath,['--check',path.join(ORDNER,f)],{stdio:'pipe'})}catch(e){fehler=String(e.stderr||e.message)}
  pruefe('node --check '+f,!fehler,fehler);
}

/* ---------- Laden ohne DOM ---------- */
pruefe('kein DOM in Node',typeof document==='undefined'&&typeof window==='undefined');
const PCM=require('./register.js');
pruefe('API vollständig',['registrieren','liste','hole','helfer','TOENE','ARTEN'].every(k=>PCM[k]!==undefined));
const proDatei={};
for(const f of spielDateien){
  const vorher=PCM.liste().length;let fehler='';
  try{require('./'+f)}catch(e){fehler=e.message}
  pruefe('lädt ohne DOM: '+f,!fehler,fehler);
  const neu=PCM.liste().slice(vorher);
  pruefe(f+' registriert genau ein Minispiel',neu.length===1,neu.length);
  if(neu[0]){proDatei[f]=neu[0];pruefe(f+' heißt wie seine id',f===neu[0].id+'.js',neu[0].id)}
}
const L=PCM.liste();
info('registriert: '+L.map(d=>d.emoji+' '+d.id).join(', '));

/* ---------- Register weist Fehler ab ---------- */
{
  const gut=()=>({id:'probe-x',name:'Probe',emoji:'🧪',arten:['alle'],dauer:20,besser:'hoch',regel:'r',anleitung:'a',starten(){return{stopp(){}}},bot(){return 1}});
  const wirft=d=>{try{PCM.registrieren(d);return false}catch(e){return true}};
  pruefe('ohne id → Fehler',wirft(Object.assign(gut(),{id:''})));
  pruefe('dauer 10 → Fehler',wirft(Object.assign(gut(),{dauer:10})));
  pruefe('dauer 61 → Fehler',wirft(Object.assign(gut(),{dauer:61})));
  pruefe('besser falsch → Fehler',wirft(Object.assign(gut(),{besser:'mehr'})));
  pruefe('Art unbekannt → Fehler',wirft(Object.assign(gut(),{arten:['alle','bunt']})));
  pruefe('ohne bot → Fehler',wirft(Object.assign(gut(),{bot:undefined})));
  pruefe('doppelte id → Fehler',L.length>0&&wirft(Object.assign(gut(),{id:L[0].id})));
  pruefe('Register unverändert nach Fehlversuchen',PCM.liste().length===L.length);
}

/* ---------- Pflichtfelder ---------- */
const ids=new Set();
for(const d of L){
  const n=d.id;
  pruefe(n+': Prüfung des Registers',PCM._pruefeDef(d)==='',PCM._pruefeDef(d));
  pruefe(n+': id eindeutig',!ids.has(n));ids.add(n);
  pruefe(n+': hole(id)',PCM.hole(n)===d);
  pruefe(n+': dauer 15–60',d.dauer>=15&&d.dauer<=60,d.dauer);
  pruefe(n+': besser',d.besser==='hoch'||d.besser==='niedrig',d.besser);
  pruefe(n+': arten enthält alle',d.arten.indexOf('alle')>=0,d.arten);
  pruefe(n+': regel ist ein Satz (≤ 80 Zeichen)',d.regel.length<=80,d.regel.length);
  pruefe(n+': anleitung 2–3 Sätze (≤ 260 Zeichen)',d.anleitung.length>=40&&d.anleitung.length<=260,d.anleitung.length);
  pruefe(n+': bereich gesetzt',Array.isArray(d.bereich),d.bereich);
  pruefe(n+': schlechtester im bereich',d.schlechtester>=d.bereich[0]&&d.schlechtester<=d.bereich[1],d.schlechtester);
  pruefe(n+': format gibt Text',typeof d.format(d.schlechtester)==='string'&&d.format(d.bereich[1]).length>0);
  pruefe(n+': aufgabe vorhanden',typeof d.aufgabe==='function');
}

/* ---------- Zufall ---------- */
{
  const H=PCM.helfer;
  const a=H.zufall(42,'x'),b=H.zufall(42,'x'),c=H.zufall(42,'y'),d=H.zufall(43,'x');
  const fa=[a(),a(),a()],fb=[b(),b(),b()],fc=[c(),c(),c()],fd=[d(),d(),d()];
  pruefe('zufall: gleicher seed+salz = gleiche Folge',JSON.stringify(fa)===JSON.stringify(fb));
  pruefe('zufall: anderes salz = andere Folge',JSON.stringify(fa)!==JSON.stringify(fc));
  pruefe('zufall: anderer seed = andere Folge',JSON.stringify(fa)!==JSON.stringify(fd));
  pruefe('zufall: Werte 0…1',fa.concat(fc,fd).every(x=>x>=0&&x<1));
  const e=H.zufall('abc','x'),f=H.zufall('abc','x');pruefe('zufall: Text-Seed geht',e()===f());
  pruefe('zahl deutsch',H.zahl(1234.5,1)==='1.234,5'&&H.zahl(3,0)==='3',H.zahl(1234.5,1));
}

/* ---------- aufgabe: gleicher seed = gleiche Aufgabe ---------- */
const SEEDS=[1,2,3,7,42,999,12345,2026,77777,4294967295,0.5,'text-seed'];
for(const d of L){
  const n=d.id;
  const gleich=SEEDS.every(sd=>JSON.stringify(d.aufgabe(sd))===JSON.stringify(d.aufgabe(sd)));
  pruefe(n+': aufgabe deterministisch',gleich);
  const verschieden=new Set(SEEDS.map(sd=>JSON.stringify(d.aufgabe(sd)))).size;
  pruefe(n+': verschiedene seeds → verschiedene Aufgaben',verschieden>=SEEDS.length-1,verschieden);
  const j=JSON.stringify(d.aufgabe(5));
  pruefe(n+': aufgabe ist reine Daten (JSON-fähig)',JSON.stringify(JSON.parse(j))===j);
}

/* ---------- bot ---------- */
const STAERKEN=[0,0.25,0.5,0.75,1];
for(const d of L){
  const n=d.id,hoch=d.besser==='hoch';
  let det=true,endlich=true,imBereich=true,besserAlsSchlecht=true,beispiel='';
  for(const sd of SEEDS)for(const k of STAERKEN){
    const w=d.bot(sd,k),w2=d.bot(sd,k);
    if(w!==w2)det=false;
    if(typeof w!=='number'||!isFinite(w))endlich=false;
    if(!(w>=d.bereich[0]&&w<=d.bereich[1])){imBereich=false;beispiel=sd+'/'+k+' → '+w}
    if(hoch?w<d.schlechtester:w>d.schlechtester){besserAlsSchlecht=false;beispiel=sd+'/'+k+' → '+w}
  }
  pruefe(n+': bot deterministisch',det);
  pruefe(n+': bot gibt endliche Zahl',endlich);
  pruefe(n+': bot im bereich '+JSON.stringify(d.bereich),imBereich,beispiel);
  pruefe(n+': bot nicht schlechter als schlechtester',besserAlsSchlecht,beispiel);
  pruefe(n+': bot ohne staerke geht',isFinite(d.bot(7))&&d.bot(7)===d.bot(7,0.5));
  /* Tendenz: Schnitt über 300 Seeds */
  const schnitt=k=>{let s=0;for(let i=1;i<=300;i++)s+=d.bot(i*7919,k);return s/300};
  const m=STAERKEN.map(schnitt);
  info(n+' Bot-Schnitt (Stärke 0/.25/.5/.75/1): '+m.map(x=>Math.round(x*100)/100).join(' / ')+' ('+d.besser+' besser)');
  pruefe(n+': starker Bot im Schnitt besser als schwacher',hoch?m[4]>m[0]:m[4]<m[0],m[0]+' vs '+m[4]);
  pruefe(n+': mittlerer Bot liegt dazwischen',hoch?(m[2]>=m[0]&&m[2]<=m[4]):(m[2]<=m[0]&&m[2]>=m[4]),m.join(' / '));
  const streu=new Set();for(let i=1;i<=50;i++)streu.add(d.bot(i,0.5));
  pruefe(n+': bot streut (nicht immer derselbe Wert)',streu.size>=5,streu.size);
}

/* ---------- Spezielles ---------- */
{
  const Z=PCM.hole('zapfmeister');
  if(Z){const g=Z.aufgabe(1).glaeser[0];let ok2=true,vor=0;for(let t=0;t<=4;t+=0.01){const v=Z._stand(g,t);if(v<vor)ok2=false;vor=v}
    pruefe('zapfmeister: Füllstand steigt immer',ok2);
    pruefe('zapfmeister: Glas nach 2–3,5 s voll',(()=>{let t=0;while(Z._stand(g,t)<1&&t<10)t+=0.01;return t>=2&&t<=3.5})())}
  const U=PCM.hole('huetchenspiel');
  if(U){pruefe('huetchenspiel: Bonus bricht Gleichstand, bleibt unter 1',U._wertAus(3,[500])>U._wertAus(3,[1500])&&U._wertAus(3,[0])<4&&U._wertAus(3,[9000])===3);
    pruefe('huetchenspiel: 0 Runden = 0',U._wertAus(0,[])===0);
    const R=U.aufgabe(9).runden;let z=true;for(const r of R){let k=r.kugel;for(let j=0;j<r.tausch.length;j+=2){const a=r.tausch[j],b=r.tausch[j+1];if(a===b)z=false;k=k===a?b:k===b?a:k}if(k!==r.ziel)z=false}
    pruefe('huetchenspiel: Ziel passt zu den Vertauschungen',z)}
  const F=PCM.hole('farbchaos');
  if(F){const K=F.aufgabe(3).karten;pruefe('farbchaos: Wort nie in eigener Farbe',K.every(k=>k.wort!==k.farbe));
    pruefe('farbchaos: nie zweimal dieselbe Karte hintereinander',K.every((k,i)=>!i||!(k.wort===K[i-1].wort&&k.farbe===K[i-1].farbe)))}
  const M=PCM.hole('mutprobe');
  if(M){const ks=SEEDS.map(s=>M.aufgabe(s).knall);pruefe('mutprobe: Knall 5,5–19 s',ks.every(k=>k>=5.5&&k<=19),ks.join(','))}
  const A=PCM.hole('ampelstart');
  if(A){const D=A.aufgabe(4).durchgaenge;pruefe('ampelstart: Finte immer vor Grün',D.every(d=>d.finte<0||(d.finte>0&&d.finte<d.warte)))}
}

/* ---------- test.html und Töne ---------- */
{
  const html=fs.readFileSync(path.join(ORDNER,'test.html'),'utf8');
  pruefe('test.html lädt register.js',/src="register\.js"/.test(html));
  pruefe('test.html lädt register.js vor den Spielen',spielDateien.every(f=>html.indexOf('src="register.js"')<html.indexOf('src="'+f+'"')));
  for(const f of spielDateien)pruefe('test.html lädt '+f,html.indexOf('src="'+f+'"')>=0);
  pruefe('test.html bindet theme.css ein',html.indexOf('../../shared/theme.css')>=0);
  const namen=new Set();
  for(const f of spielDateien.concat(['register.js'])){
    const src=fs.readFileSync(path.join(ORDNER,f),'utf8');
    const re=/\.ton\('([a-z]+)'\)/g;let m;while((m=re.exec(src)))namen.add(m[1]);
    const re2=/\[\s*'[^']*'\s*,\s*'#[0-9A-Fa-f]{6}'\s*,\s*'([a-z]+)'\s*\]/g;   // [text,'#farbe',ton]-Tabellen
    while((m=re2.exec(src)))namen.add(m[1]);
    pruefe(f+': kein Math.random()',src.indexOf('Math.random(')<0);
  }
  for(const n of namen)pruefe('Ton "'+n+'" steht in TOENE',PCM.TOENE[n]!==undefined);
  for(const n of Object.keys(PCM.TOENE))pruefe('test.html hat Klang für "'+n+'"',html.indexOf("'"+n+"'")>=0||html.indexOf(n+':')>=0);
  info('Tonnamen benutzt: '+[...namen].sort().join(', '));
}

console.log((bad?'❌ ':'✅ ')+ok+' Prüfungen ok, '+bad+' Fehler');
process.exit(bad?1:0);
