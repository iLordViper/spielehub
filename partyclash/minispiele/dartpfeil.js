/* ==========================================================================
   PARTYCLASH · MINISPIEL „DARTPFEIL“ 🎯 (minispiele/dartpfeil.js)
   --------------------------------------------------------------------------
   Was:       Ein Fadenkreuz wackelt über eine Dartscheibe. Im richtigen Moment
              tippen = Pfeil fliegt genau dorthin, wo das Fadenkreuz gerade
              ist. Die Wackelbahn kommt aus dem Seed (Summe aus Sinuswellen +
              feines Zittern), ist für alle gleich und startet bei jedem Pfeil
              neu. Jeder Pfeil wackelt weiter und zittriger als der vorige.
   Steuerung: Irgendwo auf die Fläche tippen = Wurf. (Laptop: Leertaste.)
              Wer 7 s lang nicht wirft, dem rutscht der Pfeil aus der Hand –
              er fliegt dann dorthin, wo das Fadenkreuz gerade ist.
   Wertung:   Punkte je nach Ring (Abstand zur Mitte, Scheibenradius = 1):
              Bull ≤ 0,07 → 50 · ≤ 0,16 → 25 · ≤ 0,32 → 15 · ≤ 0,5 → 10 ·
              ≤ 0,72 → 5 · ≤ 1 → 2 · daneben → 0.
              3 Pfeile, Wert = Summe (0–150), HOCH ist besser.
   Dauer:     30 s (3 × höchstens 7 s Zielen + Flug + Pause ≈ 26 s).
   Töne:      countdown, los, wusch (Wurf), super (Bull), gut (≥ 15),
              tipp (2–10), schlecht (daneben), tick (Pfeil rutscht gleich), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='dartpfeil';
const WUERFE=3;
const AUTO=7;                 // s – danach fliegt der Pfeil von selbst
const FLUG=220;               // ms Flugzeit (nur Optik, der Treffpunkt steht beim Tippen fest)
const TAU=Math.PI*2;
/* [Außenradius des Rings (Scheibe = 1), Punkte] von innen nach außen */
const RINGE=[[0.07,50],[0.16,25],[0.32,15],[0.5,10],[0.72,5],[1,2]];
const MAX=50*WUERFE;
const rr=x=>Math.max(0.1,x);  // Radien fürs Zeichnen nie ≤ 0 (sonst DOMException)
const rund4=x=>+x.toFixed(4);

/* Aufgabe: pro Pfeil drei Wellen (x und y getrennt) und ein schnelles
   Zittern. Amplitude wächst je Pfeil um 30 %, Tempo um 20 %, Zittern auch. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const wuerfe=[];
  for(let i=0;i<WUERFE;i++){
    const z=1+i*0.3,f=1+i*0.2,wellen=[];
    for(let j=0;j<3;j++)wellen.push({
      ax:rund4((0.15+r()*0.12)*z),wx:rund4((0.6+r()*0.9)*f*(1+j*0.7)),px:rund4(r()*TAU),
      ay:rund4((0.15+r()*0.12)*z),wy:rund4((0.6+r()*0.9)*f*(1+j*0.7)),py:rund4(r()*TAU)
    });
    wuerfe.push({wellen,zitter:{a:rund4(0.01+i*0.015),w:rund4(10+r()*5),px:rund4(r()*TAU),py:rund4(r()*TAU)}});
  }
  return {wuerfe};
}
/* Lage des Fadenkreuzes t Sekunden nach Beginn des Zielens (Scheibenradius = 1). */
function lage(w,t){
  let x=0,y=0;
  for(const q of w.wellen){x+=q.ax*Math.sin(q.wx*t+q.px);y+=q.ay*Math.sin(q.wy*t+q.py)}
  x+=w.zitter.a*Math.sin(w.zitter.w*t+w.zitter.px);
  y+=w.zitter.a*Math.sin(w.zitter.w*1.13*t+w.zitter.py);
  return {x,y};
}
function punkte(x,y){const d=Math.hypot(x,y);for(const [g,p] of RINGE)if(d<=g)return p;return 0}
const fmt=w=>Math.round(w)+' Punkte';

const DEF={
  id:ID,name:'Dartpfeil',emoji:'🎯',
  arten:['alle','duell','team'],
  dauer:30,besser:'hoch',
  regel:'Tippe, wenn das wackelnde Fadenkreuz auf der Mitte ist!',
  anleitung:'Das Fadenkreuz wackelt über die Scheibe – tipp irgendwo, dann fliegt der Pfeil genau dorthin. Bull gibt 50 Punkte, außen gibt es wenig. Drei Pfeile, jeder wackelt etwas mehr.',
  schlechtester:0,
  bereich:[0,MAX],
  format:fmt,
  aufgabe,
  _lage:lage,
  _punkte:punkte,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-dartpfeil{--pcm-hg:radial-gradient(70% 42% at 50% 38%,rgba(255,197,61,.22),rgba(255,197,61,0) 70%),radial-gradient(90% 40% at 50% 105%,rgba(255,79,160,.3),rgba(255,79,160,0) 70%),linear-gradient(180deg,#2A1B4E 0%,#1B1238 55%,#0E1A2B 100%)}
.dp-chips{position:absolute;top:10px;left:0;right:0;display:flex;justify-content:center;gap:8px;z-index:3;pointer-events:none}
.dp-chips span{min-width:76px;text-align:center;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.14);font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}
.dp-chips span.jetzt{border-color:#FFC53D;color:#FFC53D}
.dp-chips span.top{border-color:#3DDC97;color:#3DDC97}
.dp-chips span.mies{border-color:#FF6B57;color:#FF6B57}
.dp-summe{position:absolute;left:0;right:0;bottom:calc(52px + env(safe-area-inset-bottom,0px));text-align:center;z-index:3;pointer-events:none;
 font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(30px,10vw,42px);color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.45);font-variant-numeric:tabular-nums}
.dp-summe small{display:block;font-family:var(--font-body,system-ui);font-size:12px;font-weight:900;color:rgba(255,255,255,.6);letter-spacing:.08em;text-transform:uppercase}`);
    const L=s.leinwand();
    const deko=H.zufall(opt&&opt.seed,ID+':deko');   // nur Optik
    const chipsBox=H.el('div','dp-chips',s.feld);
    const chips=[];for(let i=0;i<WUERFE;i++)chips.push(H.el('span','',chipsBox,'🎯 '+(i+1)));
    const summeEl=H.el('div','dp-summe',s.feld);

    let phase='start';           // start | zielen | flug | pause | aus
    let nr=0,tStart=0,autoId=0,flug=null,letzterTick=99;
    const ergebnisse=[],treffer=[];   // treffer: {x,y} in Scheiben-Einheiten
    const FARBEN=['#FF4FA0','#00D6C9','#FFC53D'];
    const summe=()=>{let w=0;for(const e of ergebnisse)w+=e||0;return w};
    s.notwert=summe;
    const zeigeSumme=()=>{summeEl.innerHTML='<small>Punkte</small>'+summe()};
    const zeigeChips=()=>chips.forEach((c,i)=>{const e=ergebnisse[i];
      c.className=e===undefined?(i===nr&&phase!=='aus'?'jetzt':''):(e>=25?'top':e===0?'mies':'');
      c.textContent=e===undefined?'🎯 '+(i+1):(e===0?'✗ 0':String(e))});

    /* Geometrie der Scheibe (px) */
    const G={};
    function geometrie(){
      const W=L.b,Hh=L.h;
      G.R=Math.max(40,Math.min(W*0.42,Hh*0.3,190));
      G.cx=W/2;G.cy=Math.max(G.R*1.12+54,Hh*0.4);
    }

    function naechsterWurf(){
      if(phase==='aus')return;
      if(nr>=WUERFE){fertigMachen();return}
      phase='zielen';tStart=s.jetzt();letzterTick=99;
      s.info('Pfeil '+(nr+1)+'/'+WUERFE);s.hinweis('Tippen = Wurf 🎯');zeigeChips();
      autoId=s.nach(AUTO*1000,()=>{if(phase==='zielen'){s.schwebe('Ausgerutscht!',G.cx,G.cy+G.R+30,'#FF6B57');wurf()}});
    }
    function wurf(){
      if(phase!=='zielen')return;
      const t=(s.jetzt()-tStart)/1000,q=lage(A.wuerfe[nr],Math.min(AUTO,t));
      phase='flug';s.abbrechen(autoId);s.hinweis('');
      flug={x:q.x,y:q.y,t0:s.jetzt()};
      s.ton('wusch');s.vibrieren(20);
      s.nach(FLUG,()=>treffen(q));
    }
    function treffen(q){
      if(phase!=='flug')return;
      const p=punkte(q.x,q.y);
      treffer.push({x:q.x,y:q.y});ergebnisse[nr]=p;flug=null;phase='pause';
      const px=G.cx+q.x*G.R,py=G.cy+q.y*G.R;
      if(p===50){s.ton('super');s.blitz('#FFE08A');s.ansage('BULL!',{farbe:'#FFC53D',ms:1000});s.vibrieren(60)}
      else if(p>=15){s.ton('gut');s.ansage(p===25?'Fast!':'Gut!',{klein:true,farbe:'#3DDC97',ms:800})}
      else if(p>0)s.ton('tipp');
      else{s.ton('schlecht');s.wackeln();s.ansage('Daneben!',{klein:true,farbe:'#FF6B57',ms:900});s.vibrieren(120)}
      s.schwebe('+'+p,px,Math.max(20,py-24),p>=25?'#3DDC97':p>0?'#FFC53D':'#FF6B57');
      nr++;zeigeChips();zeigeSumme();
      s.nach(1300,naechsterWurf);
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();s.hinweis('');zeigeChips();zeigeSumme();
      const w=summe();
      s.ende(w,{titel:w>=100?'Dartkönig! 👑':w>=60?'Starke Würfe! 🎯':w>=25?'Ganz okay':'Lieber nicht im Pub …',
        text:fmt(w),unter:'Summe aus '+WUERFE+' Pfeilen',gut:w>0});
    }
    let uhr={stopp(){}};

    s.zeiger(s.feld,{runter(){if(phase==='zielen')wurf()}},{leertaste:true});

    /* ---------- Zeichnen ---------- */
    const staub=[];for(let i=0;i<22;i++)staub.push({x:deko(),y:deko(),r:0.6+deko()*1.6,v:0.01+deko()*0.03});
    function pfeil(ctx,x,y,farbe,sk){
      /* Spitze bei (x,y), Schaft schräg nach unten rechts */
      ctx.save();ctx.translate(x,y);ctx.scale(sk,sk);ctx.rotate(0.5);
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(3,3,rr(4),rr(2.5),0,0,TAU);ctx.fill();
      ctx.strokeStyle='#D9DEE8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,9);ctx.stroke();
      ctx.fillStyle='#3A3F52';H.rundRechteck(ctx,-3,8,6,15,3);ctx.fill();
      ctx.fillStyle='#8E97AD';ctx.fillRect(-3,12,6,2);ctx.fillRect(-3,17,6,2);
      ctx.strokeStyle='#C9CEDA';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,23);ctx.lineTo(0,36);ctx.stroke();
      ctx.fillStyle=farbe;ctx.beginPath();ctx.moveTo(0,27);ctx.lineTo(-8,38);ctx.lineTo(-1,35);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.moveTo(0,27);ctx.lineTo(8,38);ctx.lineTo(1,35);ctx.closePath();ctx.fill();
      ctx.restore();
    }
    function scheibe(ctx){
      const {cx,cy,R}=G;
      /* Schatten + Holzrand */
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.arc(cx+5,cy+9,rr(R*1.16),0,TAU);ctx.fill();
      const hg=ctx.createRadialGradient(cx,cy,rr(R*0.9),cx,cy,rr(R*1.16));hg.addColorStop(0,'#2A1A12');hg.addColorStop(1,'#5A3620');
      ctx.fillStyle=hg;ctx.beginPath();ctx.arc(cx,cy,rr(R*1.16),0,TAU);ctx.fill();
      ctx.fillStyle='#14121E';ctx.beginPath();ctx.arc(cx,cy,rr(R*1.03),0,TAU);ctx.fill();
      /* Ringe mit 20 Feldern, von außen nach innen gemalt */
      const FELD=[['#F2E6C9','#1C1A26'],['#D93A4A','#1E9A5A']];
      for(let ri=RINGE.length-1;ri>=2;ri--){
        const ra=RINGE[ri][0]*R,farben=FELD[ri%2];
        for(let k=0;k<20;k++){
          const a0=-Math.PI/2-TAU/40+k*TAU/20,a1=a0+TAU/20;
          ctx.fillStyle=farben[k%2];ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,rr(ra),a0,a1);ctx.closePath();ctx.fill();
        }
      }
      ctx.fillStyle='#1E9A5A';ctx.beginPath();ctx.arc(cx,cy,rr(RINGE[1][0]*R),0,TAU);ctx.fill();
      ctx.fillStyle='#D93A4A';ctx.beginPath();ctx.arc(cx,cy,rr(RINGE[0][0]*R),0,TAU);ctx.fill();
      /* Drähte */
      ctx.strokeStyle='rgba(220,226,238,.55)';ctx.lineWidth=1;
      for(const [g] of RINGE){ctx.beginPath();ctx.arc(cx,cy,rr(g*R),0,TAU);ctx.stroke()}
      for(let k=0;k<20;k++){const a=-Math.PI/2-TAU/40+k*TAU/20;
        ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*RINGE[1][0]*R,cy+Math.sin(a)*RINGE[1][0]*R);ctx.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);ctx.stroke()}
      /* Punktwerte der Ringe auf einem Strahl nach rechts unten */
      ctx.font=Math.round(H.klemm(R*0.085,10,15))+'px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';
      const wa=0.62;
      for(let ri=2;ri<RINGE.length;ri++){
        const m=(RINGE[ri][0]+RINGE[ri-1][0])/2*R,x=cx+Math.cos(wa)*m,y=cy+Math.sin(wa)*m,t=String(RINGE[ri][1]);
        ctx.fillStyle='rgba(10,8,24,.78)';H.rundRechteck(ctx,x-11,y-8,22,16,8);ctx.fill();
        ctx.fillStyle='#fff';ctx.fillText(t,x,y+1);
      }
      ctx.fillStyle='rgba(10,8,24,.78)';H.rundRechteck(ctx,cx-13,cy+RINGE[1][0]*R+4,26,16,8);ctx.fill();
      ctx.fillStyle='#FFC53D';ctx.fillText('50',cx,cy+RINGE[1][0]*R+13);
    }
    function fadenkreuz(ctx,x,y,nun,warnung){
      const f=warnung?'#FF6B57':'#7CFFF4',r=16+Math.sin(nun/120)*1.5;
      ctx.save();ctx.shadowColor=f;ctx.shadowBlur=10;ctx.strokeStyle=f;ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(x,y,rr(r),0,TAU);ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x-r-9,y);ctx.lineTo(x-r+5,y);ctx.moveTo(x+r-5,y);ctx.lineTo(x+r+9,y);
      ctx.moveTo(x,y-r-9);ctx.lineTo(x,y-r+5);ctx.moveTo(x,y+r-5);ctx.lineTo(x,y+r+9);ctx.stroke();
      ctx.fillStyle=f;ctx.beginPath();ctx.arc(x,y,rr(2.5),0,TAU);ctx.fill();ctx.restore();
    }
    s.schleife((dt,nun)=>{
      const ctx=L.ctx,W=L.b,Hh=L.h;
      geometrie();
      ctx.clearRect(0,0,W,Hh);
      /* schwebender Staub im Scheinwerferlicht */
      ctx.fillStyle='rgba(255,236,200,.18)';
      for(const p of staub){p.y-=p.v*dt;if(p.y<0)p.y+=1;ctx.beginPath();ctx.arc(p.x*W,p.y*Hh,rr(p.r),0,TAU);ctx.fill()}
      scheibe(ctx);
      /* steckende Pfeile */
      treffer.forEach((q,i)=>pfeil(ctx,G.cx+q.x*G.R,G.cy+q.y*G.R,FARBEN[i%3],1));
      /* fliegender Pfeil: von unten zur Trefferstelle, wird kleiner */
      if(phase==='flug'&&flug){
        const u=H.klemm((nun-flug.t0)/FLUG,0,1),e=H.glatt(u);
        const zx=G.cx+flug.x*G.R,zy=G.cy+flug.y*G.R;
        pfeil(ctx,H.lerp(W/2,zx,e),H.lerp(Hh+40,zy,e),FARBEN[nr%3],H.lerp(2.4,1,e));
      }
      /* Fadenkreuz */
      if(phase==='zielen'){
        const t=(nun-tStart)/1000,q=lage(A.wuerfe[nr],Math.min(AUTO,t));
        const rest=AUTO-t;
        if(rest<=3&&rest>0){const k=Math.ceil(rest);if(k<letzterTick){letzterTick=k;s.ton('tick')}}
        fadenkreuz(ctx,G.cx+q.x*G.R,G.cy+q.y*G.R,nun,rest<=2);
      }
    });

    zeigeChips();zeigeSumme();
    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,fertigMachen);
      naechsterWurf();
    });
    return {stopp:s.stopp};
  },

  /* Bot: beobachtet die Bahn eine Weile (stark: bis zu 5 s, schwach: ≈ 0,4 s),
     sucht den Moment, in dem das Fadenkreuz der Mitte am nächsten ist, und
     tippt dann – mit Reaktionsfehler (stark ≈ ±0,015 s, schwach ≈ ±0,27 s
     und etwas zu spät). Stark ≈ 115 Punkte, schwach ≈ 40 (blindes Tippen
     brächte im Schnitt ≈ 33). */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let sum=0;
    for(const w of A.wuerfe){
      const start=0.4+r()*1.0,span=0.4+k*4.6;
      let best=1e9,tb=start;
      for(let u=start;u<=Math.min(AUTO,start+span);u+=1/60){const q=lage(w,u),d=Math.hypot(q.x,q.y);if(d<best){best=d;tb=u}}
      const t=H.klemm(tb+(1-k)*0.12+H.normal(r)*(0.015+(1-k)*0.25),0,AUTO);
      const q=lage(w,t);sum+=punkte(q.x,q.y);
    }
    return H.klemm(sum,0,MAX);
  }
};
PCM.registrieren(DEF);
})(this);
