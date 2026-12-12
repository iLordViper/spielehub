/* ==========================================================================
   PARTYCLASH · MINISPIEL „NÜCHTERN-TEST“ 🚶 (minispiele/nuechterntest.js)
   --------------------------------------------------------------------------
   Was:       Eine kurvige gelbe Straßenmarkierung läuft von oben nach unten
              durchs Bild. Die Figur 🚶 steht auf einer festen Höhe und folgt
              dem Finger nach links/rechts – sie muss auf der Linie bleiben.
              Die Linie wird mit der Zeit kurviger und schneller. Form und
              Tempo kommen aus dem Seed (für alle gleich).
   Steuerung: Finger unten auflegen (darf schon beim 3-2-1) und HALTEN; die
              Figur steht immer senkrecht über dem Finger. Loslassen zählt als
              daneben. (Laptop: Maus gedrückt halten.)
   Einheiten: Alles in „Bildschirmbreiten“ – die Aufgabe ist auf jedem Handy
              gleich, egal wie hoch der Bildschirm ist. weg(t) = gefahrene
              Strecke, linie(d) = Lage der Linie (0 = links, 1 = rechts).
   Wertung:   Anteil der Spielzeit, in der die Figur auf der Linie ist
              (Abstand zur Linienmitte ≤ TOLERANZ), × 1000 → 0…1000,
              HOCH ist besser. Anzeige „87,3 %“.
   Dauer:     25 s.
   Töne:      countdown, los, tipp (Finger aufgelegt), schlecht (Linie
              verlassen, höchstens alle 1,2 s), gut (zurück auf der Linie
              nach ≥ 0,5 s daneben), tick (letzte 3 s), ende.
   Bot:       folgt der Linie mit Verzögerung (stark 0,07 s, schwach 0,35 s),
              schaut voraus (stark genau so weit, wie er verzögert), wackelt (schwach mehr) und hebt
              schwach öfter mal kurz den Finger.

   SO ÄNDERST DU …
     … wie streng:        TOLERANZ (Anteil der Breite, 0,06 ≈ 23 px bei 390 px).
     … wie kurvig:        AMP_START / AMP_ENDE (Ausschlag), KURV (wie stark
                          die Kurven mit der Strecke enger werden), WELLEN.
     … wie schnell:       TEMPO (Breiten pro Sekunde am Anfang / am Ende).
     … wo die Figur läuft: FIGUR_Y (Anteil der Feldhöhe).
     … die Zeit:          DAUER.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='nuechterntest';
const DAUER=25;
const TOLERANZ=0.06;            // Anteil der Breite links/rechts der Linienmitte
const FIGUR_Y=0.6;              // Figur läuft auf 60 % der Feldhöhe
const AMP_START=0.16,AMP_ENDE=0.36;   // Ausschlag der Linie (Anteil der Breite)
const SCHUB=1.35,RAND=0.4;      // Verstärkung vor tanh, größter Abstand von der Mitte
const AMP_STRECKE=10;          // nach so vielen Breiten ist der volle Ausschlag erreicht
const GERADE=0.6;               // so viele Breiten bleibt die Linie am Anfang gerade
const KURV=[0.05,0.065];        // Kurven werden enger: Phase = d + KURV·d²
const TEMPO=[[0.34,0.4],[0.72,0.8]];   // Breiten/s am Anfang bzw. am Ende (Bereich)
/* Drei Sinuswellen: [Gewicht-Bereich, Frequenz-Bereich (rad je Breite)] */
const WELLEN=[[[0.9,1.2],[1.2,1.7]],[[0.45,0.7],[2.2,3.0]],[[0.15,0.3],[3.6,4.6]]];
const TAU=Math.PI*2;
const rr=x=>Math.max(0.1,x);
const r4=x=>+x.toFixed(4);
const zw=(r,[a,b])=>r4(a+r()*(b-a));

/* Aufgabe: Wellen der Linie, Kurven-Zunahme und Tempo. Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const wellen=WELLEN.map(([ga,fa])=>({a:zw(r,ga),w:zw(r,fa),p:r4(r()*TAU)}));
  return {wellen,kurv:zw(r,KURV),v0:zw(r,TEMPO[0]),v1:zw(r,TEMPO[1])};
}
/* Gefahrene Strecke (in Breiten) nach t Sekunden: Tempo steigt gleichmäßig von v0 auf v1. */
function weg(A,t){
  const tt=Math.max(0,t),a=(A.v1-A.v0)/DAUER;
  if(tt<=DAUER)return A.v0*tt+a*tt*tt/2;
  return A.v0*DAUER+a*DAUER*DAUER/2+A.v1*(tt-DAUER);
}
/* Lage der Linie (0…1 der Breite) an Strecke d. */
function linie(A,d){
  if(d<=0)return 0.5;
  const ein=H.glatt((d-GERADE)/1.2);
  if(ein<=0)return 0.5;
  const amp=(AMP_START+(AMP_ENDE-AMP_START)*H.glatt(d/AMP_STRECKE))*ein;
  const ph=d+A.kurv*d*d;
  let sum=0,g=0;
  for(const q of A.wellen){sum+=q.a*Math.sin(q.w*ph+q.p);g+=q.a}
  /* ein (0→1) blendet die Kurven am Anfang weich ein. tanh drückt die Linie
     von der Mitte weg (sonst gewinnt „Finger still in die Mitte“ zu viel) und
     hält sie trotzdem weich im Bild (höchstens RAND von der Mitte). */
  return 0.5+RAND*Math.tanh(amp*SCHUB*(sum/g)/RAND);
}
const fmt=w=>H.zahl(w/10,1)+' %';

const DEF={
  id:ID,name:'Nüchtern-Test',emoji:'🚶',
  arten:['alle','einer','duell'],
  dauer:DAUER,besser:'hoch',
  regel:'Halt den Finger unten und bleib mit der Figur auf der Linie!',
  anleitung:'Leg den Finger unten auf und halte ihn – die Figur läuft immer über deinem Finger. Bleib auf der gelben Linie, sie wird kurviger und schneller. Loslassen zählt als daneben.',
  schlechtester:0,
  bereich:[0,1000],
  format:fmt,
  aufgabe,
  _weg:weg,
  _linie:linie,
  _TOLERANZ:TOLERANZ,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-nuechterntest{--pcm-hg:radial-gradient(90% 35% at 50% 0%,rgba(255,197,61,.25),rgba(255,197,61,0) 70%),linear-gradient(180deg,#22203A 0%,#1A1A2C 60%,#101522 100%)}
.nt-oben{position:absolute;top:8px;left:0;right:0;display:flex;justify-content:center;z-index:3;pointer-events:none}
.nt-oben div{display:flex;align-items:baseline;gap:8px;padding:6px 14px;border-radius:14px;background:rgba(0,0,0,.45);border:2px solid rgba(255,255,255,.14)}
.nt-oben span{font-size:13px;font-weight:900;color:rgba(255,255,255,.75)}
.nt-oben b{font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:28px;line-height:1;color:#FFC53D;text-shadow:0 3px 0 #6E4600;font-variant-numeric:tabular-nums;min-width:3.4em;text-align:right}
.nt-oben div.aus{border-color:#FF6B57}
.nt-oben div.aus b{color:#FF8A7A;text-shadow:0 3px 0 #7A1E12}
.nt-rand{position:absolute;inset:0;z-index:2;pointer-events:none;box-shadow:inset 0 0 0 0 rgba(255,77,109,0);transition:box-shadow .15s}
.nt-rand.an{box-shadow:inset 0 0 46px 10px rgba(255,77,109,.55)}`);

    const L=s.leinwand();
    const rand=H.el('div','nt-rand',s.feld);
    const obenBox=H.el('div','nt-oben',s.feld);const obenIn=H.el('div','',obenBox);
    H.el('span','',obenIn,'auf der Linie');const prozentEl=H.el('b','',obenIn,'– %');

    let phase='start';           // start | spiel | aus
    let tStart=0,ts=0,tLetzt=0,auf=0,drauf=false,daneben=0;
    let finger=null,fingerX=0.5; // Finger-x als Anteil der Breite
    let tSchlecht=-9,tAbAus=0,ansagen=0;
    const spur=[];               // letzte Fußpunkte (nur Optik)
    const wert=()=>Math.round(H.klemm(1000*auf/DAUER,0,1000));
    s.notwert=wert;

    /* Zeit bis ts fortschreiben – mit dem Zustand seit dem letzten Bild. */
    function fortschreiben(bis){
      if(bis>tLetzt){if(drauf)auf+=bis-tLetzt;tLetzt=bis}
    }
    const zeigeProzent=()=>{
      const p=ts>0.05?auf/ts*100:100;
      prozentEl.textContent=phase==='start'?'– %':H.zahl(p,0)+' %';
      obenIn.classList.toggle('aus',phase==='spiel'&&!drauf);
      s.info(H.zahl(wert()/10,0)+' %');
    };

    s.zeiger(s.feld,{
      runter(p,anzahl,e){
        if(phase==='aus')return;
        finger=e&&e.pointerId!==undefined?e.pointerId:1;fingerX=H.klemm(p.x/Math.max(1,p.b),0,1);
        s.ton('tipp');s.vibrieren(15);s.hinweis('');
      },
      bewegen(p,e){
        if(finger===null)return;
        if(e&&e.pointerId!==undefined&&e.pointerId!==finger)return;
        fingerX=H.klemm(p.x/Math.max(1,p.b),0,1);
      },
      hoch(p,anzahl,e){
        if(finger===null)return;
        if(anzahl>0&&e&&e.pointerId!==undefined&&e.pointerId!==finger)return;
        finger=null;if(phase!=='aus')s.hinweis('Finger wieder drauf! 👇');
      }
    });

    function fertigMachen(){
      if(phase==='aus')return;
      fortschreiben(DAUER);ts=DAUER;phase='aus';rand.classList.remove('an');s.hinweis('');
      const w=wert();zeigeProzent();
      s.ende(w,{titel:w>=850?'Stocknüchtern! 🧐':w>=650?'Geht noch! 🚶':w>=400?'Leicht beschwipst 🥴':'Taxi rufen! 🚕',
        text:fmt(w),unter:'der Zeit auf der Linie',gut:w>=400});
    }
    let uhr={stopp(){}};

    /* ---------- Zeichnen ---------- */
    s.schleife((dt,nun)=>{
      const b=L.b,h=L.h,ctx=L.ctx,fy=h*FIGUR_Y;
      if(phase==='spiel'){
        ts=Math.min(DAUER,(nun-tStart)/1000);
        fortschreiben(ts);
        const war=drauf;
        drauf=finger!==null&&Math.abs(fingerX-linie(A,weg(A,ts)))<=TOLERANZ;
        if(war&&!drauf){daneben++;tAbAus=nun;s.vibrieren(25);if(nun-tSchlecht>1200){tSchlecht=nun;s.ton('schlecht')}}
        if(!war&&drauf&&nun-tAbAus>500&&daneben>0)s.ton('gut');
        rand.classList.toggle('an',!drauf);
        if(ansagen<2&&ts>=(ansagen+1)*DAUER/3){ansagen++;s.ansage(ansagen===1?'Kurviger! 〰️':'Noch schneller! 💨',{klein:true,farbe:'#FFC53D',ms:900})}
        zeigeProzent();
      }
      const d0=weg(A,ts);
      ctx.clearRect(0,0,b,h);

      /* Asphalt mit Körnung (scrollt mit) */
      const off=(d0*b)%40;
      ctx.fillStyle='rgba(255,255,255,.035)';
      for(let y=-40+off;y<h;y+=40)for(let x=((y-off)/40|0)%2*20;x<b;x+=40)ctx.fillRect(x+8,y+12,3,3);
      /* Bordsteine links/rechts */
      for(const sx of [0,b-10]){for(let y=-48+((d0*b)%48);y<h;y+=48){ctx.fillStyle='rgba(255,77,109,.55)';ctx.fillRect(sx,y,10,24);ctx.fillStyle='rgba(245,240,230,.55)';ctx.fillRect(sx,y+24,10,24)}}

      /* Linie: d an Bildschirm-y = d0 + (fy − y)/b */
      const punkte=[];
      for(let y=-10;y<=h+10;y+=6)punkte.push([linie(A,d0+(fy-y)/b)*b,y]);
      const zug=()=>{ctx.beginPath();punkte.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))};
      ctx.lineCap='round';ctx.lineJoin='round';
      zug();ctx.strokeStyle='rgba(255,197,61,.13)';ctx.lineWidth=TOLERANZ*2*b;ctx.stroke();   // erlaubter Bereich
      ctx.save();ctx.shadowColor='#FFC53D';ctx.shadowBlur=16;
      zug();ctx.strokeStyle='#FFD34D';ctx.lineWidth=Math.max(8,b*0.03);ctx.stroke();ctx.restore();
      zug();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=2;ctx.setLineDash([14,16]);ctx.lineDashOffset=-(d0*b)%30;ctx.stroke();ctx.setLineDash([]);

      /* Fußspur der Figur (bleibt auf der Straße liegen und scrollt nach unten) */
      if(phase==='spiel'&&finger!==null){spur.push({x:fingerX,d:d0,ok:drauf});if(spur.length>70)spur.shift()}
      for(const q of spur){const y=fy+(d0-q.d)*b;if(y>h+10)continue;
        ctx.fillStyle=q.ok?'rgba(61,220,151,.35)':'rgba(255,107,87,.45)';ctx.beginPath();ctx.arc(q.x*b,y,rr(3.5),0,TAU);ctx.fill()}

      /* Figur */
      const fx=fingerX*b,aktiv=finger!==null;
      const ok=phase!=='spiel'||drauf;
      const farbe=!aktiv?'#8A86A8':ok?'#3DDC97':'#FF6B57';
      ctx.save();ctx.shadowColor=farbe;ctx.shadowBlur=aktiv?18:0;
      ctx.strokeStyle=farbe;ctx.lineWidth=4;ctx.beginPath();ctx.arc(fx,fy,rr(TOLERANZ*b),0,TAU);ctx.stroke();ctx.restore();
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.arc(fx,fy,rr(TOLERANZ*b-3),0,TAU);ctx.fill();
      ctx.font='26px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=aktiv?1:0.55;
      ctx.fillText('🚶',fx,fy+1);ctx.globalAlpha=1;
      ctx.fillStyle=farbe;ctx.beginPath();ctx.arc(fx,fy+TOLERANZ*b+8,rr(4),0,TAU);ctx.fill();

      /* Verbindung zum Finger + Daumenzone */
      const zy=Math.min(h-36,fy+(h-fy)*0.6);
      ctx.strokeStyle='rgba(255,255,255,'+(aktiv?0.25:0.12)+')';ctx.lineWidth=2;ctx.setLineDash([4,7]);
      ctx.beginPath();ctx.moveTo(fx,fy+TOLERANZ*b+14);ctx.lineTo(fx,zy-22);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle=aktiv?'rgba(255,255,255,.16)':'rgba(255,255,255,.1)';
      ctx.beginPath();ctx.arc(fx,zy,rr(22),0,TAU);ctx.fill();
      if(!aktiv&&phase!=='aus'){
        ctx.font='900 15px '+H.SCHRIFT;ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillText('◀  Daumen  ▶',b/2,zy+1);
      }
    });

    s.hinweis('Finger unten auflegen 👇');
    zeigeProzent();
    s.countdown(()=>{
      phase='spiel';tStart=s.jetzt();ts=0;tLetzt=0;
      drauf=finger!==null&&Math.abs(fingerX-linie(A,0))<=TOLERANZ;
      uhr=s.uhr(DAUER,fertigMachen,{ticken:true});
    });
    return {stopp:s.stopp};
  },

  /* Bot: Finger folgt der Linie mit Verzögerung tau, schaut „vor“ Sekunden
     voraus, wackelt (AR-Rauschen) und hebt ab und zu kurz den Finger. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const dt=1/60,tau=0.07+(1-k)*0.28,vor=tau*(0.3+0.7*k),wackel=0.016+(1-k)*0.035,pauseP=(1-k)*0.12*dt;
    let x=0.5,w=0,auf=0,pause=0;
    const start=0.15+(1-k)*0.6;
    for(let t=0;t<DAUER;t+=dt){
      const ziel=linie(A,weg(A,t+vor));
      x+=(ziel-x)*(1-Math.exp(-dt/tau));
      w=w*0.96+H.normal(r)*wackel*0.28;
      if(pause>0)pause-=dt;else if(r()<pauseP)pause=0.4+r()*0.6;
      if(t>=start&&pause<=0&&Math.abs(x+w-linie(A,weg(A,t)))<=TOLERANZ)auf+=dt;
    }
    return Math.round(H.klemm(1000*auf/DAUER,0,1000));
  }
};
PCM.registrieren(DEF);
})(this);
