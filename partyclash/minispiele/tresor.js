/* ==========================================================================
   PARTYCLASH · MINISPIEL „TRESORKNACKEN“ 🔐 (minispiele/tresor.js)
   --------------------------------------------------------------------------
   Was:       Ein großes Zahlenschloss (Drehscheibe 0–39) an einer Tresortür.
              Oben steht der Code aus 3 Zahlen (aus dem Seed, für alle gleich).
              Wie beim echten Tresor abwechselnd RECHTS – LINKS – RECHTS
              drehen, bis die Zahl unter der Marke ▼ steht, und dort 0,4 s
              stehen bleiben → die Zahl rastet ein (Klick + Vibration).
   Steuerung: Finger irgendwo auflegen und im Kreis um die Mitte der Scheibe
              ziehen (am besten außen am Rand). Rechts = im Uhrzeigersinn ↻,
              dabei steigen die Zahlen. Links ↺ = Zahlen fallen.
   Richtung:  Zählt nur, wenn man in der verlangten Richtung auf die Zahl
              gedreht hat (letzte Zahländerung in Pfeilrichtung). Wer drüber
              hinausdreht und zurückdreht, kommt aus der falschen Richtung →
              einmal weiter herum oder kurz zurück und wieder vor.
   Wertung:   NIEDRIG ist besser.
              Offen          → Zeit in ms seit LOS (höchstens 30 000).
              Nicht offen    → NICHT (40 000) + JE_FEHLT (10 000) × fehlende
              Zahlen. Jedes Öffnen ist besser als jedes Nicht-Öffnen, mehr
              geknackte Zahlen sind besser (0 Zahlen = 70 000 = schlechtester).
   Dauer:     30 s.
   Töne:      countdown, los, tipp (Raste beim Drehen, gedrosselt), gut (Zahl
              eingerastet), schlecht (falsche Richtung), super (Tresor offen),
              tick (letzte 3 s), ende.
   Bot:       dreht mit 16 (schwach) bis 40 (stark) Zahlen pro Sekunde, braucht
              Reaktionszeit und dreht manchmal drüber (schwach öfter) – dann
              kostet das Zurück-und-wieder-vor extra Zeit.

   SO ÄNDERST DU …
     … die Länge des Codes:   RICHTUNGEN (je Zahl +1 = rechts, −1 = links).
     … wie weit man dreht:    WEG_MIN / WEG_MAX (Zahlen je Schritt).
     … wie lange man halten muss: HALTEN_MS.
     … wie leicht eine Zahl „hängen bleibt“: HYSTERESE (Anteil einer Raste).
     … die Strafwerte:        NICHT / JE_FEHLT (NICHT muss > DAUER·1000 bleiben).
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='tresor';
const DAUER=30;
const ZAHLEN=40;                 // Scheibe 0 … 39
const RICHTUNGEN=[1,-1,1];       // rechts, links, rechts
const WEG_MIN=10,WEG_MAX=30;     // so viele Zahlen dreht man je Schritt
const HALTEN_MS=400;             // so lange auf der Zahl stehen bleiben
const HYSTERESE=0.62;            // erst ab 0,62 Rasten springt die Anzeige weiter (kein Flackern)
const NICHT=40000,JE_FEHLT=10000;
const SCHLECHTESTER=NICHT+JE_FEHLT*RICHTUNGEN.length;
const TAU=Math.PI*2,RASTE=TAU/ZAHLEN;
const MITTE_MIN=26;              // px – näher an der Mitte wird der Winkel ignoriert
const rr=x=>Math.max(0.1,x);
const mod=(a,n)=>((a%n)+n)%n;

/* Aufgabe: Startzahl, Code und Weg je Schritt (in Pfeilrichtung). Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const start=H.ganz(r,0,ZAHLEN-1);
  const code=[],wege=[];let pos=start;
  for(const dir of RICHTUNGEN){
    const w=H.ganz(r,WEG_MIN,WEG_MAX);
    pos=mod(pos+dir*w,ZAHLEN);code.push(pos);wege.push(w);
  }
  return {start,code,wege,richtungen:RICHTUNGEN.slice()};
}
/* Lage der Scheibe auf einer Fläche b × h (px): Mitte cx/cy, Radius R.
   Oben bleibt Platz für Code + Richtung, unten für den Hinweis. */
function masse(b,h){
  const oben=124,unten=52;
  const R=Math.max(90,Math.min(b/2-20,(h-oben-unten)/2-6));
  return {cx:b/2,cy:oben+Math.max(R+6,(h-oben-unten)/2),R};
}
const wertNicht=geknackt=>NICHT+JE_FEHLT*(RICHTUNGEN.length-geknackt);
function fmt(w){
  if(w<NICHT)return H.zahl(w/1000,1)+' s';
  const g=H.klemm(RICHTUNGEN.length-Math.round((w-NICHT)/JE_FEHLT),0,RICHTUNGEN.length);
  return g+'/'+RICHTUNGEN.length+' Zahlen';
}
const zz=n=>(n<10?'0':'')+n;

const DEF={
  id:ID,name:'Tresorknacken',emoji:'🔐',
  arten:['alle','team','einer'],
  dauer:DAUER,besser:'niedrig',
  regel:'Dreh das Schloss rechts – links – rechts auf die drei Zahlen!',
  anleitung:'Zieh den Finger im Kreis, um die Scheibe zu drehen. Dreh in Pfeilrichtung, bis die Zahl unter der Marke steht, und bleib kurz stehen, bis es klickt. Falsche Richtung zählt nicht – wer am schnellsten offen hat, gewinnt.',
  schlechtester:SCHLECHTESTER,
  bereich:[1000,SCHLECHTESTER],
  format:fmt,
  aufgabe,
  _masse:masse,
  _RASTE:RASTE,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-tresor{--pcm-hg:radial-gradient(80% 40% at 50% 55%,rgba(0,214,201,.18),rgba(0,214,201,0) 70%),radial-gradient(90% 35% at 50% 0%,rgba(255,197,61,.22),rgba(255,197,61,0) 70%),linear-gradient(180deg,#1E2A3E 0%,#141C2C 60%,#0B111C 100%)}
.tr-oben{position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:center;gap:10px;z-index:3;pointer-events:none}
.tr-zahl{width:84px;padding:6px 0 5px;border-radius:14px;text-align:center;background:rgba(0,0,0,.42);border:2px solid rgba(255,255,255,.14);transition:transform .15s}
.tr-zahl b{display:block;font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:30px;line-height:1;font-variant-numeric:tabular-nums;color:#fff}
.tr-zahl span{display:block;font-size:12px;font-weight:900;margin-top:3px;color:rgba(255,255,255,.7)}
.tr-zahl.jetzt{border-color:#FFC53D;transform:scale(1.08);box-shadow:0 0 16px rgba(255,197,61,.45)}
.tr-zahl.jetzt b{color:#FFC53D}
.tr-zahl.ok{border-color:#3DDC97}
.tr-zahl.ok b{color:#3DDC97}
.tr-richtung{position:absolute;top:78px;left:0;right:0;z-index:3;text-align:center;pointer-events:none;font-family:var(--font-display,${H.SCHRIFT});font-size:26px;line-height:1.1;text-shadow:0 3px 0 rgba(0,0,0,.45)}
.tr-richtung.rechts{color:#3FF2E4}
.tr-richtung.links{color:#FF8CC6}
.tr-richtung.offen{color:#3DDC97}`);

    const L=s.leinwand();
    const oben=H.el('div','tr-oben',s.feld);
    const kaesten=A.code.map((z,i)=>{const k=H.el('div','tr-zahl',oben);H.el('b','',k,zz(z));H.el('span','',k,A.richtungen[i]>0?'↻ rechts':'↺ links');return k});
    const richtungEl=H.el('div','tr-richtung',s.feld,'');

    let phase='start';            // start | spiel | aus
    let tStart=0,schritt=0;
    let rot=A.start*RASTE;        // Drehwinkel der Scheibe (Uhrzeigersinn positiv)
    let roh=A.start;              // angezeigte Zahl ohne mod (für die Richtung)
    let letzteRichtung=0,tAenderung=0,falschGemeldet=false;
    let winkelVor=null,fingerId=null,gedreht=false;
    let tKlick=-99,blitz=null,tuer=0;   // tuer: 0 zu … 1 offen (Animation)
    s.notwert=()=>wertNicht(schritt);

    const zahl=()=>mod(roh,ZAHLEN);
    function zeigeKopf(){
      kaesten.forEach((k,i)=>{k.classList.toggle('jetzt',phase!=='aus'&&i===schritt);k.classList.toggle('ok',i<schritt)});
      if(schritt>=A.code.length){richtungEl.className='tr-richtung offen';richtungEl.textContent='🔓 OFFEN!';}
      else{const r=A.richtungen[schritt]>0;richtungEl.className='tr-richtung '+(r?'rechts':'links');
        richtungEl.textContent=(r?'↻ RECHTS':'↺ LINKS')+' auf '+zz(A.code[schritt])}
      s.info('🔢 '+schritt+'/'+A.code.length);
    }

    /* Drehen: Winkeländerung um die Scheibenmitte aufsummieren. */
    function drehen(p){
      const M=masse(L.b,L.h),dx=p.x-M.cx,dy=p.y-M.cy;
      if(Math.hypot(dx,dy)<MITTE_MIN){winkelVor=null;return}
      const w=Math.atan2(dy,dx);
      if(winkelVor!==null){
        let d=w-winkelVor;if(d>Math.PI)d-=TAU;else if(d<-Math.PI)d+=TAU;
        rot+=d;
        const ziel=rot/RASTE;
        if(Math.abs(ziel-roh)>HYSTERESE){
          const neu=Math.round(ziel);
          if(neu!==roh){
            letzteRichtung=neu>roh?1:-1;roh=neu;tAenderung=s.jetzt();falschGemeldet=false;gedreht=true;
            const nun=s.jetzt();if(nun-tKlick>45){tKlick=nun;s.ton('tipp')}
          }
        }
      }
      winkelVor=w;
    }
    s.zeiger(s.feld,{
      runter(p,anzahl,e){
        if(phase==='aus')return;
        if(fingerId!==null&&anzahl>1)return;     // nur ein Finger dreht
        fingerId=e&&e.pointerId!==undefined?e.pointerId:1;winkelVor=null;drehen(p);
      },
      bewegen(p,e){
        if(phase!=='spiel'||fingerId===null)return;
        if(e&&e.pointerId!==undefined&&e.pointerId!==fingerId)return;
        drehen(p);
        if(gedreht)s.hinweis('');
      },
      hoch(p,anzahl,e){
        if(e&&e.pointerId!==undefined&&e.pointerId!==fingerId)return;
        fingerId=null;winkelVor=null;
      }
    });

    function einrasten(){
      schritt++;blitz={t0:s.jetzt(),farbe:'#3DDC97'};
      s.vibrieren(45);
      if(schritt>=A.code.length){geschafft();return}
      s.ton('gut');s.schwebe('Klick! ✓',L.b/2,masse(L.b,L.h).cy-masse(L.b,L.h).R*0.55,'#3DDC97');
      tAenderung=s.jetzt();falschGemeldet=true;   // gleich danach nicht „falsch“ melden
      zeigeKopf();
    }
    function geschafft(){
      if(phase==='aus')return;
      const w=Math.max(1000,Math.round(s.jetzt()-tStart));
      phase='aus';uhr.stopp();s.hinweis('');zeigeKopf();
      s.ton('super');s.blitz('rgba(255,197,61,.35)');
      s.ende(w,{titel:w<9000?'Meisterdieb! 💰':w<16000?'Tresor offen! 🔓':'Geknackt!',text:fmt(w),unter:'Code '+A.code.map(zz).join(' – '),gut:true});
    }
    function zeitUm(){
      if(phase==='aus')return;
      phase='aus';s.hinweis('');
      const w=wertNicht(schritt);
      s.ende(w,{titel:'Alarm! 🚨',text:fmt(w),unter:'Tresor bleibt zu',gut:false});
    }
    let uhr={stopp(){}};

    /* ---------- Zeichnen ---------- */
    s.schleife((dt,nun)=>{
      if(phase==='spiel'&&schritt<A.code.length){
        const ziel=A.code[schritt],still=nun-tAenderung;
        if(zahl()===ziel&&still>=HALTEN_MS){
          if(letzteRichtung===A.richtungen[schritt]&&gedreht)einrasten();
          else if(!falschGemeldet&&gedreht){falschGemeldet=true;s.ton('schlecht');s.vibrieren(80);blitz={t0:nun,farbe:'#FF4D6D'};
            s.ansage(A.richtungen[schritt]>0?'Falsch rum! ↻':'Falsch rum! ↺',{klein:true,farbe:'#FF6B57',ms:900})}
        }
      }
      if(phase==='aus'&&schritt>=A.code.length)tuer=Math.min(1,tuer+dt*1.6);

      const ctx=L.ctx,b=L.b,h=L.h,M=masse(b,h),{cx,cy,R}=M;
      ctx.clearRect(0,0,b,h);

      /* Tresortür (Stahlplatte mit Nieten) */
      const tw=Math.min(b-12,R*2+44),th=R*2+44;
      const tx=cx-tw/2,ty=cy-th/2;
      const offen=H.glatt(tuer);
      ctx.save();
      if(offen>0){ctx.translate(tx,0);ctx.scale(1-offen*0.75,1);ctx.translate(-tx,0)}
      const pg=ctx.createLinearGradient(tx,ty,tx+tw,ty+th);pg.addColorStop(0,'#5C6B80');pg.addColorStop(0.5,'#3A4658');pg.addColorStop(1,'#283242');
      ctx.fillStyle=pg;H.rundRechteck(ctx,tx,ty,tw,th,22);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=3;ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.28)';
      for(const [nx,ny] of [[tx+16,ty+16],[tx+tw-16,ty+16],[tx+16,ty+th-16],[tx+tw-16,ty+th-16]]){ctx.beginPath();ctx.arc(nx,ny,rr(5),0,TAU);ctx.fill()}
      ctx.restore();
      if(offen>0){   // Schätze hinter der Tür
        ctx.globalAlpha=offen;ctx.font=Math.round(R*0.5)+'px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText('💰',cx+R*0.25,cy-R*0.15);ctx.fillText('💎',cx-R*0.35,cy+R*0.35);ctx.fillText('🍾',cx+R*0.5,cy+R*0.45);ctx.globalAlpha=1;
      }
      if(offen<1){
        ctx.save();ctx.globalAlpha=1-offen;
        /* Haltefortschritt außen um die Scheibe */
        if(phase==='spiel'&&schritt<A.code.length&&zahl()===A.code[schritt]&&letzteRichtung===A.richtungen[schritt]&&gedreht){
          const u=H.klemm((nun-tAenderung)/HALTEN_MS,0,1);
          ctx.strokeStyle='#FFC53D';ctx.lineWidth=8;ctx.lineCap='round';ctx.shadowColor='#FFC53D';ctx.shadowBlur=14;
          ctx.beginPath();ctx.arc(cx,cy,rr(R+8),-Math.PI/2,-Math.PI/2+u*TAU);ctx.stroke();ctx.shadowBlur=0;
        }
        /* Blitz bei Klick / falscher Richtung */
        if(blitz){const u=(nun-blitz.t0)/500;if(u>=1)blitz=null;else{ctx.strokeStyle=blitz.farbe;ctx.globalAlpha=(1-u)*(1-offen);ctx.lineWidth=10*(1-u)+2;
          ctx.beginPath();ctx.arc(cx,cy,rr(R+8+u*18),0,TAU);ctx.stroke();ctx.globalAlpha=1-offen}}
        /* Außenring (Chrom) */
        const rg=ctx.createLinearGradient(cx-R,cy-R,cx+R,cy+R);rg.addColorStop(0,'#F4F7FB');rg.addColorStop(0.5,'#8E9BB0');rg.addColorStop(1,'#E1E7EF');
        ctx.fillStyle=rg;ctx.beginPath();ctx.arc(cx,cy,rr(R),0,TAU);ctx.fill();
        /* Scheibe */
        const sg=ctx.createRadialGradient(cx,cy-R*0.3,R*0.1,cx,cy,R);sg.addColorStop(0,'#2D3446');sg.addColorStop(1,'#141826');
        ctx.fillStyle=sg;ctx.beginPath();ctx.arc(cx,cy,rr(R*0.92),0,TAU);ctx.fill();
        /* Rasten und Zahlen: Zahl n steht bei −90° + rot − n·RASTE */
        const ziel=schritt<A.code.length?A.code[schritt]:-1;
        ctx.textAlign='center';ctx.textBaseline='middle';
        for(let n=0;n<ZAHLEN;n++){
          const w=-Math.PI/2+rot-n*RASTE,cs=Math.cos(w),sn=Math.sin(w);
          const lang=n%5===0,istZiel=n===ziel&&phase==='spiel';
          ctx.strokeStyle=istZiel?'#FFC53D':lang?'#F5F0E6':'rgba(245,240,230,.55)';ctx.lineWidth=istZiel?4:lang?3:1.5;
          ctx.beginPath();ctx.moveTo(cx+cs*R*0.9,cy+sn*R*0.9);ctx.lineTo(cx+cs*R*(lang||istZiel?0.79:0.84),cy+sn*R*(lang||istZiel?0.79:0.84));ctx.stroke();
          const fs=Math.round(R*(lang||istZiel?0.11:0.075));
          if(lang||istZiel||R>130){
            ctx.font=(lang||istZiel?'':'900 ')+fs+'px '+H.SCHRIFT;ctx.fillStyle=istZiel?'#FFC53D':lang?'#F5F0E6':'rgba(245,240,230,.6)';
            if(istZiel){ctx.save();ctx.shadowColor='#FFC53D';ctx.shadowBlur=12}
            ctx.fillText(String(n),cx+cs*R*0.67,cy+sn*R*0.67);
            if(istZiel)ctx.restore();
          }
        }
        /* Griffmulden (drehen mit) */
        for(let k=0;k<8;k++){const w=rot+k*TAU/8;ctx.fillStyle='rgba(255,255,255,.06)';ctx.beginPath();ctx.arc(cx+Math.cos(w)*R*0.47,cy+Math.sin(w)*R*0.47,rr(R*0.06),0,TAU);ctx.fill()}
        /* Mitte mit großer Zahl */
        const passt=zahl()===ziel;
        ctx.fillStyle=passt?'#1E3A2E':'#232A3A';ctx.beginPath();ctx.arc(cx,cy,rr(R*0.36),0,TAU);ctx.fill();
        ctx.strokeStyle=passt?'#3DDC97':'rgba(255,255,255,.25)';ctx.lineWidth=3;ctx.stroke();
        ctx.font=Math.round(R*0.34)+'px '+H.SCHRIFT;ctx.fillStyle=passt?'#3DDC97':'#fff';ctx.fillText(zz(zahl()),cx,cy+2);
        /* Marke oben */
        ctx.fillStyle='#FF4D6D';ctx.beginPath();ctx.moveTo(cx-13,cy-R-20);ctx.lineTo(cx+13,cy-R-20);ctx.lineTo(cx,cy-R+2);ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=2;ctx.stroke();
        ctx.restore();
      }
    });

    zeigeKopf();
    s.hinweis('Im Kreis ziehen ↻ ↺');
    s.countdown(()=>{
      phase='spiel';tStart=s.jetzt();tAenderung=tStart;
      uhr=s.uhr(DAUER,zeitUm,{ticken:true});
    });
    return {stopp:s.stopp};
  },

  /* Bot: je Zahl Reaktion + Drehen (Weg / Tempo) + Halten; manchmal drüber
     gedreht → zurück und wieder vor (Zusatzweg + Reaktion). */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const tempo=16+24*k,reakt=0.3+(1-k)*0.55,drueber=0.08+(1-k)*0.3;
    let t=0.2+(1-k)*0.4,geknackt=0;
    for(let i=0;i<A.code.length;i++){
      const z=r(),u=r(),v=r();
      t+=reakt*(0.8+u*0.4)+A.wege[i]/tempo+HALTEN_MS/1000+(1-k)*0.25*v;
      if(z<drueber){const zuviel=1+Math.floor(u*3);t+=0.5+(1-k)*0.4+(2*zuviel+2)/tempo+HALTEN_MS/1000*0.5}
      if(t>DAUER)break;
      geknackt++;
    }
    if(geknackt>=A.code.length&&t<=DAUER)return Math.max(1000,Math.round(t*1000));
    return wertNicht(geknackt);
  }
};
PCM.registrieren(DEF);
})(this);
