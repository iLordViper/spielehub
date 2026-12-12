/* ==========================================================================
   PARTYCLASH · MINISPIEL „HÜTCHENSPIEL“ 🥤 (minispiele/huetchenspiel.js)
   --------------------------------------------------------------------------
   Was:       Eine Kugel liegt unter einem von drei Partybechern. Die Becher
              werden gemischt – jede Runde öfter und schneller. Danach den
              richtigen Becher antippen. Weiter bis zum ersten Fehler oder bis
              die Zeit um ist. Startbecher und alle Vertauschungen kommen aus
              dem Seed (für alle gleich).
   Steuerung: Becher antippen (linkes, mittleres, rechtes Drittel der Fläche).
   Wertung:   Anzahl richtiger Runden – HOCH ist besser. Als Gleichstand-
              Brecher kommt ein Bonus 0…0,99 dazu: je schneller die Antworten
              (Durchschnitt der richtigen Runden, 0 s = 0,99, ab 3 s = 0).
              Beispiel: 5 Runden, Ø 1,2 s → 5,594. Angezeigt wird „5 Runden“.
   Dauer:     45 s.
   Töne:      countdown, los, wusch (jede Vertauschung), tipp (Becher hoch),
              gut (richtig), super (ab Runde 5 richtig), schlecht (falsch), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='huetchenspiel';
const RUNDEN=30;
const BONUS_MAX_MS=3000;

/* Pro Runde: Startplatz der Kugel, Vertauschungen (flach: [a0,b0,a1,b1,…],
   Plätze 0–2), Dauer einer Vertauschung in s und der Zielplatz. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const runden=[];
  for(let i=0;i<RUNDEN;i++){
    const kugel=H.ganz(r,0,2);
    const n=Math.min(4+Math.floor(i*1.3),16);
    const d=+Math.max(0.17,0.5*Math.pow(0.87,i)).toFixed(3);
    const tausch=[];let ziel=kugel;
    for(let j=0;j<n;j++){const a=H.ganz(r,0,2),b=(a+1+H.ganz(r,0,1))%3;tausch.push(a,b);ziel=ziel===a?b:ziel===b?a:ziel}
    runden.push({kugel,tausch,d,ziel});
  }
  return {runden};
}
function wertAus(richtig,reaktionenMs){
  if(richtig<=0)return 0;
  const avg=reaktionenMs.reduce((a,b)=>a+b,0)/Math.max(1,reaktionenMs.length);
  const bonus=Math.round(990*(1-H.klemm(avg,0,BONUS_MAX_MS)/BONUS_MAX_MS))/1000;
  return Math.round((richtig+bonus)*1000)/1000;
}
const fmt=w=>{const n=Math.floor(w);return n===1?'1 Runde':n+' Runden'};

const DEF={
  id:ID,name:'Hütchenspiel',emoji:'🥤',
  arten:['alle','team','duell'],
  dauer:45,besser:'hoch',
  regel:'Folge der Kugel – unter welchem Becher liegt sie?',
  anleitung:'Merk dir, unter welchem Becher die Kugel liegt. Die Becher werden gemischt, jede Runde schneller. Tipp auf den richtigen Becher – beim ersten Fehler ist Schluss. Schnelle Antworten brechen Gleichstände.',
  schlechtester:0,
  bereich:[0,RUNDEN+1],
  format:fmt,
  aufgabe,
  _wertAus:wertAus,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`.pcm-huetchenspiel{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(255,197,61,.35),rgba(255,197,61,0) 70%),radial-gradient(60% 40% at 100% 60%,rgba(0,214,201,.25),rgba(0,214,201,0) 70%),linear-gradient(180deg,#4A1C6E 0%,#2A1150 60%,#170A2E 100%)}`);
    const L=s.leinwand();

    let phase='start',nr=0,richtig=0,t0=0,j=0,tSwap=0,tWahl=0,wahl=-1,kugelPlatz=0;
    const reaktionen=[];
    /* platzX[k] = aktuelle Bildschirm-Position (0…1) des Bechers, der auf Platz k steht */
    s.notwert=()=>wertAus(richtig,reaktionen);

    function runde(){
      if(phase==='aus')return;
      if(nr>=RUNDEN){fertigMachen();return}
      const R=A.runden[nr];kugelPlatz=R.kugel;j=0;wahl=-1;
      phase='zeigen';t0=s.jetzt();s.info('Runde '+(nr+1));s.hinweis('');
    }
    function fertigMachen(){
      if(s.beendet)return;
      phase='aus';uhr.stopp();s.hinweis('');
      const w=wertAus(richtig,reaktionen);
      const avg=reaktionen.length?reaktionen.reduce((a,b)=>a+b,0)/reaktionen.length:0;
      s.ende(w,{titel:richtig>=7?'Adlerauge! 🦅':richtig>=3?'Gut aufgepasst!':'Erwischt!',text:fmt(w),
        unter:reaktionen.length?'Ø Antwort '+H.zahl(avg/1000,2)+' s':'',gut:richtig>0});
    }
    let uhr={stopp(){}};

    s.zeiger(s.feld,{runter(p){
      if(phase!=='waehlen')return;
      wahl=p.x<p.b/3?0:p.x<p.b*2/3?1:2;
      const ms=s.jetzt()-tWahl;
      phase='aufdecken';t0=s.jetzt();s.hinweis('');s.ton('tipp');
      const R=A.runden[nr];
      if(wahl===R.ziel){
        richtig++;reaktionen.push(ms);
        s.nach(260,()=>{s.ton(richtig>=5?'super':'gut');s.ansage('Richtig!',{klein:true,farbe:'#3DDC97',ms:800});s.schwebe('+1',L.b*(0.2+wahl*0.3),L.h*0.3,'#3DDC97')});
        s.nach(1150,()=>{nr++;runde()});
      }else{
        s.nach(260,()=>{s.ton('schlecht');s.vibrieren(150);s.ansage('Daneben!',{klein:true,farbe:'#FF6B57',ms:900});s.wackeln()});
        s.nach(1500,fertigMachen);
      }
    }});

    /* ---------- Zeichnen ---------- */
    function becher(ctx,x,y,cw,heben,skala){
      const w=cw*skala,h=w*1.12,yy=y-heben*h*0.8;
      ctx.fillStyle='rgba(0,0,0,'+(0.35-heben*0.2)+')';ctx.beginPath();ctx.ellipse(x,y+4,w*0.55*(1-heben*0.3),w*0.12,0,0,Math.PI*2);ctx.fill();
      const oben=w*0.66;
      const g=ctx.createLinearGradient(x-w/2,0,x+w/2,0);g.addColorStop(0,'#A5102C');g.addColorStop(0.35,'#FF4D6D');g.addColorStop(0.55,'#FF7A90');g.addColorStop(1,'#8E0C25');
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-oben/2,yy-h);ctx.lineTo(x+oben/2,yy-h);ctx.lineTo(x+w/2,yy);ctx.lineTo(x-w/2,yy);ctx.closePath();ctx.fill();
      ctx.fillStyle='#7A0A20';ctx.beginPath();ctx.ellipse(x,yy-h,oben/2,w*0.07,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=2;
      for(let k=1;k<=3;k++){const f=k*0.09;ctx.beginPath();ctx.moveTo(x-H.lerp(oben,w,f)/2,yy-h*(1-f));ctx.lineTo(x+H.lerp(oben,w,f)/2,yy-h*(1-f));ctx.stroke()}
      ctx.fillStyle='#F5F0E6';ctx.beginPath();ctx.moveTo(x-w/2-2,yy-h*0.1);ctx.lineTo(x+w/2+2,yy-h*0.1);ctx.lineTo(x+w/2+3,yy);ctx.lineTo(x-w/2-3,yy);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.moveTo(x-oben*0.3,yy-h*0.92);ctx.lineTo(x-oben*0.18,yy-h*0.92);ctx.lineTo(x-w*0.22,yy-h*0.2);ctx.lineTo(x-w*0.36,yy-h*0.2);ctx.fill();
    }
    function kugel(ctx,x,y,r){
      const g=ctx.createRadialGradient(x-r*0.35,y-r*0.35,r*0.1,x,y,r);g.addColorStop(0,'#FFF6C7');g.addColorStop(0.45,'#FFC53D');g.addColorStop(1,'#B07800');
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x,y+r*0.9,r*0.9,r*0.25,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    s.schleife((dt,nun)=>{
      const ctx=L.ctx,W=L.b,Hh=L.h;
      const cw=Math.min(W*0.25,110),tischY=Math.min(Hh*0.66,Hh-90),xs=[W*0.2,W*0.5,W*0.8];
      const R=A.runden[Math.min(nr,RUNDEN-1)];
      const heben=[0,0,0];let zeigeKugel=false;
      let swapA=-1,swapB=-1,p=0;

      if(phase==='zeigen'){
        const t=(nun-t0)/1000;
        const h=t<0.28?H.glatt(t/0.28):t<1.0?1:Math.max(0,1-H.glatt((t-1.0)/0.25));
        heben[kugelPlatz]=h;zeigeKugel=true;
        if(t>=1.3){phase='mischen';j=0;tSwap=nun;s.ton('wusch')}
      }
      if(phase==='mischen'){
        const n=R.tausch.length/2;
        p=(nun-tSwap)/(R.d*1000);
        while(p>=1&&j<n){const a=R.tausch[j*2],b=R.tausch[j*2+1];kugelPlatz=kugelPlatz===a?b:kugelPlatz===b?a:kugelPlatz;j++;tSwap+=R.d*1000;p=(nun-tSwap)/(R.d*1000);if(j<n)s.ton('wusch')}
        if(j>=n){phase='waehlen';tWahl=nun;s.hinweis('Wo ist die Kugel? 👆')}
        else{swapA=R.tausch[j*2];swapB=R.tausch[j*2+1]}
      }
      if(phase==='aufdecken'||(phase==='aus'&&wahl>=0)){
        const t=(nun-t0)/1000;
        heben[wahl]=H.glatt(t/0.25);
        if(wahl!==R.ziel)heben[R.ziel]=H.glatt((t-0.45)/0.25);
        zeigeKugel=true;
      }

      ctx.clearRect(0,0,W,Hh);
      /* Tisch mit Filz */
      const ty=tischY-cw*0.55;
      const tg=ctx.createRadialGradient(W/2,ty+60,20,W/2,ty+60,W*0.9);tg.addColorStop(0,'#1FA36A');tg.addColorStop(1,'#0C5A3A');
      ctx.fillStyle='#7A3E1C';H.rundRechteck(ctx,W*0.03,ty-10,W*0.94,Hh-ty+40,34);ctx.fill();
      ctx.fillStyle=tg;H.rundRechteck(ctx,W*0.05,ty,W*0.9,Hh-ty+40,28);ctx.fill();
      ctx.strokeStyle='rgba(255,197,61,.55)';ctx.lineWidth=2;ctx.setLineDash([6,6]);H.rundRechteck(ctx,W*0.09,ty+14,W*0.82,Hh-ty,22);ctx.stroke();ctx.setLineDash([]);
      /* Platz-Markierungen beim Wählen */
      if(phase==='waehlen'){ctx.fillStyle='rgba(255,255,255,'+(0.07+0.05*Math.sin(nun/180))+')';for(const x of xs){ctx.beginPath();ctx.ellipse(x,tischY+4,cw*0.62,cw*0.16,0,0,Math.PI*2);ctx.fill()}}
      /* Kugel (unter dem Becher auf ihrem Platz) */
      if(zeigeKugel)kugel(ctx,xs[kugelPlatz],tischY-cw*0.16,cw*0.16);
      /* Becher: beim Tauschen geht einer hinten (kleiner, Bogen nach oben), einer vorne */
      const reihenfolge=[0,1,2].sort((a,b)=>(a===swapA?-1:0)-(b===swapA?-1:0));
      for(const k of reihenfolge){
        let x=xs[k],y=tischY,sk=1;
        if(k===swapA||k===swapB){
          const ziel=k===swapA?swapB:swapA,e=H.glatt(p);
          x=H.lerp(xs[k],xs[ziel],e);
          if(k===swapA){y=tischY-Math.sin(Math.PI*e)*cw*0.45;sk=1-Math.sin(Math.PI*e)*0.1}
          else{y=tischY+Math.sin(Math.PI*e)*cw*0.15;sk=1+Math.sin(Math.PI*e)*0.06}
        }
        becher(ctx,x,y,cw,heben[k],sk);
      }
    });

    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,fertigMachen,{ticken:true});
      runde();
    });
    return {stopp:s.stopp};
  },

  /* Bot: rechnet mit den echten Rundenzeiten. Stark = selten Fehler. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100)),A=aufgabe(seed);
    let t=0,richtig=0;const reakt=[];
    for(let i=0;i<RUNDEN;i++){
      const R=A.runden[i];
      const dauerRunde=1.3+R.tausch.length/2*R.d;
      const re=0.4+(1-k)*1.1+Math.abs(H.normal(r))*0.3;
      if(t+dauerRunde+re>DEF.dauer)break;
      const pOk=1-(0.012+(1-k)*0.1)*(1+i*0.3);
      if(r()>pOk)break;
      richtig++;reakt.push(re*1000);t+=dauerRunde+re+1.15;
    }
    return wertAus(richtig,reakt);
  }
};
PCM.registrieren(DEF);
})(this);
