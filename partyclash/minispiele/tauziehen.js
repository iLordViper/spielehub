/* ==========================================================================
   PARTYCLASH · MINISPIEL „TAUZIEHEN“ 💪 (minispiele/tauziehen.js)
   --------------------------------------------------------------------------
   Was:       15 Sekunden so schnell wie möglich auf den großen ZIEH!-Knopf
              tippen. Oben läuft ein senkrechtes Seil: oben zieht ein
              „Schatten-Gegner“, unten (beim Daumen) ziehst du. Die rote
              Markierung in der Seilmitte wandert zu dem, der gerade vorne
              liegt. Der Schatten zieht mit einem festen Tempo aus dem Seed
              (für alle gleich, leicht schwankend, in den letzten 3 s ein
              Endspurt) – er ist nur Optik und Ansporn, die Wertung macht er
              nicht.
   Steuerung: Großer Knopf unten. Mehrere Finger sind erlaubt, jeder
              Fingerdruck zählt genau 1 (Loslassen/Halten zählt nicht).
              Laptop: Leertaste (Gedrückthalten zählt nicht doppelt).
   Gegen Dauerfeuer: Tipps desselben Fingers mit weniger als SPERRE (35 ms)
              Abstand zählen nicht. „Derselbe Finger“ = gleiche pointerId
              ODER ein Tipp näher als NAH (28 px) am letzten gezählten Tipp
              (manche Handys geben jedem Antippen eine neue pointerId).
              Außerdem ist der Wert bei MAX (600) gedeckelt.
   Wertung:   Wert = Anzahl gezählter Züge (Tipps) – HOCH ist besser.
   Dauer:     15 s.
   Töne:      countdown, los, tipp (Zug, höchstens alle 70 ms), gut (du gehst
              in Führung), schlecht (Schatten überholt dich), super (jede
              50er-Marke), tick (letzte 3 s), ende.
   Bot:       Tipp-Tempo stark ≈ 9,5 Züge/s, schwach ≈ 5 Züge/s, etwas
              Streuung → ≈ 140 bzw. ≈ 75 Züge in 15 s.

   SO ÄNDERST DU …
     … die Spielzeit:          DAUER (15–60, die Bots rechnen automatisch mit)
     … den Schatten (schwerer/leichter): in aufgabe() tempo = 6,2–8,4 Züge/s;
                                ENDSPURT / ENDSPURT_PLUS für den Schluss
     … wie weit das Seil ausschlägt: ZUG (Vorsprung in Zügen = Markierung ganz
                                bei dir) und AUSSCHLAG (Prozent)
     … den Dauerfeuer-Schutz:  SPERRE (ms) und NAH (px)
     … die Schatten-Namen:     NAMEN
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='tauziehen';
const DAUER=15;            // s Spielzeit
const SPERRE=35;           // ms – schnellere Tipps desselben Fingers zählen nicht
const NAH=28;              // px – so nah am letzten Tipp (innerhalb SPERRE) = derselbe Finger
const MAX=600;             // Obergrenze des Werts (= 40 Züge/s über 15 s)
const ZUG=24;              // Vorsprung in Zügen, bei dem die Markierung ganz bei dir ist
const AUSSCHLAG=26;        // % der Arena-Höhe, die die Markierung höchstens wandert
const ENDSPURT=3;          // letzte Sekunden, in denen der Schatten zulegt
const ENDSPURT_PLUS=0.2;   // … um 20 % seines Tempos
const NAMEN=['Hantel-Hans','Muskel-Moni','Bizeps-Berta','Kraftpaket Kalle','Eiserne Erna','Schrank-Schorsch','Stemm-Stefan','Bulldozer-Bea'];

/* Aufgabe = nur der Schatten-Gegner: Grundtempo (Züge/s), Schwankung
   (± Anteil), Wellenlänge (s), Startphase und Name. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const tempo=+(6.2+r()*2.2).toFixed(2);
  const schwankung=+(0.15+r()*0.2).toFixed(3);
  const welle=+(1.6+r()*1.6).toFixed(2);
  const phase=+(r()*Math.PI*2).toFixed(3);
  const name=H.wahl(r,NAMEN);
  return {tempo,schwankung,welle,phase,name};
}
/* Züge des Schattens nach t Sekunden (steigt immer):
   Tempo(t) = tempo·(1 + schwankung·sin(ω·t + phase)), im Endspurt + 20 %. */
function schatten(A,t){
  t=H.klemm(t,0,DAUER);
  const w=2*Math.PI/A.welle;
  let z=A.tempo*t-A.tempo*A.schwankung/w*(Math.cos(w*t+A.phase)-Math.cos(A.phase));
  const ab=DAUER-ENDSPURT;
  if(t>ab)z+=A.tempo*ENDSPURT_PLUS*(t-ab);
  return z;
}
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Zug':' Züge')};

const DEF={
  id:ID,name:'Tauziehen',emoji:'💪',
  arten:['alle','team','einer'],
  dauer:DAUER,besser:'hoch',
  regel:'Tippe wie verrückt auf ZIEH! und zieh das Seil zu dir!',
  anleitung:'Jeder Tipp auf den großen Knopf ist ein Zug am Seil. Mehrere Finger sind erlaubt. Oben zieht dein Schatten-Gegner – wer in 15 Sekunden die meisten Züge schafft, gewinnt.',
  schlechtester:0,
  bereich:[0,MAX],
  format:fmt,
  aufgabe,
  _schatten:schatten,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-tauziehen{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(255,107,87,.32),rgba(255,107,87,0) 70%),radial-gradient(70% 40% at 50% 100%,rgba(61,220,151,.28),rgba(61,220,151,0) 70%),linear-gradient(180deg,#3A1F5E 0%,#1E1748 60%,#0E1A2B 100%)}
.tz-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}
.tz-arena{flex:1;min-height:150px;position:relative;overflow:hidden;border-radius:22px;border:3px solid rgba(255,255,255,.12);
 background:radial-gradient(60% 9% at 50% 50%,#6B4423 0%,#4A2E17 70%,rgba(74,46,23,0) 100%),repeating-linear-gradient(180deg,#2E7D4F 0 26px,#2A7348 26px 52px);
 box-shadow:inset 0 0 40px rgba(0,0,0,.45),0 6px 0 rgba(0,0,0,.3)}
.tz-linie{position:absolute;left:8%;right:8%;height:0;border-top:4px dashed rgba(255,255,255,.55)}
.tz-linie.oben{top:calc(50% - ${AUSSCHLAG}%)}
.tz-linie.unten{top:calc(50% + ${AUSSCHLAG}%)}
.tz-linie.mitte{left:30%;right:30%;top:50%;border-top:3px solid rgba(255,255,255,.35)}
.tz-zug{position:absolute;left:0;right:0;top:-40%;height:180%;will-change:transform}
.tz-seil{position:absolute;left:50%;top:0;bottom:0;width:16px;margin-left:-8px;border-radius:8px;
 background:repeating-linear-gradient(160deg,#E8C98A 0 7px,#C49A55 7px 12px,#F2DCAA 12px 15px);box-shadow:0 0 0 2px rgba(0,0,0,.25),4px 0 8px rgba(0,0,0,.35)}
.tz-band{position:absolute;left:50%;top:50%;width:56px;height:18px;margin:-9px 0 0 -28px;border-radius:5px;background:linear-gradient(180deg,#FF4D6D,#C21F45);
 box-shadow:0 0 18px rgba(255,77,109,.8),0 3px 0 rgba(0,0,0,.35)}
.tz-band::before,.tz-band::after{content:"";position:absolute;top:2px;width:14px;height:14px;background:#C21F45;transform:rotate(45deg)}
.tz-band::before{left:-6px}.tz-band::after{right:-6px}
.tz-figur{position:absolute;left:50%;width:58px;height:58px;margin-left:-29px;border-radius:50%;display:grid;place-items:center;font-size:31px;line-height:1;z-index:2;
 border:4px solid rgba(255,255,255,.75);box-shadow:0 6px 0 rgba(0,0,0,.35);transition:transform .12s}
.tz-figur.oben{top:6px;background:radial-gradient(circle at 40% 35%,#55506E,#1C1A2C);filter:saturate(.4);border-color:#8C86A8}
.tz-figur.unten{bottom:6px;background:radial-gradient(circle at 40% 35%,#FFE08A,#F08A24)}
.tz-tafel{flex:none;display:flex;align-items:stretch;gap:8px}
.tz-name{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;padding:5px 8px;border-radius:16px;background:rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.12)}
.tz-name i{font-style:normal;font-size:13px;font-weight:900;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tz-name b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:30px;line-height:1.05;font-variant-numeric:tabular-nums;text-shadow:0 3px 0 rgba(0,0,0,.4)}
.tz-name.du{color:#FFE08A;border-color:rgba(255,224,138,.45)}
.tz-name.gegner{color:#C9C3E6}
.tz-vs{flex:none;align-self:center;font-family:var(--font-display,${H.SCHRIFT});font-size:18px;color:rgba(255,255,255,.6)}
.tz-knopf{flex:none;height:min(32%,220px);min-height:100px;border-radius:28px;flex-direction:column;gap:4px;
 background:linear-gradient(180deg,#FF7A59,#E0383E);text-shadow:0 3px 0 rgba(0,0,0,.35)}
.tz-knopf .k1{font-size:clamp(48px,15vw,68px);line-height:1}
.tz-knopf .k2{font-family:var(--font-body,"Nunito",system-ui,sans-serif);font-size:14px;font-weight:900;color:rgba(255,255,255,.85)}
.tz-knopf.zu{filter:grayscale(.7) brightness(.8)}
.pcm-tauziehen.vorne .tz-band{background:linear-gradient(180deg,#3DDC97,#178A5A);box-shadow:0 0 18px rgba(61,220,151,.8),0 3px 0 rgba(0,0,0,.35)}
.pcm-tauziehen.vorne .tz-band::before,.pcm-tauziehen.vorne .tz-band::after{background:#178A5A}`);

    const wrap=H.el('div','tz-wrap',s.feld);
    /* Anzeigetafel: links du, rechts der Schatten */
    const tafel=H.el('div','tz-tafel',wrap);
    const tafelDu=H.el('div','tz-name du',tafel);H.el('i','',tafelDu,'💪 Du');const zahlDu=H.el('b','',tafelDu,'0');
    H.el('div','tz-vs',tafel,'vs');
    const tafelSchatten=H.el('div','tz-name gegner',tafel);H.el('i','',tafelSchatten,'👤 '+A.name);const zahlSchatten=H.el('b','',tafelSchatten,'0');
    const arena=H.el('div','tz-arena',wrap);
    H.el('div','tz-linie oben',arena);H.el('div','tz-linie mitte',arena);H.el('div','tz-linie unten',arena);
    const zug=H.el('div','tz-zug',arena);
    H.el('div','tz-seil',zug);H.el('div','tz-band',zug);
    const figOben=H.el('div','tz-figur oben',arena,'👤');
    const figUnten=H.el('div','tz-figur unten',arena,'💪');
    const knopf=H.el('div','pcm-knopf tz-knopf zu',wrap);
    H.el('div','k1',knopf,'ZIEH!');
    const knopfText=H.el('div','k2',knopf,'Gleich geht’s los …');

    let phase='start',zuege=0,t0=0,anzeige=0,fuehrung=0,letzterTon=-1e9;
    let gezaehlt=[];        // {id,x,y,t} – gezählte Tipps der letzten SPERRE ms
    s.notwert=()=>Math.min(MAX,zuege);
    const zeit=()=>phase==='spiel'?(s.jetzt()-t0)/1000:(phase==='aus'?DAUER:0);
    let schattenAlt=-1,duAlt=-1;
    function zeigeStand(){
      const sz=Math.floor(schatten(A,zeit()));
      if(sz!==schattenAlt){schattenAlt=sz;zahlSchatten.textContent=String(sz)}
      if(zuege!==duAlt){duAlt=zuege;zahlDu.textContent=String(Math.min(MAX,zuege))}
      return sz;
    }

    function tipp(p,e){
      if(phase!=='spiel')return;
      const nun=s.jetzt();
      const id=e&&e.pointerId!==undefined?e.pointerId:'taste';
      gezaehlt=gezaehlt.filter(g=>nun-g.t<SPERRE);
      for(const g of gezaehlt)if(g.id===id||Math.hypot(g.x-p.x,g.y-p.y)<NAH)return;   // Dauerfeuer → zählt nicht
      gezaehlt.push({id,x:p.x,y:p.y,t:nun});
      zuege++;
      if(nun-letzterTon>=70){letzterTon=nun;s.ton('tipp')}
      if(zuege%50===0){s.ton('super');s.schwebe(zuege+'!',p.x,p.y-20,'#FFC53D')}
      zeigeStand();
    }
    s.zeiger(knopf,{
      runter(p,n,e){knopf.classList.add('druck');tipp(p,e)},
      hoch(p,n){if(n===0)knopf.classList.remove('druck')}
    },{leertaste:true});

    let stoppSchleife=()=>{};
    function schleife(dt){
      const sz=zeigeStand();
      const diff=zuege-sz;
      /* Führung mit etwas Puffer (±3), damit es nicht dauernd hin und her springt */
      if(diff>=3&&fuehrung!==1){
        if(fuehrung===-1){s.ton('gut');const r=arena.getBoundingClientRect();s.schwebe('Vorne! 🔥',r.width/2,r.height*0.62,'#3DDC97')}
        fuehrung=1;s.wurzel.classList.add('vorne');
      }else if(diff<=-3&&fuehrung!==-1){
        if(fuehrung===1)s.ton('schlecht');
        fuehrung=-1;s.wurzel.classList.remove('vorne');
      }
      const ziel=H.klemm(diff/ZUG,-1,1);
      anzeige+=(ziel-anzeige)*Math.min(1,dt*10);
      /* Zuggruppe ist 180 % der Arena hoch → Prozent auf die Arena umrechnen */
      zug.style.transform='translateY('+(anzeige*AUSSCHLAG/1.8).toFixed(2)+'%)';
      figOben.style.transform='rotate('+(anzeige*14).toFixed(1)+'deg) translateY('+(Math.max(0,anzeige)*10).toFixed(1)+'px)';
      figUnten.style.transform='rotate('+(anzeige*-8).toFixed(1)+'deg) translateY('+(Math.max(0,-anzeige)*-10).toFixed(1)+'px)';
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();stoppSchleife();
      knopf.classList.add('zu');knopf.classList.remove('druck');
      const w=Math.min(MAX,zuege),sz=Math.round(schatten(A,DAUER));
      zeigeStand();
      const sieg=w>sz;
      s.ende(w,{titel:sieg?(w>=sz+20?'Seil gewonnen! 💪':'Schatten besiegt!'):w>0?'Ab ins Schlammloch! 🐷':'Eingeschlafen?',
        text:fmt(w),unter:A.name+': '+sz+' Züge',gut:w>0});
    }
    let uhr={stopp(){}};

    zeigeStand();
    s.countdown(()=>{
      phase='spiel';t0=s.jetzt();
      knopf.classList.remove('zu');knopfText.textContent='Mehrere Finger erlaubt!';
      uhr=s.uhr(DAUER,fertigMachen,{ticken:true});
      stoppSchleife=s.schleife(schleife);
    });
    return {stopp:s.stopp};
  },

  /* Bot: Tempo stark ≈ 9,5 Züge/s, schwach ≈ 5 Züge/s (± 0,8 Streuung),
     im Lauf leicht nachlassend oder zulegend. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const tempo=H.klemm(5+4.5*k+H.normal(r)*0.8,2.5,14);
    const form=0.93+r()*0.12;
    return Math.round(H.klemm(tempo*DAUER*form,0,MAX));
  }
};
PCM.registrieren(DEF);
})(this);
