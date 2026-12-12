/* ==========================================================================
   PARTYCLASH · MINISPIEL „PERFEKTER KREIS“ ⭕ (minispiele/kreis.js)
   --------------------------------------------------------------------------
   Was:       Mit dem Finger in EINEM Zug einen Kreis um einen vorgegebenen
              Mittelpunkt malen. Mittelpunkt und Mindestgröße (gestrichelter
              Ring) kommen pro Versuch aus dem Seed und sind für alle gleich.
   Steuerung: Finger irgendwo aufsetzen, einmal rundherum um den Punkt ziehen,
              loslassen = fertig. Ein kurzes Antippen (Strich < 30 px) zählt
              nicht als Versuch. Nur ein Finger zählt (der erste).
   Wertung:   Rundheit in Prozent (siehe messen()):
                · Abweichung vom mittleren Radius um DEN VORGEGEBENEN Punkt
                  (Streuung relativ zum Radius, × 2,2 abgezogen) – ein schief
                  sitzender Kreis ist also auch „unrund“,
                · Lücke: fehlender Winkel bis zur vollen Runde (× 1,5),
                · zu klein (mittlerer Radius unter der Mindestgröße) kostet
                  1,6 × den fehlenden Anteil.
              Gewertet wird nur die erste volle Umdrehung (Weiterkritzeln
              bringt nichts). 2 Versuche, der BESSERE zählt.
              Wert = Prozent × 10 als ganze Zahl (874 = „87,4 %“), HOCH besser.
   Dauer:     25 s für beide Versuche.
   Töne:      countdown, los, tipp (Finger aufgesetzt), super/gut/tipp/
              schlecht (je nach Prozent), tick (letzte Sekunden), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='kreis';
const VERSUCHE=2;
const TAU=Math.PI*2;
const MIN_STRICH=30;          // px – kürzere Striche gelten als versehentliches Tippen
const rr=x=>Math.max(0.1,x);  // Radien fürs Zeichnen nie ≤ 0 (sonst DOMException)

/* Aufgabe: pro Versuch Mittelpunkt (Anteil von Breite/Höhe der Spielfläche)
   und Mindestradius (Anteil von min(Breite, 0,75·Höhe)). Mittelpunkt liegt
   bewusst in der unteren Hälfte – Daumenbereich. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const versuche=[];
  for(let i=0;i<VERSUCHE;i++)versuche.push({
    mx:+(0.42+r()*0.16).toFixed(3),
    my:+(0.5+r()*0.1).toFixed(3),
    minR:+(0.2+r()*0.07).toFixed(3)
  });
  return {versuche};
}

/* Misst einen Strich. punkte = [[x,y],…] in px, (mx,my) = Mittelpunkt in px,
   minR = Mindestradius in px. Gibt {pct (0…100, 1 Nachkommastelle), rq
   (mittlerer Radius), rms (Streuung relativ), abdeckung (0…1), zuKlein}.
   Gewichtet wird jeder Punkt mit dem Winkel, den er überstreicht – langsames
   Malen (viele Punkte) zählt also nicht mehr als schnelles. */
function messen(punkte,mx,my,minR){
  const leer={pct:0,rq:0,rms:1,abdeckung:0,zuKlein:false};
  if(!punkte||punkte.length<6)return leer;
  let vor=Math.atan2(punkte[0][1]-my,punkte[0][0]-mx),summe=0,sw=0,swr=0;
  const rs=[],ws=[];
  for(let i=1;i<punkte.length;i++){
    const dx=punkte[i][0]-mx,dy=punkte[i][1]-my,a=Math.atan2(dy,dx);
    let d=a-vor;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;vor=a;
    summe+=d;
    const w=Math.abs(d),r=Math.hypot(dx,dy);
    rs.push(r);ws.push(w);sw+=w;swr+=w*r;
    if(Math.abs(summe)>=TAU)break;               // nur die erste volle Runde
  }
  if(sw<1e-6)return leer;
  const rq=swr/sw;
  let v=0;for(let i=0;i<rs.length;i++)v+=ws[i]*(rs[i]-rq)*(rs[i]-rq);
  const rms=Math.sqrt(v/sw)/Math.max(1,rq);
  const abdeckung=Math.min(1,Math.abs(summe)/TAU);
  const zuKlein=rq<minR;
  const groesse=zuKlein?H.klemm(1-1.6*(minR-rq)/minR,0,1):1;
  const pct=100*H.klemm(1-2.2*rms,0,1)*H.klemm(1-1.5*(1-abdeckung),0,1)*groesse;
  return {pct:Math.round(pct*10)/10,rq,rms,abdeckung,zuKlein};
}
const fmt=w=>H.zahl(w/10,1)+' %';

const DEF={
  id:ID,name:'Perfekter Kreis',emoji:'⭕',
  arten:['alle','duell'],
  dauer:25,besser:'hoch',
  regel:'Male in einem Zug einen Kreis um den Punkt – so rund wie möglich!',
  anleitung:'Setz den Finger auf und zieh einmal rundherum um den Punkt, dann loslassen. Zu klein, eckig oder nicht geschlossen kostet Prozente. Zwei Versuche, der bessere zählt.',
  schlechtester:0,
  bereich:[0,1000],
  format:fmt,
  aufgabe,
  _messen:messen,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-kreis{--pcm-hg:radial-gradient(70% 45% at 50% 58%,rgba(0,214,201,.22),rgba(0,214,201,0) 70%),radial-gradient(90% 40% at 50% -5%,rgba(255,79,160,.35),rgba(255,79,160,0) 70%),linear-gradient(180deg,#24204A 0%,#171433 60%,#0E1A2B 100%)}
.kr-chips{position:absolute;top:10px;left:0;right:0;display:flex;justify-content:center;gap:8px;z-index:3;pointer-events:none}
.kr-chips span{min-width:96px;text-align:center;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.14);font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}
.kr-chips span.jetzt{border-color:#FFC53D;color:#FFC53D}
.kr-chips span.top{border-color:#3DDC97;color:#3DDC97}
.kr-chips span.mies{border-color:#FF6B57;color:#FF6B57}`);
    const L=s.leinwand();
    const chipsBox=H.el('div','kr-chips',s.feld);
    const chips=[];for(let i=0;i<VERSUCHE;i++)chips.push(H.el('span','',chipsBox,'⭕ Versuch '+(i+1)));

    let phase='start';            // start | bereit | malen | pause | aus
    let nr=0,zid=null,punkte=[],ergebnisse=[],auswertung=null,gedreht=0,vorWinkel=0,laenge=0,tAus=0;
    const bestes=()=>{let b=0;for(const e of ergebnisse)if(e>b)b=e;return Math.round(b*10)};
    s.notwert=bestes;
    const zeigeChips=()=>chips.forEach((c,i)=>{const e=ergebnisse[i];
      c.className=e===undefined?(i===nr&&phase!=='aus'?'jetzt':''):(e>=90?'top':e<60?'mies':'');
      c.textContent=e===undefined?'⭕ Versuch '+(i+1):H.zahl(e,1)+' %'});

    /* Geometrie des gerade gezeigten Versuchs in px */
    const zeigNr=()=>H.klemm(phase==='pause'||phase==='aus'?nr-1:nr,0,VERSUCHE-1);
    const geo=()=>{const v=A.versuche[zeigNr()],W=L.b,Hh=L.h,basis=Math.min(W,Hh*0.75);
      return {mx:v.mx*W,my:v.my*Hh,minR:v.minR*basis}};

    function naechster(){
      if(phase==='aus')return;
      if(nr>=VERSUCHE){fertigMachen();return}
      phase='bereit';punkte=[];auswertung=null;zid=null;gedreht=0;laenge=0;
      s.info('Versuch '+(nr+1)+'/'+VERSUCHE);s.hinweis('Einmal rundherum um den Punkt ☝️');zeigeChips();
    }
    function auswerten(){
      zid=null;
      if(laenge<MIN_STRICH||punkte.length<6){      // nur getippt → Versuch zählt nicht
        phase='bereit';punkte=[];gedreht=0;laenge=0;s.hinweis('Nicht tippen – Kreis malen! ⭕');return;
      }
      const g=geo();const m=messen(punkte,g.mx,g.my,g.minR);
      auswertung=m;ergebnisse[nr]=m.pct;phase='pause';tAus=s.jetzt();s.hinweis('');
      const p=m.pct;
      const [t,f,n]=p>=95?['WOW!','#3DDC97','super']:p>=88?['Super rund!','#3DDC97','super']:p>=75?['Gut!','#3DDC97','gut']:p>=50?['Geht so','#FFC53D','tipp']:['Eher ein Ei','#FF6B57','schlecht'];
      s.ansage(H.zahl(p,1)+' %',{klein:true,farbe:f,ms:1500});s.ton(n);
      const grund=m.abdeckung<0.35?'Nicht um den Punkt!':m.zuKlein?'Zu klein!':m.abdeckung<0.9?'Nicht ganz rum!':t;
      s.schwebe(grund,g.mx,Math.max(70,g.my-Math.max(g.minR,m.rq)-34),f);
      if(p<50)s.vibrieren(80);
      nr++;zeigeChips();
      s.nach(nr>=VERSUCHE?1700:2000,naechster);
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();s.hinweis('');zeigeChips();
      const w=bestes();
      s.ende(w,{titel:w>=950?'Zirkel-Meister! 📐':w>=850?'Schön rund! ⭕':w>=650?'Nicht schlecht!':'Eher eine Kartoffel 🥔',
        text:fmt(w),unter:'bester von '+VERSUCHE+' Versuchen',gut:w>0});
    }
    let uhr={stopp(){}};

    /* Finger: nur der erste Finger malt. Keine Leertaste (Malen braucht Zeiger). */
    const pid=e=>e&&e.pointerId!==undefined?e.pointerId:null;
    s.zeiger(s.feld,{
      runter(p,n,e){
        const id=pid(e);
        if(phase!=='bereit'||zid!==null||id===null)return;
        zid=id;phase='malen';punkte=[[p.x,p.y]];laenge=0;gedreht=0;s.hinweis('');s.ton('tipp');
        const g=geo();vorWinkel=Math.atan2(p.y-g.my,p.x-g.mx);
      },
      bewegen(p,e){
        if(phase!=='malen'||pid(e)!==zid)return;
        const l=punkte[punkte.length-1],d=Math.hypot(p.x-l[0],p.y-l[1]);
        if(d<2||punkte.length>4000)return;
        punkte.push([p.x,p.y]);laenge+=d;
        const g=geo(),a=Math.atan2(p.y-g.my,p.x-g.mx);let dw=a-vorWinkel;while(dw>Math.PI)dw-=TAU;while(dw<-Math.PI)dw+=TAU;vorWinkel=a;gedreht+=dw;
      },
      hoch(p,n,e){
        if(phase!=='malen'||pid(e)!==zid)return;
        const l=punkte[punkte.length-1],d=Math.hypot(p.x-l[0],p.y-l[1]);
        if(d>=1){punkte.push([p.x,p.y]);laenge+=d}
        auswerten();
      }
    });

    /* ---------- Zeichnen ---------- */
    function linie(ctx,a,b){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
    s.schleife((dt,nun)=>{
      const ctx=L.ctx,W=L.b,Hh=L.h,g=geo();
      ctx.clearRect(0,0,W,Hh);
      /* Punktraster wie Millimeterpapier */
      ctx.fillStyle='rgba(255,255,255,.07)';
      for(let y=14;y<Hh;y+=26)for(let x=13;x<W;x+=26)ctx.fillRect(x-1,y-1,2,2);

      const zeigeRing=phase==='bereit'||phase==='malen'||phase==='start';
      /* Mindestgröße: gestrichelter Ring */
      if(zeigeRing){
        ctx.save();ctx.setLineDash([7,9]);ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.28)';
        ctx.beginPath();ctx.arc(g.mx,g.my,rr(g.minR),0,TAU);ctx.stroke();ctx.restore();
        ctx.font='13px '+H.SCHRIFT;
        ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='rgba(255,255,255,.45)';
        ctx.fillText('mindestens so groß',g.mx,g.my-g.minR-6);
      }

      /* Strich */
      if(punkte.length>1){
        ctx.lineCap='round';ctx.lineJoin='round';
        if(auswertung&&(phase==='pause'||phase==='aus')){
          /* Idealkreis (mittlerer Radius) gestrichelt, Strich nach Abweichung gefärbt */
          ctx.save();ctx.setLineDash([6,8]);ctx.lineWidth=2;ctx.strokeStyle='rgba(61,220,151,.6)';
          ctx.beginPath();ctx.arc(g.mx,g.my,rr(auswertung.rq),0,TAU);ctx.stroke();ctx.restore();
          const rq=Math.max(1,auswertung.rq),ein=H.klemm((nun-tAus)/350,0,1);
          ctx.lineWidth=7;
          const bis=Math.max(1,Math.floor((punkte.length-1)*ein));
          for(let i=1;i<=bis;i++){
            const q=punkte[i],dev=Math.abs(Math.hypot(q[0]-g.mx,q[1]-g.my)-rq)/rq;
            ctx.strokeStyle=dev<0.03?'#3DDC97':dev<0.08?'#FFC53D':'#FF6B57';linie(ctx,punkte[i-1],q);
          }
        }else{
          ctx.save();ctx.shadowColor='#FF4FA0';ctx.shadowBlur=14;ctx.strokeStyle='#FF8CC6';ctx.lineWidth=7;
          ctx.beginPath();ctx.moveTo(punkte[0][0],punkte[0][1]);for(let i=1;i<punkte.length;i++)ctx.lineTo(punkte[i][0],punkte[i][1]);ctx.stroke();ctx.restore();
          ctx.strokeStyle='#FFF0F7';ctx.lineWidth=2.5;
          ctx.beginPath();ctx.moveTo(punkte[0][0],punkte[0][1]);for(let i=1;i<punkte.length;i++)ctx.lineTo(punkte[i][0],punkte[i][1]);ctx.stroke();
        }
        /* Startpunkt markieren (damit man sieht, wo der Kreis zugehen muss) */
        if(phase==='malen'){ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(punkte[0][0],punkte[0][1],rr(5),0,TAU);ctx.fill()}
      }

      /* Mittelpunkt mit Puls und Fortschrittsbogen */
      const puls=(Math.sin(nun/260)+1)/2;
      if(phase!=='pause'&&phase!=='aus'){
        ctx.strokeStyle='rgba(0,214,201,'+(0.25+0.35*(1-puls))+')';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(g.mx,g.my,rr(10+puls*10),0,TAU);ctx.stroke();
      }
      if(phase==='malen'&&Math.abs(gedreht)>0.05){
        const anteil=Math.min(TAU,Math.abs(gedreht));
        ctx.strokeStyle=anteil>=TAU-0.01?'#3DDC97':'#FFC53D';ctx.lineWidth=4;ctx.lineCap='round';
        const st=-Math.PI/2;ctx.beginPath();ctx.arc(g.mx,g.my,rr(17),st,gedreht>0?st+anteil:st-anteil,gedreht<0);ctx.stroke();
      }
      ctx.fillStyle='#00D6C9';ctx.beginPath();ctx.arc(g.mx,g.my,rr(6),0,TAU);ctx.fill();
      ctx.fillStyle='#E9FFFD';ctx.beginPath();ctx.arc(g.mx-1.5,g.my-1.5,rr(2),0,TAU);ctx.fill();
    });

    zeigeChips();
    s.hinweis('Gleich geht’s los – Finger bereit!');
    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,()=>{
        if(phase==='aus')return;
        if(phase==='malen'){            // Zeit um mitten im Malen → das Gemalte zählt
          const g=geo();const m=messen(punkte,g.mx,g.my,g.minR);
          if(laenge>=MIN_STRICH)ergebnisse[nr]=m.pct;
        }
        fertigMachen();
      },{ticken:true});
      naechster();
    });
    return {stopp:s.stopp};
  },

  /* Bot: malt einen künstlichen Strich (Versatz zum Mittelpunkt, Beulen,
     Zittern, Lücke/Überlauf, manchmal zu klein) und lässt ihn von messen()
     bewerten – wie bei echten Spielern. Stark ≈ 96 %, schwach ≈ 74 % (Schnitt). */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const W=380,HH=640,basis=Math.min(W,HH*0.75);   // gedachte Handy-Spielfläche
    let best=0;
    for(const v of A.versuche){
      const minR=v.minR*basis;
      const klein=r()<0.02+(1-k)*0.14;
      const R=minR*(klein?0.72+r()*0.25:1.05+r()*0.55);
      const versatz=R*(0.025+(1-k)*0.12)*Math.abs(H.normal(r)),vw=r()*TAU;
      const ox=Math.cos(vw)*versatz,oy=Math.sin(vw)*versatz;
      const a2=(0.015+(1-k)*0.07)*H.normal(r),p2=r()*TAU,a3=(0.01+(1-k)*0.04)*H.normal(r),p3=r()*TAU;
      const zitter=0.006+(1-k)*0.015;
      const ende=TAU+H.normal(r)*(0.08+(1-k)*0.45)-(1-k)*0.25;
      const start=r()*TAU,richtung=r()<0.5?1:-1,n=120,pts=[];
      for(let i=0;i<=n;i++){
        const th=ende*i/n,rad=R*(1+a2*Math.sin(2*th+p2)+a3*Math.sin(3*th+p3)+zitter*H.normal(r)),ang=start+richtung*th;
        pts.push([ox+Math.cos(ang)*rad,oy+Math.sin(ang)*rad]);
      }
      best=Math.max(best,messen(pts,0,0,minR).pct);
    }
    return H.klemm(Math.round(best*10),0,1000);
  }
};
PCM.registrieren(DEF);
})(this);
