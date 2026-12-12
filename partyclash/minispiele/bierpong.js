/* ==========================================================================
   PARTYCLASH · MINISPIEL „BECHERWURF“ 🏓 (minispiele/bierpong.js)
   --------------------------------------------------------------------------
   Was:       Unten liegt ein Ball, hinten auf dem Tisch steht eine Pyramide
              aus 6 Bechern (3-2-1, Schrägsicht auf Canvas). Mit einem Wisch
              nach oben wird geworfen. Landet der Ball in einem Becher, ist der
              Becher weg. Alle 6 weg → neue Pyramide (etwas anders gestellt).
   Steuerung: Irgendwo nach OBEN wischen. Wischtempo (gemessen über die
              letzten 0,12 s) = Weite, Schräge des ganzen Wischs = Richtung.
              Wische < 30 px oder zu langsam zählen nicht (kein Wurf).
   Wind:      Jede Pyramide hat einen leichten Seitenwind (aus dem Seed, für
              alle gleich, oben angezeigt). Er versetzt den Ball um bis zu
              WIND_MAX cm (bei normaler Weite).
   Physik:    Kein echtes Fliegen: beim Loslassen steht der Landepunkt fest
              (wurfZiel), die Flugkurve ist nur Optik. Treffer, wenn der
              Landepunkt im Becherrand liegt (≤ BECHER_R vom Mittelpunkt),
              knapp daneben = „Rand!“ (prallt ab), sonst daneben. Nach einem
              Fehlwurf bleibt kurz ein Kreuz am Landepunkt (zum Nachjustieren).
   Wertung:   Wert = Anzahl Treffer in 30 s (0–40). HOCH ist besser.
   Dauer:     30 s. Ein Wurf dauert ≈ 1,6–2 s (Wisch + Flug + Ball zurück).
   Bot:       zielt auf den vordersten Becher, gleicht den Wind teilweise aus
              (stark: ganz) und streut in Weite/Seite (stark ≈ ±2 cm,
              schwach ≈ ±16 cm); schwache Bots werfen auch langsamer.
              Stark ≈ 11 Treffer, schwach ≈ 2.
   Töne:      countdown, los, wusch (Wurf), gut (Treffer), super (Pyramide
              abgeräumt), tipp (Rand), schlecht (daneben), tick (letzte 3 s),
              ende.

   SO ÄNDERST DU …
     … wie weit ein Wisch wirft:  TEMPO_NORMAL / ZIEL_WEITE (unten, „am echten
        Handy einstellen“). Wirft ein normaler Wisch zu kurz → TEMPO_NORMAL
        kleiner machen.
     … wie fein man dosieren kann: WEITE_EXP (kleiner = gedämpfter, leichter).
     … wie stark ein schräger Wisch lenkt: SEITE.
     … die Schwierigkeit: BECHER_R (Treffer-Radius), WIND_MAX.
     … die Zeiten: NACH_S / RUECK_S / NEU_S und flugDauer().
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='bierpong';
const DAUER=30;
const TAU=Math.PI*2;
const rr=x=>Math.max(0.1,x);     // Radien fürs Zeichnen nie ≤ 0 (sonst DOMException)

/* ---- Wurfgefühl – AM ECHTEN HANDY EINSTELLEN ----------------------------
   Tempo wird in „Feldhöhen pro Sekunde“ gemessen (unabhängig von der
   Bildschirmgröße). Weite = ZIEL_WEITE · (Tempo / TEMPO_NORMAL) ^ WEITE_EXP. */
const TEMPO_NORMAL=2.0;   // (12.12.: 2.4 → 2.0, ruhige Wische flogen zu kurz) so schnell wischt man „normal“ – damit landet der Ball mitten in der Pyramide
const ZIEL_WEITE=218;     // cm – Weite bei TEMPO_NORMAL (Mitte der Pyramide)
const WEITE_EXP=0.6;      // < 1 dämpft das Tempo (10 % schneller = 6 % weiter) → leichter zu dosieren
const SEITE=0.35;         // Lenkung: Wisch 1 px zur Seite pro 1 px nach oben → 0,35 cm pro cm Weite
const MIN_WISCH=30;       // px – kürzere Wische zählen nicht
const MIN_TEMPO=0.5;      // Feldhöhen/s – langsamer zählt nicht (Finger stand still)
const MAX_WEITE=420;      // cm – weiter fliegt nichts
const MESS_MS=120;        // ms – über diese letzte Zeitspanne wird das Tempo gemessen

/* ---- Tisch und Becher (alles in cm) ---- */
const BECHER_R=4.8;       // Becherradius oben = Treffer-Radius
const BECHER_H=12;        // Becherhöhe (Ball landet auf dieser Höhe)
const ABSTAND=9.9;        // Mittelpunktabstand der Becher
const BALL_R=2;
const RAND_R=BECHER_R+BALL_R;   // bis hierher prallt der Ball vom Rand ab
const REIHEN=3;           // 3 Reihen → 1 + 2 + 3 = 6 Becher
const WIND_MAX=5;         // cm seitliche Abdrift bei ZIEL_WEITE
const PYRAMIDEN=8;        // so viele verschiedene Aufstellungen (danach wieder von vorn)
const TISCH_B=34,TISCH_L=262;
const MAX_TREFFER=40;
/* ---- Zeiten (s) ---- */
const NACH_S=0.45;        // Ball springt nach der Landung noch kurz weiter
const RUECK_S=0.3;        // Ball erscheint wieder unten
const NEU_S=1.1;          // Pause, bis die neue Pyramide steht
const flugDauer=z=>0.45+H.klemm(z,0,MAX_WEITE)/650;
/* ---- nur Optik ---- */
const NEIGUNG=0.42;       // wie flach die Becherränder (Ellipsen) aussehen
const HOEHE_OPTIK=0.6;    // Höhen werden gestaucht gezeichnet (Schrägsicht)
const PYR_BREITE=0.56;    // Pyramide nimmt so viel der Bildschirmbreite ein

/* Aufgabe: 8 Pyramiden mit Lage (vorderster Becher) und Wind. Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const pyramiden=[];
  for(let i=0;i<PYRAMIDEN;i++){
    pyramiden.push({
      x:+((r()*2-1)*6).toFixed(1),                                   // seitlicher Versatz
      z:+(ZIEL_WEITE-ABSTAND*0.866+(r()*2-1)*6).toFixed(1),          // Abstand vorderster Becher
      wind:+((r()*2-1)*WIND_MAX*(i===0?0.6:1)).toFixed(1)            // erste Pyramide etwas ruhiger
    });
  }
  return {pyramiden};
}
/* Becher einer Pyramide: vorne 1, dann 2, dann 3 (Reihenfolge = vorn zuerst). */
function becherVon(p){
  const out=[];
  for(let j=0;j<REIHEN;j++)for(let i=0;i<=j;i++)
    out.push({x:+(p.x+(i-j/2)*ABSTAND).toFixed(2),z:+(p.z+j*ABSTAND*0.866).toFixed(2)});
  return out;
}
/* Landepunkt aus Wischtempo (Feldhöhen/s), Schräge (dx/dy) und Wind. */
function wurfZiel(tempo,schraege,wind){
  const z=H.klemm(ZIEL_WEITE*Math.pow(Math.max(0,tempo)/TEMPO_NORMAL,WEITE_EXP),0,MAX_WEITE);
  const x=z*H.klemm(schraege,-1.5,1.5)*SEITE+wind*z/ZIEL_WEITE;
  return {x,z};
}
/* Umkehrung (für Tests): welches Tempo / welche Schräge trifft (x,z)? */
function wischFuer(x,z,wind){
  return {tempo:TEMPO_NORMAL*Math.pow(z/ZIEL_WEITE,1/WEITE_EXP),schraege:(x-wind*z/ZIEL_WEITE)/(z*SEITE)};
}
/* Was passiert am Landepunkt? becher = [{x,z,da}] */
function pruefe(becher,x,z){
  let best=-1,bd=1e9;
  becher.forEach((b,i)=>{if(!b.da)return;const d=Math.hypot(x-b.x,z-b.z);if(d<bd){bd=d;best=i}});
  if(best>=0&&bd<=BECHER_R)return {art:'treffer',i:best};
  if(best>=0&&bd<=RAND_R)return {art:'rand',i:best};
  return {art:'daneben',i:-1};
}
/* Abbildung Tisch (cm) → Bildschirm. Keine echte Kamera, sondern eine
   Schrägsicht: Tiefe wirkt perspektivisch, Höhen werden gestaucht. */
function masse(b,h){
  const dNah=190,dFern=dNah+ZIEL_WEITE;
  const F=b*PYR_BREITE/((REIHEN-1)*ABSTAND+2*BECHER_R)*dFern;
  const yBall=h-Math.max(70,h*0.14),yBecher=Math.max(h*0.3,150);
  const kv=(yBall-yBecher)/(1/dNah-1/dFern);
  return {cx:b/2,F,dNah,kv,horizont:yBall-kv/dNah};
}
const fmt=w=>w===1?'1 Treffer':Math.round(w)+' Treffer';

const DEF={
  id:ID,name:'Becherwurf',emoji:'🏓',
  arten:['alle','duell','team'],
  dauer:DAUER,besser:'hoch',
  regel:'Wisch nach oben und versenk den Ball in den Bechern!',
  anleitung:'Wisch nach oben: je schneller, desto weiter fliegt der Ball, schräg wischen lenkt. Jeder Treffer räumt einen Becher ab, oben siehst du den Wind. 30 Sekunden – so viele Treffer wie möglich!',
  schlechtester:0,
  bereich:[0,MAX_TREFFER],
  format:fmt,
  aufgabe,
  _becher:becherVon,
  _wurfZiel:wurfZiel,
  _wischFuer:wischFuer,
  _pruefe:pruefe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    const deko=H.zufall(opt&&opt.seed,ID+':deko');   // nur Optik
    H.stil('pcm-stil-'+ID,`
.pcm-bierpong{--pcm-hg:radial-gradient(80% 30% at 50% 0%,rgba(0,214,201,.35),rgba(0,214,201,0) 70%),radial-gradient(70% 40% at 50% 100%,rgba(255,79,160,.32),rgba(255,79,160,0) 70%),linear-gradient(180deg,#2B1650 0%,#1A1040 55%,#0C1426 100%)}`);
    const L=s.leinwand();

    let phase='start';          // start | bereit | flug | nachher | neu | zurueck | aus
    let treffer=0,wuerfe=0,pyrNr=0,wind=0,becher=[];
    let wisch=null,flug=null,nachher=null,rueckT0=0;
    const marken=[];            // Landepunkte von Fehlwürfen {x,z,t0,farbe}
    const tropfen=[];           // Spritzer beim Treffer {x,y,vx,vy,t0}
    const funkeln=[];for(let i=0;i<18;i++)funkeln.push({x:deko(),y:deko()*0.25,p:deko()*TAU});
    s.notwert=()=>treffer;
    const zeigeStand=()=>s.info('🎯 '+treffer+' · Pyramide '+(pyrNr+1));

    let M=masse(L.b,L.h);
    /* Punkt (x, Höhe y, Tiefe z) in cm → Bildschirm {x,y,k}; k = px pro cm */
    const P=(x,y,z)=>{const D=Math.max(30,z+M.dNah),k=M.F/D;return {x:M.cx+x*k,y:M.horizont+M.kv/D-y*k*HOEHE_OPTIK,k}};

    function neuePyramide(){
      const p=A.pyramiden[pyrNr%A.pyramiden.length];
      becher=becherVon(p).map(b=>({x:b.x,z:b.z,da:true,weg:0}));
      wind=p.wind;zeigeStand();
    }
    function bereit(){
      phase='bereit';
      s.hinweis(wuerfe<2?'Nach oben wischen ↑':'');
    }

    /* ---------- Wurf ---------- */
    function werfen(tempo,schraege){
      const z=wurfZiel(tempo,schraege,wind),erg=pruefe(becher,z.x,z.z);
      wuerfe++;phase='flug';s.hinweis('');
      flug={x:z.x,z:z.z,art:erg.art,i:erg.i,t0:s.jetzt(),dauer:flugDauer(z.z)};
      s.ton('wusch');s.vibrieren(20);
      s.nach(flug.dauer*1000,landen);
    }
    function landen(){
      if(phase!=='flug')return;
      const f=flug,jetzt=s.jetzt(),q=P(f.x,BECHER_H,f.z);
      nachher={x:f.x,z:f.z,art:f.art,t0:jetzt,vx:f.x/f.dauer*0.35,vz:f.z/f.dauer*0.35};
      phase='nachher';
      if(f.art==='treffer'){
        const b=becher[f.i];b.da=false;b.weg=jetzt;treffer++;
        for(let k=0;k<10;k++){const w=-Math.PI*(0.1+0.8*k/9);tropfen.push({x:q.x,y:q.y,vx:Math.cos(w)*(60+k*7),vy:Math.sin(w)*(120+(k%3)*40),t0:jetzt})}
        s.schwebe('+1',q.x,Math.max(24,q.y-30),'#3DDC97');s.vibrieren(40);
        zeigeStand();
        if(!becher.some(x=>x.da)){
          s.ton('super');s.ansage('Abgeräumt!',{klein:true,farbe:'#FFC53D',ms:1000});s.blitz('rgba(255,197,61,.35)');
          phase='neu';
          s.nach(NEU_S*1000,()=>{if(phase!=='neu')return;pyrNr++;neuePyramide();zurueck()});
          return;
        }
        s.ton('gut');
      }else if(f.art==='rand'){
        s.ton('tipp');s.schwebe('Rand!',q.x,Math.max(24,q.y-30),'#FFC53D');
        const b=becher[f.i];const dx=f.x-b.x||0.5;nachher.vx=Math.sign(dx)*40;nachher.vz=-10;
        marken.push({x:f.x,z:f.z,t0:jetzt,farbe:'#FFC53D'});
      }else{
        s.ton('schlecht');
        marken.push({x:f.x,z:f.z,t0:jetzt,farbe:'#FF6B57'});
        s.schwebe(f.z<ZIEL_WEITE-12?'zu kurz':f.z>ZIEL_WEITE+16?'zu weit':'daneben',H.klemm(q.x,50,L.b-50),H.klemm(q.y-30,70,L.h-80),'#FF6B57');
      }
      while(marken.length>4)marken.shift();
      s.nach(NACH_S*1000,()=>{if(phase==='nachher')zurueck()});
    }
    function zurueck(){
      phase='zurueck';rueckT0=s.jetzt();flug=null;nachher=null;
      s.nach(RUECK_S*1000,()=>{if(phase==='zurueck')bereit()});
    }
    function fertigMachen(){
      if(phase==='aus')return;
      /* Ein Ball, der schon im Flug ist, zählt noch. */
      if(phase==='flug'&&flug&&flug.art==='treffer')treffer++;
      phase='aus';uhr.stopp();s.hinweis('');wisch=null;
      const w=H.klemm(treffer,0,MAX_TREFFER);
      s.ende(w,{titel:w>=10?'Becherkönig! 👑':w>=5?'Starke Würfe! 🏓':w>=1?'Immerhin!':'Kein Becher …',
        text:fmt(w),unter:wuerfe+' Würfe',gut:w>0});
    }
    let uhr={stopp(){}};

    /* ---------- Wischen ---------- */
    const kannWerfen=()=>phase==='bereit'||phase==='zurueck';
    s.zeiger(s.feld,{
      runter(p){if(!kannWerfen()||wisch)return;wisch={pts:[{x:p.x,y:p.y,t:s.jetzt()}],x0:p.x,y0:p.y,x:p.x,y:p.y}},
      bewegen(p){if(!wisch)return;const t=s.jetzt();wisch.pts.push({x:p.x,y:p.y,t});wisch.x=p.x;wisch.y=p.y;
        while(wisch.pts.length>2&&t-wisch.pts[1].t>400)wisch.pts.shift()},     // alte Punkte weg (Start steht in x0/y0)
      hoch(p){
        if(!wisch)return;const w=wisch;wisch=null;
        if(!kannWerfen())return;
        const t=s.jetzt();w.pts.push({x:p.x,y:p.y,t});
        const dy=w.y0-p.y;
        if(dy<MIN_WISCH){s.hinweis('Weiter nach oben wischen ↑');return}
        let a=w.pts.length-2;while(a>0&&t-w.pts[a-1].t<=MESS_MS)a--;
        const von=w.pts[a],dt=Math.max(0.016,(t-von.t)/1000);
        const tempo=Math.max(0,(von.y-p.y)/dt)/Math.max(1,L.h);     // Feldhöhen pro Sekunde
        if(tempo<MIN_TEMPO){s.hinweis('Schneller wischen ↑');return}
        if(phase==='zurueck')phase='bereit';
        werfen(tempo,(p.x-w.x0)/dy);
      }
    });

    /* ---------- Zeichnen ---------- */
    function ellipse(ctx,x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rr(rx),rr(ry),0,0,TAU)}
    function becherMalen(ctx,b,nun){
      let sink=0,alpha=1;
      if(!b.da){sink=H.klemm((nun-b.weg)/350,0,1);alpha=1-sink;if(alpha<=0)return}
      const top=P(b.x,BECHER_H*(1-sink*0.6),b.z),bot=P(b.x,0,b.z);
      const rx=BECHER_R*top.k*(1-sink*0.2),ry=rx*NEIGUNG,rbx=BECHER_R*0.7*bot.k,rby=rbx*NEIGUNG;
      ctx.save();ctx.globalAlpha=alpha;
      ctx.fillStyle='rgba(0,0,0,.35)';ellipse(ctx,bot.x+rbx*0.25,bot.y+2,rbx*1.35,rby*1.35);ctx.fill();
      const g=ctx.createLinearGradient(top.x-rx,0,top.x+rx,0);
      g.addColorStop(0,'#A0145A');g.addColorStop(0.35,'#FF4FA0');g.addColorStop(0.55,'#FF8CC6');g.addColorStop(1,'#8A0F4C');
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(top.x-rx,top.y);ctx.lineTo(bot.x-rbx,bot.y);
      ctx.ellipse(bot.x,bot.y,rr(rbx),rr(rby),0,Math.PI,0,true);ctx.lineTo(top.x+rx,top.y);ctx.closePath();ctx.fill();
      /* goldener Streifen */
      const sy=H.lerp(top.y,bot.y,0.3),sx=H.lerp(rx,rbx,0.3);
      ctx.strokeStyle='#FFC53D';ctx.lineWidth=Math.max(1.5,top.k*0.5);
      ctx.beginPath();ctx.ellipse(top.x,sy,rr(sx),rr(sx*NEIGUNG),0,0,Math.PI);ctx.stroke();
      /* Öffnung mit Bier */
      ctx.fillStyle='#2A0F24';ellipse(ctx,top.x,top.y,rx,ry);ctx.fill();
      ctx.fillStyle='#F0A21C';ellipse(ctx,top.x,top.y+ry*0.25,rx*0.82,ry*0.68);ctx.fill();
      ctx.fillStyle='rgba(255,247,228,.85)';ellipse(ctx,top.x-rx*0.2,top.y+ry*0.05,rx*0.35,ry*0.3);ctx.fill();
      ctx.strokeStyle='#FFE6F2';ctx.lineWidth=Math.max(2,top.k*0.45);ellipse(ctx,top.x,top.y,rx,ry);ctx.stroke();
      ctx.restore();
    }
    function ballMalen(ctx,x,y,z,alpha){
      const q=P(x,y,z),sch=P(x,0,z),r=BALL_R*q.k;
      ctx.save();ctx.globalAlpha=alpha;
      const sk=H.klemm(1-y/90,0.35,1);
      ctx.fillStyle='rgba(0,0,0,'+(0.35*sk).toFixed(3)+')';ellipse(ctx,sch.x,sch.y,r*sk,r*sk*NEIGUNG);ctx.fill();
      const g=ctx.createRadialGradient(q.x-r*0.35,q.y-r*0.4,rr(r*0.1),q.x,q.y,rr(r));
      g.addColorStop(0,'#FFFFFF');g.addColorStop(0.45,'#FFF1A8');g.addColorStop(1,'#FFB21E');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y,rr(r),0,TAU);ctx.fill();
      ctx.strokeStyle='rgba(120,60,0,.35)';ctx.lineWidth=1.5;ctx.stroke();
      ctx.restore();
    }
    function zeichne(dt,nun){
      const ctx=L.ctx,W=L.b,Hh=L.h;
      M=masse(W,Hh);
      ctx.clearRect(0,0,W,Hh);
      /* Rückwand mit Neonschild und Windanzeige */
      const kante=P(0,0,TISCH_L).y;
      ctx.fillStyle='rgba(255,255,255,.5)';
      for(const f of funkeln){ctx.globalAlpha=0.25+0.25*Math.sin(nun/400+f.p);ctx.beginPath();ctx.arc(f.x*W,f.y*Hh,1.4,0,TAU);ctx.fill()}
      ctx.globalAlpha=1;
      ctx.save();ctx.font=Math.round(H.klemm(W*0.07,20,30))+'px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.shadowColor='#00D6C9';ctx.shadowBlur=16;ctx.fillStyle='#7CFFF4';ctx.globalAlpha=0.6+0.12*Math.sin(nun/350);
      ctx.fillText('BECHERWURF',W/2,Math.max(26,Math.min(44,kante*0.3)));ctx.restore();
      /* Wind */
      {
        const y=Math.max(54,Math.min(84,kante*0.62)),stark=Math.abs(wind),pf=stark<0.5?'–':(wind>0?'→':'←').repeat(stark<2?1:stark<3.8?2:3);
        ctx.font='900 14px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';
        const t='🌬️ Wind '+pf+(stark<0.5?' still':'');
        const bw=Math.min(W-20,ctx.measureText(t).width+24||150);
        ctx.fillStyle='rgba(0,0,0,.35)';H.rundRechteck(ctx,W/2-bw/2,y-13,bw,26,13);ctx.fill();
        ctx.fillStyle=stark<0.5?'rgba(255,255,255,.75)':'#FFC53D';ctx.fillText(t,W/2,y+1);
      }
      /* Tisch */
      const a=P(-TISCH_B,0,-40),b=P(TISCH_B,0,-40),c=P(TISCH_B,0,TISCH_L),d=P(-TISCH_B,0,TISCH_L);
      const tg=ctx.createLinearGradient(0,c.y,0,Hh);tg.addColorStop(0,'#123A4A');tg.addColorStop(1,'#0A1F2E');
      ctx.fillStyle=tg;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.fill();
      ctx.save();ctx.shadowColor='#00D6C9';ctx.shadowBlur=10;ctx.strokeStyle='#3FF2E4';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(d.x,d.y);ctx.lineTo(c.x,c.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
      /* Mittellinie und Querstreifen */
      ctx.strokeStyle='rgba(124,255,244,.18)';ctx.lineWidth=2;
      {const m0=P(0,0,-40),m1=P(0,0,TISCH_L);ctx.beginPath();ctx.moveTo(m0.x,m0.y);ctx.lineTo(m1.x,m1.y);ctx.stroke()}
      for(let z=40;z<TISCH_L;z+=55){const l=P(-TISCH_B,0,z),r=P(TISCH_B,0,z);ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(r.x,r.y);ctx.stroke()}
      /* Landekreuze */
      for(let i=marken.length-1;i>=0;i--){const m=marken[i],u=(nun-m.t0)/1600;if(u>=1){marken.splice(i,1);continue}
        const q=P(m.x,0,m.z),g=7*q.k*0.5;ctx.save();ctx.globalAlpha=1-u;ctx.strokeStyle=m.farbe;ctx.lineWidth=3;
        ctx.beginPath();ctx.moveTo(q.x-g,q.y-g*NEIGUNG);ctx.lineTo(q.x+g,q.y+g*NEIGUNG);ctx.moveTo(q.x+g,q.y-g*NEIGUNG);ctx.lineTo(q.x-g,q.y+g*NEIGUNG);ctx.stroke();ctx.restore()}

      /* Ball-Lage bestimmen */
      let ball=null;
      if(phase==='flug'&&flug){
        const u=H.klemm((nun-flug.t0)/(flug.dauer*1000),0,1),gipfel=26+flug.z*0.06;
        if(!(flug.art==='treffer'&&u>0.94))ball={x:flug.x*u,z:flug.z*u,y:BALL_R+4*gipfel*u*(1-u)+(BECHER_H-BALL_R)*u,a:1};
      }else if((phase==='nachher')&&nachher&&nachher.art!=='treffer'){
        const t=(nun-nachher.t0)/1000,u=H.klemm(t/NACH_S,0,1);
        ball={x:nachher.x+nachher.vx*t,z:nachher.z+nachher.vz*t,y:BALL_R+(BECHER_H-BALL_R)*Math.abs(Math.cos(t*9))*(1-u),a:1-u*u};
      }else if(phase==='bereit'||phase==='zurueck'||phase==='start'){
        const u=phase==='zurueck'?H.klemm((nun-rueckT0)/(RUECK_S*1000),0,1):1;
        let ox=0,oz=0;
        if(wisch){ox=H.klemm((wisch.x-wisch.x0)*0.02,-2,2);oz=H.klemm((wisch.y0-wisch.y)*0.03,0,4)}
        ball={x:ox,z:oz-10*(1-u),y:BALL_R+(1-u)*12,a:u};
      }
      /* Becher und Ball nach Tiefe sortiert (hinten zuerst) */
      const liste=becher.map(b=>({z:b.z,f:()=>becherMalen(ctx,b,nun)}));
      if(ball)liste.push({z:ball.z+(phase==='flug'?-6:0),f:()=>ballMalen(ctx,ball.x,ball.y,ball.z,ball.a)});
      liste.sort((p,q)=>q.z-p.z).forEach(e=>e.f());
      /* Spritzer */
      ctx.fillStyle='#FFD24A';
      for(let i=tropfen.length-1;i>=0;i--){const p=tropfen[i],t=(nun-p.t0)/1000;if(t>0.6){tropfen.splice(i,1);continue}
        ctx.globalAlpha=1-t/0.6;ctx.beginPath();ctx.arc(p.x+p.vx*t,p.y+p.vy*t+300*t*t,3,0,TAU);ctx.fill()}
      ctx.globalAlpha=1;
      /* Zielpfeil beim Wischen (nur Richtung, keine Weite) */
      if(wisch&&kannWerfen()){
        const dy=wisch.y0-wisch.y;
        if(dy>12){const q=P(0,BALL_R,0),sch=(wisch.x-wisch.x0)/dy,len=Math.min(140,dy*0.8);
          ctx.save();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=4;ctx.setLineDash([8,8]);ctx.lineCap='round';
          ctx.beginPath();ctx.moveTo(q.x,q.y-24);ctx.lineTo(q.x+sch*len*0.6,q.y-24-len);ctx.stroke();ctx.restore()}
      }
    }
    s.schleife(zeichne);
    neuePyramide();
    s.countdown(()=>{
      uhr=s.uhr(DAUER,fertigMachen,{ticken:true});
      bereit();
    });
    return {stopp:s.stopp};
  },

  /* Bot: wirft immer auf den vordersten übrigen Becher. Gleicht den Wind zum
     Anteil staerke aus, streut in Weite (2 … 16 cm) und Seite (1,2 … 7 cm).
     Zeit pro Wurf: Wisch (stark 0,5 s, schwach 1,1 s) + Flug + Rückkehr. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let zeit=0.3+(1-k)*0.5,treffer=0,pyr=0;
    let becher=becherVon(A.pyramiden[0]).map(b=>({x:b.x,z:b.z,da:true})),wind=A.pyramiden[0].wind;
    for(let n=0;n<100;n++){
      const ziel=becher.find(b=>b.da);
      const x0=ziel.x-wind*k*(ziel.z/ZIEL_WEITE);
      const z=H.klemm(ziel.z+H.normal(r)*(2+(1-k)*14),0,MAX_WEITE);
      const x=x0+H.normal(r)*(1.2+(1-k)*6)+wind*z/ZIEL_WEITE;
      zeit+=0.5+(1-k)*0.6+r()*0.3+flugDauer(z);
      if(zeit>DAUER)break;
      const erg=pruefe(becher,x,z);
      if(erg.art==='treffer'){
        treffer++;becher[erg.i].da=false;
        if(!becher.some(b=>b.da)){pyr++;const p=A.pyramiden[pyr%A.pyramiden.length];becher=becherVon(p).map(b=>({x:b.x,z:b.z,da:true}));wind=p.wind;zeit+=NEU_S}
      }
      zeit+=NACH_S+RUECK_S;
    }
    return H.klemm(treffer,0,MAX_TREFFER);
  }
};
PCM.registrieren(DEF);
})(this);
