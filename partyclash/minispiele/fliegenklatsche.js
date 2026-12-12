/* ==========================================================================
   PARTYCLASH · MINISPIEL „FLIEGENKLATSCHE“ 🪰 (minispiele/fliegenklatsche.js)
   --------------------------------------------------------------------------
   Was:       Draufsicht auf einen Holztresen. Nacheinander kommen Fliegen
              angeflogen, landen kurz und fliegen wieder weg. Antippen =
              zerklatscht = +1. Ab und zu kommt eine Biene – die antippen
              kostet 2 Punkte (und der Bildschirm wackelt).
   Ablauf:    Wann, wo und wie lange jedes Insekt da ist, kommt komplett aus
              dem Seed (aufgabe) – alle Handys sehen dieselben Fliegen.
              Jedes Insekt: Anflug (32 % seiner Zeit, summend) → sitzt (bis
              84 %, krabbelt minimal) → fliegt weg. Treffbar die ganze Zeit.
              Später im Spiel kommen die Fliegen schneller und bleiben kürzer.
   Steuerung: Antippen (mehrere Finger gleichzeitig gehen). Treffer-Radius
              TREFF_R px um das Insekt (größer als die Zeichnung).
   Wertung:   Punkte = Fliegen − 2 × Bienen, nie unter 0 (der Stand wird
              schon während des Spiels bei 0 festgehalten). HOCH ist besser.
   Dauer:     25 s.
   Bot:       trifft jede Fliege mit Wahrscheinlichkeit 30 % … 92 % (je
              Stärke, kurzlebige Fliegen etwas seltener) und tippt
              versehentlich auf Bienen (schwach 35 %, stark 4 %).
   Töne:      countdown, los, gut (Fliege), schlecht (Biene), tipp (daneben
              geklatscht), tick (letzte 3 s), ende.

   SO ÄNDERST DU …
     … wie viele Fliegen kommen:  TAKT_START / TAKT_ENDE (Abstand in s).
     … wie lange sie bleiben:     LEBEN_START / LEBEN_ENDE.
     … wie viele Bienen:          BIENEN_ANTEIL, ERSTE_BIENE, BIENE_STRAFE.
     … wie genau man tippen muss: TREFF_R (px).
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='fliegenklatsche';
const DAUER=25;
const TAU=Math.PI*2;
const rr=x=>Math.max(0.1,x);

const TAKT_START=0.8,TAKT_ENDE=0.45;     // s zwischen zwei Insekten (am Anfang / am Ende), ±25 %
const LEBEN_START=2.3,LEBEN_ENDE=1.25;   // s, die eine Fliege da ist (dazu bis +0,3 s)
const BIENE_LEBEN=1.9;                   // s, die eine Biene da ist (dazu bis +0,5 s)
const BIENEN_ANTEIL=0.2;                 // Anteil Bienen
const ERSTE_BIENE=2.5;                   // s – vorher keine Bienen
const BIENE_STRAFE=2;
const TREFF_R=40;                        // px – so nah muss der Finger am Insekt sein
const ANFLUG=0.32,ABFLUG=0.84;           // Anteile der Lebenszeit (Anflug / Abflug ab)
const MAX_PUNKTE=60;
const r3=x=>+x.toFixed(3);

/* Aufgabe: Liste aller Insekten mit Startzeit, Dauer, Landeplatz (0…1 der
   Fläche) und Flugbahn-Werten. Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const insekten=[];
  let t=0.4;
  while(t<DAUER-1.3){
    const fort=t/DAUER;
    const biene=t>=ERSTE_BIENE&&r()<BIENEN_ANTEIL;
    const dauer=biene?BIENE_LEBEN+r()*0.5:H.lerp(LEBEN_START,LEBEN_ENDE,fort)+r()*0.3;
    insekten.push({t:r3(t),dauer:r3(dauer),biene,
      x:r3(0.14+r()*0.72),y:r3(0.16+r()*0.66),       // Landeplatz
      ein:r3(r()*TAU),aus:r3(r()*TAU),               // Richtung, aus der es kommt / in die es abhaut
      w1:r3(5+r()*4),w2:r3(6+r()*5),p1:r3(r()*TAU),p2:r3(r()*TAU)});
    t+=H.lerp(TAKT_START,TAKT_ENDE,fort)*(0.75+r()*0.5);
  }
  return {insekten};
}
/* Lage eines Insekts t Sekunden nach seinem Erscheinen auf einer Fläche
   b × h (px). null = nicht (mehr) da. */
function lage(ins,t,b,h){
  if(t<0||t>ins.dauer)return null;
  const u=t/ins.dauer,zx=ins.x*b,zy=ins.y*h,R=Math.min(b,h)*0.34;
  let x,y,sitzt=false;
  if(u<ANFLUG){
    const e=H.glatt(u/ANFLUG),wob=(1-e)*R*0.2;
    x=H.lerp(zx+Math.cos(ins.ein)*R,zx,e)+Math.sin(ins.w1*t+ins.p1)*wob;
    y=H.lerp(zy+Math.sin(ins.ein)*R,zy,e)+Math.sin(ins.w2*t+ins.p2)*wob;
  }else if(u<ABFLUG){
    x=zx+Math.sin(t*2.6+ins.p1)*3;y=zy+Math.sin(t*2.1+ins.p2)*2;sitzt=true;
  }else{
    const e=(u-ABFLUG)/(1-ABFLUG),e2=e*e;
    x=zx+Math.cos(ins.aus)*R*1.8*e2+Math.sin(ins.w1*t)*6*e;
    y=zy+Math.sin(ins.aus)*R*1.8*e2+Math.sin(ins.w2*t)*6*e;
  }
  return {x,y,sitzt};
}
const fmt=w=>(w===1?'1 Punkt':Math.round(w)+' Punkte');

const DEF={
  id:ID,name:'Fliegenklatsche',emoji:'🪰',
  arten:['alle','team','einer'],
  dauer:DAUER,besser:'hoch',
  regel:'Klatsch die Fliegen – aber lass die Bienen in Ruhe!',
  anleitung:'Fliegen landen auf dem Tresen – tipp sie an, jede gibt einen Punkt. Bienen antippen kostet zwei Punkte. Gegen Ende werden die Fliegen schneller!',
  schlechtester:0,
  bereich:[0,MAX_PUNKTE],
  format:fmt,
  aufgabe,
  _lage:lage,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    const deko=H.zufall(opt&&opt.seed,ID+':deko');   // nur Optik
    H.stil('pcm-stil-'+ID,`
.pcm-fliegenklatsche{--pcm-hg:linear-gradient(180deg,#3A1F14 0%,#2A150C 100%)}
.fk-stand{position:absolute;left:0;right:0;bottom:calc(10px + env(safe-area-inset-bottom,0px));text-align:center;z-index:3;pointer-events:none;
 font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(28px,9vw,38px);color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.5);font-variant-numeric:tabular-nums}
.fk-stand small{display:block;font-family:var(--font-body,system-ui);font-size:12px;font-weight:900;color:rgba(255,255,255,.65);letter-spacing:.08em;text-transform:uppercase}`);
    const L=s.leinwand();
    const standEl=H.el('div','fk-stand',s.feld);

    let phase='start';            // start | spiel | aus
    let tStart=0,punkte=0,fliegen=0,bienen=0;
    const weg=A.insekten.map(()=>false);
    const kleckse=[];             // zerklatschte Fliegen {x,y,w,t0}
    const klatschen=[];           // Klatsch-Animation {x,y,t0,treffer}
    const verjagt=[];             // getroffene Bienen, die wegdüsen {x,y,w,t0}
    s.notwert=()=>punkte;
    const zeigeStand=()=>{standEl.innerHTML='<small>Punkte</small>'+punkte;s.info('🪰 '+fliegen+(bienen?'  🐝 '+bienen:''))};

    /* Deko: Bierdeckel und Gläser (Draufsicht), Holzmaserung */
    const deckel=[];for(let i=0;i<4;i++)deckel.push({x:0.1+deko()*0.8,y:0.1+deko()*0.75,r:0.07+deko()*0.03,w:deko()*TAU,glas:deko()<0.6,f:Math.floor(deko()*3)});
    const maser=[];for(let i=0;i<26;i++)maser.push({y:deko(),x:deko(),l:0.15+deko()*0.4,a:0.03+deko()*0.05});

    function spielZeit(){return (s.jetzt()-tStart)/1000}

    s.zeiger(s.feld,{
      runter(p){
        if(phase!=='spiel')return;
        const t=spielZeit();let best=-1,bd=TREFF_R,bq=null;
        A.insekten.forEach((ins,i)=>{if(weg[i])return;const q=lage(ins,t-ins.t,L.b,L.h);if(!q)return;
          const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;best=i;bq=q}});
        klatschen.push({x:p.x,y:p.y,t0:s.jetzt(),treffer:best>=0});
        if(best<0){s.ton('tipp');return}
        weg[best]=true;
        if(A.insekten[best].biene){
          bienen++;punkte=Math.max(0,punkte-BIENE_STRAFE);
          verjagt.push({x:bq.x,y:bq.y,w:A.insekten[best].aus,t0:s.jetzt()});
          s.ton('schlecht');s.vibrieren(150);s.wackeln();s.blitz('rgba(255,77,109,.4)');
          s.schwebe('−'+BIENE_STRAFE+' 🐝',H.klemm(bq.x,50,L.b-50),Math.max(24,bq.y-30),'#FF6B57');
        }else{
          fliegen++;punkte++;
          kleckse.push({x:bq.x,y:bq.y,w:deko()*TAU,t0:s.jetzt()});if(kleckse.length>40)kleckse.shift();
          s.ton('gut');s.vibrieren(15);
          s.schwebe('+1',H.klemm(bq.x,30,L.b-30),Math.max(24,bq.y-30),'#3DDC97');
        }
        zeigeStand();
      }
    });

    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();s.hinweis('');
      const w=H.klemm(punkte,0,MAX_PUNKTE);
      s.ende(w,{titel:w>=20?'Fliegenschreck! 👑':w>=10?'Klatsch-Profi!':w>=1?'Ein paar erwischt':'Keine einzige …',
        text:fmt(w),unter:fliegen+' Fliegen'+(bienen?' · '+bienen+' Bienen (−'+bienen*BIENE_STRAFE+')':''),gut:w>0});
    }
    let uhr={stopp(){}};

    /* ---------- Zeichnen ---------- */
    function insekt(ctx,x,y,w,nun,biene,sitzt,alpha){
      ctx.save();ctx.translate(x,y);ctx.rotate(w);ctx.globalAlpha=alpha;
      const sk=biene?1.25:1;ctx.scale(sk,sk);
      /* Schatten */
      ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(4,6,rr(11),rr(6),0,0,TAU);ctx.fill();
      /* Flügel: im Flug flatternd (schnell auf/zu), sitzend angelegt */
      const flap=sitzt?0.25:0.55+0.45*Math.abs(Math.sin(nun/18));
      ctx.fillStyle=biene?'rgba(235,245,255,.6)':'rgba(200,225,255,.55)';
      for(const sg of [-1,1]){ctx.save();ctx.rotate(sg*(sitzt?2.7:1.9+0.5*flap));
        ctx.beginPath();ctx.ellipse(8,0,rr(9*flap+3),rr(4.5),0,0,TAU);ctx.fill();ctx.restore()}
      if(biene){
        const g=ctx.createLinearGradient(-10,0,10,0);g.addColorStop(0,'#FFB300');g.addColorStop(1,'#FFE066');
        ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(-1,0,rr(10),rr(7),0,0,TAU);ctx.fill();
        ctx.fillStyle='#1B1400';for(const sx of [-6,-1,4])ctx.fillRect(sx,-6.5,2.6,13);
        ctx.beginPath();ctx.moveTo(-11,-2);ctx.lineTo(-16,0);ctx.lineTo(-11,2);ctx.fill();     // Stachel
        ctx.fillStyle='#2B2100';ctx.beginPath();ctx.arc(10,0,rr(4.5),0,TAU);ctx.fill();
        ctx.strokeStyle='#2B2100';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(13,-2);ctx.lineTo(17,-6);ctx.moveTo(13,2);ctx.lineTo(17,6);ctx.stroke();
      }else{
        ctx.strokeStyle='#120E0C';ctx.lineWidth=1.4;                                         // Beinchen
        for(const lx of [-3,1,5]){ctx.beginPath();ctx.moveTo(lx,0);ctx.lineTo(lx-2,-8);ctx.moveTo(lx,0);ctx.lineTo(lx-2,8);ctx.stroke()}
        const g=ctx.createRadialGradient(-2,-2,rr(1),0,0,rr(9));g.addColorStop(0,'#4A4F5A');g.addColorStop(1,'#14161C');
        ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(-2,0,rr(8),rr(5.5),0,0,TAU);ctx.fill();
        ctx.fillStyle='#1E2026';ctx.beginPath();ctx.arc(6,0,rr(4.2),0,TAU);ctx.fill();
        ctx.fillStyle='#E0322F';ctx.beginPath();ctx.arc(7.5,-2.6,rr(2.2),0,TAU);ctx.arc(7.5,2.6,rr(2.2),0,TAU);ctx.fill();
      }
      ctx.restore();
    }
    function klatsche(ctx,x,y,u,treffer){
      /* eigene Klatsche: rundes Gitterblatt mit Stiel, ploppt auf und verblasst */
      const sk=0.7+0.5*H.ausBack(Math.min(1,u*3));
      ctx.save();ctx.translate(x,y);ctx.rotate(-0.35);ctx.scale(sk,sk);ctx.globalAlpha=1-u;
      ctx.fillStyle=treffer?'rgba(61,220,151,.55)':'rgba(255,79,160,.45)';
      H.rundRechteck(ctx,-26,-26,52,52,14);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1.5;
      for(let k=-16;k<=16;k+=8){ctx.beginPath();ctx.moveTo(k,-24);ctx.lineTo(k,24);ctx.moveTo(-24,k);ctx.lineTo(24,k);ctx.stroke()}
      ctx.strokeStyle='#fff';ctx.lineWidth=3;H.rundRechteck(ctx,-26,-26,52,52,14);ctx.stroke();
      ctx.fillStyle='#FFC53D';H.rundRechteck(ctx,-4,24,8,46,4);ctx.fill();
      ctx.restore();
    }
    s.schleife((dt,nun)=>{
      const ctx=L.ctx,W=L.b,Hh=L.h;
      ctx.clearRect(0,0,W,Hh);
      /* Tresen: Holzbretter */
      const bh=Math.max(56,Hh/9);
      for(let y=0,i=0;y<Hh;y+=bh,i++){
        const g=ctx.createLinearGradient(0,y,0,y+bh);
        g.addColorStop(0,i%2?'#8A4E26':'#94582D');g.addColorStop(1,i%2?'#77401D':'#824A24');
        ctx.fillStyle=g;ctx.fillRect(0,y,W,bh);
        ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(0,y+bh-2,W,2);
        ctx.fillStyle='rgba(255,220,170,.12)';ctx.fillRect(0,y,W,1);
      }
      ctx.strokeStyle='rgba(60,25,8,.35)';ctx.lineWidth=1.5;
      for(const m of maser){ctx.globalAlpha=m.a*8;ctx.beginPath();ctx.moveTo(m.x*W,m.y*Hh);ctx.bezierCurveTo((m.x+m.l*0.3)*W,m.y*Hh-4,(m.x+m.l*0.6)*W,m.y*Hh+4,(m.x+m.l)*W,m.y*Hh);ctx.stroke()}
      ctx.globalAlpha=1;
      /* Bierdeckel + Gläser */
      const FARBEN=['#FF4FA0','#00D6C9','#FFC53D'];
      for(const d of deckel){
        const x=d.x*W,y=d.y*Hh,r=d.r*Math.min(W,Hh)*1.6;
        ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.arc(x+3,y+4,rr(r),0,TAU);ctx.fill();
        ctx.fillStyle='#F3EAD6';ctx.beginPath();ctx.arc(x,y,rr(r),0,TAU);ctx.fill();
        ctx.strokeStyle=FARBEN[d.f];ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,rr(r-5),0,TAU);ctx.stroke();
        if(d.glas){
          ctx.fillStyle='rgba(255,210,74,.85)';ctx.beginPath();ctx.arc(x,y,rr(r*0.62),0,TAU);ctx.fill();
          ctx.fillStyle='rgba(255,250,235,.95)';ctx.beginPath();ctx.arc(x,y,rr(r*0.5),0,TAU);ctx.fill();
          ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,rr(r*0.66),0,TAU);ctx.stroke();
        }
      }
      /* Kleckse */
      for(const k of kleckse){
        const a=H.klemm(1-(nun-k.t0)/9000,0.35,1);
        ctx.save();ctx.translate(k.x,k.y);ctx.rotate(k.w);ctx.globalAlpha=a*0.85;
        ctx.fillStyle='#1A1210';ctx.beginPath();ctx.ellipse(0,0,rr(8),rr(5),0,0,TAU);ctx.fill();
        ctx.strokeStyle='#1A1210';ctx.lineWidth=1.3;
        for(let j=0;j<6;j++){const w=j*TAU/6;ctx.beginPath();ctx.moveTo(Math.cos(w)*5,Math.sin(w)*3);ctx.lineTo(Math.cos(w)*12,Math.sin(w)*9);ctx.stroke()}
        ctx.fillStyle='rgba(200,225,255,.45)';ctx.beginPath();ctx.ellipse(-9,-6,rr(6),rr(3),0.5,0,TAU);ctx.fill();
        ctx.restore();
      }
      /* Insekten */
      if(phase==='spiel'||phase==='aus'){
        const t=phase==='spiel'?spielZeit():-1;
        if(t>=0)A.insekten.forEach((ins,i)=>{
          if(weg[i])return;const q=lage(ins,t-ins.t,W,Hh);if(!q)return;
          const q2=lage(ins,Math.min(ins.dauer,t-ins.t+0.03),W,Hh)||q;
          let w=q.sitzt?ins.aus+1.3:Math.atan2(q2.y-q.y,q2.x-q.x);
          if(!isFinite(w))w=0;
          const u=(t-ins.t)/ins.dauer,alpha=Math.min(1,u*8);
          insekt(ctx,q.x,q.y,w,nun,ins.biene,q.sitzt,alpha);
        });
      }
      /* verjagte Bienen */
      for(let i=verjagt.length-1;i>=0;i--){const v=verjagt[i],u=(nun-v.t0)/600;if(u>=1){verjagt.splice(i,1);continue}
        insekt(ctx,v.x+Math.cos(v.w)*u*u*260,v.y+Math.sin(v.w)*u*u*260,v.w,nun,true,false,1-u)}
      /* Klatsche */
      for(let i=klatschen.length-1;i>=0;i--){const k=klatschen[i],u=(nun-k.t0)/260;if(u>=1){klatschen.splice(i,1);continue}klatsche(ctx,k.x,k.y,u,k.treffer)}
    });

    zeigeStand();
    s.countdown(()=>{
      phase='spiel';tStart=s.jetzt();
      uhr=s.uhr(DAUER,fertigMachen,{ticken:true});
    });
    return {stopp:s.stopp};
  },

  /* Bot: trifft Fliegen mit 30 % … 92 % (kurzlebige Fliegen etwas seltener),
     tippt aus Versehen Bienen an (schwach 35 %, stark 4 %). */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let p=0;
    for(const ins of A.insekten){
      if(ins.biene){if(r()<0.04+(1-k)*0.31)p=Math.max(0,p-BIENE_STRAFE)}
      else{const kurz=ins.dauer<1.6?(1-k)*0.15:0;if(r()<H.klemm(0.3+0.62*k-kurz,0,0.97))p++}
    }
    return H.klemm(p,0,MAX_PUNKTE);
  }
};
PCM.registrieren(DEF);
})(this);
