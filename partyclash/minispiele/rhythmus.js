/* ==========================================================================
   PARTYCLASH · MINISPIEL „TAKT HALTEN“ 🥁 (minispiele/rhythmus.js)
   --------------------------------------------------------------------------
   Was:       Ein Beat läuft (pulsierender Ring + Lichtorgel, dazu 'tick' auf
              jedem Schlag). Noten fliegen von oben auf die Trefferlinie am
              Ring zu – genau dann tippen, wenn eine Note im Ring ist.
              Erst 4 Schläge Einzählen, dann Abschnitte zu je 8 Schlägen mit
              kleinen Tempowechseln, Achtelnoten und einer Pause (4 Schläge
              ohne Noten, der Beat läuft weiter). Alles aus dem Seed, für alle
              gleich.
   Steuerung: Auf den großen Knopf unten tippen (die ganze Fläche zählt).
              Laptop: Leertaste.
   Bewertung: NUR nach dem Zeitabstand zwischen Tippen und Note (Zeitstempel
              des Tippens, e.timeStamp) – nicht nach dem Ton, denn Töne kommen
              am Handy oft verzögert.
                ≤ PERFEKT (60 ms)  → Perfekt  100 Punkte
                ≤ GUT     (130 ms) → Gut       50 Punkte
                ≤ FANG    (200 ms) → Daneben (Note ist weg, Serie futsch)
              Tippen ohne Note in der Nähe → Daneben, −20 Punkte (gegen
              Dauertippen), Serie futsch. Note verpasst → Serie futsch.
              Serienbonus: +5 Punkte je Treffer davor in Folge (höchstens +100).
   Wertung:   Wert = Punkte (nie unter 0), HOCH ist besser.
   Dauer:     28 s.
   Töne:      countdown, los, tick (jeder Schlag), tipp (Treffer),
              super (Serie 10/20/30 …), schlecht (Daneben, gedrosselt), ende.
   Bot:       trifft jede Note mit Zeitfehler (normalverteilt, stark ±28 ms,
              schwach ±100 ms und etwas zu spät), lässt manche aus (stark 1,5 %,
              schwach 17 %) und tippt ab und zu ins Leere (schwach öfter).

   SO ÄNDERST DU …
     … wie streng bewertet wird:  PERFEKT / GUT / FANG (Sekunden).
     … die Punkte:                P_PERFEKT, P_GUT, STRAFE, SERIE_BONUS, SERIE_MAX.
     … das Tempo:                 TEMPO_START (Bereich am Anfang), TEMPO_GRENZE,
                                  TEMPO_SPRUENGE (Änderung je Abschnitt).
     … die Rhythmen:              MUSTER (je Stufe Listen mit 8 Schlägen:
                                  0 = Pause, 1 = Note auf dem Schlag,
                                  2 = zwei Achtel, 3 = nur das „und“).
     … wie lange Noten fliegen:   VORLAUF (größer = langsamer, leichter zu lesen).
     … die Zeit:                  DAUER (NOTEN_ENDE rechnet sich daraus).
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='rhythmus';
const DAUER=28;
const VORLAUF=1.7;                 // s – so lange fliegt eine Note von oben bis zum Ring
const START=0.5;                   // s nach LOS – erster Einzähl-Schlag
const NOTEN_ENDE=DAUER-0.8;        // danach kommen keine Noten mehr
const PERFEKT=0.06,GUT=0.13,FANG=0.2;
const P_PERFEKT=100,P_GUT=50,STRAFE=20,SERIE_BONUS=5,SERIE_MAX=20;
const TEMPO_START=[92,110];        // Schläge pro Minute am Anfang
const TEMPO_GRENZE=[84,132];
const TEMPO_SPRUENGE=[0,4,6,8,10,-6,-8];
const NOTEN_MAX=100;               // Sicherheitsgrenze (für bereich)
const MAX_WERT=NOTEN_MAX*(P_PERFEKT+SERIE_BONUS*SERIE_MAX);
const TAU=Math.PI*2;
const rr=x=>Math.max(0.1,x);       // Radien fürs Zeichnen nie ≤ 0
const r3=x=>+x.toFixed(3);
/* Rhythmen je Stufe (Abschnitt 1–2 leicht, 3–4 mittel, ab 5 schwer). */
const MUSTER=[
  [[1,1,1,1,1,1,1,1],[1,1,1,0,1,1,1,0],[1,0,1,0,1,1,1,1],[1,1,0,1,1,1,0,1]],
  [[1,1,2,1,1,1,2,1],[2,1,2,1,1,1,1,0],[1,1,1,2,1,0,1,1],[1,0,1,1,2,1,1,0]],
  [[2,1,2,1,2,1,1,0],[1,2,0,2,1,2,1,1],[2,2,1,0,2,1,3,1],[1,3,1,3,2,1,1,0]]
];
const FARBEN=['#FF4FA0','#FFC53D','#3DDC97','#00D6C9'];

/* Aufgabe: Abschnitte (Einzählen, Spiel, Pause), alle Schlagzeiten und alle
   Notenzeiten in Sekunden ab LOS. Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  let bpm=H.ganz(r,TEMPO_START[0],TEMPO_START[1]);
  const abschnitte=[],schlaege=[],noten=[];
  let t=START;
  abschnitte.push({art:'ein',t:r3(t),bpm});
  for(let b=0;b<4;b++){schlaege.push(r3(t));t+=60/bpm}
  let nr=0,pausen=0;
  while(t<NOTEN_ENDE-0.3){
    nr++;
    const z1=r(),z2=r(),z3=r();                 // immer gleich viele Würfe je Abschnitt
    let art='spiel',neu=0;
    if(nr>=3&&pausen<1&&z1<0.4){art='pause';pausen++}
    else if(nr>1){neu=TEMPO_SPRUENGE[Math.floor(z2*TEMPO_SPRUENGE.length)];bpm=H.klemm(bpm+neu,TEMPO_GRENZE[0],TEMPO_GRENZE[1])}
    const stufe=Math.min(MUSTER.length-1,Math.floor((nr-1)/2));
    const muster=art==='pause'?[0,0,0,0]:MUSTER[stufe][Math.floor(z3*MUSTER[stufe].length)];
    abschnitte.push({art,t:r3(t),bpm,neu});
    const sch=60/bpm;
    for(const m of muster){
      if(t>DAUER)break;
      schlaege.push(r3(t));
      if(m===1||m===2)noten.push({t:r3(t),achtel:0});
      if(m===2||m===3)noten.push({t:r3(t+sch/2),achtel:1});
      t+=sch;
    }
  }
  return {abschnitte,schlaege,noten:noten.filter(n=>n.t<=NOTEN_ENDE).slice(0,NOTEN_MAX)};
}
const punkteFuer=(urteil,serieVorher)=>(urteil==='perfekt'?P_PERFEKT:P_GUT)+SERIE_BONUS*Math.min(serieVorher,SERIE_MAX);
const fmt=w=>H.zahl(Math.round(w),0)+' Punkte';

const DEF={
  id:ID,name:'Takt halten',emoji:'🥁',
  arten:['alle','team','duell'],
  dauer:DAUER,besser:'hoch',
  regel:'Tipp genau dann, wenn eine Note im Ring landet!',
  anleitung:'Noten fliegen im Takt auf den Ring zu. Tipp den Knopf genau, wenn eine Note im Ring ist – perfekt gibt 100, gut 50, Treffer in Serie geben Bonus. Wer ins Leere tippt, verliert Punkte.',
  schlechtester:0,
  bereich:[0,MAX_WERT],
  format:fmt,
  aufgabe,
  _punkteFuer:punkteFuer,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-rhythmus{--pcm-hg:radial-gradient(90% 40% at 50% 0%,rgba(255,79,160,.35),rgba(255,79,160,0) 70%),radial-gradient(80% 45% at 50% 100%,rgba(0,214,201,.3),rgba(0,214,201,0) 70%),linear-gradient(180deg,#2B1557 0%,#180F3D 60%,#0B1426 100%)}
.rh-oben{position:absolute;top:8px;left:12px;right:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;z-index:3;pointer-events:none}
.rh-punkte{font-family:var(--font-display,${H.SCHRIFT});font-size:30px;line-height:1;color:#FFC53D;text-shadow:0 3px 0 #6E4600;font-variant-numeric:tabular-nums}
.rh-serie{min-width:96px;text-align:center;padding:6px 12px;border-radius:12px;background:rgba(0,0,0,.38);border:2px solid rgba(255,255,255,.14);font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}
.rh-serie.heiss{border-color:#FF8A3D;color:#FFB36B;box-shadow:0 0 14px rgba(255,138,61,.45)}
.rh-knopf{position:absolute;left:14px;right:14px;bottom:calc(12px + env(safe-area-inset-bottom,0px));height:88px;z-index:3;font-size:30px;
 background:radial-gradient(120% 140% at 50% 0%,#FF7BBE 0%,#FF4FA0 45%,#C21F72 100%);border:3px solid rgba(255,255,255,.25)}
.rh-knopf.puls{box-shadow:0 6px 0 rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.35),0 0 26px rgba(255,79,160,.75)}`);

    const L=s.leinwand();
    const oben=H.el('div','rh-oben',s.feld);
    const punkteEl=H.el('div','rh-punkte',oben,'0');
    const serieEl=H.el('div','rh-serie',oben,'Serie 0');
    const knopf=H.el('div','pcm-knopf rh-knopf',s.feld,'🥁 TIPP!');

    const noten=A.noten.map(n=>({t:n.t,achtel:n.achtel,urteil:'',tU:0}));
    let phase='start';            // start | spiel | aus
    let tStart=0,ts=0,punkte=0,serie=0,besteSerie=0,perfekt=0,gut=0;
    let naechsterSchlag=0,letzterSchlag=-9,schlagNr=-1,abschnittNr=0,ersteOffene=0;
    let urteilAnzeige=null;       // {text,unter,farbe,t0}
    let tSchlecht=-9,tTreffer=-9,knopfAus=0;
    s.notwert=()=>Math.max(0,Math.round(punkte));

    const zeigeKopf=()=>{
      punkteEl.textContent=H.zahl(punkte,0);
      serieEl.textContent=(serie>=5?'🔥 ':'')+'Serie '+serie;
      serieEl.classList.toggle('heiss',serie>=5);
      s.info(H.zahl(punkte,0)+' P');
    };
    const anzeigen=(text,farbe,unter)=>{urteilAnzeige={text,farbe,unter:unter||'',t0:s.jetzt()}};
    const frueh=d=>d<0?'zu früh':'zu spät';

    function treffer(n,urteil,abw){
      n.urteil=urteil;n.tU=s.jetzt();
      punkte+=punkteFuer(urteil,serie);serie++;besteSerie=Math.max(besteSerie,serie);tTreffer=n.tU;
      if(urteil==='perfekt'){perfekt++;anzeigen('PERFEKT!','#3DDC97')}
      else{gut++;anzeigen('GUT','#FFC53D',frueh(abw))}
      if(serie%10===0){s.ton('super');s.vibrieren(40);s.ansage(serie+'er Serie! 🔥',{klein:true,farbe:'#FF8A3D',ms:900})}
      else s.ton('tipp');
      zeigeKopf();
    }
    function daneben(text,unter,strafe){
      serie=0;if(strafe)punkte=Math.max(0,punkte-STRAFE);
      anzeigen(text,'#FF6B57',unter);
      const nun=s.jetzt();if(nun-tSchlecht>700){tSchlecht=nun;s.ton('schlecht')}
      s.vibrieren(30);zeigeKopf();
    }
    function tippen(e){
      knopf.classList.add('druck');knopfAus=s.jetzt()+90;
      if(phase!=='spiel')return;
      const nun=s.jetzt();
      const zeit=e&&e.timeStamp>0&&Math.abs(e.timeStamp-nun)<500?e.timeStamp:nun;   // genauer Zeitpunkt des Tippens
      const tt=(zeit-tStart)/1000;
      let beste=null,bd=9;
      for(let i=ersteOffene;i<noten.length;i++){
        const n=noten[i];if(n.t-tt>FANG)break;
        if(n.urteil)continue;
        const d=Math.abs(n.t-tt);if(d<=FANG&&d<bd){bd=d;beste=n}
      }
      if(!beste){daneben('DANEBEN','−'+STRAFE+' Punkte',true);return}
      const abw=tt-beste.t;
      if(bd<=PERFEKT)treffer(beste,'perfekt',abw);
      else if(bd<=GUT)treffer(beste,'gut',abw);
      else{beste.urteil='daneben';beste.tU=nun;daneben('DANEBEN',frueh(abw),false)}
    }
    s.zeiger(s.feld,{runter(p,n,e){tippen(e)}},{leertaste:true});

    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();
      const w=Math.max(0,Math.round(punkte));
      const quote=noten.length?(perfekt+gut)/noten.length:0;
      s.ende(w,{titel:quote>=0.9?'Taktgefühl! 🥁':quote>=0.65?'Groovy! 🎶':quote>=0.35?'Holprig …':'Aus dem Takt!',
        text:fmt(w),unter:perfekt+' perfekt · '+gut+' gut · beste Serie '+besteSerie,gut:w>0});
    }
    let uhr={stopp(){}};

    /* ---------- Zeichnen ---------- */
    const KNOPF_H=88,KNOPF_UNTEN=12;
    function masse(){
      const b=L.b,h=L.h;
      const yHit=Math.max(160,h-KNOPF_UNTEN-KNOPF_H-58),yTop=62;
      return {b,h,yHit,yTop,x:b/2,bahn:Math.min(136,b*0.36),R:Math.min(36,b*0.09)};
    }
    const yVon=(M,tNote)=>M.yHit-(tNote-ts)/VORLAUF*(M.yHit-M.yTop);
    function zeichne(dt,nun){
      if(phase==='spiel'){
        ts=(nun-tStart)/1000;
        /* Schläge: Ton + Puls */
        while(naechsterSchlag<A.schlaege.length&&A.schlaege[naechsterSchlag]<=ts){
          letzterSchlag=A.schlaege[naechsterSchlag];naechsterSchlag++;schlagNr++;s.ton('tick');
          knopf.classList.add('puls');knopfAus=Math.max(knopfAus,nun+110);
        }
        /* Abschnitte ansagen, sobald ihre ersten Noten oben auftauchen */
        while(abschnittNr<A.abschnitte.length&&A.abschnitte[abschnittNr].t-VORLAUF*0.7<=ts){
          const a=A.abschnitte[abschnittNr++];
          if(a.art==='pause')s.ansage('Pause – Takt halten!',{klein:true,farbe:'#00D6C9',ms:1100});
          else if(a.art==='spiel'&&a.neu>0)s.ansage('Schneller! ⏩',{klein:true,farbe:'#FFC53D',ms:900});
          else if(a.art==='spiel'&&a.neu<0)s.ansage('Langsamer …',{klein:true,farbe:'#00D6C9',ms:900});
          else if(a.art==='spiel'&&abschnittNr>2&&A.abschnitte[abschnittNr-2].art==='pause')s.ansage('Weiter!',{klein:true,farbe:'#3DDC97',ms:800});
        }
        /* verpasste Noten */
        while(ersteOffene<noten.length&&(noten[ersteOffene].urteil||ts>noten[ersteOffene].t+GUT)){
          const n=noten[ersteOffene];
          if(!n.urteil){n.urteil='verpasst';n.tU=nun;if(serie>0){serie=0;zeigeKopf()}anzeigen('VERPASST','rgba(255,255,255,.7)')}
          ersteOffene++;
        }
      }
      if(knopfAus&&nun>=knopfAus){knopf.classList.remove('druck','puls');knopfAus=0}

      const ctx=L.ctx,M=masse(),{b,h,yHit,yTop,x,bahn,R}=M;
      ctx.clearRect(0,0,b,h);
      const puls=Math.exp(-Math.max(0,ts-letzterSchlag)*7)*(phase==='spiel'&&schlagNr>=0?1:0);
      const beatFarbe=FARBEN[((schlagNr%4)+4)%4];

      /* Boden-Glühen im Takt */
      if(puls>0.02){const g=ctx.createRadialGradient(x,yHit,10,x,yHit,b*0.8);g.addColorStop(0,beatFarbe);g.addColorStop(1,'rgba(0,0,0,0)');
        ctx.globalAlpha=0.18*puls;ctx.fillStyle=g;ctx.fillRect(0,0,b,h);ctx.globalAlpha=1}

      /* Lichtorgel links und rechts */
      const lampen=4,lr=Math.max(8,Math.min(15,(b-bahn)/2*0.13));
      for(const seite of [-1,1]){
        const lx=x+seite*(bahn/2+(b-bahn)/4);
        for(let i=0;i<lampen;i++){
          const ly=H.lerp(yTop+40,yHit-10,i/(lampen-1));
          const an=phase==='spiel'&&schlagNr>=0&&(schlagNr%4)===(seite<0?i:lampen-1-i);
          ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.arc(lx,ly,rr(lr+5),0,TAU);ctx.fill();
          ctx.save();
          if(an){ctx.shadowColor=FARBEN[i];ctx.shadowBlur=24*puls+6}
          ctx.globalAlpha=an?0.35+0.65*puls:0.22;ctx.fillStyle=FARBEN[i];
          ctx.beginPath();ctx.arc(lx,ly,rr(lr),0,TAU);ctx.fill();ctx.restore();
        }
      }

      /* Bahn */
      ctx.fillStyle='rgba(8,6,28,.5)';H.rundRechteck(ctx,x-bahn/2,yTop-8,bahn,yHit-yTop+R+30,18);ctx.fill();
      ctx.strokeStyle='rgba(255,79,160,.45)';ctx.lineWidth=2;ctx.stroke();
      /* Taktlinien: scrollen mit den Schlägen, jeder 4. kräftiger */
      for(let i=0;i<A.schlaege.length;i++){
        const y=yVon(M,A.schlaege[i]);if(y<yTop-4)break;if(y>yHit+R+16)continue;
        const takt=i%4===0;ctx.strokeStyle=takt?'rgba(255,255,255,.28)':'rgba(255,255,255,.1)';ctx.lineWidth=takt?3:1.5;
        ctx.beginPath();ctx.moveTo(x-bahn/2+8,y);ctx.lineTo(x+bahn/2-8,y);ctx.stroke();
      }

      /* Trefferlinie + Ring (pulsiert auf jedem Schlag) */
      const flash=Math.exp(-Math.max(0,(nun-tTreffer)/1000)*6);
      ctx.save();ctx.shadowColor=beatFarbe;ctx.shadowBlur=10+20*puls;
      ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(x-bahn/2-10,yHit);ctx.lineTo(x-R-6,yHit);ctx.moveTo(x+R+6,yHit);ctx.lineTo(x+bahn/2+10,yHit);ctx.stroke();
      ctx.strokeStyle=flash>0.05?'rgba(61,220,151,'+(0.5+0.5*flash).toFixed(3)+')':beatFarbe;ctx.lineWidth=5+4*puls;
      ctx.beginPath();ctx.arc(x,yHit,rr(R+4+puls*9),0,TAU);ctx.stroke();ctx.restore();
      ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.arc(x,yHit,rr(R),0,TAU);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,yHit,rr(GUT/VORLAUF*(yHit-yTop)),0,TAU);ctx.stroke();
      /* Zählzeit 1–4 im Ring */
      if(phase==='spiel'&&schlagNr>=0){
        ctx.font=Math.round(R*0.9)+'px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='rgba(255,255,255,'+(0.25+0.6*puls).toFixed(3)+')';ctx.fillText(String(schlagNr%4+1),x,yHit+2);
      }

      /* Noten */
      for(let i=Math.max(0,ersteOffene-6);i<noten.length;i++){
        const n=noten[i],y=yVon(M,n.t);
        if(y<yTop-30)break;
        const nr=n.achtel?R*0.5:R*0.68;
        if(n.urteil==='perfekt'||n.urteil==='gut'){   // Treffer: Ring platzt
          const u=(nun-n.tU)/380;if(u>=1)continue;
          ctx.strokeStyle=n.urteil==='perfekt'?'rgba(61,220,151,'+(1-u).toFixed(3)+')':'rgba(255,197,61,'+(1-u).toFixed(3)+')';
          ctx.lineWidth=5*(1-u)+1;ctx.beginPath();ctx.arc(x,yHit,rr(nr+u*R*1.4),0,TAU);ctx.stroke();continue;
        }
        if(y>h+30)continue;
        if(n.urteil){ctx.globalAlpha=Math.max(0,0.45-(nun-n.tU)/1400);if(ctx.globalAlpha<=0){ctx.globalAlpha=1;continue}}
        const farbe=n.urteil?'#8A86A8':n.achtel?'#00D6C9':'#FF4FA0';
        ctx.save();if(!n.urteil){ctx.shadowColor=farbe;ctx.shadowBlur=14}
        ctx.fillStyle=farbe;ctx.beginPath();ctx.arc(x,y,rr(nr),0,TAU);ctx.fill();ctx.restore();
        ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(x-nr*0.3,y-nr*0.3,rr(nr*0.32),0,TAU);ctx.fill();
        ctx.globalAlpha=1;
      }

      /* Urteil über dem Ring */
      if(urteilAnzeige){
        const u=(nun-urteilAnzeige.t0)/650;
        if(u>=1)urteilAnzeige=null;
        else{
          const sk=u<0.15?0.6+u/0.15*0.5:1.1-Math.min(0.1,(u-0.15));
          ctx.save();ctx.translate(x,yHit-R-46);ctx.scale(sk,sk);ctx.globalAlpha=u>0.7?(1-u)/0.3:1;
          ctx.font='30px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.55)';ctx.strokeText(urteilAnzeige.text,0,0);
          ctx.fillStyle=urteilAnzeige.farbe;ctx.fillText(urteilAnzeige.text,0,0);
          if(urteilAnzeige.unter){ctx.font='900 15px '+H.SCHRIFT;ctx.strokeText(urteilAnzeige.unter,0,24);ctx.fillStyle='#fff';ctx.fillText(urteilAnzeige.unter,0,24)}
          ctx.restore();
        }
      }
      /* Einzählen-Hinweis */
      if(phase==='spiel'&&noten.length&&ts<noten[0].t-VORLAUF*0.8){
        ctx.font='900 17px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='rgba(255,255,255,.85)';
        ctx.fillText('Hör auf den Takt … 1 · 2 · 3 · 4',b/2,yTop+60);
      }
    }
    s.schleife(zeichne);

    zeigeKopf();
    s.countdown(()=>{
      phase='spiel';tStart=s.jetzt();ts=0;
      uhr=s.uhr(DAUER,fertigMachen);
    });
    return {stopp:s.stopp};
  },

  /* Bot: spielt jede Note der echten Aufgabe mit Zeitfehler. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const sd=0.028+(1-k)*0.072,versatz=(1-k)*0.03,auslass=0.015+(1-k)*0.155,leer=0.005+(1-k)*0.05;
    let punkte=0,serie=0;
    for(const n of A.noten){
      const z=r(),a=r(),f=H.normal(r);
      if(z<leer){punkte=Math.max(0,punkte-STRAFE);serie=0}
      if(a<auslass){serie=0;continue}
      const d=Math.abs(f*sd+versatz);
      if(d>GUT){serie=0;continue}
      punkte+=punkteFuer(d<=PERFEKT?'perfekt':'gut',serie);serie++;
    }
    return Math.round(H.klemm(punkte,0,MAX_WERT));
  }
};
PCM.registrieren(DEF);
})(this);
