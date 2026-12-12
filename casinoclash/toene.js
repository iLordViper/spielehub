/* ==========================================================================
   CASINOCLASH · TÖNE UND MUSIK (casinoclash/toene.js)
   --------------------------------------------------------------------------
   Alle Casino-Geräusche und die Lounge-Musik – komplett ERZEUGT mit WebAudio
   (Oszillatoren, Rauschen, Filter, ein kleiner künstlicher Hall). Keine Dateien.
   Vertrag: docs/casinoclash-schnittstellen.md, Abschnitt 6.

   ÖFFENTLICHE API (global CCToene, in Node per require – dort ist alles stumm)
     CCToene.spielen(name, wert?)    Ton abspielen. wert 0…1 ist optional:
                                       stift → Reihe (höher = weiter unten, Tonhöhe steigt)
                                       fach  → wie gut das Fach ist (0 = 0,2×, 1 = Höchstfach)
                                       chip  → Stapelhöhe (etwas heller)
                                       walze → Länge (1 = 2,2 s, Turbo kürzer)
                                       streu → wie viele Streu-Symbole schon liegen
                                       linie → welche Gewinnlinie (Tonhöhe)
     CCToene.musik(an, {schnell})    leise Lounge-Musik an/aus; schnell:true = Variante für
                                       die letzten 30 s (mehr Tempo, mehr Becken). Wechsel zum
                                       nächsten Takt.
     CCToene.stumm(bool)             alles aus/an (ohne Argument: aktueller Zustand)
     CCToene.musikStumm(bool)        nur die Musik aus/an (ohne Argument: Zustand)
     CCToene.NAMEN                   alle Tonnamen (= Schlüssel von CCSpiele.TOENE)
     CCToene.bereit()                true, sobald der AudioContext läuft

   WICHTIG: Ohne Benutzer-Tipp kein Ton. Der AudioContext wird erst beim ersten
   pointerdown/keydown/touchend angelegt (iPhone/Chrome-Regel). Ein musik(true)
   davor wird gemerkt und startet nach dem ersten Tipp.

   LAUTSTÄRKE: master 0,8 → Kompressor → Lautsprecher. Effekte (sfx) und Musik
   haben eigene Regler (PEGEL unten). Alles bewusst weich: keine Rechteck-
   Spitzen über 2 kHz, Hochtöne kurz und leise, Kompressor fängt Spitzen ab.

   SO FÜGST DU EINEN TON HINZU
     1. In KLAENGE unten einen Eintrag  name:(t,w)=>{ … }  anlegen.
        t = Startzeit (AudioContext-Sekunden), w = wert 0…1 (oder undefined).
        Bausteine: ton(f,t,dauer,laut,{typ,bis,attack,ziel,filter})
                   rausch(t,dauer,laut,{f,q,typ,bis,attack})
                   glocke(f,t,laut,dauer)   metall(f,t,laut)   klack(t,laut,f)
     2. Den Namen in casinoclash/spiele/register.js (TOENE) und im Vertrag
        (Abschnitt 6) eintragen – der Test prüft, dass beide Listen gleich sind.
     3. Wenn der Ton sehr oft kommen kann (z. B. pro Stift), in MINDESTABSTAND
        eine Sperrzeit in ms setzen.

   SO ÄNDERST DU DIE MUSIK
     AKKORDE (MIDI-Noten, ein Takt je Akkord), BASS (Grundtöne) und die Muster
     in musikSchritt(). Tempo: TEMPO.normal / TEMPO.schnell (Schläge pro Minute).
   ========================================================================== */
(function(root){
'use strict';

const NAMEN=['klick','chip','walze','walzeStopp','gewinnKlein','gewinnGross','jackpot','verloren','karte','mischen',
  'kugelRoll','kugelFaellt','stift','fach','muenzen','trink','pleite','rundeStart','rundeEnde','tick',
  'freispiele','streu','ausbreiten','linie'];

const PEGEL={master:.8,sfx:.9,musik:.42,hall:.16,hallMusik:.22};
const TEMPO={normal:92,schnell:122};
/* Sperrzeiten (ms): derselbe Ton höchstens so oft – verhindert Lärm bei vielen Kugeln. */
const MINDESTABSTAND={stift:28,chip:35,klick:30,karte:40,fach:60,walzeStopp:40,tick:80,muenzen:180,linie:90,streu:60};

const imBrowser=typeof window!=='undefined'&&typeof document!=='undefined';
let AC=null,master=null,sfx=null,musikBus=null,hall=null,rauschPuffer=null;
let freigegeben=false,istStumm=false,istMusikStumm=false;
let musikWunsch=false,musikSchnell=false;
const zuletzt=Object.create(null);

/* ---------- AudioContext und Signalweg ---------- */
function ac(){
  if(!imBrowser||!freigegeben)return null;
  if(!AC){
    try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null;return null}
    const komp=AC.createDynamicsCompressor();
    komp.threshold.value=-16;komp.knee.value=18;komp.ratio.value=4;komp.attack.value=.004;komp.release.value=.2;
    master=AC.createGain();master.gain.value=istStumm?0:PEGEL.master;
    master.connect(komp);komp.connect(AC.destination);
    sfx=AC.createGain();sfx.gain.value=PEGEL.sfx;sfx.connect(master);
    musikBus=AC.createGain();musikBus.gain.value=istMusikStumm?0:PEGEL.musik;musikBus.connect(master);
    /* kleiner Raumhall: Impulsantwort aus abklingendem Rauschen (Stereo) */
    hall=AC.createConvolver();
    const len=Math.round(AC.sampleRate*1.5),ir=AC.createBuffer(2,len,AC.sampleRate);
    for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<len;i++){const x=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-x,3.2)*(i<AC.sampleRate*.012?i/(AC.sampleRate*.012):1)}}
    hall.buffer=ir;const hallG=AC.createGain();hallG.gain.value=1;hall.connect(hallG);hallG.connect(master);
    const s1=AC.createGain();s1.gain.value=PEGEL.hall;sfx.connect(s1);s1.connect(hall);
    const s2=AC.createGain();s2.gain.value=PEGEL.hallMusik;musikBus.connect(s2);s2.connect(hall);
    /* weißes Rauschen einmal erzeugen (2 s), danach nur noch abspielen */
    rauschPuffer=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);
    const r=rauschPuffer.getChannelData(0);for(let i=0;i<r.length;i++)r[i]=Math.random()*2-1;
  }
  if(AC.state==='suspended'){try{AC.resume()}catch(e){}}
  return AC;
}
function freigeben(){
  if(freigegeben)return;freigegeben=true;
  ac();
  if(musikWunsch)musikStarten();
}
if(imBrowser){
  const f=()=>{freigeben();if(AC&&AC.state==='suspended')AC.resume()};
  ['pointerdown','keydown','touchend','mousedown'].forEach(t=>document.addEventListener(t,f,{capture:true,passive:true}));
}

/* ---------- Bausteine ---------- */
/* Ton mit Hüllkurve. o: typ, bis (Zielfrequenz), attack, ziel (Bus), filter {typ,f,q,bis}, detune */
function ton(f,t,dauer,laut,o){
  o=o||{};const A=AC;
  const osz=A.createOscillator(),g=A.createGain();
  osz.type=o.typ||'sine';osz.frequency.setValueAtTime(f,t);
  if(o.bis)osz.frequency.exponentialRampToValueAtTime(Math.max(20,o.bis),t+(o.bisZeit||dauer));
  if(o.detune)osz.detune.value=o.detune;
  const at=o.attack||.004;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,laut),t+at);
  if(o.halten)g.gain.setValueAtTime(laut,t+at+o.halten);
  g.gain.exponentialRampToValueAtTime(.0001,t+dauer);
  let kette=osz;
  if(o.filter){const fi=A.createBiquadFilter();fi.type=o.filter.typ||'lowpass';fi.frequency.setValueAtTime(o.filter.f,t);fi.Q.value=o.filter.q||.7;
    if(o.filter.bis)fi.frequency.exponentialRampToValueAtTime(o.filter.bis,t+(o.filter.zeit||dauer));kette.connect(fi);kette=fi}
  kette.connect(g);g.connect(o.ziel||sfx);
  osz.start(t);osz.stop(t+dauer+.05);
  return osz;
}
/* Gefiltertes Rauschen. o: f, q, typ ('bandpass'|'highpass'|'lowpass'), bis, attack, ziel */
function rausch(t,dauer,laut,o){
  o=o||{};const A=AC;
  const s=A.createBufferSource();s.buffer=rauschPuffer;s.loop=dauer>1.9;
  const fi=A.createBiquadFilter();fi.type=o.typ||'bandpass';fi.frequency.setValueAtTime(o.f||2000,t);fi.Q.value=o.q==null?1:o.q;
  if(o.bis)fi.frequency.exponentialRampToValueAtTime(o.bis,t+dauer);
  const g=A.createGain();const at=o.attack||.002;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,laut),t+at);
  if(o.halten)g.gain.setValueAtTime(laut,t+at+o.halten);
  g.gain.exponentialRampToValueAtTime(.0001,t+dauer);
  s.connect(fi);fi.connect(g);g.connect(o.ziel||sfx);
  s.start(t,Math.random()*1.5);s.stop(t+dauer+.05);
  return {s,fi,g};
}
/* Glocke: unharmonische Teiltöne wie bei einer echten Glocke, oben schneller abklingend. */
const GLOCKE=[[1,1,1],[2,.55,.7],[2.76,.4,.5],[4.07,.22,.32],[5.4,.13,.22]];
function glocke(f,t,laut,dauer){
  dauer=dauer||1.2;
  for(const [r,a,d] of GLOCKE){if(f*r>12000)continue;ton(f*r,t,dauer*d,laut*a,{attack:.002})}
}
/* Metall-Klick (Münze): sehr kurze, hohe, unharmonische Teiltöne */
const METALL=[[1,1,.12],[1.47,.6,.09],[2.09,.45,.07],[2.56,.3,.05],[3.37,.2,.04]];
function metall(f,t,laut){
  for(const [r,a,d] of METALL){if(f*r>14000)continue;ton(f*r,t,d+.03,laut*a,{attack:.001})}
  rausch(t,.012,laut*.8,{f:7000,q:.7,typ:'highpass'});
}
/* Harter Klick (Chip, Walze, Kugel an Steg) */
function klack(t,laut,f){
  rausch(t,.028,laut,{f:f||2500,q:2.2});
  ton((f||2500)*.6,t,.03,laut*.35,{typ:'triangle'});
}

/* ---------- Die Klänge ---------- */
const KLAENGE={
  klick:(t)=>{klack(t,.12,3200);ton(1500,t,.04,.04,{typ:'triangle'})},

  chip:(t,w)=>{const h=1+(w||0)*.25;
    klack(t,.42,3300*h);ton(2350*h,t,.05,.07,{typ:'sine'});
    klack(t+.045,.2,3700*h);klack(t+.072,.09,4100*h)},

  walze:(t,w)=>{
    /* Motor-Brummen + Rattern der Walzen (≈ 22 Klicks/s), am Ende leiser. w = Länge (1 = 2,2 s) */
    const L=2.2*Math.max(.25,Math.min(1.6,w==null?1:w));
    ton(55,t,L+.1,.05,{typ:'sawtooth',attack:.1,halten:L*.8,filter:{typ:'lowpass',f:220,q:.8}});
    let z=t;const ende=t+L;let i=0;
    while(z<ende){const x=(z-t)/L;klack(z,.075*(1-x*.6),1700+((i*37)%9)*110);z+=.042+((i*13)%5)*.003;i++}
    rausch(t,L,.03,{f:900,q:.6,typ:'bandpass',attack:.15,halten:L*.72})},

  walzeStopp:(t)=>{ton(150,t,.16,.32,{bis:58,bisZeit:.12});klack(t,.32,1300);ton(880,t+.005,.12,.03,{typ:'triangle'})},

  gewinnKlein:(t)=>{[1046,1318,1568].forEach((f,i)=>glocke(f,t+i*.075,.075,.9));
    for(let i=0;i<4;i++)metall(3800+i*420,t+.18+i*.06,.035)},

  gewinnGross:(t)=>{
    [784,988,1175,1568,1976,2349].forEach((f,i)=>glocke(f,t+i*.06,.065,1));
    [1568,1976,2349].forEach(f=>glocke(f,t+.42,.06,2.2));
    /* weiche Fläche darunter */
    [392,494,587].forEach(f=>ton(f,t+.36,1.4,.035,{typ:'sawtooth',attack:.08,halten:.5,filter:{typ:'lowpass',f:1400,bis:500,q:.6}}))},

  jackpot:(t)=>{
    /* Wirbel */
    for(let i=0;i<14;i++)rausch(t+i*.028,.05,.06+i*.004,{f:1800,q:.9});
    /* Fanfare (Blech = Sägezahn durch sich öffnenden Tiefpass) */
    const blech=(f,s,d,l)=>{ton(f,t+s,d,l,{typ:'sawtooth',attack:.03,halten:d*.5,filter:{typ:'lowpass',f:900,bis:3200,zeit:.08,q:1}});
      ton(f*1.003,t+s,d,l*.6,{typ:'sawtooth',attack:.03,halten:d*.5,filter:{typ:'lowpass',f:900,bis:2600,zeit:.1,q:.8}})};
    [[392,.4,.13],[523,.53,.13],[659,.66,.13],[784,.79,.42],[659,1.21,.13],[784,1.34,.9]].forEach(([f,s,d])=>blech(f,s,d,.06));
    [523,659,784,1046].forEach(f=>blech(f,1.34,1.6,.035));
    /* Alarm-Glocke (schnell wiederholt) */
    for(let i=0;i<26;i++)glocke(2093,t+1.35+i*.065,.035*(1-i/30),.35);
    for(let i=0;i<5;i++)glocke([1046,1318,1568,2093,2637][i],t+.4+i*.09,.05,1.4)},

  verloren:(t)=>{ton(311,t,.22,.06,{typ:'triangle',filter:{typ:'lowpass',f:1200}});
    ton(233,t+.2,.5,.06,{typ:'triangle',bis:220,filter:{typ:'lowpass',f:900}})},

  karte:(t)=>{rausch(t,.09,.2,{f:2400,bis:6500,q:.9,attack:.008});klack(t+.07,.06,4200)},

  mischen:(t)=>{
    /* Riffeln: immer schnellere kleine Klicks, dann die „Brücke“ */
    let z=t,i=0;
    while(z<t+1){const x=(z-t);klack(z,.05+.03*Math.sin(i),3200+((i*53)%7)*260);z+=.034-x*.016;i++}
    rausch(t+1.02,.28,.12,{f:2200,bis:4200,q:.6,attack:.05});
    klack(t+1.34,.18,1800);klack(t+1.4,.12,2200)},

  kugelRoll:(t)=>{
    /* Rollen auf dem Holzrand: gefiltertes Rauschen, das von einem immer
       langsameren „Rumpeln“ (Nähte im Kessel) moduliert wird. ≈ 5,8 s */
    const D=5.8;
    const r=rausch(t,D,.16,{f:1500,bis:520,q:.9,typ:'bandpass',attack:.25,halten:D-1.4});
    const lfo=AC.createOscillator(),lg=AC.createGain();
    lfo.type='triangle';lfo.frequency.setValueAtTime(17,t);lfo.frequency.exponentialRampToValueAtTime(3.2,t+D);
    lg.gain.setValueAtTime(.09,t);lg.gain.setValueAtTime(.09,t+D-1.4);lg.gain.linearRampToValueAtTime(0,t+D);lfo.connect(lg);lg.connect(r.g.gain);lfo.start(t);lfo.stop(t+D+.1);
    ton(95,t,D,.035,{typ:'sine',attack:.3,halten:D-1.6})},

  kugelFaellt:(t)=>{
    /* Kugel springt über die Stege, klackert, rastet ein */
    const S=[[0,.3,2300],[.21,.26,2900],[.37,.2,2500],[.49,.15,3100],[.57,.11,2700],[.63,.08,3000],[.67,.06,2600]];
    S.forEach(([s,l,f])=>{klack(t+s,l,f);ton(f*.42,t+s,.06,l*.25,{typ:'triangle'})});
    ton(900,t+.74,.09,.07,{typ:'sine',bis:700});klack(t+.74,.08,1400)},

  stift:(t,w)=>{const x=w==null?.5:Math.max(0,Math.min(1,w));const f=720+x*1150;
    ton(f,t,.11,.055,{typ:'sine'});ton(f*2.71,t,.05,.012,{typ:'sine'});rausch(t,.01,.05,{f:5200,q:1.5})},

  fach:(t,w)=>{const x=w==null?.3:Math.max(0,Math.min(1,w));
    ton(320,t,.14,.16,{bis:150,bisZeit:.12});klack(t,.12,900);
    if(x>.25)glocke(660+x*900,t+.04,.04+x*.05,.5+x*.8);
    if(x>.7)glocke((660+x*900)*1.5,t+.12,.05,1)},

  muenzen:(t)=>{
    /* Münzregen: viele kleine Klicks, vorn dichter */
    for(let i=0;i<30;i++){const s=Math.pow(i/30,1.6)*1.3+((i*7)%5)*.006;metall(3000+((i*389)%9)*380,t+s,.05*(1-i/40))}
    rausch(t,1.3,.025,{f:6000,q:.5,typ:'highpass',attack:.02})},

  trink:(t)=>{[340,290,250].forEach((f,i)=>ton(f,t+i*.13,.09,.12,{bis:f*1.9}));rausch(t+.42,.3,.12,{f:600,bis:220,q:.8})},

  pleite:(t)=>{ton(330,t,.9,.09,{typ:'sawtooth',bis:70,attack:.02,filter:{typ:'lowpass',f:900,bis:200}});
    ton(110,t+.75,.35,.15,{bis:60});klack(t+.75,.12,700)},

  rundeStart:(t)=>{glocke(784,t,.08,1.2);glocke(1046,t+.14,.08,1.2);glocke(1568,t+.28,.09,1.8);
    [392,523,659].forEach(f=>ton(f,t+.28,1.2,.03,{typ:'triangle',attack:.05,halten:.4}))},

  rundeEnde:(t)=>{for(let i=0;i<3;i++)glocke(1318,t+i*.28,.1,1.1);
    [262,330,392].forEach(f=>ton(f,t+.84,1.4,.035,{typ:'triangle',attack:.05,halten:.4}))},

  tick:(t)=>{ton(1700,t,.03,.04,{typ:'triangle'});rausch(t,.02,.05,{f:5000,q:3})},

  freispiele:(t)=>{
    /* aufsteigendes Glocken-Arpeggio + Glitzer + weicher Akkord */
    [523,659,784,1046,1318,1568,2093].forEach((f,i)=>glocke(f,t+i*.07,.07,1.3));
    for(let i=0;i<16;i++)metall(3200+((i*571)%2400),t+.35+i*.045,.03*(1-i/20));
    [523,659,784].forEach(f=>ton(f,t+.45,1.6,.03,{typ:'sawtooth',attack:.1,halten:.6,filter:{typ:'lowpass',f:1600,bis:600,q:.6}}))},

  streu:(t,w)=>{const x=w==null?.3:Math.max(0,Math.min(1,w));const f=880*Math.pow(2,x*1.2);
    glocke(f,t,.09,1.1);glocke(f*1.5,t+.06,.05,.9);rausch(t,.25,.04,{f:6000,q:.8,typ:'highpass'})},

  ausbreiten:(t)=>{
    /* Schimmer, der nach oben wischt */
    rausch(t,.7,.09,{f:900,bis:7000,q:1.4,attack:.05});
    for(let i=0;i<8;i++)glocke(1046*Math.pow(2,i/6),t+i*.06,.045,.7);
    ton(196,t,.8,.05,{typ:'triangle',bis:392,attack:.05})},

  linie:(t,w)=>{const x=w==null?.5:Math.max(0,Math.min(1,w));const f=1046*Math.pow(2,x*.75);
    glocke(f,t,.05,.6);ton(f*2,t+.03,.08,.012,{typ:'sine'})}
};

function spielen(name,wert){
  if(istStumm||!imBrowser)return;
  const A=ac();if(!A||!rauschPuffer)return;
  const k=KLAENGE[name];if(!k){if(typeof console!=='undefined')console.warn('CCToene: unbekannter Ton',name);return}
  const jetztMs=(typeof performance!=='undefined'?performance.now():Date.now());
  const sperre=MINDESTABSTAND[name];
  if(sperre&&zuletzt[name]&&jetztMs-zuletzt[name]<sperre)return;
  zuletzt[name]=jetztMs;
  try{k(A.currentTime+.01,wert)}catch(e){}
}

/* ==========================================================================
   Lounge-Musik: Rhodes-Akkorde, laufender Bass, Besen-Schlagzeug, swingend.
   Takt = 8 Achtel. Planung mit Vorlauf (setInterval 60 ms, 0,3 s voraus).
   ========================================================================== */
const mtof=m=>440*Math.pow(2,(m-69)/12);
/* Akkorde (ein Takt je Akkord): Fmaj9 – Dm9 – Gm9 – C13 (ii-V-Kadenz in F) */
const AKKORDE=[[53,57,60,64,67],[50,53,57,60,64],[55,58,62,65,69],[52,58,62,69]];
const BASS=[41,38,43,36];   // Grundtöne
let musikTimer=0,naechsteZeit=0,schritt=0,takt=0,schnellAktiv=false;
function rhodes(m,t,d,l){
  const f=mtof(m);
  ton(f,t,d,l,{typ:'sine',attack:.008,ziel:musikBus});
  ton(f*2,t,d*.5,l*.18,{typ:'sine',attack:.004,ziel:musikBus});
  ton(f*4.01,t,.18,l*.05,{typ:'sine',attack:.002,ziel:musikBus});   // „Glocken“-Anschlag des E-Pianos
}
function musikSchritt(t,s,dauer8){
  const k=takt%AKKORDE.length,ak=AKKORDE[k],grund=BASS[k],naechster=BASS[(k+1)%BASS.length];
  const schnell=schnellAktiv;
  /* Becken/Hi-Hat: Swing-Achtel, schnell auch Sechzehntel */
  const offen=s%2===1;
  rausch(t,offen?.05:.035,offen?.022:.014,{f:8200,q:.6,typ:'highpass',ziel:musikBus});
  if(schnell)rausch(t+dauer8*.5,.03,.012,{f:9000,q:.6,typ:'highpass',ziel:musikBus});
  /* Ride-Glocke leise auf 1 und 3 */
  if(s===0||s===4)ton(3520,t,.25,.006,{typ:'sine',ziel:musikBus});
  /* Besen-Snare auf 2 und 4 */
  if(s===2||s===6)rausch(t,.16,schnell?.05:.035,{f:1800,q:.5,attack:.02,ziel:musikBus});
  /* weiche Bassdrum */
  if(s===0||(schnell&&s===4))ton(62,t,.22,.18,{bis:40,ziel:musikBus});
  /* Walking-Bass: Viertel (schnell: Achtel) */
  if(s%2===0||schnell){
    const q=Math.floor(s/2);
    const noten=[grund,grund+7,grund+12,naechster-1+(naechster-1<grund?12:0)];
    let m=noten[q];if(schnell&&s%2===1)m=noten[q]+12;
    const f=mtof(m);
    ton(f,t,dauer8*(schnell?.9:1.8),.11,{typ:'triangle',attack:.01,ziel:musikBus,filter:{typ:'lowpass',f:700,q:.8}});
    ton(f*2,t,.06,.02,{typ:'sine',ziel:musikBus});
  }
  /* Rhodes: Charleston-Rhythmus (1 und „2und“), schnell zusätzlich „4“ */
  if(s===0)ak.forEach((m,i)=>rhodes(m,t+i*.006,1.6,.026));
  if(s===3)ak.slice(1).forEach((m,i)=>rhodes(m,t+i*.005,.9,.02));
  if(schnell&&s===6)ak.slice(2).forEach((m,i)=>rhodes(m+12,t+i*.005,.5,.012));
  /* kleine Melodie-Tupfer (vibraphon-artig) alle zwei Takte */
  if(takt%2===1&&(s===5||s===7)){const m=ak[ak.length-1]+12-(s===7?3:0);ton(mtof(m),t,.9,.016,{typ:'sine',ziel:musikBus})}
}
function musikPlanen(){
  if(!AC||istMusikStumm||istStumm)return;
  const vor=AC.currentTime+.3;
  while(naechsteZeit<vor){
    if(schritt===0)schnellAktiv=musikSchnell;     // Tempowechsel immer am Taktanfang
    const bpm=schnellAktiv?TEMPO.schnell:TEMPO.normal,schlag=60/bpm;
    const dauer8=schritt%2===0?schlag*.62:schlag*.38;   // Swing
    if(naechsteZeit>=AC.currentTime-.05)musikSchritt(naechsteZeit,schritt,dauer8);
    naechsteZeit+=dauer8;
    schritt=(schritt+1)%8;if(schritt===0)takt++;
  }
}
function musikStarten(){
  const A=ac();if(!A)return;
  if(musikTimer)return;
  naechsteZeit=A.currentTime+.08;schritt=0;
  musikBus.gain.cancelScheduledValues(A.currentTime);
  musikBus.gain.setValueAtTime(.0001,A.currentTime);
  musikBus.gain.exponentialRampToValueAtTime(istMusikStumm?.0001:PEGEL.musik,A.currentTime+1.2);
  musikTimer=setInterval(musikPlanen,60);musikPlanen();
}
function musikStoppen(){
  if(musikTimer){clearInterval(musikTimer);musikTimer=0}
  if(AC&&musikBus){const n=AC.currentTime;musikBus.gain.cancelScheduledValues(n);musikBus.gain.setValueAtTime(musikBus.gain.value,n);musikBus.gain.linearRampToValueAtTime(0,n+.4);
    setTimeout(()=>{if(!musikTimer&&musikBus&&AC)musikBus.gain.setValueAtTime(istMusikStumm?0:PEGEL.musik,AC.currentTime)},600)}
}
function musik(an,o){
  musikSchnell=!!(o&&o.schnell);
  musikWunsch=!!an;
  if(!imBrowser)return;
  if(an){if(freigegeben)musikStarten()}else musikStoppen();
}
function stumm(b){
  if(b===undefined)return istStumm;
  istStumm=!!b;
  if(master&&AC)master.gain.setTargetAtTime(istStumm?0:PEGEL.master,AC.currentTime,.05);
  return istStumm;
}
function musikStumm(b){
  if(b===undefined)return istMusikStumm;
  istMusikStumm=!!b;
  if(musikBus&&AC)musikBus.gain.setTargetAtTime(istMusikStumm?0:PEGEL.musik,AC.currentTime,.08);
  if(!istMusikStumm&&AC&&musikTimer)naechsteZeit=Math.max(naechsteZeit,AC.currentTime+.05);
  return istMusikStumm;
}

const CCToene={spielen,musik,stumm,musikStumm,NAMEN,bereit:()=>!!(AC&&AC.state==='running'),_klaenge:KLAENGE};
if(typeof module!=='undefined'&&module.exports)module.exports=CCToene;else root.CCToene=CCToene;
})(this);
