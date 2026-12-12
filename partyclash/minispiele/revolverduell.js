/* ==========================================================================
   PARTYCLASH · MINISPIEL „REVOLVERDUELL“ 🤠 (minispiele/revolverduell.js)
   --------------------------------------------------------------------------
   Was:       Western-Duell. Finger aufs Holster (großes Feld unten), dann
              wartet man. Nach einer zufälligen Zeit (aus dem Seed, für alle
              gleich; gezählt ab dem Moment, in dem der Finger auf dem Holster
              liegt) erscheint „ZIEH!“ und eine Zielscheibe (Lage aus dem
              Seed). Ab Duell 2 kommt manchmal eine Finte („ZIEGE!“, „ZIMT!“ …).
   Steuerung: Holster drücken und halten → bei „ZIEH!“ loslassen und auf die
              Scheibe tippen. Ein Tipp auf die Scheibe zählt nur, wenn kein
              Finger mehr auf dem Holster liegt. Danebentippen kostet nur Zeit.
              (Laptop: Leertaste = Holster, Maus = Schuss.)
   Wertung:   Reaktionszeit von „ZIEH!“ bis zum Treffer in ms – NIEDRIG besser.
              Fehlstart (Holster vor „ZIEH!“ losgelassen), zu langsam (> 1,5 s)
              oder gar nicht aufs Holster gedrückt (4 s) = 1500 ms Strafe.
              3 Duelle, es zählt der DURCHSCHNITT. Begründung: Mit „bester
              Wert“ wäre ein Fehlstart fast egal – dann lohnt es sich, auf gut
              Glück zu früh loszulassen. Der Schnitt belohnt Nerven UND Tempo
              und passt zu Ampelstart (auch Schnitt aus 3).
   Dauer:     35 s (3 × höchstens 4 s Holster + 4,1 s Warten + 1,5 s Ziehen
              + 1,5 s Pause ≈ 33 s).
   Töne:      countdown, los, tipp (Hand am Holster), knall (Schuss/Treffer),
              super/gut (schnell), schlecht (Fehlstart/zu langsam), ende.
   Hinweis:   Bei „ZIEH!“ kommt absichtlich KEIN Ton und kein Vibrieren – sonst
              wären Spieler mit Ton schneller als die mit stummem Handy.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='revolverduell';
const RUNDEN=3;
const STRAFE=1500;            // ms für Fehlstart / zu langsam / nicht gedrückt
const HOLSTER_MAX=4;          // s – so lange darf man mit dem Holster-Drücken warten
const FINTEN=['ZIEGE!','ZIMT!','ZIRKUS!','ZIEL?','ZIEHHARMONIKA!'];
const TAU=Math.PI*2;
const rr=x=>Math.max(0.1,x);  // Radien fürs Zeichnen nie ≤ 0 (sonst DOMException)

/* Aufgabe: pro Duell Wartezeit (1,5–4,1 s), optional Finte (nur ab Duell 2,
   immer ≥ 0,6 s vor „ZIEH!“) und Lage der Zielscheibe (Anteil der Fläche). */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const runden=[];
  for(let i=0;i<RUNDEN;i++){
    const warte=+(1.5+r()*2.6).toFixed(3),z=r(),t=r(),w=Math.floor(r()*FINTEN.length);  // immer gleich viele Würfe
    const finte=i>0&&z<0.55?+(0.6+t*(warte-1.2)).toFixed(3):-1;
    runden.push({warte,finte,wort:finte>0?FINTEN[w]:'',zx:+(0.22+r()*0.56).toFixed(3),zy:+(0.3+r()*0.22).toFixed(3)});
  }
  return {runden};
}
const fmt=w=>Math.round(w)+' ms';

const DEF={
  id:ID,name:'Revolverduell',emoji:'🤠',
  arten:['duell','alle','einer'],
  dauer:35,besser:'niedrig',
  regel:'Finger aufs Holster – bei „ZIEH!“ loslassen und die Scheibe treffen!',
  anleitung:'Halte den Finger auf dem Holster. Erscheint „ZIEH!“, lässt du los und tippst so schnell wie möglich auf die Zielscheibe. Wer zu früh loslässt, macht einen Fehlstart. Drei Duelle, der Schnitt zählt.',
  schlechtester:STRAFE,
  bereich:[150,STRAFE],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    const deko=H.zufall(opt&&opt.seed,ID+':deko');   // nur Optik
    H.stil('pcm-stil-'+ID,`
.pcm-revolverduell{--pcm-hg:radial-gradient(70% 30% at 50% 52%,rgba(255,197,61,.45),rgba(255,197,61,0) 70%),linear-gradient(180deg,#3A1F5C 0%,#8A3A5E 38%,#E0754A 58%,#5A2A1E 59%,#3A1A14 100%)}
.rd-pillen{position:absolute;top:10px;left:0;right:0;display:flex;justify-content:center;gap:8px;z-index:3;pointer-events:none}
.rd-pillen span{min-width:88px;text-align:center;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.4);border:2px solid rgba(255,255,255,.14);font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}
.rd-pillen span.jetzt{border-color:#FFC53D;color:#FFC53D}
.rd-pillen span.top{border-color:#3DDC97;color:#3DDC97}
.rd-pillen span.mies{border-color:#FF6B57;color:#FF6B57}
.rd-ruf{position:absolute;left:0;right:0;top:54px;text-align:center;z-index:4;pointer-events:none;font-family:var(--font-display,${H.SCHRIFT});
 font-size:clamp(30px,10vw,44px);letter-spacing:.5px;color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.45);min-height:1.2em}
.rd-ruf.zieh{font-size:clamp(58px,20vw,92px);color:#FFC53D;text-shadow:0 6px 0 #6E2A00,0 0 30px rgba(255,197,61,.7);animation:pcmPop .22s cubic-bezier(.2,1.6,.4,1)}
.rd-ruf.finte{color:#FFB3C9;animation:pcmPop .22s cubic-bezier(.2,1.6,.4,1)}
.rd-ruf.fehl{color:#FF6B57}
.rd-holster{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:min(80%,320px);height:118px;transform:translateX(-50%);z-index:3;pointer-events:none;
 border-radius:26px 26px 44px 44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
 background:radial-gradient(120% 90% at 50% 0%,#B0683A 0%,#7A4220 55%,#4E2810 100%);border:3px solid #2E170A;
 box-shadow:0 8px 0 rgba(0,0,0,.4),inset 0 0 0 6px rgba(255,220,170,.08),inset 0 3px 0 rgba(255,220,170,.35);transition:transform .06s,box-shadow .1s}
.rd-holster::before{content:"";position:absolute;inset:9px;border-radius:19px 19px 36px 36px;border:2px dashed rgba(255,226,180,.45);pointer-events:none}
.rd-holster b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:28px;letter-spacing:1px;color:#FFE6C2;text-shadow:0 2px 0 rgba(0,0,0,.45)}
.rd-holster i{font-style:normal;font-size:13px;font-weight:900;color:rgba(255,236,210,.8)}
.rd-holster.an{transform:translateX(-50%) translateY(5px);box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 4px rgba(255,197,61,.55),0 0 34px rgba(255,197,61,.55),inset 0 3px 0 rgba(255,220,170,.35)}
.rd-holster.an b{color:#FFC53D}
.pcm-revolverduell .pcm-hinweis{bottom:calc(150px + env(safe-area-inset-bottom,0px))}
.pcm-revolverduell.zieh .pcm-feld{background:radial-gradient(60% 40% at 50% 40%,rgba(255,236,170,.28),rgba(255,236,170,0) 70%)}`);
    const L=s.leinwand();
    const pillenBox=H.el('div','rd-pillen',s.feld);const pillen=[];
    for(let i=0;i<RUNDEN;i++)pillen.push(H.el('span','',pillenBox,'Duell '+(i+1)));
    const ruf=H.el('div','rd-ruf',s.feld,'');
    const holsterEl=H.el('div','rd-holster',s.feld);
    H.el('b','',holsterEl,'HOLSTER');H.el('i','',holsterEl,'Finger drauf und halten');

    let phase='start';      // start | bereit | warten | zieh | pause | aus
    let i=0,tZieh=0,tZiel=0,holsterId=0,ziehId=0,finteId=0,finteAusId=0,spaetId=0;
    const zeiten=[],holster=new Set(),loecher=[];   // loecher: {dx,dy} relativ zur Scheibenmitte (px)
    let schuss=null;        // {x,y,t} Mündungsblitz an der Trefferstelle

    const setRuf=(t,k)=>{ruf.textContent=t;ruf.className='rd-ruf'+(k?' '+k:'')};
    const zeigePillen=()=>pillen.forEach((p,k)=>{const z=zeiten[k];
      p.className=z===undefined?(k===i&&phase!=='aus'?'jetzt':''):(z<=450?'top':z>=STRAFE?'mies':'');
      p.textContent=z===undefined?'Duell '+(k+1):(z>=STRAFE?'✗ 1500':fmt(z))});
    const mittel=()=>{let sum=0;for(let k=0;k<RUNDEN;k++)sum+=zeiten[k]!==undefined?zeiten[k]:STRAFE;return Math.round(sum/RUNDEN)};
    s.notwert=mittel;

    /* Zielscheibe in px (für die aktuelle Runde) */
    const ziel=()=>{const rd=A.runden[H.klemm(phase==='pause'||phase==='aus'?i-1:i,0,RUNDEN-1)],W=L.b,Hh=L.h;
      const R=H.klemm(Math.min(W,Hh)*0.12,44,60);
      /* nicht unter den „ZIEH!“-Schriftzug oben und nicht aufs Holster unten */
      return {x:rd.zx*W,y:H.klemm(rd.zy*Hh,R+160,Math.max(R+160,Hh-190-R)),R}};

    function durchgang(){
      if(phase==='aus')return;
      if(i>=RUNDEN){fertigMachen();return}
      phase='bereit';s.wurzel.classList.remove('zieh');setRuf('Hand ans Holster!');
      s.info('Duell '+(i+1)+'/'+RUNDEN);zeigePillen();
      if(holster.size>0){losWarten();return}
      s.hinweis('👇 Finger aufs Holster');
      holsterId=s.nach(HOLSTER_MAX*1000,()=>{if(phase==='bereit')wertung(STRAFE,'Nicht gezogen!')});
    }
    function losWarten(){
      const rd=A.runden[i];
      phase='warten';s.abbrechen(holsterId);s.hinweis('');setRuf('Warte …');s.ton('tipp');s.vibrieren(15);
      if(rd.finte>0){
        finteId=s.nach(rd.finte*1000,()=>{if(phase!=='warten')return;setRuf(rd.wort,'finte');
          finteAusId=s.nach(550,()=>{if(phase==='warten')setRuf('Warte …')})});
      }
      ziehId=s.nach(rd.warte*1000,zieh);
    }
    function zieh(){
      if(phase!=='warten')return;
      phase='zieh';tZieh=s.jetzt();tZiel=tZieh;setRuf('ZIEH!','zieh');s.wurzel.classList.add('zieh');
      spaetId=s.nach(STRAFE,()=>{if(phase==='zieh')wertung(STRAFE,'Zu langsam!')});
    }
    function wertung(ms,meldung){
      phase='pause';s.wurzel.classList.remove('zieh');s.hinweis('');
      for(const id of [holsterId,ziehId,finteId,finteAusId,spaetId])s.abbrechen(id);
      zeiten[i]=H.klemm(Math.round(ms),1,STRAFE);
      if(meldung){
        setRuf(meldung,'fehl');s.ansage(meldung==='Zu langsam!'?'🐌':meldung==='Nicht gezogen!'?'😴':'❌',{ms:900});
        s.ton('schlecht');s.vibrieren(150);s.wackeln();
      }else{
        const z=zeiten[i];
        setRuf(fmt(z));
        s.ton(z<450?'super':'gut');
        s.ansage(z<380?'⚡ Blitz!':z<500?'Treffer!':z<700?'Gut!':'Knapp …',{klein:true,farbe:z<500?'#3DDC97':'#FFC53D',ms:900});
      }
      i++;zeigePillen();
      s.nach(1500,durchgang);
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();s.hinweis('');s.wurzel.classList.remove('zieh');setRuf('');zeigePillen();
      const w=mittel();
      s.ende(w,{titel:w<=450?'Schnellster im Westen! 🤠':w<=650?'Guter Schütze!':'Zu langsam, Cowboy …',
        text:fmt(w),unter:'Durchschnitt aus '+RUNDEN+' Duellen',gut:w<STRAFE});
    }
    let uhr={stopp(){}};

    /* Finger: Holster-Finger und Schuss-Finger werden getrennt gezählt. */
    const pid=e=>e&&e.pointerId!==undefined?e.pointerId:'taste';
    const imHolster=e=>{
      if(!e||typeof e.clientX!=='number')return true;              // Leertaste = Holster
      const r=holsterEl.getBoundingClientRect(),m=16;
      return e.clientX>=r.left-m&&e.clientX<=r.right+m&&e.clientY>=r.top-m&&e.clientY<=r.bottom+m;
    };
    s.zeiger(s.feld,{
      runter(p,n,e){
        if(phase==='aus')return;
        if(imHolster(e)){holster.add(pid(e));holsterEl.classList.add('an');if(phase==='bereit')losWarten();return}
        if(phase!=='zieh')return;
        if(holster.size>0){s.schwebe('Erst loslassen!',p.x,Math.max(30,p.y-30),'#FFC53D');return}
        const nun=s.jetzt();
        const t=e&&e.timeStamp>0&&Math.abs(e.timeStamp-nun)<500?e.timeStamp:nun;   // genauer Zeitpunkt des Tippens
        const Z=ziel(),dx=p.x-Z.x,dy=p.y-Z.y;
        schuss={x:p.x,y:p.y,t:nun};
        if(Math.hypot(dx,dy)<=Z.R+14){
          const d=Math.hypot(dx,dy),f=d>Z.R*0.95?Z.R*0.95/d:1;
          loecher.push({dx:dx*f,dy:dy*f});
          s.ton('knall');s.blitz('#FFF6C7');s.ansage('PENG!',{klein:true,farbe:'#FFF6C7',ms:500});
          wertung(Math.max(1,t-tZieh),'');
        }else{
          s.ton('knall');s.schwebe('daneben!',p.x,Math.max(30,p.y-26),'#FF6B57');
        }
      },
      hoch(p,n,e){
        if(!holster.delete(pid(e)))return;
        if(holster.size>0)return;
        holsterEl.classList.remove('an');
        if(phase==='warten')wertung(STRAFE,'FEHLSTART!');
      }
    },{leertaste:true});

    /* ---------- Zeichnen ---------- */
    const berge=[];{let x=-0.1;while(x<1.1){const b=0.12+deko()*0.2;berge.push({x,b,h:0.05+deko()*0.08});x+=b*0.9}}
    const kakteen=[];for(let k=0;k<3;k++)kakteen.push({x:0.08+k*0.38+deko()*0.15,s:0.7+deko()*0.6});
    function kaktus(ctx,x,y,sk){
      ctx.save();ctx.translate(x,y);ctx.scale(sk,sk);ctx.fillStyle='#2A1A2E';
      H.rundRechteck(ctx,-7,-58,14,58,7);ctx.fill();
      H.rundRechteck(ctx,-22,-40,9,22,4.5);ctx.fill();ctx.fillRect(-22,-22,18,8);
      H.rundRechteck(ctx,13,-48,9,24,4.5);ctx.fill();ctx.fillRect(4,-28,18,8);
      ctx.restore();
    }
    function scheibe(ctx,Z,sk){
      ctx.save();ctx.translate(Z.x,Z.y);ctx.scale(sk,sk);
      const R=Z.R;
      /* Pfosten */
      ctx.fillStyle='#5A3620';ctx.fillRect(-6,R*0.6,12,R*1.6);
      ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(0,R*2.2,rr(R*0.6),rr(R*0.14),0,0,TAU);ctx.fill();
      /* Holzscheibe mit Ringen */
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.arc(4,6,rr(R*1.08),0,TAU);ctx.fill();
      ctx.fillStyle='#8A5A32';ctx.beginPath();ctx.arc(0,0,rr(R*1.08),0,TAU);ctx.fill();
      const FARB=['#F5F0E6','#D93A4A','#F5F0E6','#D93A4A','#F5F0E6'];
      for(let k=0;k<FARB.length;k++){ctx.fillStyle=FARB[k];ctx.beginPath();ctx.arc(0,0,rr(R*(1-k*0.2)),0,TAU);ctx.fill()}
      ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=1.5;for(let k=0;k<5;k++){ctx.beginPath();ctx.arc(0,0,rr(R*(1-k*0.2)),0,TAU);ctx.stroke()}
      /* Einschusslöcher */
      for(const l of loecher){ctx.fillStyle='#1A0E08';ctx.beginPath();ctx.arc(l.dx,l.dy,rr(4.5),0,TAU);ctx.fill();
        ctx.strokeStyle='rgba(90,54,32,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(l.dx,l.dy,rr(7),0,TAU);ctx.stroke()}
      ctx.restore();
    }
    s.schleife((dt,nun)=>{
      const ctx=L.ctx,W=L.b,Hh=L.h;
      ctx.clearRect(0,0,W,Hh);
      /* Sonne am Horizont */
      const hz=Hh*0.58;
      const sg=ctx.createRadialGradient(W*0.5,hz,rr(4),W*0.5,hz,rr(W*0.24));sg.addColorStop(0,'rgba(255,240,180,.95)');sg.addColorStop(0.45,'rgba(255,197,61,.55)');sg.addColorStop(1,'rgba(255,107,87,0)');
      ctx.fillStyle=sg;ctx.beginPath();ctx.arc(W*0.5,hz,rr(W*0.24),Math.PI,TAU);ctx.fill();
      /* Tafelberge */
      ctx.fillStyle='#4A2340';
      for(const b of berge){const x0=b.x*W,bw=b.b*W,h=b.h*Hh;ctx.beginPath();ctx.moveTo(x0,hz);ctx.lineTo(x0+bw*0.18,hz-h);ctx.lineTo(x0+bw*0.82,hz-h);ctx.lineTo(x0+bw,hz);ctx.closePath();ctx.fill()}
      /* Boden-Streifen */
      ctx.fillStyle='rgba(0,0,0,.12)';for(let k=1;k<6;k++){const y=hz+k*k*9;if(y<Hh)ctx.fillRect(0,y,W,2)}
      for(const k of kakteen)kaktus(ctx,k.x*W,hz+18*k.s,k.s);
      /* Zielscheibe – nur bei „ZIEH!“ und kurz danach */
      if(phase==='zieh'||(phase==='pause'&&loecher.length&&zeiten[i-1]<STRAFE)){
        const Z=ziel(),u=phase==='zieh'?H.klemm((nun-tZiel)/140,0,1):1;
        scheibe(ctx,Z,Math.max(0.05,H.ausBack(u)));
      }
      /* Mündungsblitz an der Tippstelle */
      if(schuss){const e=(nun-schuss.t)/180;
        if(e>=1)schuss=null;
        else{ctx.globalAlpha=1-e;ctx.fillStyle='#FFF6C7';ctx.beginPath();
          for(let k=0;k<10;k++){const a=k/10*TAU,rad=(k%2?10:24)*(0.6+e);ctx.lineTo(schuss.x+Math.cos(a)*rad,schuss.y+Math.sin(a)*rad)}
          ctx.closePath();ctx.fill();ctx.globalAlpha=1}}
    });

    zeigePillen();
    s.hinweis('👇 Finger aufs Holster');
    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,fertigMachen);
      durchgang();
    });
    return {stopp:s.stopp};
  },

  /* Bot: Reaktion + Fingerweg zur Scheibe. Stark ≈ 400 ms, schwach ≈ 720 ms,
     ab und zu ein Fehlstart (bei Finten etwas öfter). */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let sum=0;
    for(const rd of A.runden){
      const fehl=r()<0.015+(1-k)*0.08+(rd.finte>0?(1-k)*0.08:0);
      const ms=H.klemm(400+(1-k)*320+H.normal(r)*(30+(1-k)*70),230,STRAFE);
      sum+=fehl?STRAFE:ms;
    }
    return Math.round(sum/RUNDEN);
  }
};
PCM.registrieren(DEF);
})(this);
