/* ==========================================================================
   PARTYCLASH · MINISPIEL „ZAHLENSUCHE“ 🔢 (minispiele/zahlensuche.js)
   --------------------------------------------------------------------------
   Was:       25 Bierdeckel (5 × 5) mit den Zahlen 1–25, wild durcheinander,
              bunt und leicht schief hingelegt. So schnell wie möglich der
              Reihe nach 1, 2, 3 … 25 antippen. Reihenfolge, Farben und
              Schräglage kommen aus dem Seed – alle suchen im selben Raster.
              Die Zahlen erscheinen erst bei LOS (kein Vorab-Suchen im
              Countdown).
   Steuerung: Deckel antippen. Oben steht groß, welche Zahl als Nächstes
              dran ist. Schon gefundene Deckel antippen schadet nicht.
   Fehler:    Falscher Deckel = +1 s Strafzeit (die Uhr springt vor, die
              Zeitleiste wird also auch kürzer), der Deckel wackelt.
   Wertung:   Wert = Zeit in ms inkl. Strafzeit (fertig immer < 45 000) –
              NIEDRIG ist besser.
              Zeit abgelaufen: 45 000 + 2 000 je fehlender Zahl. Damit ist
              jedes fertige Ergebnis besser als jedes unfertige, und unter den
              Unfertigen gewinnt, wer mehr Zahlen gefunden hat (24 gefunden =
              47 000, 0 gefunden = 95 000 = schlechtester).
   Dauer:     45 s.
   Töne:      countdown, los, tipp (richtig), gut (jede 5er-Zahl), schlecht
              (falsch), tick (letzte 3 s), ende.
   Bot:       Suchzeit je Zahl stark ≈ 0,6 s, schwach ≈ 1,7 s (± 30 %),
              Fehlerquote stark 3 %, schwach 13 % (+1 s) → stark ≈ 16 s,
              schwach oft knapp über/unter der Zeit.

   SO ÄNDERST DU …
     … die Spielzeit:         DAUER (Wertung und Bot rechnen automatisch mit)
     … die Strafzeit:         STRAFE (ms)
     … die Wertung bei Zeitablauf: PRO_FEHLEND (ms je nicht gefundener Zahl)
     … die Deckel-Optik:      DECKEL_FARBEN ([Hintergrund, Rand, Zahl]) und
                              SCHIEF (größte Schräglage in Grad)
     … die Rastergröße:       SEITE (5 → 25 Zahlen; bei 6 → 36 Zahlen, dann
                              DAUER größer machen)
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='zahlensuche';
const SEITE=5;
const N=SEITE*SEITE;            // 25 Zahlen
const DAUER=45;                 // s
const MAXMS=DAUER*1000;
const STRAFE=1000;              // ms je falschem Tipp
const PRO_FEHLEND=2000;         // ms je nicht gefundener Zahl bei Zeitablauf
const SCHLECHTESTER=MAXMS+N*PRO_FEHLEND;
const SCHIEF=14;                // ° größte Schräglage eines Deckels
/* Bierdeckel-Farben: [Pappe, Rand, Zahl] – eigene Palette */
const DECKEL_FARBEN=[
  ['#F3E3C3','#C9A46A','#B4232F'],
  ['#D9434F','#F7C9CD','#FFFFFF'],
  ['#2D6CDF','#A9C6FF','#FFFFFF'],
  ['#2FA36B','#B8F0D4','#FFFFFF'],
  ['#F08A24','#FFE0B8','#3A1F06'],
  ['#8A4FD8','#DCC8FF','#FFFFFF']
];

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const zahlen=H.mischen(r,Array.from({length:N},(_,i)=>i+1));   // zahlen[platz] = Zahl auf dem Deckel
  const drehung=[],farbe=[];
  for(let i=0;i<N;i++){drehung.push(H.ganz(r,-SCHIEF,SCHIEF));farbe.push(H.ganz(r,0,DECKEL_FARBEN.length-1))}
  return {zahlen,drehung,farbe};
}
/* Wert aus gefundenen Zahlen und Zeit (ms, inkl. Strafe). */
const wertAus=(gefunden,ms)=>gefunden>=N&&ms<MAXMS?Math.max(0,Math.round(ms)):MAXMS+(N-Math.min(N,gefunden))*PRO_FEHLEND;
const fmt=w=>w<MAXMS?H.zahl(w/1000,1)+' s':Math.max(0,N-Math.round((w-MAXMS)/PRO_FEHLEND))+'/'+N+' Zahlen';

const DEF={
  id:ID,name:'Zahlensuche',emoji:'🔢',
  arten:['alle','einer','duell'],
  dauer:DAUER,besser:'niedrig',
  regel:'Tippe die Bierdeckel von 1 bis 25 der Reihe nach an!',
  anleitung:'Auf 25 Bierdeckeln stehen die Zahlen 1 bis 25 durcheinander. Tippe sie so schnell wie möglich der Reihe nach an. Ein falscher Deckel kostet 1 Sekunde Strafe.',
  schlechtester:SCHLECHTESTER,
  bereich:[0,SCHLECHTESTER],
  format:fmt,
  aufgabe,
  _wertAus:wertAus,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-zahlensuche{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(255,197,61,.28),rgba(255,197,61,0) 70%),radial-gradient(70% 40% at 50% 100%,rgba(255,79,160,.25),rgba(255,79,160,0) 70%),linear-gradient(180deg,#4A2A1A 0%,#2A1A2E 55%,#0E1A2B 100%)}
.zs-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}
.zs-oben{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px}
.zs-naechste{display:flex;align-items:center;gap:10px}
.zs-naechste i{font-style:normal;font-size:14px;font-weight:900;color:rgba(255,255,255,.8);line-height:1.1;white-space:nowrap}
.zs-naechste b{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:34px;color:#3A2600;
 background:radial-gradient(circle at 40% 35%,#FFF2C2,#FFC53D 60%,#D99A0B);border:3px solid #fff;box-shadow:0 5px 0 rgba(0,0,0,.35),0 0 22px rgba(255,197,61,.5)}
.zs-naechste b.neu{animation:pcmPop .25s cubic-bezier(.2,1.6,.4,1)}
.zs-zeit{text-align:right;line-height:1}
.zs-zeit b{display:block;font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:32px;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.4);font-variant-numeric:tabular-nums}
.zs-zeit i{font-style:normal;font-size:13px;font-weight:900;color:#FF9A8A}
.zs-zeit i:empty{display:none}
.zs-platz{flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:center}
.zs-gitter{width:min(100%,430px);max-height:100%;aspect-ratio:1;display:grid;grid-template-columns:repeat(${SEITE},1fr);grid-template-rows:repeat(${SEITE},1fr);gap:6px;padding:8px;border-radius:22px;
 background:repeating-linear-gradient(90deg,#6B4426 0 36px,#5E3B21 36px 40px);border:4px solid #3A2414;box-shadow:0 8px 0 rgba(0,0,0,.35),inset 0 0 26px rgba(0,0,0,.4)}
.zs-deckel{position:relative;min-width:48px;min-height:48px;border-radius:50%;display:grid;place-items:center;transform:rotate(var(--d));
 background:radial-gradient(circle at 38% 32%,rgba(255,255,255,.35),rgba(255,255,255,0) 45%),var(--hg);border:3px solid var(--rand);
 outline:2px dashed var(--rand);outline-offset:-9px;box-shadow:0 4px 0 rgba(0,0,0,.4);transition:opacity .15s,transform .1s,filter .15s}
.zs-deckel span{font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(20px,7vw,32px);line-height:1;color:var(--zahl);text-shadow:0 2px 0 rgba(0,0,0,.25);font-variant-numeric:tabular-nums}
.zs-deckel span.strich{text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:3px}
.zs-gitter.zu .zs-deckel span{visibility:hidden}
.zs-deckel.druck{transform:rotate(var(--d)) translateY(3px) scale(.95);box-shadow:0 1px 0 rgba(0,0,0,.4)}
.zs-deckel.weg{opacity:.28;filter:grayscale(.8);transform:rotate(var(--d)) scale(.86);box-shadow:none}
.zs-deckel.weg::after{content:"✓";position:absolute;inset:0;display:grid;place-items:center;font-size:30px;color:#3DDC97;text-shadow:0 2px 0 rgba(0,0,0,.5)}
.zs-deckel.falsch{animation:pcmWackel .35s;border-color:#FF4D6D;outline-color:#FF4D6D;box-shadow:0 0 18px 4px rgba(255,77,109,.7)}`);

    const wrap=H.el('div','zs-wrap',s.feld);
    const oben=H.el('div','zs-oben',wrap);
    const naechsteBox=H.el('div','zs-naechste',oben);
    const naechsteEl=H.el('b','',naechsteBox,'1');
    H.el('i','',naechsteBox,'Als Nächstes');
    const zeitBox=H.el('div','zs-zeit',oben);
    const zeitEl=H.el('b','',zeitBox,'0,0 s');
    const strafEl=H.el('i','',zeitBox,'');
    const platz=H.el('div','zs-platz',wrap);
    const gitter=H.el('div','zs-gitter zu',platz);
    const deckel=A.zahlen.map((z,i)=>{
      const d=H.el('div','zs-deckel',gitter);
      const f=DECKEL_FARBEN[A.farbe[i]];
      d.style.setProperty('--hg',f[0]);d.style.setProperty('--rand',f[1]);d.style.setProperty('--zahl',f[2]);d.style.setProperty('--d',A.drehung[i]+'deg');
      H.el('span',z===6||z===9?'strich':'',d,String(z));   // 6 und 9 unterstrichen
      s.zeiger(d,{runter(){d.classList.add('druck');tippe(i)},hoch(){d.classList.remove('druck')}});
      return d;
    });

    let phase='start',naechste=1,start=0,strafe=0,fehler=0,letzterTick=99;
    const verstrichen=()=>phase==='start'?0:s.jetzt()-start+strafe;
    s.notwert=()=>wertAus(naechste-1,verstrichen());

    function zeigeNaechste(){
      naechsteEl.textContent=String(Math.min(N,naechste));
      naechsteEl.classList.remove('neu');void naechsteEl.offsetWidth;naechsteEl.classList.add('neu');
      s.info((naechste-1)+'/'+N);
    }
    /* Uhr: eigene statt s.uhr, weil Strafzeit die Uhr vorspringen lässt. */
    function takt(){
      if(phase!=='spiel')return;
      const z=verstrichen(),rest=Math.max(0,(MAXMS-z)/1000);
      s.zeit(rest,DAUER);
      zeitEl.textContent=H.zahl(Math.min(z,MAXMS)/1000,1)+' s';
      if(rest<=3&&rest>0){const k=Math.ceil(rest);if(k<letzterTick){letzterTick=k;s.ton('tick')}}
      if(z>=MAXMS)zeitUm();
    }
    function wache(){if(phase!=='spiel')return;takt();s.nach(250,wache)}   // falls rAF im Hintergrund pausiert

    function tippe(i){
      if(phase!=='spiel')return;
      const d=deckel[i];
      if(d.classList.contains('weg'))return;                 // schon gefunden → nichts passiert
      if(verstrichen()>=MAXMS){takt();return}
      if(A.zahlen[i]===naechste){
        d.classList.add('weg');
        naechste++;
        if(naechste>N){fertigMachen();return}
        s.ton((naechste-1)%5===0?'gut':'tipp');
        zeigeNaechste();
      }else{
        strafe+=STRAFE;fehler++;
        d.classList.remove('falsch');void d.offsetWidth;d.classList.add('falsch');
        s.nach(400,()=>d.classList.remove('falsch'));
        const r=d.getBoundingClientRect(),f=s.feld.getBoundingClientRect();
        s.schwebe('+1 s',r.left-f.left+r.width/2,r.top-f.top,'#FF6B57');
        s.ton('schlecht');s.vibrieren(80);
        strafEl.textContent='+'+fehler+' s Strafe';
        takt();
      }
    }
    function aufhoeren(){phase='aus';stoppLoop();s.wurzel.classList.remove('knapp')}
    function fertigMachen(){
      if(phase!=='spiel')return;
      const w=wertAus(N,verstrichen());
      aufhoeren();s.zeit(Math.max(0,(MAXMS-w)/1000),DAUER);zeitEl.textContent=fmt(w);
      s.ende(w,{titel:w<20000?'Adlerauge! 🦅':w<30000?'Flinke Finger!':'Alle gefunden!',text:fmt(w),
        unter:fehler?'inkl. '+fehler+' s Strafe':'ohne einen Fehler',gut:true});
    }
    function zeitUm(){
      if(phase!=='spiel')return;
      const g=naechste-1,w=wertAus(g,MAXMS);
      aufhoeren();s.zeit(0,DAUER);
      s.ende(w,{titel:'Zeit um! ⌛',text:g+'/'+N,unter:'Zahlen gefunden',gut:false});
    }
    let stoppLoop=()=>{};

    s.info('0/'+N);
    s.countdown(()=>{
      phase='spiel';start=s.jetzt();gitter.classList.remove('zu');zeigeNaechste();
      stoppLoop=s.schleife(takt);wache();
    });
    return {stopp:s.stopp};
  },

  /* Bot: Suchzeit je Zahl (stark 0,6 s, schwach 1,7 s, ± 30 %), Fehler
     stark 3 %, schwach 13 % (+1 s). Zeit um → Wertung nach gefundenen Zahlen. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const such=0.6+(1-k)*1.1,fehler=0.03+(1-k)*0.10;
    let t=0;
    for(let z=1;z<=N;z++){
      if(r()<fehler)t+=STRAFE;
      t+=such*(0.7+r()*0.6)*1000;
      if(t>=MAXMS)return wertAus(z-1,MAXMS);
    }
    return wertAus(N,t);
  }
};
PCM.registrieren(DEF);
})(this);
