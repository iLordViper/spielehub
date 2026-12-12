/* ==========================================================================
   PARTYCLASH · MINISPIEL „FINGERLABYRINTH“ 🌀 (minispiele/fingerlabyrinth.js)
   --------------------------------------------------------------------------
   Was:       Ein Labyrinth aus 5 × 7 Feldern (aus dem Seed, für alle gleich).
              Finger unten auf START legen und – ohne loszulassen und ohne
              Wand – bis zum 🍺 oben ziehen. Unterwegs liegen zwei Sterne
              (Kontrollpunkte) auf dem Lösungsweg.
   Labyrinth: „perfektes“ Labyrinth (Tiefensuche mit Zurückgehen) → zwischen
              zwei Feldern gibt es genau einen Weg, also immer lösbar. Start
              in der unteren Reihe, Ziel = Feld der oberen Reihe, das am
              weitesten vom Start weg ist. Sterne bei 1/3 und 2/3 des Weges.
   Fehler:    Wand berührt (Fingerpunkt mit Radius FINGER_ANTEIL · Feld) oder
              Finger losgelassen → zurück zum letzten erreichten Kontrollpunkt
              (anfangs START) und SPERRE_MS Zwangspause (= kleine Zeitstrafe).
              Danach den Finger dort wieder auflegen.
   Wertung:   NIEDRIG ist besser.
              Geschafft      → Zeit in ms seit LOS (höchstens 40 000).
              Nicht geschafft → NICHT (50 000) + 1000 × (Felder, die vom besten
              erreichten Feld noch bis zum Ziel fehlen). Damit ist jedes
              Schaffen besser als jedes Nicht-Schaffen, und wer weiter kam,
              liegt vorn.
   Dauer:     40 s.
   Bot:       geht den Lösungsweg Feld für Feld (stark ≈ 0,32 s pro Feld,
              schwach ≈ 0,77 s) und macht ab und zu einen Fehler (stark 1,5 %,
              schwach 10,5 % pro Feld) → zurück zum Kontrollpunkt + Sperre.
   Töne:      countdown, los, tipp (Finger aufgelegt), gut (Stern erreicht),
              schlecht (Wand / losgelassen), super (Ziel), tick, ende.

   SO ÄNDERST DU …
     … die Größe:          SPALTEN / ZEILEN (Felder werden dann kleiner!
                           Bei 360 px Breite sollte ein Feld ≥ 60 px bleiben).
     … wie eng es ist:     WAND_ANTEIL (Wanddicke) und FINGER_ANTEIL (Radius
                           des Fingerpunkts, beides Anteil der Feldgröße).
     … die Strafe:         SPERRE_MS.
     … die Zeit:           DAUER (dann auch NICHT > DAUER·1000 lassen).
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='fingerlabyrinth';
const SPALTEN=5,ZEILEN=7;
const DAUER=40;
const SPERRE_MS=900;          // Zwangspause nach einem Fehler
const WAND_ANTEIL=0.11;       // Wanddicke als Anteil der Feldgröße
const FINGER_ANTEIL=0.14;     // Radius des Fingerpunkts als Anteil der Feldgröße
const NICHT=50000;            // Grundwert „nicht geschafft“ (muss > DAUER·1000 sein)
const SCHLECHTESTER=99000;
const TAU=Math.PI*2;
const rr=x=>Math.max(0.1,x);

/* Offene Nachbarn einer Zelle. rechts[i]=1: Wand östlich von i,
   unten[i]=1: Wand südlich von i. */
function nachbarn(i,A){
  const x=i%A.spalten,y=(i/A.spalten)|0,n=[];
  if(x>0&&!A.rechts[i-1])n.push(i-1);
  if(x<A.spalten-1&&!A.rechts[i])n.push(i+1);
  if(y>0&&!A.unten[i-A.spalten])n.push(i-A.spalten);
  if(y<A.zeilen-1&&!A.unten[i])n.push(i+A.spalten);
  return n;
}
/* Breitensuche: Abstand jeder Zelle von „von“ (in Feldern) + Vorgänger. */
function abstaende(von,A){
  const n=A.spalten*A.zeilen,d=new Array(n).fill(-1),vor=new Array(n).fill(-1);
  d[von]=0;const q=[von];
  for(let k=0;k<q.length;k++){const c=q[k];for(const z of nachbarn(c,A))if(d[z]<0){d[z]=d[c]+1;vor[z]=c;q.push(z)}}
  return {d,vor};
}
/* Aufgabe: Labyrinth, Start, Ziel, Lösungsweg, Kontrollpunkte und für jede
   Zelle den Abstand zum Ziel (für „wie weit gekommen“). Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID),n=SPALTEN*ZEILEN;
  const A={spalten:SPALTEN,zeilen:ZEILEN,rechts:new Array(n).fill(1),unten:new Array(n).fill(1)};
  const da=new Array(n).fill(false);
  const start=(ZEILEN-1)*SPALTEN+H.ganz(r,0,SPALTEN-1);
  const stapel=[start];da[start]=true;
  while(stapel.length){
    const c=stapel[stapel.length-1],x=c%SPALTEN,y=(c/SPALTEN)|0,frei=[];
    if(x>0&&!da[c-1])frei.push(c-1);
    if(x<SPALTEN-1&&!da[c+1])frei.push(c+1);
    if(y>0&&!da[c-SPALTEN])frei.push(c-SPALTEN);
    if(y<ZEILEN-1&&!da[c+SPALTEN])frei.push(c+SPALTEN);
    if(!frei.length){stapel.pop();continue}
    const z=H.wahl(r,frei);
    if(z===c+1)A.rechts[c]=0;else if(z===c-1)A.rechts[z]=0;else if(z===c+SPALTEN)A.unten[c]=0;else A.unten[z]=0;
    da[z]=true;stapel.push(z);
  }
  const vs=abstaende(start,A);
  let ziel=0;for(let x=1;x<SPALTEN;x++)if(vs.d[x]>vs.d[ziel])ziel=x;
  const loesung=[];for(let c=ziel;c!==-1;c=vs.vor[c])loesung.push(c);loesung.reverse();
  A.start=start;A.ziel=ziel;A.loesung=loesung;
  A.kontroll=[loesung[Math.round((loesung.length-1)/3)],loesung[Math.round((loesung.length-1)*2/3)]];
  A.abstand=abstaende(ziel,A).d;
  return A;
}
/* Maße auf einer Fläche b × h (px): Feldgröße c, Ursprung ox/oy, Wanddicke t,
   Fingerradius fr. Unten bleibt Platz für den Hinweis. */
function masse(b,h){
  const rand=10,unten=44;
  const c=Math.max(30,Math.min(84,(b-2*rand)/SPALTEN,(h-rand-unten)/ZEILEN));
  return {c,ox:(b-c*SPALTEN)/2,oy:Math.max(rand,(h-unten-c*ZEILEN)/2),t:Math.max(5,c*WAND_ANTEIL),fr:c*FINGER_ANTEIL};
}
const mitte=(M,i)=>({x:M.ox+(i%SPALTEN+0.5)*M.c,y:M.oy+(((i/SPALTEN)|0)+0.5)*M.c});
function zelleVon(M,x,y){
  const cx=Math.floor((x-M.ox)/M.c),cy=Math.floor((y-M.oy)/M.c);
  return cx<0||cy<0||cx>=SPALTEN||cy>=ZEILEN?-1:cy*SPALTEN+cx;
}
/* Alle Wände als Rechtecke [x,y,b,h] (um die halbe Dicke verbreitert). */
function waende(A,M){
  const W=[],t=M.t,h2=t/2,{c,ox,oy}=M;
  const lin=(x1,y1,x2,y2)=>W.push([Math.min(x1,x2)-h2,Math.min(y1,y2)-h2,Math.abs(x2-x1)+t,Math.abs(y2-y1)+t]);
  lin(ox,oy,ox+SPALTEN*c,oy);lin(ox,oy+ZEILEN*c,ox+SPALTEN*c,oy+ZEILEN*c);
  lin(ox,oy,ox,oy+ZEILEN*c);lin(ox+SPALTEN*c,oy,ox+SPALTEN*c,oy+ZEILEN*c);
  for(let i=0;i<SPALTEN*ZEILEN;i++){
    const x=i%SPALTEN,y=(i/SPALTEN)|0;
    if(x<SPALTEN-1&&A.rechts[i])lin(ox+(x+1)*c,oy+y*c,ox+(x+1)*c,oy+(y+1)*c);
    if(y<ZEILEN-1&&A.unten[i])lin(ox+x*c,oy+(y+1)*c,ox+(x+1)*c,oy+(y+1)*c);
  }
  return W;
}
function beruehrt(W,x,y,fr){
  for(const [rx,ry,rb,rh] of W){
    const dx=Math.max(rx-x,0,x-rx-rb),dy=Math.max(ry-y,0,y-ry-rh);
    if(dx*dx+dy*dy<fr*fr)return true;
  }
  return false;
}
const wertNicht=rest=>NICHT+1000*rest;
function fmt(w){
  if(w<NICHT)return H.zahl(w/1000,2)+' s';
  if(w>=SCHLECHTESTER)return 'nicht geschafft';
  const n=Math.round((w-NICHT)/1000);
  return '✗ noch '+n+(n===1?' Feld':' Felder');
}

const DEF={
  id:ID,name:'Fingerlabyrinth',emoji:'🌀',
  arten:['alle','duell'],
  dauer:DAUER,besser:'niedrig',
  regel:'Zieh den Finger durchs Labyrinth zum Bier – ohne Wand!',
  anleitung:'Leg den Finger auf START und zieh ihn bis zum 🍺, ohne loszulassen. Wand berührt oder losgelassen: zurück zum letzten Stern. Die schnellste Zeit gewinnt.',
  schlechtester:SCHLECHTESTER,
  bereich:[0,SCHLECHTESTER],
  format:fmt,
  aufgabe,
  _masse:masse,
  _mitte:mitte,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-fingerlabyrinth{--pcm-hg:radial-gradient(90% 40% at 50% 0%,rgba(124,92,255,.4),rgba(124,92,255,0) 70%),radial-gradient(80% 40% at 50% 100%,rgba(0,214,201,.25),rgba(0,214,201,0) 70%),linear-gradient(180deg,#1E1450 0%,#130E36 60%,#0A1222 100%)}`);
    const L=s.leinwand();

    let phase='start';            // start | warten | ziehen | sperre | aus
    let tStart=0,stufe=0,fehler=0,minRest=A.abstand[A.start];
    let fingerId=null,pos=null,zelle=-1;
    let spur=[];                  // gezogener Weg seit dem letzten Kontrollpunkt
    let knall=null;               // {x,y,t0} – wo die Wand berührt wurde
    const erreicht=[];            // Zeitpunkte, an denen die Sterne erreicht wurden
    let M=masse(L.b,L.h),W=waende(A,M);
    s.notwert=()=>wertNicht(minRest);
    const zeigeInfo=()=>s.info('⭐ '+stufe+'/2'+(fehler?'  ✗ '+fehler:''));

    const wiederZelle=()=>stufe===0?A.start:A.kontroll[stufe-1];
    function warten(){
      phase='warten';pos=null;spur=[];fingerId=null;
      s.hinweis(stufe===0?'Finger auf START legen 👇':'Finger auf den ⭐ legen 👇');
    }
    function fehlerMachen(grund,x,y){
      if(phase!=='ziehen')return;
      phase='sperre';fehler++;fingerId=null;spur=[];
      if(grund==='wand')knall={x,y,t0:s.jetzt()};
      s.ton('schlecht');s.vibrieren(120);s.wackeln();s.blitz('rgba(255,77,109,.35)');
      s.ansage(grund==='wand'?'Wand!':'Losgelassen!',{klein:true,farbe:'#FF6B57',ms:800});
      s.hinweis('');zeigeInfo();
      s.nach(SPERRE_MS,()=>{if(phase==='sperre')warten()});
    }
    function betreten(i){
      zelle=i;
      if(A.abstand[i]<minRest)minRest=A.abstand[i];
      if(stufe<2&&i===A.kontroll[stufe]){
        stufe++;erreicht.push(s.jetzt());zeigeInfo();
        const m=mitte(M,i);s.ton('gut');s.vibrieren(30);s.schwebe('⭐ Kontrollpunkt',H.klemm(m.x,90,L.b-90),Math.max(24,m.y-34),'#FFC53D');
      }
      if(i===A.ziel)geschafft();
    }
    function geschafft(){
      if(phase==='aus')return;
      const w=Math.max(1,Math.round(s.jetzt()-tStart));
      phase='aus';uhr.stopp();s.hinweis('');s.ton('super');s.blitz('rgba(255,197,61,.35)');
      s.ende(w,{titel:w<12000?'Blitzfinger! ⚡':w<22000?'Durch! 🍺':'Geschafft!',text:fmt(w),
        unter:fehler?fehler+' Fehler':'ohne Fehler!',gut:true});
    }
    function zeitUm(){
      if(phase==='aus')return;
      phase='aus';s.hinweis('');
      const w=wertNicht(minRest);
      s.ende(w,{titel:'Zeit um!',text:fmt(w),unter:'nicht bis zum 🍺 geschafft',gut:false});
    }
    let uhr={stopp(){}};

    /* ---------- Finger ---------- */
    s.zeiger(s.feld,{
      runter(p,anzahl,e){
        if(phase!=='warten')return;
        const ziel=wiederZelle();
        if(zelleVon(M,p.x,p.y)!==ziel||beruehrt(W,p.x,p.y,M.fr)){s.hinweis(stufe===0?'Genau auf START legen 👇':'Genau auf den ⭐ legen 👇');return}
        phase='ziehen';fingerId=e&&e.pointerId!==undefined?e.pointerId:1;pos={x:p.x,y:p.y};spur=[{x:p.x,y:p.y}];zelle=ziel;
        s.hinweis('');s.ton('tipp');s.vibrieren(15);
      },
      bewegen(p,e){
        if(phase!=='ziehen'||!pos)return;
        if(e&&e.pointerId!==undefined&&e.pointerId!==fingerId)return;
        /* in kleinen Schritten prüfen, damit schnelle Wische nicht durch Wände springen */
        const dx=p.x-pos.x,dy=p.y-pos.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(2,M.fr*0.5)));
        for(let k=1;k<=n;k++){
          const x=pos.x+dx*k/n,y=pos.y+dy*k/n;
          if(beruehrt(W,x,y,M.fr)){fehlerMachen('wand',x,y);return}
          const z=zelleVon(M,x,y);
          if(z>=0&&z!==zelle){betreten(z);if(phase!=='ziehen')return}
        }
        pos={x:p.x,y:p.y};spur.push(pos);if(spur.length>800)spur.splice(0,200);
      },
      hoch(p,anzahl,e){
        if(phase!=='ziehen')return;
        if(e&&e.pointerId!==undefined&&e.pointerId!==fingerId)return;
        fehlerMachen('los');
      }
    });

    /* ---------- Zeichnen ---------- */
    /* Das Labyrinth selbst wird nur bei Größenänderung neu gemalt (Bildpuffer). */
    let bild=null,bildKey='';
    function labyrinthMalen(){
      const key=L.b+'x'+L.h+'x'+L.dpr;
      if(key===bildKey&&bild)return;
      bildKey=key;M=masse(L.b,L.h);W=waende(A,M);
      bild=document.createElement('canvas');bild.width=L.c.width;bild.height=L.c.height;
      const g=bild.getContext('2d');g.setTransform(L.dpr,0,0,L.dpr,0,0);
      const {c,ox,oy}=M;
      /* Boden */
      g.fillStyle='rgba(8,6,28,.55)';H.rundRechteck(g,ox-6,oy-6,c*SPALTEN+12,c*ZEILEN+12,14);g.fill();
      for(let i=0;i<SPALTEN*ZEILEN;i++){const x=i%SPALTEN,y=(i/SPALTEN)|0;
        g.fillStyle=(x+y)%2?'rgba(255,255,255,.035)':'rgba(255,255,255,.065)';g.fillRect(ox+x*c,oy+y*c,c,c)}
      /* Wände mit Neon-Leuchten */
      g.save();g.shadowColor='#00D6C9';g.shadowBlur=12;g.fillStyle='#3FF2E4';
      for(const [x,y,b,h] of W){H.rundRechteck(g,x,y,b,h,M.t/2);g.fill()}
      g.restore();
      g.fillStyle='rgba(255,255,255,.55)';
      for(const [x,y,b,h] of W){H.rundRechteck(g,x+1.5,y+1.5,Math.max(1,b-3),Math.max(1,h-3),M.t/3);g.fill()}
    }
    function stern(ctx,x,y,r,farbe){
      ctx.fillStyle=farbe;ctx.beginPath();
      for(let k=0;k<10;k++){const w=-Math.PI/2+k*Math.PI/5,q=k%2?r*0.45:r;ctx.lineTo(x+Math.cos(w)*q,y+Math.sin(w)*q)}
      ctx.closePath();ctx.fill();
    }
    s.schleife((dt,nun)=>{
      const ctx=L.ctx;
      labyrinthMalen();
      ctx.clearRect(0,0,L.b,L.h);
      ctx.drawImage(bild,0,0,L.b,L.h);
      const c=M.c,puls=0.5+0.5*Math.sin(nun/220);
      /* Start */
      {const m=mitte(M,A.start);ctx.fillStyle='rgba(61,220,151,'+(0.25+0.2*(stufe===0&&phase==='warten'?puls:0)).toFixed(3)+')';
        ctx.beginPath();ctx.arc(m.x,m.y,rr(c*0.36),0,TAU);ctx.fill();
        ctx.font='900 '+Math.round(c*0.19)+'px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#3DDC97';ctx.fillText('START',m.x,m.y+1)}
      /* Kontrollpunkte */
      A.kontroll.forEach((k,i)=>{const m=mitte(M,k),ok=stufe>i;
        if(phase==='warten'&&stufe===i+1){ctx.strokeStyle='rgba(255,197,61,'+(0.4+0.5*puls).toFixed(3)+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(m.x,m.y,rr(c*0.36+puls*4),0,TAU);ctx.stroke()}
        stern(ctx,m.x,m.y,c*0.26,ok?'#FFC53D':'rgba(255,197,61,.45)')});
      /* Ziel */
      {const m=mitte(M,A.ziel);ctx.fillStyle='rgba(255,197,61,'+(0.18+0.12*puls).toFixed(3)+')';ctx.beginPath();ctx.arc(m.x,m.y,rr(c*0.4),0,TAU);ctx.fill();
        ctx.font=Math.round(c*0.5)+'px '+H.SCHRIFT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('🍺',m.x,m.y+2)}
      /* Startring beim Warten */
      if(phase==='warten'&&stufe===0){const m=mitte(M,A.start);ctx.strokeStyle='rgba(61,220,151,'+(0.4+0.5*puls).toFixed(3)+')';ctx.lineWidth=4;ctx.beginPath();ctx.arc(m.x,m.y,rr(c*0.36+puls*4),0,TAU);ctx.stroke()}
      /* Spur */
      if(spur.length>1){ctx.save();ctx.strokeStyle='rgba(255,79,160,.75)';ctx.lineWidth=M.fr*1.2;ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor='#FF4FA0';ctx.shadowBlur=10;
        ctx.beginPath();ctx.moveTo(spur[0].x,spur[0].y);for(let i=1;i<spur.length;i++)ctx.lineTo(spur[i].x,spur[i].y);ctx.stroke();ctx.restore()}
      /* Fingerpunkt */
      if(phase==='ziehen'&&pos){ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(pos.x,pos.y,rr(M.fr),0,TAU);ctx.fill();
        ctx.strokeStyle='#FF4FA0';ctx.lineWidth=3;ctx.stroke()}
      /* Wandtreffer */
      if(knall){const u=(nun-knall.t0)/600;if(u>=1)knall=null;else{ctx.strokeStyle='rgba(255,77,109,'+(1-u).toFixed(3)+')';ctx.lineWidth=4;
        ctx.beginPath();ctx.arc(knall.x,knall.y,rr(M.fr+u*22),0,TAU);ctx.stroke()}}
    });

    zeigeInfo();
    s.countdown(()=>{
      tStart=s.jetzt();
      uhr=s.uhr(DAUER,zeitUm,{ticken:true});
      warten();
    });
    return {stopp:s.stopp};
  },

  /* Bot: läuft den Lösungsweg Feld für Feld. Pro Feld 0,32 … 0,77 s (±20 %),
     Fehlerchance pro Feld 1,5 % … 10,5 % → zurück zum Kontrollpunkt + Sperre. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const weg=A.loesung,letzt=weg.length-1;
    const kp=[0,weg.indexOf(A.kontroll[0]),weg.indexOf(A.kontroll[1])];
    const proFeld=0.32+(1-k)*0.45,fehlerP=0.015+(1-k)*0.09;
    let t=0.35+(1-k)*0.5,i=0,stufe=0,minRest=A.abstand[A.start];
    while(i<letzt&&t<=DAUER){
      const dt=proFeld*(0.8+r()*0.4);
      if(r()<fehlerP){t+=dt*0.5+SPERRE_MS/1000+0.4+(1-k)*0.4;i=kp[stufe];continue}
      t+=dt;if(t>DAUER)break;
      i++;minRest=Math.min(minRest,A.abstand[weg[i]]);
      if(stufe<2&&i>=kp[stufe+1])stufe++;
    }
    if(i>=letzt&&t<=DAUER)return Math.max(1,Math.round(t*1000));
    return wertNicht(minRest);
  }
};
PCM.registrieren(DEF);
})(this);
