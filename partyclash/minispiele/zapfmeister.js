/* ==========================================================================
   PARTYCLASH · MINISPIEL „ZAPFMEISTER“ 🍺 (minispiele/zapfmeister.js)
   --------------------------------------------------------------------------
   Was:       Drei Gläser nacheinander genau bis zum Eichstrich zapfen.
   Steuerung: Irgendwo auf die Fläche drücken und HALTEN = Zapfhahn auf,
              loslassen = zu. Pro Glas nur ein Zapfvorgang. (Laptop: Leertaste.)
   Fluss:     leicht unregelmäßig (zwei Sinuswellen, Stärke/Tempo aus dem Seed),
              aber für alle gleich. Gemessen wird die OBERKANTE der Schaumkrone.
   Wertung:   Abstand zum Strich in mm (Glas = 160 mm hoch), 3 Gläser addiert,
              1 Nachkommastelle. NIEDRIG ist besser.
              Übergelaufen = 160 mm (schlechtester Glaswert). Nicht gezapft
              (Zeit um) = Abstand vom leeren Glas zum Strich.
   Dauer:     30 s für alle drei Gläser.
   Töne:      countdown, los, gluck (beim Zapfen), super/gut/tipp/schlecht
              (je nach Abstand), platsch (Überlauf), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='zapfmeister';
const GLAS_MM=160;          // so hoch ist ein Glas in „mm“ (nur für die Anzeige/Wertung)
const UEBERLAUF=GLAS_MM;    // Strafe für ein übergelaufenes Glas
const GLAESER=3;

/* Aufgabe aus dem Seed: pro Glas Strichhöhe, Grundfluss und zwei Wellen. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const glaeser=[];
  for(let i=0;i<GLAESER;i++){
    glaeser.push({
      strich:+(0.6+r()*0.24).toFixed(3),   // Eichstrich als Anteil der Glashöhe
      basis:+(0.34+r()*0.1).toFixed(3),    // Füllung pro Sekunde (Anteil) im Mittel
      a1:0.22+r()*0.16,w1:2.2+r()*2.6,p1:r()*6.2832,
      a2:0.1+r()*0.12,w2:6+r()*5,p2:r()*6.2832,
      form:i%3                              // 0 Willibecher, 1 Tulpe, 2 Krug
    });
  }
  return {glaeser};
}
/* Füllstand (0…1+) nach t Sekunden Zapfen – exakte Stammfunktion der Flussrate
   basis·(1 + a1·sin(w1·t+p1) + a2·sin(w2·t+p2)). Rate bleibt immer > 0,4·basis. */
function stand(g,t){
  if(t<=0)return 0;
  return g.basis*(t-g.a1/g.w1*(Math.cos(g.w1*t+g.p1)-Math.cos(g.p1))-g.a2/g.w2*(Math.cos(g.w2*t+g.p2)-Math.cos(g.p2)));
}
const rate=(g,t)=>g.basis*(1+g.a1*Math.sin(g.w1*t+g.p1)+g.a2*Math.sin(g.w2*t+g.p2));
/* Zeitpunkt, an dem der Strich erreicht ist (Bisektion; stand steigt monoton). */
function zeitBis(g,ziel){let a=0,b=10;for(let i=0;i<50;i++){const m=(a+b)/2;if(stand(g,m)<ziel)a=m;else b=m}return (a+b)/2}
const glasWert=(g,lvl)=>lvl>=1?UEBERLAUF:Math.abs(lvl-g.strich)*GLAS_MM;
const runde1=x=>Math.round(x*10)/10;
const fmt=w=>H.zahl(w,1)+' mm';

const DEF={
  id:ID,name:'Zapfmeister',emoji:'🍺',
  arten:['alle','team','duell'],
  dauer:30,besser:'niedrig',
  regel:'Halten bis zum Eichstrich – nicht überlaufen!',
  anleitung:'Drück und halte, dann läuft das Bier. Lass genau dann los, wenn die Schaumkrone am roten Eichstrich ist. Drei Gläser, der Abstand wird zusammengezählt.',
  schlechtester:UEBERLAUF*GLAESER,
  bereich:[0,UEBERLAUF*GLAESER],
  format:fmt,
  aufgabe,
  _stand:stand,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    const deko=H.zufall(opt&&opt.seed,ID+':deko');   // nur Optik
    H.stil('pcm-stil-'+ID,`
.pcm-zapfmeister{--pcm-hg:radial-gradient(70% 38% at 50% 0%,rgba(255,190,90,.5),rgba(255,190,90,0) 70%),radial-gradient(60% 40% at 0% 60%,rgba(255,79,160,.25),rgba(255,79,160,0) 70%),linear-gradient(180deg,#3E1F57 0%,#26133D 60%,#170B22 100%)}
.zm-chips{position:absolute;top:10px;left:0;right:0;display:flex;justify-content:center;gap:8px;z-index:3;pointer-events:none}
.zm-chips span{min-width:84px;text-align:center;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.14);font-size:14px;font-weight:900;font-variant-numeric:tabular-nums}
.zm-chips span.jetzt{border-color:#FFC53D;color:#FFC53D}
.zm-chips span.top{border-color:#3DDC97;color:#3DDC97}
.zm-chips span.mies{border-color:#FF6B57;color:#FF6B57}`);
    const L=s.leinwand();
    const chipsBox=H.el('div','zm-chips',s.feld);
    const chips=[];for(let i=0;i<GLAESER;i++)chips.push(H.el('span','',chipsBox,'🍺 '+(i+1)));

    let phase='start';          // start | bereit | zapfen | pause | aus
    let nr=0,tStart=0,lvl=0,ergebnisse=[],gluck=0,hebel=0;
    let vorgemerkt=false;       // frisch gedrückt, während das Glas noch hereinrutscht
    let rutsch=1,rutschZiel=0;  // Glas-Position: 1 = rechts draußen, 0 = Mitte, -1 = links draußen
    let ueber=0;                // Überlauf-Animation 0…1
    const blasen=[];for(let i=0;i<26;i++)blasen.push({x:deko(),y:deko(),v:.15+deko()*.35,r:1+deko()*2.2});

    s.notwert=()=>{let w=0;for(let i=0;i<GLAESER;i++)w+=ergebnisse[i]!==undefined?ergebnisse[i]:A.glaeser[i].strich*GLAS_MM;return runde1(w)};
    const zeigeChips=()=>chips.forEach((c,i)=>{const e=ergebnisse[i];
      c.className=e===undefined?(i===nr&&phase!=='aus'?'jetzt':''):(e<=5?'top':e>=40?'mies':'');
      c.textContent=e===undefined?'🍺 '+(i+1):(e>=UEBERLAUF?'💦 über':fmt(e))});

    function naechstesGlas(){
      if(phase==='aus')return;
      if(nr>=GLAESER){fertigMachen();return}
      lvl=0;ueber=0;rutsch=1;rutschZiel=0;phase='bereit';vorgemerkt=false;s.info('Glas '+(nr+1)+'/'+GLAESER);s.hinweis('Halten = zapfen 🍺');zeigeChips();
    }
    function glasFertig(wert,ueberlauf){
      ergebnisse[nr]=runde1(wert);phase='pause';s.hinweis('');if(ueberlauf){lvl=1;ueber=0.001}
      if(ueberlauf){s.ansage('ÜBER!',{klein:true,farbe:'#FF6B57',ms:1000});s.ton('platsch');s.vibrieren(120);s.wackeln()}
      else{
        const w=ergebnisse[nr];
        const [t,f,n]=w<1?['PERFEKT!','#3DDC97','super']:w<5?['Super!','#3DDC97','gut']:w<15?['Geht so','#FFC53D','tipp']:['Daneben','#FF6B57','schlecht'];
        s.ansage(t,{klein:true,farbe:f,ms:900});s.schwebe(fmt(w),L.b/2,L.h*0.42,f);s.ton(n);
      }
      nr++;zeigeChips();
      s.nach(1000,()=>{rutschZiel=-1});
      s.nach(1350,naechstesGlas);
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();s.hinweis('');zeigeChips();
      const w=s.notwert();
      s.ende(w,{titel:w<=6?'Meisterzapfer! 🏆':w<=30?'Prost! 🍻':'Hoppla …',text:fmt(w),unter:'daneben – alle 3 Gläser zusammen',gut:w<UEBERLAUF});
    }
    let uhr={stopp(){}};

    /* Zapfen beginnt erst, wenn das Glas steht. Wer schon beim Hereinrutschen
       NEU drückt, wird vorgemerkt (ein Finger, der vom Überlaufen noch liegt, nicht). */
    const losZapfen=()=>{phase='zapfen';vorgemerkt=false;tStart=s.jetzt();gluck=0;s.hinweis('');s.ton('tipp')};
    const zg=s.zeiger(s.feld,{
      runter(){if(phase!=='bereit')return;if(rutsch>0.05)vorgemerkt=true;else losZapfen()},
      hoch(p,anzahl){if(anzahl===0)vorgemerkt=false;if(anzahl>0||phase!=='zapfen')return;
        lvl=stand(A.glaeser[nr],(s.jetzt()-tStart)/1000);
        if(lvl>=1){glasFertig(UEBERLAUF,true);return}
        glasFertig(glasWert(A.glaeser[nr],lvl),false)}
    },{leertaste:true});

    /* ---------- Zeichnen ---------- */
    const G={};   // Geometrie, wird pro Frame berechnet
    const zeigNr=()=>H.klemm(phase==='pause'||phase==='aus'?nr-1:nr,0,GLAESER-1);
    function geometrie(){
      const W=L.b,Hh=L.h,g=A.glaeser[zeigNr()];
      G.tY=Hh-Math.max(64,Hh*0.13);
      G.gh=Math.min(Hh*0.5,G.tY-120,330);
      G.gw=Math.min(W*0.46,G.gh*0.64);
      G.x=W/2+rutsch*W*0.85;
      G.yb=G.tY-12;G.yt=G.tY-G.gh;
      const form=g.form;
      G.unten=form===1?0.56:form===2?0.94:0.74;   // Breite unten im Verhältnis zu oben
      G.form=form;
      G.spoutY=Math.max(58,G.yt-46);
    }
    const halbe=y=>{const f=H.klemm((G.yb-y)/(G.yb-G.yt),0,1);
      const k=G.form===1?Math.sin(f*Math.PI*0.5):f;   // Tulpe: gebogen
      return (G.gw/2)*H.lerp(G.unten,1,k)};
    const yVon=f=>G.yb-f*(G.yb-G.yt);
    function glasPfad(ctx,innen){
      const d=innen?4:0,steps=18;ctx.beginPath();
      for(let i=0;i<=steps;i++){const y=H.lerp(G.yt,G.yb+(innen?0:10),i/steps);ctx.lineTo(G.x-halbe(Math.min(y,G.yb))+d,y)}
      for(let i=steps;i>=0;i--){const y=H.lerp(G.yt,G.yb+(innen?0:10),i/steps);ctx.lineTo(G.x+halbe(Math.min(y,G.yb))-d,y)}
      ctx.closePath();
    }
    function zeichne(dt,nun){
      const ctx=L.ctx,W=L.b,Hh=L.h;
      rutsch+=(rutschZiel-rutsch)*Math.min(1,dt*9);
      if(rutschZiel<0&&rutsch<-0.95)rutsch=-1;
      if(phase==='zapfen'){
        const t=(nun-tStart)/1000;lvl=stand(A.glaeser[nr],t);
        gluck-=dt;if(gluck<=0){gluck=0.22;s.ton('gluck')}
        if(lvl>=1)glasFertig(UEBERLAUF,true);
      }
      if(ueber>0&&ueber<1)ueber=Math.min(1,ueber+dt*1.2);
      if(phase==='bereit'&&vorgemerkt&&rutsch<=0.05&&zg.anzahl()>0)losZapfen();
      hebel+=((phase==='zapfen'?1:0)-hebel)*Math.min(1,dt*14);
      geometrie();
      ctx.clearRect(0,0,W,Hh);

      /* Neon-Schild im Hintergrund */
      ctx.save();ctx.translate(W*0.2,Math.min(70,G.yt*0.55));ctx.rotate(-0.1);ctx.font='28px '+H.SCHRIFT;ctx.textAlign='center';
      ctx.shadowColor='#FF4FA0';ctx.shadowBlur=18;ctx.fillStyle='#FF8CC6';ctx.globalAlpha=0.55+0.15*Math.sin(nun/300);ctx.fillText('PROST!',0,0);ctx.restore();

      /* Theke */
      const tg=ctx.createLinearGradient(0,G.tY,0,Hh);tg.addColorStop(0,'#A0582A');tg.addColorStop(0.12,'#7A3E1C');tg.addColorStop(1,'#3E1E0D');
      ctx.fillStyle=tg;ctx.fillRect(0,G.tY,W,Hh-G.tY);
      ctx.fillStyle='rgba(255,220,170,.35)';ctx.fillRect(0,G.tY,W,3);
      ctx.fillStyle='rgba(0,0,0,.18)';for(let x=-20;x<W;x+=46)ctx.fillRect(x+((G.tY|0)%7),G.tY+14,28,2);

      /* Zapfhahn */
      const hx=W/2,sy=G.spoutY;
      ctx.fillStyle='#C9D3E0';H.rundRechteck(ctx,hx-9,0,18,sy-22,6);ctx.fill();
      const cg=ctx.createLinearGradient(hx-30,0,hx+30,0);cg.addColorStop(0,'#8E9BB0');cg.addColorStop(0.45,'#F4F7FB');cg.addColorStop(1,'#7D8AA0');
      ctx.fillStyle=cg;H.rundRechteck(ctx,hx-30,sy-40,60,26,10);ctx.fill();
      ctx.fillStyle='#AEB9C9';H.rundRechteck(ctx,hx-7,sy-18,14,18,4);ctx.fill();
      ctx.save();ctx.translate(hx,sy-40);ctx.rotate(-0.6*hebel);
      ctx.fillStyle='#FF4FA0';H.rundRechteck(ctx,-7,-46,14,46,7);ctx.fill();
      ctx.fillStyle='#FFC53D';ctx.beginPath();ctx.arc(0,-48,10,0,Math.PI*2);ctx.fill();ctx.restore();

      /* Strahl */
      if(phase==='zapfen'){
        const g=A.glaeser[nr],t=(nun-tStart)/1000,st=rate(g,t)/g.basis;
        const ziel=yVon(Math.min(lvl,1)),bw=2+st*4;
        const sg=ctx.createLinearGradient(hx-bw,0,hx+bw,0);sg.addColorStop(0,'#E89A10');sg.addColorStop(0.5,'#FFE08A');sg.addColorStop(1,'#E89A10');
        ctx.fillStyle=sg;ctx.beginPath();
        for(let y=sy;y<=ziel;y+=6){const w=bw+Math.sin(y*0.15+nun/40)*0.8;ctx.lineTo(hx+w,y)}
        for(let y=ziel;y>=sy;y-=6){const w=bw+Math.sin(y*0.15+nun/40)*0.8;ctx.lineTo(hx-w,y)}
        ctx.closePath();ctx.fill();
      }

      {
        const g=A.glaeser[zeigNr()];
        /* Schatten */
        ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(G.x,G.tY+3,G.gw*0.48,7,0,0,Math.PI*2);ctx.fill();
        /* Henkel (Krug) */
        if(G.form===2){ctx.strokeStyle='rgba(220,235,255,.55)';ctx.lineWidth=11;ctx.beginPath();
          ctx.moveTo(G.x+G.gw/2-2,G.yt+G.gh*0.22);ctx.bezierCurveTo(G.x+G.gw/2+46,G.yt+G.gh*0.2,G.x+G.gw/2+46,G.yb-G.gh*0.2,G.x+G.gw/2-2,G.yb-G.gh*0.22);ctx.stroke()}
        /* Glas-Inhalt */
        ctx.save();glasPfad(ctx,true);ctx.clip();
        ctx.fillStyle='rgba(255,255,255,.06)';ctx.fillRect(G.x-G.gw,G.yt,G.gw*2,G.gh);
        if(lvl>0){
          const top=yVon(lvl),schaum=Math.min(0.11,lvl*0.17)*(G.yb-G.yt),fl=top+schaum;
          const bg=ctx.createLinearGradient(0,fl,0,G.yb);bg.addColorStop(0,'#FFD24A');bg.addColorStop(1,'#E07F00');
          ctx.fillStyle=bg;ctx.fillRect(G.x-G.gw,fl,G.gw*2,G.yb-fl+2);
          ctx.fillStyle='rgba(255,255,255,.55)';
          for(const b of blasen){b.y-=b.v*dt;if(b.y<0)b.y+=1;const y=H.lerp(G.yb,fl,1-b.y);if(y>fl+4){ctx.beginPath();ctx.arc(G.x+(b.x-0.5)*G.gw*0.7,y,b.r,0,Math.PI*2);ctx.fill()}}
          ctx.fillStyle='#FFF7E4';ctx.fillRect(G.x-G.gw,top,G.gw*2,schaum+1);
          ctx.fillStyle='rgba(230,214,180,.6)';ctx.fillRect(G.x-G.gw,fl-3,G.gw*2,3);
        }
        ctx.restore();
        if(lvl>0){   // Schaumkrone (Bläschen-Kante)
          const top=yVon(lvl),hw=halbe(top)-4;ctx.fillStyle='#FFFBF0';
          for(let x=-hw;x<=hw;x+=9){ctx.beginPath();ctx.arc(G.x+x,top+2+Math.sin(x*0.7+nun/160)*1.2,5,Math.PI,0);ctx.fill()}
        }
        /* Überlauf: Schaum quillt über den Rand */
        if(ueber>0){
          ctx.fillStyle='#FFF7E4';const hw=G.gw/2;
          ctx.beginPath();ctx.ellipse(G.x,G.yt,hw+6,10+ueber*8,0,Math.PI,0);ctx.fill();
          for(const sx of [-1,1])for(let k=0;k<3;k++){const xx=G.x+sx*(hw+2-k*6),len=ueber*(G.gh*0.35+k*22);
            ctx.beginPath();ctx.moveTo(xx-5,G.yt);ctx.lineTo(xx-4,G.yt+len);ctx.arc(xx,G.yt+len,4.5,Math.PI,0,true);ctx.lineTo(xx+5,G.yt);ctx.fill()}
        }
        /* Glas-Umriss und Glanz */
        glasPfad(ctx,false);ctx.strokeStyle='rgba(230,240,255,.85)';ctx.lineWidth=3;ctx.stroke();
        ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(G.x-halbe(G.yb)+2,G.yb,halbe(G.yb)*2-4,10);
        ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=5;ctx.beginPath();
        ctx.moveTo(G.x-halbe(G.yt+20)+12,G.yt+20);ctx.lineTo(G.x-halbe(G.yb-20)+12,G.yb-20);ctx.stroke();
        /* Eichstrich */
        const ys=yVon(g.strich),hs=halbe(ys);
        ctx.strokeStyle='#FF2E4D';ctx.lineWidth=3;ctx.setLineDash([]);
        ctx.beginPath();ctx.moveTo(G.x-hs-8,ys);ctx.lineTo(G.x+hs+8,ys);ctx.stroke();
        ctx.fillStyle='#FF2E4D';ctx.beginPath();ctx.moveTo(G.x+hs+8,ys);ctx.lineTo(G.x+hs+20,ys-7);ctx.lineTo(G.x+hs+20,ys+7);ctx.fill();
        ctx.font='15px '+H.SCHRIFT;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText('0,5 l',G.x+hs+24,ys+1);
      }
    }
    s.schleife(zeichne);
    zeigeChips();
    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,()=>{
        if(phase==='aus')return;
        if(phase==='zapfen'){lvl=stand(A.glaeser[nr],(s.jetzt()-tStart)/1000);ergebnisse[nr]=runde1(glasWert(A.glaeser[nr],lvl))}
        fertigMachen();
      });
      naechstesGlas();
    });
    return {stopp:s.stopp};
  },

  /* Bot: lässt beim Strich los – mit Reaktionsfehler (schwach = bis ±0,2 s). */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let summe=0;
    for(const g of A.glaeser){
      const t=zeitBis(g,g.strich)+H.normal(r)*(0.025+(1-k)*0.17)+(1-k)*0.04;
      summe+=glasWert(g,stand(g,Math.max(0,t)));
    }
    return runde1(summe);
  }
};
PCM.registrieren(DEF);
})(this);
