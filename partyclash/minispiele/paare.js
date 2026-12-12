/* ==========================================================================
   PARTYCLASH · MINISPIEL „PAARE FINDEN“ 🃏 (minispiele/paare.js)
   --------------------------------------------------------------------------
   Was:       Auf dem Tresen liegen 4 × 4 verdeckte Bierdeckel, darunter
              8 Paare (Emoji). Zwei aufdecken: gleich → die beiden bleiben offen,
              sonst kurz zeigen und wieder zudecken. Welche 8 Bilder dabei sind
              und wo sie liegen, kommt aus dem Seed (für alle gleich).
   Steuerung: Deckel antippen. Sind zwei falsche offen, deckt der nächste
              Tipp sie sofort zu (man muss nicht warten).
   Wertung:   Wert = Zeit in ms vom LOS bis zum letzten Paar – NIEDRIG ist
              besser. Zeit abgelaufen (45 s) = Strafwert, immer schlechter als
              jedes Fertigwerden: 50.000 + 5.000 je FEHLENDEM Paar (also
              mehr gefundene Paare = besser; 0 Paare = 90.000 = schlechtester).
              Anzeige: „23,4 s“ bzw. „5/8 Paare“.
   Dauer:     45 s.
   Töne:      countdown, los, tipp (Deckel umdrehen), gut (Paar), super (letztes
              Paar), wusch (falsches Paar wird zugedeckt), tick (letzte 3 s), ende.
   Bot:       Merkt sich jeden gesehenen Deckel mit 45 % (schwach) bis 95 %
              (stark) Wahrscheinlichkeit, deckt bekannte Paare sofort auf und
              braucht 0,87 s (schwach) bis 0,42 s (stark) pro Deckel.

   SO ÄNDERST DU …
     Bilder:             SYMBOLE (mindestens PAARE verschiedene Emoji)
     Zeit fürs Anschauen eines falschen Paars:  ZEIGEN_MS
     Strafwerte:         STRAFE_BASIS / STRAFE_JE_PAAR (STRAFE_BASIS muss größer
                         als dauer in ms bleiben!)
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='paare';
const PAARE=8;               // 4 × 4 Deckel
const DECKEL=PAARE*2;
const ZEIT_S=45;             // = DEF.dauer
const ZEIGEN_MS=750;         // so lange bleibt ein falsches Paar offen
const STRAFE_BASIS=50000;    // > ZEIT_S*1000, damit Fertigwerden immer besser ist
const STRAFE_JE_PAAR=5000;
const SCHLECHTESTER=STRAFE_BASIS+PAARE*STRAFE_JE_PAAR;   // 90.000
/* Bilder-Vorrat (eigene Auswahl, gut unterscheidbar). */
const SYMBOLE=['🍺','🥨','🍕','🎲','🎯','🎤','🍒','🍋','⚽','🎸','🌭','🧀','🍉','🎳','🦩','🍔','🥥','🐙','🚀','👑'];

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const symbole=H.mischen(r,SYMBOLE).slice(0,PAARE);
  const liste=[];for(let i=0;i<PAARE;i++)liste.push(i,i);
  return {symbole,karten:H.mischen(r,liste)};   // karten[pos] = Index in symbole
}
/* Wert aus Fertigzeit (ms) bzw. Anzahl gefundener Paare. */
const wertAus=(ms,gefunden)=>gefunden>=PAARE?Math.max(1,Math.round(ms)):STRAFE_BASIS+(PAARE-gefunden)*STRAFE_JE_PAAR;
const fmt=w=>{
  if(w<STRAFE_BASIS)return H.zahl(w/1000,1)+' s';
  const g=H.klemm(PAARE-Math.round((w-STRAFE_BASIS)/STRAFE_JE_PAAR),0,PAARE);
  return g+'/'+PAARE+' Paare';
};

const DEF={
  id:ID,name:'Paare finden',emoji:'🃏',
  arten:['alle','team'],
  dauer:ZEIT_S,besser:'niedrig',
  regel:'Deck je zwei Bierdeckel auf und finde alle 8 Paare!',
  anleitung:'Unter den Bierdeckeln stecken 8 Bilderpaare. Deck immer zwei auf – passen sie, bleiben sie liegen, sonst werden sie wieder umgedreht. Wer am schnellsten alle Paare hat, gewinnt.',
  schlechtester:SCHLECHTESTER,
  bereich:[1000,SCHLECHTESTER],
  format:fmt,
  aufgabe,
  _wertAus:wertAus,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-paare{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(61,220,151,.28),rgba(61,220,151,0) 70%),radial-gradient(70% 40% at 100% 100%,rgba(255,79,160,.25),rgba(255,79,160,0) 70%),linear-gradient(180deg,#3B2414 0%,#24160E 55%,#0E1A2B 100%)}
.pa-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}
.pa-oben{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px}
.pa-paare{font-family:var(--font-display,${H.SCHRIFT});font-size:28px;line-height:1;color:#FFC53D;text-shadow:0 3px 0 #6E4600;font-variant-numeric:tabular-nums}
.pa-fehl{font-size:14px;font-weight:900;color:rgba(255,255,255,.75)}
.pa-mitte{flex:1;min-height:0;position:relative}
.pa-tresen{position:absolute;inset:0;margin:auto;width:min(100%,420px);aspect-ratio:1/1;
 border-radius:22px;padding:3%;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);gap:3%;
 background:repeating-linear-gradient(90deg,rgba(0,0,0,.08) 0 2px,rgba(0,0,0,0) 2px 26px),linear-gradient(160deg,#8A5A2E,#5E3A1C);
 border:4px solid #3A220F;box-shadow:0 10px 0 rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.15)}
.pa-deckel{position:relative;min-width:48px;min-height:48px;perspective:500px;cursor:pointer}
.pa-innen{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .26s cubic-bezier(.3,1.3,.5,1)}
.pa-deckel.offen .pa-innen{transform:rotateY(180deg)}
.pa-seite{position:absolute;inset:0;border-radius:50%;-webkit-backface-visibility:hidden;backface-visibility:hidden;display:grid;place-items:center;
 box-shadow:0 5px 0 rgba(0,0,0,.35)}
.pa-rueck{background:radial-gradient(circle at 50% 50%,#FFC53D 0 18%,#FF4FA0 19% 30%,#F5F0E6 31% 62%,#2A6FD1 63% 70%,#F5F0E6 71%);
 border:3px dashed rgba(42,111,209,.55)}
.pa-rueck::after{content:"PC";font-family:var(--font-display,${H.SCHRIFT});font-size:15px;color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.4)}
.pa-vorn{transform:rotateY(180deg);background:radial-gradient(circle at 40% 35%,#FFFDF6,#EBDDBF);border:3px solid #C9A86B;font-size:clamp(26px,9vw,44px);line-height:1}
.pa-deckel.druck .pa-innen{transform:scale(.94)}
.pa-deckel.offen.druck .pa-innen{transform:rotateY(180deg) scale(.94)}
.pa-deckel.weg .pa-vorn{background:radial-gradient(circle at 40% 35%,#E9FFF3,#A8EBC9);border-color:#3DDC97;box-shadow:0 0 18px rgba(61,220,151,.6),0 5px 0 rgba(0,0,0,.35)}
.pa-deckel.weg{animation:pcmPop .35s cubic-bezier(.2,1.6,.4,1)}
.pa-deckel.falsch .pa-vorn{border-color:#FF6B57;background:radial-gradient(circle at 40% 35%,#FFF0EC,#F7C3B8)}`);

    const wrap=H.el('div','pa-wrap',s.feld);
    const oben=H.el('div','pa-oben',wrap);
    const paareEl=H.el('div','pa-paare',oben,'0/'+PAARE);
    const fehlEl=H.el('div','pa-fehl',oben,'Paare finden!');
    const mitte=H.el('div','pa-mitte',wrap);
    const tresen=H.el('div','pa-tresen',mitte);

    /* Quadrat in der Mitte: Seitenlänge = kleinere Seite der Fläche (höchstens max px).
       Per JS, weil height:100% + aspect-ratio + max-width auf schmalen Handys kein Quadrat ergibt. */
    const quadrat=(flaeche,elem,max)=>{
      const pass=()=>{const r=flaeche.getBoundingClientRect();const a=Math.max(120,Math.floor(Math.min(r.width,r.height,max)));elem.style.width=a+'px';elem.style.height=a+'px';if(elem._beiGroesse)elem._beiGroesse()};
      pass();
      if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(pass);ro.observe(flaeche);s.beimStopp(()=>ro.disconnect())}
      else if(typeof window!=='undefined'){window.addEventListener('resize',pass);s.beimStopp(()=>window.removeEventListener('resize',pass))}
    };
    quadrat(mitte,tresen,420);
    const deckel=A.karten.map((sym,i)=>{
      const d=H.el('div','pa-deckel',tresen);
      const innen=H.el('div','pa-innen',d);
      H.el('div','pa-seite pa-rueck',innen);
      H.el('div','pa-seite pa-vorn',innen,A.symbole[sym]);
      s.zeiger(d,{runter(){d.classList.add('druck');tippe(i)},hoch(){d.classList.remove('druck')}});
      return d;
    });

    let phase='start';    // start | spiel | aus
    let offen=[],gefunden=0,fehlgriffe=0,tStart=0,zuTimer=0;
    const weg=new Array(DECKEL).fill(false);
    s.notwert=()=>wertAus(0,Math.min(gefunden,PAARE-1));   // Notbremse: nie als „fertig“ werten

    function zeigeKopf(){
      paareEl.textContent=gefunden+'/'+PAARE;
      fehlEl.textContent=fehlgriffe?'Fehlgriffe: '+fehlgriffe:'Paare finden!';
      s.info(gefunden+'/'+PAARE+' Paare');
    }
    function zudecken(){
      s.abbrechen(zuTimer);zuTimer=0;
      if(offen.length===2)s.ton('wusch');
      offen.forEach(i=>deckel[i].classList.remove('offen','falsch'));
      offen=[];
    }
    function tippe(i){
      if(phase!=='spiel'||weg[i])return;
      if(offen.length===2)zudecken();          // falsches Paar sofort weg
      if(offen.indexOf(i)>=0)return;           // denselben Deckel nicht doppelt
      deckel[i].classList.add('offen');offen.push(i);
      if(offen.length<2){s.ton('tipp');return}
      const a=offen[0],b=offen[1];
      if(A.karten[a]===A.karten[b]){
        weg[a]=weg[b]=true;offen=[];gefunden++;
        deckel[a].classList.add('weg');deckel[b].classList.add('weg');
        const r=deckel[b].getBoundingClientRect(),f=s.feld.getBoundingClientRect();
        s.schwebe('Paar!',r.left-f.left+r.width/2,r.top-f.top,'#3DDC97');
        zeigeKopf();
        if(gefunden>=PAARE){s.ton('super');s.vibrieren(60);fertigMachen(true);return}
        s.ton('gut');s.vibrieren(25);
      }else{
        fehlgriffe++;zeigeKopf();s.ton('tipp');
        deckel[a].classList.add('falsch');deckel[b].classList.add('falsch');
        zuTimer=s.nach(ZEIGEN_MS,zudecken);
      }
    }
    function fertigMachen(alle){
      if(phase==='aus')return;phase='aus';uhr.stopp();
      const ms=s.jetzt()-tStart,w=wertAus(ms,alle?PAARE:gefunden);
      s.ende(w,{
        titel:alle?(ms<20000?'Adlerauge! 🦅':ms<32000?'Alle gefunden!':'Geschafft – knapp!'):gefunden>=5?'Fast alle …':'Zeit um!',
        text:fmt(w),
        unter:alle?(fehlgriffe+(fehlgriffe===1?' Fehlgriff':' Fehlgriffe')):gefunden+' von '+PAARE+' Paaren gefunden',
        gut:alle});
    }
    let uhr={stopp(){}};

    zeigeKopf();
    s.countdown(()=>{
      phase='spiel';tStart=s.jetzt();
      uhr=s.uhr(DEF.dauer,()=>fertigMachen(false),{ticken:true});
    });
    return {stopp:s.stopp};
  },

  /* Bot: spielt das echte Feld. Merkt sich gesehene Deckel mit Chance
     merk (45–95 %), nimmt bekannte Paare sofort, sonst einen unbekannten
     Deckel und – wenn der Partner bekannt ist – den Partner. Zeit pro
     Deckel 0,87 s (schwach) bis 0,42 s (stark), Fehlgriff +0,3 s. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const merk=0.45+0.5*k,tipp=0.42+(1-k)*0.45;
    const bekannt=new Map(),weg=new Array(DECKEL).fill(false);
    let t=0,gef=0;
    const zug=()=>{t+=tipp*(0.8+r()*0.4)};
    const frei=(ohne,nurUnbekannt)=>{const l=[];for(let i=0;i<DECKEL;i++)if(!weg[i]&&i!==ohne&&(!nurUnbekannt||!bekannt.has(i)))l.push(i);return l};
    const nimm=(a,b)=>{weg[a]=weg[b]=true;bekannt.delete(a);bekannt.delete(b);gef++};
    while(gef<PAARE){
      /* bekanntes Paar? */
      let paar=null;
      for(const [i,si] of bekannt){for(const [j,sj] of bekannt)if(i<j&&si===sj){paar=[i,j];break}if(paar)break}
      if(paar){zug();zug();if(t>ZEIT_S)break;nimm(paar[0],paar[1]);continue}
      let l=frei(-1,true);if(!l.length)l=frei(-1,false);
      const a=H.wahl(r,l);zug();
      let b=-1;
      for(const [j,sj] of bekannt)if(j!==a&&sj===A.karten[a]){b=j;break}
      if(b<0){let l2=frei(a,true);if(!l2.length)l2=frei(a,false);b=H.wahl(r,l2)}
      zug();if(t>ZEIT_S)break;
      if(A.karten[a]===A.karten[b])nimm(a,b);
      else{if(r()<merk)bekannt.set(a,A.karten[a]);if(r()<merk)bekannt.set(b,A.karten[b]);t+=0.3}
    }
    return wertAus(t*1000,gef);
  }
};
PCM.registrieren(DEF);
})(this);
