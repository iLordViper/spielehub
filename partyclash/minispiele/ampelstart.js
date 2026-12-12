/* ==========================================================================
   PARTYCLASH · MINISPIEL „AMPELSTART“ 🚦 (minispiele/ampelstart.js)
   --------------------------------------------------------------------------
   Was:       Reaktionstest wie beim Rennstart. Die Ampel steht auf Rot und
              springt nach einer zufälligen Wartezeit (aus dem Seed, für alle
              gleich) auf Grün. Ab Durchgang 2 blinkt manchmal Gelb als Finte.
   Steuerung: Irgendwo tippen, sobald die Ampel GRÜN ist. (Laptop: Leertaste.)
   Wertung:   3 Durchgänge, Durchschnitt in Millisekunden – NIEDRIG ist besser.
              Fehlstart (Tippen bei Rot) oder keine Reaktion binnen 1 s = 1000 ms.
   Dauer:     25 s (3 Durchgänge brauchen höchstens ≈ 22 s).
   Töne:      countdown, los, tipp (Rot an), tick (Finte), super/gut (schnell),
              schlecht (Fehlstart/zu langsam), ende.
   Hinweis:   Bei Grün kommt absichtlich KEIN Ton – sonst wären Spieler mit Ton
              schneller als die mit stummem Handy.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='ampelstart';
const STRAFE=1000;      // ms für Fehlstart / zu langsam
const RUNDEN=3;

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const durchgaenge=[];
  for(let i=0;i<RUNDEN;i++){
    const warte=+(1.6+r()*3).toFixed(3),z=r(),t=r();          // immer gleich viele Würfe
    const finte=i>0&&z<0.5?+(0.5+t*(warte-1)).toFixed(3):-1;
    durchgaenge.push({warte,finte});
  }
  return {durchgaenge};
}
const fmt=w=>Math.round(w)+' ms';

const DEF={
  id:ID,name:'Ampelstart',emoji:'🚦',
  arten:['alle','team','duell'],
  dauer:25,besser:'niedrig',
  regel:'Tippen, sobald die Ampel grün wird – nicht vorher!',
  anleitung:'Die Ampel zeigt Rot. Sobald sie auf Grün springt, tippst du so schnell du kannst. Wer bei Rot tippt, macht einen Fehlstart. Drei Starts, der Durchschnitt zählt.',
  schlechtester:STRAFE,
  bereich:[80,STRAFE],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-ampelstart{--pcm-hg:radial-gradient(80% 45% at 50% 30%,rgba(255,79,160,.28),rgba(255,79,160,0) 70%),radial-gradient(70% 40% at 50% 100%,rgba(0,214,201,.3),rgba(0,214,201,0) 70%),linear-gradient(180deg,#2E2754 0%,#1A1836 100%)}
.as-flagge{position:absolute;left:0;right:0;bottom:0;height:44px;opacity:.85;background:repeating-conic-gradient(#F5F0E6 0 25%,#14142A 0 50%) 0 0/22px 22px}
.as-kerb{position:absolute;top:0;bottom:44px;width:12px;background:repeating-linear-gradient(180deg,#FF4D6D 0 22px,#F5F0E6 22px 44px);opacity:.75}
.as-kerb.l{left:0}.as-kerb.r{right:0}
.as-pillen{position:absolute;top:12px;left:0;right:0;display:flex;justify-content:center;gap:8px;z-index:2}
.as-pillen span{min-width:86px;text-align:center;padding:6px 10px;border-radius:12px;background:rgba(0,0,0,.4);border:2px solid rgba(255,255,255,.14);font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}
.as-pillen span.jetzt{border-color:#FFC53D;color:#FFC53D}
.as-pillen span.top{border-color:#3DDC97;color:#3DDC97}
.as-pillen span.mies{border-color:#FF6B57;color:#FF6B57}
.as-mitte{position:absolute;inset:56px 0 56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
.as-ampel{height:min(56%,330px);aspect-ratio:1/2.55;border-radius:28px;padding:5% 9%;display:flex;flex-direction:column;justify-content:space-between;align-items:center;
 background:linear-gradient(90deg,#15151F,#2C2C3C 45%,#15151F);border:4px solid #0B0B12;box-shadow:0 14px 0 rgba(0,0,0,.35),0 0 0 3px rgba(255,255,255,.06),inset 0 2px 0 rgba(255,255,255,.12);position:relative}
.as-ampel::before{content:"";position:absolute;left:50%;bottom:-40px;width:16px;height:40px;margin-left:-8px;background:linear-gradient(90deg,#222,#444,#222)}
.as-lampe{width:100%;aspect-ratio:1;border-radius:50%;position:relative;box-shadow:inset 0 6px 14px rgba(0,0,0,.7);transition:background .04s,box-shadow .04s}
.as-lampe.rot{background:radial-gradient(circle at 40% 35%,#5A1A22,#2A0A10)}
.as-lampe.gelb{background:radial-gradient(circle at 40% 35%,#5A4A16,#2A2008)}
.as-lampe.gruen{background:radial-gradient(circle at 40% 35%,#174A30,#082414)}
.as-lampe.rot.an{background:radial-gradient(circle at 40% 35%,#FFD0D6,#FF2E4D 45%,#B0102A);box-shadow:0 0 34px 10px rgba(255,46,77,.75),inset 0 -6px 10px rgba(0,0,0,.25)}
.as-lampe.gelb.an{background:radial-gradient(circle at 40% 35%,#FFF6C7,#FFC53D 45%,#B07800);box-shadow:0 0 34px 10px rgba(255,197,61,.75),inset 0 -6px 10px rgba(0,0,0,.25)}
.as-lampe.gruen.an{background:radial-gradient(circle at 40% 35%,#D6FFE9,#2EF08A 45%,#0E8A4A);box-shadow:0 0 50px 18px rgba(46,240,138,.8),inset 0 -6px 10px rgba(0,0,0,.25)}
.as-ampel.fehl .as-lampe.rot{animation:pcmBlink .18s steps(1) 4}
.as-text{font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(30px,10vw,44px);letter-spacing:.5px;text-shadow:0 4px 0 rgba(0,0,0,.45);min-height:1.2em;margin-top:30px}
.as-text.gruen{color:#2EF08A;animation:pcmPop .25s cubic-bezier(.2,1.6,.4,1)}
.pcm-ampelstart.gruen .pcm-feld{background:radial-gradient(70% 50% at 50% 45%,rgba(46,240,138,.28),rgba(46,240,138,0) 70%)}`);

    H.el('div','as-kerb l',s.feld);H.el('div','as-kerb r',s.feld);H.el('div','as-flagge',s.feld);
    const pillenBox=H.el('div','as-pillen',s.feld);const pillen=[];
    for(let i=0;i<RUNDEN;i++)pillen.push(H.el('span','',pillenBox,'Start '+(i+1)));
    const mitte=H.el('div','as-mitte',s.feld);
    const ampel=H.el('div','as-ampel',mitte);
    const lampen={rot:H.el('div','as-lampe rot',ampel),gelb:H.el('div','as-lampe gelb',ampel),gruen:H.el('div','as-lampe gruen',ampel)};
    const text=H.el('div','as-text',mitte,'');

    let phase='start',i=0,tGruen=0;const zeiten=[];
    let tGruenId=0,tFinteId=0,tSpaetId=0;
    const licht=farbe=>{for(const k in lampen)lampen[k].classList.toggle('an',k===farbe);s.wurzel.classList.toggle('gruen',farbe==='gruen')};
    const setText=(t,k)=>{text.textContent=t;text.className='as-text'+(k?' '+k:'')};
    const zeigePillen=()=>pillen.forEach((p,k)=>{const z=zeiten[k];
      p.className=z===undefined?(k===i&&phase!=='aus'?'jetzt':''):(z<=260?'top':z>=STRAFE?'mies':'');
      p.textContent=z===undefined?'Start '+(k+1):(z>=STRAFE?'✗ 1000':fmt(z))});
    const mittel=()=>{let sum=0;for(let k=0;k<RUNDEN;k++)sum+=zeiten[k]!==undefined?zeiten[k]:STRAFE;return Math.round(sum/RUNDEN)};
    s.notwert=mittel;

    function durchgang(){
      if(phase==='aus')return;
      if(i>=RUNDEN){fertigMachen();return}
      phase='bereit';licht('');setText('Bereit …');s.info('Start '+(i+1)+'/'+RUNDEN);zeigePillen();
      s.nach(700,()=>{
        if(phase!=='bereit')return;
        const d=A.durchgaenge[i];
        phase='rot';licht('rot');setText('Warte …');s.ton('tipp');
        if(d.finte>0)tFinteId=s.nach(d.finte*1000,()=>{if(phase!=='rot')return;lampen.gelb.classList.add('an');s.ton('tick');s.nach(170,()=>lampen.gelb.classList.remove('an'))});
        tGruenId=s.nach(d.warte*1000,()=>{
          if(phase!=='rot')return;
          phase='gruen';licht('gruen');setText('JETZT!','gruen');tGruen=s.jetzt();
          tSpaetId=s.nach(STRAFE,()=>{if(phase==='gruen')wertung(STRAFE,'Zu langsam!')});
        });
      });
    }
    function wertung(ms,meldung){
      phase='pause';s.abbrechen(tGruenId);s.abbrechen(tFinteId);s.abbrechen(tSpaetId);
      zeiten[i]=Math.min(STRAFE,Math.round(ms));
      if(meldung){
        licht('rot');ampel.classList.remove('fehl');void ampel.offsetWidth;ampel.classList.add('fehl');
        setText(meldung);s.ansage(meldung==='Zu langsam!'?'🐌':'❌',{ms:900});s.ton('schlecht');s.vibrieren(150);s.wackeln();
      }else{
        const z=zeiten[i];
        setText(fmt(z),'gruen');
        s.ton(z<250?'super':'gut');
        s.ansage(z<200?'⚡ WOW':z<260?'Blitz!':z<350?'Gut!':'Okay',{klein:true,farbe:z<350?'#3DDC97':'#FFC53D',ms:900});
      }
      i++;zeigePillen();
      s.nach(1300,durchgang);
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();licht('');zeigePillen();
      const w=mittel();
      s.ende(w,{titel:w<=260?'Blitzstart! ⚡':w<=400?'Gute Reflexe!':'Lahme Ente …',text:fmt(w),unter:'Durchschnitt aus 3 Starts',gut:w<STRAFE});
    }
    let uhr={stopp(){}};

    s.zeiger(s.feld,{runter(p,n,e){
      const nun=s.jetzt();
      const t=e&&e.timeStamp>0&&Math.abs(e.timeStamp-nun)<500?e.timeStamp:nun;   // genauer Zeitpunkt des Tippens
      if(phase==='rot')wertung(STRAFE,'FEHLSTART!');
      else if(phase==='gruen')wertung(Math.max(1,t-tGruen),'');
    }},{leertaste:true});

    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,fertigMachen);
      durchgang();
    });
    return {stopp:s.stopp};
  },

  /* Bot: schnell = ≈ 200 ms, schwach = ≈ 420 ms, ab und zu ein Fehlstart. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let sum=0;
    for(let i=0;i<RUNDEN;i++){
      const fehl=r()<0.02+(1-k)*0.12;
      const ms=H.klemm(200+(1-k)*220+H.normal(r)*(22+(1-k)*55),120,STRAFE);
      sum+=fehl?STRAFE:ms;
    }
    return Math.round(sum/RUNDEN);
  }
};
PCM.registrieren(DEF);
})(this);
