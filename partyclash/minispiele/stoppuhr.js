/* ==========================================================================
   PARTYCLASH · MINISPIEL „STOPPUHR“ ⏱️ (minispiele/stoppuhr.js)
   --------------------------------------------------------------------------
   Was:       Zeitgefühl-Test. Eine Zielzeit (z. B. 6,4 s) wird angezeigt,
              dann läuft die Stoppuhr los – aber nur 1,5 s sichtbar, danach
              verschwinden Ziffern und Zeiger. Man tippt, wenn man glaubt, die
              Zielzeit ist erreicht. 3 Versuche. Die drei Zielzeiten kommen aus
              dem Seed (eine aus 3,0–5,0 s, eine aus 5,0–7,0 s, eine aus
              7,0–9,0 s, gemischt) – für alle gleich.
   Steuerung: Irgendwo auf die Fläche tippen (großer STOPP-Knopf unten nur als
              Hinweis, die ganze Fläche zählt). Laptop: Leertaste.
              Tippen vor dem Start zählt nicht (keine Strafe).
   Wertung:   Abweichung je Versuch in ms, gedeckelt bei DECKEL (2,5 s). Wer
              gar nicht tippt, bekommt beim Erreichen von Zielzeit + 2,5 s den
              Deckel. Wert = Summe der 3 Abweichungen (0–7500) – NIEDRIG ist
              besser. Nach jedem Versuch: echte Zeit und „x,xx s zu früh/spät“.
   Dauer:     40 s (höchstens 21 s Zielzeiten + 3 × (Deckel + Vorlauf +
              Ergebnis) ≈ 38,4 s). Die Zeitleiste oben ist absichtlich
              AUSGEBLENDET – an der sekündlich laufenden Zahl könnte man sonst
              mitzählen. Aus demselben Grund gibt es während die Uhr verdeckt
              läuft KEIN Ticken, keine Pulsier-Animation und keine Vibration.
   Töne:      countdown, los (Uhr startet), tipp (gestoppt), super (≤ 0,1 s
              daneben), gut (≤ 0,4 s), schlecht (mehr / gar nicht gestoppt), ende.
   Bot:       Streuung proportional zur Zielzeit (wie beim Menschen):
              stark ≈ 3,5 %, schwach ≈ 13,5 %, dazu ein persönlicher Hang zu
              früh/spät → stark ≈ 0,4 s Summe, schwach ≈ 1,9 s.

   SO ÄNDERST DU …
     … die Zielzeiten:          BEREICHE (je Versuch ein Bereich in s; Summe der
                                Obergrenzen + 3 × 6,1 s muss unter dauer bleiben)
     … wie lange die Uhr sichtbar läuft: SICHTBAR (ms)
     … die Höchststrafe je Versuch: DECKEL (ms) – bereich/schlechtester ziehen mit
     … Pausen:                  VORLAUF (Zielzeit zeigen), PAUSE (Ergebnis zeigen)
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='stoppuhr';
const BEREICHE=[[3.0,5.0],[5.0,7.0],[7.0,9.0]];   // s – ein Versuch je Bereich, Reihenfolge gemischt
const VERSUCHE=BEREICHE.length;
const DECKEL=2500;        // ms – mehr Abweichung zählt pro Versuch nicht
const SICHTBAR=1500;      // ms läuft die Uhr sichtbar, dann wird sie verdeckt
const VORLAUF=1700;       // ms Zielzeit zeigen, bevor die Uhr startet
const PAUSE=1900;         // ms Ergebnis eines Versuchs zeigen
const SCHLECHTESTER=DECKEL*VERSUCHE;

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const ziele=BEREICHE.map(([a,b])=>Math.round((a+r()*(b-a))*10)/10);
  return {ziele:H.mischen(r,ziele)};
}
const sek=(ms,nk)=>H.zahl(ms/1000,nk===undefined?2:nk);
const fmt=w=>'±'+sek(w)+' s';

const DEF={
  id:ID,name:'Stoppuhr',emoji:'⏱️',
  arten:['alle','duell','team'],
  dauer:40,besser:'niedrig',
  regel:'Stoppe die verdeckte Uhr genau bei der Zielzeit!',
  anleitung:'Oben steht die Zielzeit. Die Uhr läuft los und verschwindet nach 1,5 Sekunden – tippe, wenn du glaubst, die Zeit ist um. Drei Versuche, die Abweichungen werden zusammengezählt.',
  schlechtester:SCHLECHTESTER,
  bereich:[0,SCHLECHTESTER],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-stoppuhr{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(0,214,201,.3),rgba(0,214,201,0) 70%),radial-gradient(70% 40% at 50% 100%,rgba(255,197,61,.22),rgba(255,197,61,0) 70%),linear-gradient(180deg,#1C3460 0%,#13204A 60%,#0E1A2B 100%)}
.pcm-stoppuhr .pcm-leiste,.pcm-stoppuhr .pcm-sek{display:none}
.su-wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}
.su-pillen{flex:none;display:flex;justify-content:center;gap:8px;width:100%}
.su-pillen span{flex:1;max-width:120px;text-align:center;padding:6px 6px;border-radius:12px;background:rgba(0,0,0,.4);border:2px solid rgba(255,255,255,.14);font-size:14px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
.su-pillen span.jetzt{border-color:#FFC53D;color:#FFC53D}
.su-pillen span.top{border-color:#3DDC97;color:#3DDC97}
.su-pillen span.mies{border-color:#FF6B57;color:#FF6B57}
.su-ziel{flex:none;text-align:center;line-height:1}
.su-ziel i{display:block;font-style:normal;font-size:14px;font-weight:900;color:rgba(255,255,255,.75);margin-bottom:2px}
.su-ziel b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:clamp(40px,13vw,56px);color:#FFC53D;text-shadow:0 4px 0 #6E4600;font-variant-numeric:tabular-nums}
.su-mitte{flex:1;min-height:0;width:100%;display:grid;place-items:center}
.su-uhr{position:relative;height:min(calc(100% - 34px),280px);margin-top:30px;max-width:86%;aspect-ratio:1;border-radius:50%;
 background:radial-gradient(circle at 40% 32%,#FFFFFF,#E9E4D8 60%,#C9C1AE);border:10px solid #3A4A6E;box-shadow:0 0 0 4px #1A2240,0 10px 0 rgba(0,0,0,.35),inset 0 -8px 18px rgba(0,0,0,.18)}
.su-uhr::before{content:"";position:absolute;left:50%;top:-30px;width:34px;height:22px;margin-left:-17px;border-radius:8px 8px 4px 4px;background:linear-gradient(180deg,#6C7CA6,#3A4A6E);box-shadow:0 -4px 0 #FF4D6D}
.su-skala{position:absolute;inset:6%;border-radius:50%;background:repeating-conic-gradient(#1A2240 0 1.2deg,transparent 1.2deg 30deg);
 -webkit-mask:radial-gradient(circle,transparent 82%,#000 83%);mask:radial-gradient(circle,transparent 82%,#000 83%)}
.su-zeiger{position:absolute;left:50%;top:50%;width:6px;height:40%;margin-left:-3px;border-radius:3px;background:#FF4D6D;transform-origin:50% 0;transform:rotate(180deg);box-shadow:0 0 6px rgba(255,77,109,.5)}
.su-nabe{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#1A2240}
.su-ziffern{position:absolute;left:0;right:0;top:58%;text-align:center;font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(30px,10vw,44px);line-height:1;color:#1A2240;font-variant-numeric:tabular-nums}
.su-deckel{position:absolute;inset:6%;border-radius:50%;display:none;place-items:center;font-size:clamp(54px,18vw,84px);
 background:repeating-linear-gradient(135deg,#2A3558 0 14px,#24304F 14px 28px);box-shadow:inset 0 0 24px rgba(0,0,0,.5)}
.su-uhr.verdeckt .su-deckel{display:grid}
.su-uhr.verdeckt .su-zeiger,.su-uhr.verdeckt .su-ziffern{visibility:hidden}
.su-uhr.top{border-color:#3DDC97}.su-uhr.mies{border-color:#FF6B57}
.su-status{flex:none;min-height:1.25em;text-align:center;font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(22px,7vw,30px);text-shadow:0 3px 0 rgba(0,0,0,.45)}
.su-status.top{color:#3DDC97}.su-status.mies{color:#FF6B57}.su-status.ok{color:#FFC53D}
.su-knopf{flex:none;width:100%;height:min(20%,120px);min-height:64px;background:linear-gradient(180deg,#FF6B57,#C9302C);font-size:clamp(32px,10vw,44px)}
.su-knopf.zu{filter:grayscale(.8) brightness(.7)}`);

    const wrap=H.el('div','su-wrap',s.feld);
    const pillenBox=H.el('div','su-pillen',wrap);const pillen=[];
    for(let i=0;i<VERSUCHE;i++)pillen.push(H.el('span','',pillenBox,'Versuch '+(i+1)));
    const zielBox=H.el('div','su-ziel',wrap);H.el('i','',zielBox,'Zielzeit');const zielEl=H.el('b','',zielBox,'–');
    const mitte=H.el('div','su-mitte',wrap);
    const uhrEl=H.el('div','su-uhr',mitte);
    H.el('div','su-skala',uhrEl);
    const ziffern=H.el('div','su-ziffern',uhrEl,'0,00');
    const zeiger=H.el('div','su-zeiger',uhrEl);H.el('div','su-nabe',uhrEl);
    H.el('div','su-deckel',uhrEl,'🙈');
    const status=H.el('div','su-status',wrap,'');
    const knopf=H.el('div','pcm-knopf su-knopf zu',wrap,'STOPP!');

    let phase='start',i=0,t0=0,tAus=0;const abw=[];   // abw[i] = gedeckelte Abweichung in ms
    const summe=()=>{let x=0;for(let k=0;k<VERSUCHE;k++)x+=abw[k]!==undefined?abw[k]:DECKEL;return x};
    s.notwert=summe;
    const setStatus=(t,k)=>{status.textContent=t;status.className='su-status'+(k?' '+k:'')};
    const klasse=w=>w<=100?'top':w<=400?'ok':'mies';
    const zeigePillen=()=>pillen.forEach((p,k)=>{const w=abw[k];
      p.className=w===undefined?(k===i&&phase!=='aus'?'jetzt':''):(w<=100?'top':w>=DECKEL?'mies':'');
      p.textContent=w===undefined?'Versuch '+(k+1):(w>=DECKEL?'✗ '+sek(w,1)+' s':'± '+sek(w)+' s')});
    /* Uhr zeichnen: Zeiger macht eine Runde pro 10 s */
    const zeigeUhr=ms=>{ziffern.textContent=sek(Math.max(0,ms));zeiger.style.transform='rotate('+(180+ms/1000*36).toFixed(1)+'deg)'};

    function versuch(){
      if(phase==='aus')return;
      if(i>=VERSUCHE){fertigMachen();return}
      const ziel=A.ziele[i];
      phase='ziel';s.info('Versuch '+(i+1)+'/'+VERSUCHE);zeigePillen();
      uhrEl.className='su-uhr';zeigeUhr(0);knopf.classList.add('zu');
      zielEl.textContent=sek(ziel*1000,1)+' s';
      setStatus('Achtung …','');
      s.nach(VORLAUF,()=>{
        if(phase!=='ziel')return;
        phase='laeuft';t0=s.jetzt();s.ton('los');knopf.classList.remove('zu');
        setStatus('Tippe bei '+sek(ziel*1000,1)+' s!','ok');
        s.nach(SICHTBAR,()=>{if(phase==='laeuft')uhrEl.classList.add('verdeckt')});
        tAus=s.nach(ziel*1000+DECKEL,()=>{if(phase==='laeuft')stoppe(ziel*1000+DECKEL,true)});
      });
    }
    function stoppe(ms,verpasst){
      phase='pause';s.abbrechen(tAus);knopf.classList.add('zu');knopf.classList.remove('druck');
      const ziel=A.ziele[i]*1000,d=Math.round(ms-ziel),w=Math.min(DECKEL,Math.abs(d));
      abw[i]=w;
      uhrEl.className='su-uhr '+(w<=100?'top':w>400?'mies':'');zeigeUhr(ms);
      if(verpasst){setStatus('Nicht gestoppt!','mies');s.ton('schlecht')}
      else{
        const k=klasse(w);
        setStatus(w<=20?'Auf den Punkt! 🎯':sek(Math.abs(d))+' s zu '+(d<0?'früh':'spät'),k);
        s.ton(k==='top'?'super':k==='ok'?'gut':'schlecht');
        if(k==='top')s.ansage('WOW',{klein:true,farbe:'#3DDC97',ms:900});
      }
      i++;zeigePillen();
      s.nach(PAUSE,versuch);
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';stoppLoop();zeigePillen();knopf.classList.add('zu');
      const w=summe();
      s.ende(w,{titel:w<=300?'Uhrwerk im Kopf! ⏱️':w<=900?'Gutes Zeitgefühl!':w<SCHLECHTESTER?'Zeit ist relativ … 🥴':'Eingeschlafen?',
        text:fmt(w),unter:'Abweichung aus 3 Versuchen',gut:w<SCHLECHTESTER});
    }

    s.zeiger(s.feld,{
      runter(p,n,e){
        if(phase!=='laeuft')return;
        const nun=s.jetzt();
        const t=e&&e.timeStamp>0&&Math.abs(e.timeStamp-nun)<500?e.timeStamp:nun;   // genauer Zeitpunkt des Tippens
        knopf.classList.add('druck');s.ton('tipp');
        stoppe(Math.max(0,t-t0),false);
      },
      hoch(){knopf.classList.remove('druck')}
    },{leertaste:true});

    /* Anzeige nur, solange die Uhr sichtbar läuft */
    const stoppLoop=s.schleife(()=>{if(phase==='laeuft'&&!uhrEl.classList.contains('verdeckt'))zeigeUhr(s.jetzt()-t0)});

    zeigePillen();setStatus('Gleich geht’s los …','');
    s.countdown(versuch);
    return {stopp:s.stopp};
  },

  /* Bot: Streuung proportional zur Zielzeit (stark 3,5 %, schwach 13,5 %) plus
     ein fester Hang zu früh/spät je Bot. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const hang=H.normal(r)*(0.015+0.05*(1-k));
    let sum=0;
    for(const z of A.ziele){
      const t=z*(1+hang)+H.normal(r)*z*(0.035+0.10*(1-k));
      sum+=Math.min(DECKEL,Math.round(Math.abs(t-z)*1000));
    }
    return sum;
  }
};
PCM.registrieren(DEF);
})(this);
