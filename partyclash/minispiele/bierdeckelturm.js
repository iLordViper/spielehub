/* ==========================================================================
   PARTYCLASH · MINISPIEL „BIERDECKELTURM“ 🟫 (minispiele/bierdeckelturm.js)
   --------------------------------------------------------------------------
   Was:       Stapelspiel. Ein Bierdeckel schwingt über dem Turm hin und her,
              Tippen lässt ihn fallen. Was über den Deckel darunter hinausragt,
              wird abgeschnitten und fällt herunter – der Turm wird schmaler.
              Ganz daneben = Turm fertig. Genau getroffen („Perfekt!“) = keine
              Kante; 3× Perfekt hintereinander macht den Deckel wieder breiter.
              Tempo und Startseite jedes Deckels kommen aus dem Seed.
   Steuerung: Irgendwo tippen. (Laptop: Leertaste.)
   Wertung:   Anzahl gestapelter Deckel – HOCH ist besser.
   Dauer:     30 s Zeitlimit (oder bis ein Deckel ganz daneben fällt).
   Töne:      countdown, los, tipp (Deckel liegt), super (perfekt), platsch
              (daneben), wusch (Kante fällt ab), tick (letzte 3 s), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='bierdeckelturm';
const BREITE=56;        // Startbreite eines Deckels (Welt: Bildschirmbreite = 100)
const DICKE=4.6;        // Deckeldicke in Welt-Einheiten
const PERFEKT=1.3;      // so nah = perfekt
const LAGEN=80;
const FARBEN=['#FF4D6D','#FFC53D','#3DDC97','#5BC0FF','#B57BFF','#FF8A3D','#FF4FA0','#00D6C9'];

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const lagen=[];
  for(let i=0;i<LAGEN;i++){
    const v=+(Math.min(100,34+i*2.4)*(0.88+r()*0.24)).toFixed(2);   // Einheiten pro Sekunde
    const von=r()<0.5?-1:1;
    const farbe=Math.floor(r()*FARBEN.length);
    lagen.push({v,von,farbe});
  }
  return {lagen};
}
const fmt=w=>w===1?'1 Deckel':Math.round(w)+' Deckel';

const DEF={
  id:ID,name:'Bierdeckelturm',emoji:'🟫',
  arten:['alle','team','duell'],
  dauer:30,besser:'hoch',
  regel:'Tippen, wenn der Deckel genau über dem Turm ist!',
  anleitung:'Ein Bierdeckel schwingt hin und her – tipp, um ihn fallen zu lassen. Was übersteht, wird abgeschnitten, der Turm wird schmaler. Wer am höchsten stapelt, gewinnt.',
  schlechtester:0,
  bereich:[0,LAGEN],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    const deko=H.zufall(opt&&opt.seed,ID+':deko');
    H.stil('pcm-stil-'+ID,`.pcm-bierdeckelturm{--pcm-hg:radial-gradient(90% 50% at 50% 0%,rgba(91,192,255,.35),rgba(91,192,255,0) 70%),radial-gradient(70% 40% at 0% 100%,rgba(255,79,160,.3),rgba(255,79,160,0) 70%),linear-gradient(180deg,#2A1B6B 0%,#1A1146 60%,#120C2E 100%)}`);
    const L=s.leinwand();
    const lichter=[];for(let i=0;i<22;i++)lichter.push({x:deko(),y:deko()*3,r:6+deko()*22,f:FARBEN[Math.floor(deko()*FARBEN.length)]});

    let phase='start';
    const turm=[{x:50,w:BREITE,farbe:0,land:1}];
    let b=null;               // bewegter Deckel {x,w,dir,v,farbe}
    const fallend=[];         // abgeschnittene/danebengefallene Stücke
    let serie=0,cam=0,wackel=0;
    const anzahl=()=>turm.length-1;
    s.notwert=anzahl;

    function neuerDeckel(){
      if(phase==='aus')return;
      const i=anzahl();
      if(i>=LAGEN){fertigMachen('Ganz oben!');return}
      const l=A.lagen[i],oben=turm[turm.length-1];
      b={x:50+l.von*40,w:oben.w,dir:-l.von,v:l.v,farbe:l.farbe};
      phase='schwingen';
      if(i===0)s.hinweis('Tippen = Deckel fallen lassen 👆');
    }
    function fallenLassen(){
      if(phase!=='schwingen'||!b)return;
      s.hinweis('');
      const oben=turm[turm.length-1];
      let dx=b.x-oben.x;
      const perfekt=Math.abs(dx)<=PERFEKT;
      if(perfekt){b.x=oben.x;dx=0}
      const li=Math.max(b.x-b.w/2,oben.x-oben.w/2),re=Math.min(b.x+b.w/2,oben.x+oben.w/2),w=re-li;
      const yHover=(turm.length)*DICKE+DICKE*1.3;
      if(w<=0.6){
        fallend.push({x:b.x,w:b.w,y:yHover,vy:0,rot:0,vr:(dx>0?1:-1)*2.5,farbe:b.farbe});
        b=null;phase='pause';serie=0;
        s.ton('platsch');s.vibrieren(150);s.ansage('Daneben!',{klein:true,farbe:'#FF6B57',ms:900});wackel=1;
        s.nach(900,()=>fertigMachen('Turm fertig!'));
        return;
      }
      let nw=w,nx=(li+re)/2;
      if(perfekt){
        serie++;
        if(serie>=3&&nw<BREITE){nw=Math.min(BREITE,nw+3);s.schwebe('Breiter!',L.b/2,L.h*0.3,'#3DDC97')}
        s.ton('super');s.vibrieren(25);s.ansage(serie>1?'PERFEKT ×'+serie:'PERFEKT!',{klein:true,farbe:'#3DDC97',ms:650});
      }else{
        serie=0;
        const cw=b.w-w,cx=dx>0?re+cw/2:li-cw/2;
        fallend.push({x:cx,w:cw,y:yHover,vy:0,rot:0,vr:(dx>0?1:-1)*(1.5+cw*0.05),farbe:b.farbe});
        s.ton('tipp');s.nach(120,()=>s.ton('wusch'));
      }
      turm.push({x:nx,w:nw,farbe:b.farbe,land:0});
      b=null;phase='pause';
      s.info(fmt(anzahl()));
      s.nach(140,neuerDeckel);
    }
    function fertigMachen(titel){
      if(phase==='aus')return;phase='aus';b=null;uhr.stopp();
      const w=anzahl();
      s.ende(w,{titel:titel||'Zeit um!',text:fmt(w),unter:w>=20?'Was für ein Turm! 🏆':w>=10?'Stabil gestapelt':'Da geht noch was',gut:w>0});
    }
    let uhr={stopp(){}};
    s.zeiger(s.feld,{runter(){fallenLassen()}},{leertaste:true});

    /* ---------- Zeichnen ---------- */
    function deckel(ctx,u,X,Y,w,farbe,alpha){
      const bw=w*u,dh=DICKE*u;
      ctx.globalAlpha=alpha==null?1:alpha;
      ctx.fillStyle='rgba(0,0,0,.25)';H.rundRechteck(ctx,X-bw/2,Y+dh*0.25,bw,dh*0.8,4);ctx.fill();
      ctx.fillStyle=FARBEN[farbe];H.rundRechteck(ctx,X-bw/2,Y,bw,dh*0.82,4);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.45)';ctx.fillRect(X-bw/2+3,Y+1.5,Math.max(0,bw-6),2.5);
      ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(X-bw/2+2,Y+dh*0.38,Math.max(0,bw-4),1.5);
      ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(X-bw/2+2,Y+dh*0.62,Math.max(0,bw-4),2);
      ctx.globalAlpha=1;
    }
    s.schleife((dt,nun)=>{
      const ctx=L.ctx,W=L.b,Hh=L.h,u=W/100,boden=Hh-56;
      if(b&&phase==='schwingen'){
        b.x+=b.dir*b.v*dt;
        if(b.x>88){b.x=88;b.dir=-1}else if(b.x<12){b.x=12;b.dir=1}
      }
      for(const t of turm)if(t.land<1)t.land=Math.min(1,t.land+dt*10);
      for(const f of fallend){f.vy-=220*dt;f.y+=f.vy*dt;f.rot+=f.vr*dt}
      while(fallend.length&&fallend[0].y<cam-60)fallend.shift();
      const ziel=Math.max(0,(turm.length+2)*DICKE-(Hh*0.5)/u);
      cam+=(ziel-cam)*Math.min(1,dt*5);
      wackel=Math.max(0,wackel-dt*2);
      const sy=yw=>boden-(yw-cam)*u;     // Welt-y → Bildschirm-y
      const sx=xw=>W/2+(xw-50)*u+Math.sin(nun/40)*wackel*6;

      ctx.clearRect(0,0,W,Hh);
      /* Lichterkette / Bokeh (Parallaxe) */
      for(const l of lichter){const y=(l.y*Hh+cam*u*0.25)%(Hh*3)-Hh*0.2;if(y<-40||y>Hh+40)continue;
        ctx.globalAlpha=0.16;ctx.fillStyle=l.f;ctx.beginPath();ctx.arc(l.x*W,y,l.r,0,Math.PI*2);ctx.fill()}
      ctx.globalAlpha=1;
      /* Theke */
      const ty=sy(0);
      if(ty<Hh){const tg=ctx.createLinearGradient(0,ty,0,ty+80);tg.addColorStop(0,'#B4652E');tg.addColorStop(1,'#5A2C12');ctx.fillStyle=tg;ctx.fillRect(0,ty,W,Hh-ty+2);
        ctx.fillStyle='rgba(255,220,170,.4)';ctx.fillRect(0,ty,W,3)}
      /* Höhenmarken */
      ctx.font='14px '+H.SCHRIFT;ctx.textAlign='left';ctx.textBaseline='middle';
      for(let k=5;k<=LAGEN;k+=5){const y=sy((k+1)*DICKE);if(y<-10||y>Hh)continue;
        ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(14,y,22,2);ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillText(String(k),40,y+1)}
      /* Turm */
      for(let k=0;k<turm.length;k++){const t=turm[k];const yw=k*DICKE+(1-H.glatt(t.land))*DICKE*1.3;const Y=sy(yw+DICKE);if(Y>Hh+20)continue;if(Y<-30)break;deckel(ctx,u,sx(t.x),Y,t.w,t.farbe)}
      /* Schwingender Deckel + Schatten-Kante */
      if(b){const yw=turm.length*DICKE+DICKE*1.3;deckel(ctx,u,sx(b.x),sy(yw+DICKE),b.w,b.farbe)}
      /* Fallende Stücke */
      for(const f of fallend){ctx.save();const X=sx(f.x),Y=sy(f.y+DICKE);ctx.translate(X,Y+DICKE*u/2);ctx.rotate(f.rot);deckel(ctx,u,0,-DICKE*u/2,f.w,f.farbe,0.9);ctx.restore()}
    });

    s.info(fmt(0));
    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,()=>fertigMachen('Zeit um!'),{ticken:true});
      neuerDeckel();
    });
    return {stopp:s.stopp};
  },

  /* Bot: Fehler beim Timing (schwach = größer), wird mit dem Tempo schwerer. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100)),A=aufgabe(seed);
    let w=BREITE,n=0,t=0,serie=0;
    while(n<LAGEN){
      t+=0.75+(1-k)*0.9+r()*0.3;
      if(t>DEF.dauer)break;
      const sd=(0.7+(1-k)*5.5)*(1+A.lagen[n].v/100);
      const dx=Math.abs(H.normal(r)*sd);
      if(dx<=PERFEKT){serie++;if(serie>=3)w=Math.min(BREITE,w+3)}
      else{serie=0;w-=dx}
      if(w<=0.6)break;
      n++;
    }
    return n;
  }
};
PCM.registrieren(DEF);
})(this);
