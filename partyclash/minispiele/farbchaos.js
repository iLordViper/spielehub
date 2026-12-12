/* ==========================================================================
   PARTYCLASH · MINISPIEL „FARBCHAOS“ 🎨 (minispiele/farbchaos.js)
   --------------------------------------------------------------------------
   Was:       In der Mitte steht ein Farbwort (ROT, BLAU, GRÜN, GELB) – immer
              in einer ANDEREN Schriftfarbe. Getippt wird die SCHRIFTFARBE,
              nicht das Wort. Die Kartenfolge kommt aus dem Seed (für alle gleich).
   Steuerung: 4 große Farbknöpfe unten (2 × 2, Daumenzone).
              Laptop: Tasten 1–4 (Reihenfolge wie die Knöpfe).
   Wertung:   richtig +1, falsch −1, 30 s. Wert = Punkte – HOCH ist besser
              (kann negativ werden, wer wild tippt, verliert).
   Dauer:     30 s.
   Töne:      countdown, los, gut (richtig), super (jede 5er-Serie),
              schlecht (falsch), tick (letzte 3 s), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='farbchaos';
const KARTEN=240;
const FARBEN=[
  {wort:'ROT',hex:'#FF3B5C',schrift:'#fff',tief:'#A3112E'},
  {wort:'BLAU',hex:'#3D8BFF',schrift:'#fff',tief:'#1745A3'},
  {wort:'GRÜN',hex:'#22D07A',schrift:'#06281A',tief:'#0E7A45'},
  {wort:'GELB',hex:'#FFD23D',schrift:'#2A1700',tief:'#A87A00'}
];

/* Kartenfolge: wort ≠ farbe, nie zweimal hintereinander dieselbe Karte. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const karten=[];let vor=null;
  for(let i=0;i<KARTEN;i++){
    const wort=H.ganz(r,0,3);let farbe=(wort+1+H.ganz(r,0,2))%4;
    const dreh=+((r()-0.5)*14).toFixed(1),gross=+(0.86+r()*0.28).toFixed(2);
    if(vor&&vor.wort===wort&&vor.farbe===farbe){farbe=(farbe+1)%4;if(farbe===wort)farbe=(farbe+1)%4}
    vor={wort,farbe,dreh,gross};karten.push(vor);
  }
  return {karten};
}
const fmt=w=>{const n=Math.round(w);return (n<0?'−'+Math.abs(n):String(n))+(Math.abs(n)===1?' Punkt':' Punkte')};

const DEF={
  id:ID,name:'Farbchaos',emoji:'🎨',
  arten:['alle','team','duell'],
  dauer:30,besser:'hoch',
  regel:'Tipp die SCHRIFTFARBE – nicht das Wort!',
  anleitung:'Da steht zum Beispiel „ROT“, aber in blauer Schrift – dann tippst du Blau. Richtig gibt +1, falsch −1. 30 Sekunden, so viele wie möglich!',
  schlechtester:-10,
  bereich:[-170,170],   // 30 s ÷ 0,18 s Sperre nach Fehler ≈ 166 Fehltipps möglich
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-farbchaos{--pcm-hg:conic-gradient(from 200deg at 50% 35%,rgba(255,59,92,.28),rgba(61,139,255,.28),rgba(34,208,122,.25),rgba(255,210,61,.28),rgba(255,59,92,.28)),linear-gradient(180deg,#2A1660 0%,#170D3A 100%)}
.fc-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:12px}
.fc-oben{flex:none;display:flex;justify-content:center;align-items:baseline;gap:10px}
.fc-punkte{font-family:var(--font-display,${H.SCHRIFT});font-size:44px;line-height:1;color:#FFC53D;text-shadow:0 4px 0 #6E4600;font-variant-numeric:tabular-nums}
.fc-punkte.minus{color:#FF6B57;text-shadow:0 4px 0 #7A1E12}
.fc-serie{font-size:14px;font-weight:900;color:rgba(255,255,255,.75)}
.fc-mitte{flex:1;min-height:0;display:grid;place-items:center}
.fc-karte{width:min(92%,340px);aspect-ratio:1.55;border-radius:28px;display:grid;place-items:center;background:linear-gradient(160deg,#1E1550,#0D0A26);
 border:3px solid rgba(255,255,255,.16);box-shadow:0 10px 0 rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.12)}
.fc-karte.neu{animation:pcmPop .22s cubic-bezier(.2,1.6,.4,1)}
.fc-karte.falsch{animation:pcmWackel .35s;border-color:#FF6B57}
.fc-wort{font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(54px,19vw,92px);letter-spacing:1px;line-height:1;text-shadow:0 5px 0 rgba(0,0,0,.45);-webkit-text-stroke:2px rgba(0,0,0,.2)}
.fc-knoepfe{flex:none;height:min(42%,300px);display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:10px}
.fc-knoepfe .pcm-knopf{font-size:clamp(22px,7vw,30px);border-radius:22px;min-height:64px}`);

    const wrap=H.el('div','fc-wrap',s.feld);
    const oben=H.el('div','fc-oben',wrap);
    const punkteEl=H.el('div','fc-punkte',oben,'0');
    const serieEl=H.el('div','fc-serie',oben,'');
    const mitte=H.el('div','fc-mitte',wrap);
    const karte=H.el('div','fc-karte',mitte);
    const wort=H.el('div','fc-wort',karte,'?');
    wort.style.color='#fff';
    const box=H.el('div','fc-knoepfe',wrap);
    const knoepfe=FARBEN.map((f,i)=>{
      const k=H.el('div','pcm-knopf',box,f.wort);
      k.style.background='linear-gradient(180deg,'+f.hex+','+f.tief+')';k.style.color=f.schrift;
      if(f.schrift!=='#fff')k.style.textShadow='0 1px 0 rgba(255,255,255,.4)';else k.style.textShadow='0 2px 0 rgba(0,0,0,.35)';
      s.zeiger(k,{runter(){k.classList.add('druck');antwort(i,k)},hoch(){k.classList.remove('druck')}});
      return k;
    });

    let phase='start',idx=0,punkte=0,serie=0,sperreBis=0;
    s.notwert=()=>punkte;
    function zeigeKarte(){
      const k=A.karten[idx%KARTEN];
      wort.textContent=FARBEN[k.wort].wort;wort.style.color=FARBEN[k.farbe].hex;
      wort.style.transform='rotate('+k.dreh+'deg) scale('+k.gross+')';
      karte.classList.remove('neu','falsch');void karte.offsetWidth;karte.classList.add('neu');
    }
    function zeigePunkte(){punkteEl.textContent=punkte<0?'−'+Math.abs(punkte):String(punkte);punkteEl.classList.toggle('minus',punkte<0);
      serieEl.textContent=serie>=3?'🔥 Serie '+serie:'Punkte'}
    function antwort(i,knopf){
      if(phase!=='spiel')return;
      const nun=s.jetzt();if(nun<sperreBis)return;
      const k=A.karten[idx%KARTEN];
      const r=knopf.getBoundingClientRect(),f=s.feld.getBoundingClientRect();
      const x=r.left-f.left+r.width/2,y=r.top-f.top;
      if(i===k.farbe){
        punkte++;serie++;
        if(serie%5===0){s.ton('super');s.schwebe('Serie '+serie+'!',x,y,'#FFC53D')}else{s.ton('gut');s.schwebe('+1',x,y,'#3DDC97')}
        idx++;zeigeKarte();
      }else{
        punkte--;serie=0;sperreBis=nun+180;
        s.ton('schlecht');s.vibrieren(60);s.schwebe('−1',x,y,'#FF6B57');
        karte.classList.remove('neu','falsch');void karte.offsetWidth;karte.classList.add('falsch');
        idx++;s.nach(180,zeigeKarte);
      }
      zeigePunkte();
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();
      s.ende(punkte,{titel:punkte>=35?'Farbgenie! 🌈':punkte>=15?'Bunt gemeistert!':punkte>0?'Farbenblind? 😜':'Totales Chaos!',text:fmt(punkte),unter:'richtig +1 · falsch −1',gut:punkte>0});
    }
    let uhr={stopp(){}};

    /* Laptop: Tasten 1–4 */
    if(typeof window!=='undefined'){
      const taste=e=>{const n='1234'.indexOf(e.key);if(n<0||e.repeat)return;e.preventDefault();antwort(n,knoepfe[n])};
      window.addEventListener('keydown',taste);s.beimStopp(()=>window.removeEventListener('keydown',taste));
    }

    zeigePunkte();
    s.countdown(()=>{
      phase='spiel';zeigeKarte();
      uhr=s.uhr(DEF.dauer,fertigMachen,{ticken:true});
    });
    return {stopp:s.stopp};
  },

  /* Bot: stark ≈ 1,9 Antworten/s mit 98 % Treffern, schwach ≈ 0,9/s mit 80 %. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const n=Math.round(DEF.dauer*(0.9+k*1.0)*(0.92+r()*0.16));
    const treff=0.8+0.18*k;let p=0;
    for(let i=0;i<n;i++)p+=r()<treff?1:-1;
    return p;
  }
};
PCM.registrieren(DEF);
})(this);
