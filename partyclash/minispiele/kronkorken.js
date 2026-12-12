/* ==========================================================================
   PARTYCLASH · MINISPIEL „KRONKORKEN-SCHNIPPEN“ 🪙 (minispiele/kronkorken.js)
   --------------------------------------------------------------------------
   Was:       Ein Kronkorken liegt unten am Tisch. Mit einer Wischbewegung nach
              oben wird er über die Tischplatte geschnippt und soll möglichst
              nah an der hinteren Tischkante liegen bleiben – aber nicht
              herunterfallen. Die Tischlänge (120–170 cm) gilt fürs ganze
              Spiel, jeder Versuch hat eigene Zugluft (Rücken- oder Gegenwind).
              Beides kommt aus dem Seed (für alle gleich).
   Steuerung: Irgendwo auf der Fläche nach OBEN wischen. Je schneller der Wisch
              (gemessen über die letzten 0,12 s), desto weiter rutscht der
              Korken. Wischen < 30 px zählt nicht (kein Versuch verbraucht).
   Physik:    Wischtempo → „Bremsweg ohne Wind“ D (cm). Startgeschwindigkeit
              v0 = √(2·REIB·D), Bremsung a = REIB − Wind (Reibung fest, kein
              Zufall). Endposition d = v0²/(2a) – exakt, unabhängig von der
              Bildrate. Fällt herunter, wenn die Mitte über die Kante kommt.
   Wertung:   3 Versuche, je 0–100 Punkte: Abstand Mitte↔Kante ≤ 1 cm = 100,
              danach −2 Punkte pro cm (ab 51 cm = 0). Runter = 0.
              Wert = Summe (0–300) – HOCH ist besser.
   Dauer:     30 s für alle drei Versuche (Zeit um = restliche Versuche 0).
   Töne:      countdown, los, wusch (Schnippen), super/gut/tipp/schlecht (je
              nach Punkten), platsch (runtergefallen), tick (letzte 3 s), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='kronkorken';
const VERSUCHE=3;
const REIB=150;            // cm/s² – Grundbremsung der Tischplatte (fest, für alle gleich)
const LMIN=120,LMAX=170;   // Tischlänge (Startlinie → Kante) in cm
const WIND_MAX=24;         // ± cm/s² Zugluft (positiv = Rückenwind Richtung Kante)
const CM_PRO_HOEHE=60;     // 1 Feldhöhe pro Sekunde Wischtempo = 60 cm Bremsweg (ohne Wind)
const MIN_WISCH=30;        // px – kürzere Wische zählen nicht
const MAX_D=LMAX*2.2;      // Obergrenze Bremsweg, damit nichts ins Unendliche fliegt

/* Aufgabe: Tischlänge fürs Spiel, Zugluft je Versuch. Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const tisch=+(LMIN+r()*(LMAX-LMIN)).toFixed(1);
  const versuche=[];
  for(let i=0;i<VERSUCHE;i++){
    const roh=r()*2-1;                                       // −1…1
    const wind=+(Math.sign(roh)*(4+Math.abs(roh)*(WIND_MAX-4))).toFixed(1);   // nie ganz windstill
    versuche.push({wind});
  }
  return {tisch,reib:REIB,versuche};
}
/* Endposition (cm ab Startlinie) aus dem Bremsweg ohne Wind D und dem Wind. */
const endPos=(D,wind)=>D*REIB/(REIB-wind);
/* Punkte eines Versuchs aus der Endposition d bei Tischlänge L. */
function punkteAus(d,L){
  if(d>L)return 0;                              // über die Kante → runter
  const luecke=L-d;
  if(luecke<=1)return 100;
  return Math.max(0,Math.round(100-(luecke-1)*2));
}
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Punkt':' Punkte')};

const DEF={
  id:ID,name:'Kronkorken-Schnippen',emoji:'🪙',
  arten:['alle','team'],
  dauer:30,besser:'hoch',
  regel:'Schnipp den Korken nah an die Kante – nicht runter!',
  anleitung:'Wisch nach oben, dann rutscht der Kronkorken über den Tisch. Je näher er an der Kante liegen bleibt, desto mehr Punkte – fällt er runter, gibt es null. Achte auf die Zugluft! Drei Versuche.',
  schlechtester:0,
  bereich:[0,VERSUCHE*100],
  format:fmt,
  aufgabe,
  _punkteAus:punkteAus,
  _endPos:endPos,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    const deko=H.zufall(opt&&opt.seed,ID+':deko');   // nur Optik
    H.stil('pcm-stil-'+ID,`
.pcm-kronkorken{--pcm-hg:radial-gradient(80% 40% at 50% 0%,rgba(255,197,61,.28),rgba(255,197,61,0) 70%),linear-gradient(180deg,#2B1846 0%,#1A0F2C 100%)}
.kk-chips{position:absolute;top:10px;left:0;right:0;display:flex;justify-content:center;gap:8px;z-index:3;pointer-events:none}
.kk-chips span{min-width:84px;text-align:center;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.45);border:2px solid rgba(255,255,255,.14);font-size:14px;font-weight:900;font-variant-numeric:tabular-nums}
.kk-chips span.jetzt{border-color:#FFC53D;color:#FFC53D}
.kk-chips span.top{border-color:#3DDC97;color:#3DDC97}
.kk-chips span.mies{border-color:#FF6B57;color:#FF6B57}
.kk-wind{position:absolute;left:50%;bottom:calc(52px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:3;pointer-events:none;white-space:nowrap;
 padding:6px 14px;border-radius:99px;background:rgba(10,6,30,.6);border:2px solid rgba(91,192,255,.5);color:#BFE6FF;font-size:15px;font-weight:900}
.kk-wind b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:18px;color:#fff;margin:0 4px}
.kk-wind:empty{display:none}`);
    const L=s.leinwand();
    const chipsBox=H.el('div','kk-chips',s.feld);
    const chips=[];for(let i=0;i<VERSUCHE;i++)chips.push(H.el('span','',chipsBox,'🪙 '+(i+1)));
    const windEl=H.el('div','kk-wind',s.feld,'');

    let phase='start';            // start | bereit | rutscht | pause | aus
    let nr=0;                     // aktueller Versuch
    const ergebnisse=[];          // Punkte je Versuch
    const liegen=[];              // {pos, runter} – Geister der früheren Versuche
    let wisch=null;               // {pts:[{x,y,t}]} während der Finger liegt
    let v0=0,brems=0,dEnd=0,tLos=0,pos=0,dreh=0,fall=0,dreht=0;
    const schlieren=[];for(let i=0;i<16;i++)schlieren.push({x:deko(),y:deko(),l:0.04+deko()*0.08,v:0.6+deko()*0.8});
    const maserung=[];for(let i=0;i<7;i++)maserung.push({x:deko(),h:deko()});

    const summe=()=>ergebnisse.reduce((a,b)=>a+b,0);
    s.notwert=summe;
    const zeigeChips=()=>chips.forEach((c,i)=>{const e=ergebnisse[i];
      c.className=e===undefined?(i===nr&&phase!=='aus'?'jetzt':''):(e>=80?'top':e===0?'mies':'');
      c.textContent=e===undefined?'🪙 '+(i+1):(liegen[i]&&liegen[i].runter?'💥 runter':e+' P')});
    const zeigeWind=()=>{
      if(nr>=VERSUCHE||phase==='aus'){windEl.textContent='';return}
      const w=A.versuche[nr].wind,st=Math.abs(w)<10?'leicht':Math.abs(w)<18?'mittel':'stark';
      windEl.innerHTML='';
      windEl.appendChild(document.createTextNode('💨 '+(w>0?'Rückenwind':'Gegenwind')));
      H.el('b','',windEl,w>0?'↑':'↓');
      windEl.appendChild(document.createTextNode(st));
    };

    function naechsterVersuch(){
      if(phase==='aus')return;
      if(nr>=VERSUCHE){fertigMachen();return}
      phase='bereit';pos=0;fall=0;dreh=0;wisch=null;
      s.info('Versuch '+(nr+1)+'/'+VERSUCHE);s.hinweis('Nach oben wischen ↑');zeigeChips();zeigeWind();
    }
    /* Versuch auswerten (auch wenn die Zeit mitten im Rutschen abläuft). */
    function versuchFertig(){
      const runter=dEnd>A.tisch;
      const p=punkteAus(dEnd,A.tisch);
      ergebnisse[nr]=p;liegen[nr]={pos:Math.min(dEnd,A.tisch+3),runter};
      return {p,runter};
    }
    function wertung(){
      if(phase!=='rutscht')return;
      phase='pause';
      const {p,runter}=versuchFertig();
      const y=yVon(Math.min(dEnd,A.tisch));
      if(runter){s.ansage('RUNTER!',{klein:true,farbe:'#FF6B57',ms:1000});s.ton('platsch');s.vibrieren(120);s.wackeln()}
      else{
        const [t,f,n]=p>=90?['PERFEKT!','#3DDC97','super']:p>=60?['Stark!','#3DDC97','gut']:p>0?['Geht so','#FFC53D','tipp']:['Zu kurz','#FF6B57','schlecht'];
        s.ansage(t,{klein:true,farbe:f,ms:950});s.schwebe('+'+p,L.b/2+46,y,f);s.ton(n);
      }
      nr++;zeigeChips();
      s.nach(1300,naechsterVersuch);
    }
    function fertigMachen(){
      if(phase==='aus')return;
      if(phase==='rutscht')versuchFertig();         // Zeit um, Korken unterwegs: zählt trotzdem
      phase='aus';uhr.stopp();s.hinweis('');zeigeChips();zeigeWind();
      const w=summe();
      s.ende(w,{titel:w>=240?'Schnippkönig! 👑':w>=150?'Feines Händchen!':w>0?'Wackelig …':'Alles runter! 💥',text:fmt(w),unter:'3 Versuche zusammen',gut:w>0});
    }
    let uhr={stopp(){}};

    /* ---------- Wischen ---------- */
    s.zeiger(s.feld,{
      runter(p){if(phase!=='bereit')return;wisch={pts:[{x:p.x,y:p.y,t:s.jetzt()}],x0:p.x,y0:p.y,x:p.x,y:p.y}},
      bewegen(p){if(!wisch)return;const t=s.jetzt();wisch.pts.push({x:p.x,y:p.y,t});wisch.x=p.x;wisch.y=p.y;
        while(wisch.pts.length>2&&t-wisch.pts[1].t>400)wisch.pts.shift()},     // alte Punkte weg (Startpunkt steht in x0/y0)
      hoch(p){
        if(!wisch)return;const w=wisch;wisch=null;
        if(phase!=='bereit')return;
        const t=s.jetzt();w.pts.push({x:p.x,y:p.y,t});
        if(w.y0-p.y<MIN_WISCH){s.hinweis('Weiter nach oben wischen ↑');return}
        /* Tempo über die letzten 120 ms (mind. zwei Punkte) */
        let a=w.pts.length-2;while(a>0&&t-w.pts[a-1].t<=120)a--;
        const von=w.pts[a],dt=Math.max(0.016,(t-von.t)/1000);
        const tempo=Math.max(0,(von.y-p.y)/dt);                               // px/s nach oben
        const D=H.klemm(tempo/Math.max(1,L.h)*CM_PRO_HOEHE,0,MAX_D);
        if(D<3){s.hinweis('Schneller wischen ↑');return}               // Finger stand still → zählt nicht
        schnippen(D);
      }
    });
    function schnippen(D){
      const wind=A.versuche[nr].wind;
      brems=REIB-wind;v0=Math.sqrt(2*REIB*D);dEnd=endPos(D,wind);
      phase='rutscht';tLos=s.jetzt();dreht=(v0/60)*(nr%2?-1:1);
      s.hinweis('');s.ton('wusch');s.vibrieren(25);
    }

    /* ---------- Zeichnen ---------- */
    const G={};
    function geometrie(){
      G.W=L.b;G.H=L.h;
      G.yStart=G.H-Math.max(110,G.H*0.2);           // Startlinie im Daumenbereich
      G.yOben=64;                                   // höchste mögliche Kante (unter den Chips)
      G.skala=Math.max(0.5,(G.yStart-G.yOben)/LMAX);// px pro cm
      G.yKante=G.yStart-A.tisch*G.skala;
      G.x0=14;G.x1=G.W-14;G.cx=G.W/2;
      G.r=Math.max(10,Math.min(19,G.W*0.045));      // Korken-Radius in px (nur Optik)
    }
    const yVon=cm=>G.yStart-cm*G.skala;

    function kappe(ctx,x,y,r,rot,alpha){
      r=Math.max(0.1,r);
      ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(2,4,Math.max(0.1,r*1.02),Math.max(0.1,r*0.95),0,0,Math.PI*2);ctx.fill();
      ctx.rotate(rot);
      /* gezackter Rand (21 Zacken) */
      const z=21;ctx.beginPath();
      for(let i=0;i<z*2;i++){const a=i/(z*2)*Math.PI*2,rr=i%2?r*0.86:r;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}
      ctx.closePath();
      const rg=ctx.createLinearGradient(-r,-r,r,r);rg.addColorStop(0,'#FFE7A0');rg.addColorStop(0.45,'#E8B730');rg.addColorStop(1,'#8A5E00');
      ctx.fillStyle=rg;ctx.fill();
      /* Deckel innen: eigenes Motiv (roter Kreis, weißer Ring, goldener Stern) */
      ctx.fillStyle='#D92B3A';ctx.beginPath();ctx.arc(0,0,Math.max(0.1,r*0.7),0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=Math.max(1,r*0.09);ctx.beginPath();ctx.arc(0,0,Math.max(0.1,r*0.52),0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#FFC53D';ctx.beginPath();
      for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.14:r*0.34;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}
      ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(-r*0.3,-r*0.35,Math.max(0.1,r*0.28),Math.max(0.1,r*0.12),-0.6,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }

    function zeichne(dt,nun){
      const ctx=L.ctx;geometrie();
      const W=G.W,Hh=G.H;
      /* Bewegung (analytisch aus v0/brems → kein Zufall, keine Bildraten-Abhängigkeit) */
      if(phase==='rutscht'){
        const t=(nun-tLos)/1000,tStopp=v0/Math.max(1,brems);
        const tt=Math.min(t,tStopp);
        pos=v0*tt-brems*tt*tt/2;
        dreh+=dreht*dt*Math.max(0,1-tt/Math.max(0.01,tStopp));
        if(pos>A.tisch){                    // über die Kante: weiterfliegen und fallen
          fall=Math.min(1,fall+dt*2.2);
          if(fall>=1)wertung();
        }else if(t>=tStopp)wertung();
      }
      ctx.clearRect(0,0,W,Hh);

      /* Kneipenboden hinter der Tischkante */
      ctx.fillStyle='#1B1030';ctx.fillRect(0,0,W,Hh);
      ctx.fillStyle='rgba(255,255,255,.035)';
      for(let y=0;y<G.yKante;y+=28)for(let x=((y/28)%2)*28;x<W;x+=56)ctx.fillRect(x,y,28,28);

      /* Tisch */
      ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(G.x0-4,G.yKante-14,G.x1-G.x0+8,14);    // Schatten auf dem Boden
      const tg=ctx.createLinearGradient(0,G.yKante,0,Hh);tg.addColorStop(0,'#B66A34');tg.addColorStop(0.5,'#8E4A22');tg.addColorStop(1,'#5E2E14');
      ctx.fillStyle=tg;ctx.fillRect(G.x0,G.yKante,G.x1-G.x0,Hh-G.yKante);
      for(const m of maserung){const x=G.x0+m.x*(G.x1-G.x0);ctx.fillStyle='rgba(60,25,8,'+(0.18+m.h*0.15)+')';ctx.fillRect(x,G.yKante,2,Hh-G.yKante)}
      for(let i=1;i<5;i++){const x=G.x0+(G.x1-G.x0)*i/5;ctx.fillStyle='rgba(40,16,4,.35)';ctx.fillRect(x-1,G.yKante,2,Hh-G.yKante)}
      /* Zielzone an der Kante (letzte 15 cm) */
      const zh=15*G.skala,zg=ctx.createLinearGradient(0,G.yKante,0,G.yKante+zh);
      zg.addColorStop(0,'rgba(255,197,61,.55)');zg.addColorStop(1,'rgba(255,197,61,0)');
      ctx.fillStyle=zg;ctx.fillRect(G.x0,G.yKante,G.x1-G.x0,zh);
      /* Kante */
      ctx.fillStyle='#E8A36A';ctx.fillRect(G.x0,G.yKante,G.x1-G.x0,4);
      ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(G.x0,G.yKante,G.x1-G.x0,1.5);
      /* Maßband links: Abstand zur Kante */
      ctx.font='12px '+H.SCHRIFT;ctx.textAlign='left';ctx.textBaseline='middle';
      for(let cm=10;cm<=50;cm+=10){const y=G.yKante+cm*G.skala;if(y>G.yStart-10)break;
        ctx.fillStyle='rgba(255,230,190,.55)';ctx.fillRect(G.x0,y-1,cm%50?10:16,2);ctx.fillText(String(cm),G.x0+18,y)}
      /* Startlinie */
      ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;ctx.setLineDash([10,8]);
      ctx.beginPath();ctx.moveTo(G.x0+8,G.yStart+G.r+6);ctx.lineTo(G.x1-8,G.yStart+G.r+6);ctx.stroke();ctx.setLineDash([]);

      /* Zugluft-Schlieren */
      if(nr<VERSUCHE&&phase!=='aus'){
        const w=A.versuche[nr].wind,dir=w>0?-1:1,stk=Math.abs(w)/WIND_MAX;
        ctx.strokeStyle='rgba(191,230,255,'+(0.1+stk*0.18)+')';ctx.lineWidth=2;ctx.lineCap='round';
        for(const sl of schlieren){
          sl.y+=dir*sl.v*(0.15+stk*0.5)*dt;if(sl.y<0)sl.y+=1;if(sl.y>1)sl.y-=1;
          const x=G.x0+sl.x*(G.x1-G.x0),y=sl.y*Hh,l=sl.l*Hh;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-dir*l);ctx.stroke();
        }
        ctx.lineCap='butt';
      }

      /* Geister früherer Versuche */
      liegen.forEach((g,i)=>{if(!g||g.runter||(phase==='pause'&&i===nr-1))return;const y=yVon(g.pos);
        kappe(ctx,G.cx+(i-1)*G.r*2.4,y,G.r*0.8,i,0.35);
        ctx.fillStyle='rgba(255,255,255,.75)';ctx.font='13px '+H.SCHRIFT;ctx.textAlign='center';ctx.fillText(ergebnisse[i]+' P',G.cx+(i-1)*G.r*2.4,y+G.r+10)});

      /* Wischspur */
      if(wisch&&phase==='bereit'){
        ctx.strokeStyle='rgba(255,197,61,.55)';ctx.lineWidth=6;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(wisch.x0,wisch.y0);ctx.lineTo(wisch.x,wisch.y);ctx.stroke();ctx.lineCap='butt';
      }

      /* Kronkorken */
      if(phase==='start'||phase==='bereit'||phase==='rutscht'||(phase==='pause'&&fall<1)){
        const y=yVon(Math.min(pos,A.tisch+10))-fall*G.r*1.5;
        kappe(ctx,G.cx,y,G.r*(1-fall*0.75),dreh,1-fall);
      }
      /* Pfeil-Hinweis beim Warten */
      if(phase==='bereit'&&!wisch){
        const y=G.yStart-G.r-14-Math.abs(Math.sin(nun/260))*10;
        ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.moveTo(G.cx,y-14);ctx.lineTo(G.cx-11,y);ctx.lineTo(G.cx+11,y);ctx.closePath();ctx.fill();
      }
    }
    s.schleife(zeichne);
    zeigeChips();
    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,fertigMachen,{ticken:true});
      naechsterVersuch();
    });
    return {stopp:s.stopp};
  },

  /* Bot: zielt etwas vor die Kante (Sicherheitsabstand), schätzt den Wind
     nur teilweise richtig ein und trifft das Wischtempo mit Streuung.
     Stark ≈ 210 Punkte im Schnitt, schwach ≈ 100. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let summe=0;
    for(const v of A.versuche){
      const ziel=A.tisch-(4+(1-k)*18);                       // gewünschte Endposition
      const windGeschaetzt=v.wind*(0.3+0.7*k);
      const Dsoll=ziel*(REIB-windGeschaetzt)/REIB;
      const D=Math.max(0,Dsoll*(1+H.normal(r)*(0.035+(1-k)*0.2)));
      summe+=punkteAus(endPos(D,v.wind),A.tisch);
    }
    return summe;
  }
};
PCM.registrieren(DEF);
})(this);
