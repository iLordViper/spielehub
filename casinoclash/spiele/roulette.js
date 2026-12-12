/* ==========================================================================
   CASINOCLASH · ROULETTE (casinoclash/spiele/roulette.js)
   --------------------------------------------------------------------------
   Europäisches Roulette (0–36, eine Null) mit EINEM gemeinsamen Kessel für
   alle: Drehzeiten und Zahlen werden aus runde.seed berechnet – jedes Handy
   und der TV sehen dieselbe Kugel, ohne dass dafür geschrieben wird.
   Vertrag: docs/casinoclash-schnittstellen.md, Abschnitt 3.

   DREHPLAN – def.drehungen(runde) → [{k, schluss, dreh, zahl}]
     erste Drehung PLAN.erste (30 s) nach runde.start, dann alle PLAN.abstand
     (30 s); die letzte fällt spätestens PLAN.rand (3 s) vor runde.ende.
     schluss = dreh − PLAN.schlussVor (7 s): ab dann „Nichts geht mehr“, die
     Kugel läuft sichtbar und fällt genau bei dreh in die Tasche.
     zahl = floor(helfer.zufall(runde.seed, 'roulette', k)() × 37).

   WETTEN (Tabelle WETTEN unten) – Auszahlung inkl. Einsatz:
     Rot / Schwarz / Gerade / Ungerade / 1–18 / 19–36   → 2×
     Dutzend 1–12 / 13–24 / 25–36                        → 3×
     einzelne Zahl (0–36)                                 → 36×  (maxQuote)
     Die 0 verliert alles außer der Wette auf die 0. Quote überall 36/37 = 97,3 %.

   ZÜGE
     Jeder getippte Chip = ein Zug (opt.setzen sofort, Chips sind weg).
     Abgerechnet wird bei der Drehung – AUCH wenn die Platte zu ist (das Modul
     hält die Wetten selbst in KASSE und prüft sie alle 200 ms).
     extra je Spieler und Drehung höchstens einmal: {volltreffer:true} (erste
     Zahl-Wette, die trifft), {null:true} (erste Wette, wenn die Kugel auf 0
     fällt), faktor. „Löschen“ vor „Nichts geht mehr“ gibt Einsätze zurück
     (zug.fertig(einsatz, {zurueck:true})).
     Bot-Einträge tragen zusätzlich faellig (ms) = Zeitpunkt der Drehung –
     die Leitung bucht/zeigt sie erst dann.

   BEDIENUNG (Hochformat)
     Oben: kleiner Kessel + Uhr „Wetten offen 0:12“ + letzte Zahlen.
     Darunter der Tisch: Reihe 1 Rot/Schwarz/Gerade/Ungerade, Reihe 2
     1–18/19–36 und die drei Dutzend, darunter alle Zahlen (seitlich wischen).
     Chip-Wert unten wählen, Feld antippen = Chip setzen (mehrmals = mehr).
     NOCHMAL setzt die Wetten der letzten Drehung erneut, LÖSCHEN nimmt die
     noch offenen zurück. Bei „Nichts geht mehr“ fährt der Tisch weg und der
     Kessel wird groß; Tippen auf den kleinen Kessel schaltet jederzeit um.

   SO FÜGST DU EINE NEUE WETTE HINZU (z. B. „Kolonne“)
     1. In WETTEN einen Eintrag {name, kurz, quote, trifft(n)} anlegen.
        quote = 36 / Anzahl getroffener Zahlen (dann bleibt es bei 97,3 %).
     2. In bauTisch() ein Feld dafür anlegen (feld(eltern, art, text, klasse)).
     3. node casinoclash/spiele/spiele.test.js – die Quote wird für jede Wette
        aus WETTEN geprüft.
   ========================================================================== */
(function(root){
'use strict';
const CC=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.CCSpiele;
const H=CC.helfer;

/* ======================= DREHPLAN ======================= */
const PLAN={erste:30000,abstand:30000,schlussVor:7000,rand:3000,zeigen:4800};
/* ======================= WETTEN / QUOTEN ======================= */
const ROTE=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const istRot=n=>ROTE.indexOf(n)>=0;
const WETTEN={
  rot:     {name:'Rot',kurz:'ROT',quote:2,trifft:n=>istRot(n)},
  schwarz: {name:'Schwarz',kurz:'SCHWARZ',quote:2,trifft:n=>n>0&&!istRot(n)},
  gerade:  {name:'Gerade',kurz:'GERADE',quote:2,trifft:n=>n>0&&n%2===0},
  ungerade:{name:'Ungerade',kurz:'UNGERADE',quote:2,trifft:n=>n%2===1},
  tief:    {name:'1–18',kurz:'1–18',quote:2,trifft:n=>n>=1&&n<=18},
  hoch:    {name:'19–36',kurz:'19–36',quote:2,trifft:n=>n>=19},
  d1:      {name:'1. Dutzend',kurz:'1–12',quote:3,trifft:n=>n>=1&&n<=12},
  d2:      {name:'2. Dutzend',kurz:'13–24',quote:3,trifft:n=>n>=13&&n<=24},
  d3:      {name:'3. Dutzend',kurz:'25–36',quote:3,trifft:n=>n>=25},
  zahl:    {name:'Zahl',kurz:'',quote:36,trifft:(n,z)=>n===z}
};
/* Reihenfolge der Taschen im Kessel (europäisch, im Uhrzeigersinn) */
const KESSEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const farbeVon=n=>n===0?'gruen':istRot(n)?'rot':'schwarz';
const FARBE={gruen:'#14A352',rot:'#D8203A',schwarz:'#17171F'};

const gewinnVon=(art,n,zahl,einsatz)=>{const W=WETTEN[art];return W&&W.trifft(zahl,n)?einsatz*W.quote:0};

/* ---------- Drehplan (rein, gemerkt je Runde) ---------- */
const planCache=new Map();
function drehungen(runde){
  if(!runde||!isFinite(runde.start)||!isFinite(runde.ende))return [];
  const key=runde.seed+'|'+runde.start+'|'+runde.ende;
  let D=planCache.get(key);if(D)return D;
  D=[];
  for(let k=1;;k++){
    const dreh=runde.start+PLAN.erste+(k-1)*PLAN.abstand;
    if(dreh>runde.ende-PLAN.rand)break;
    D.push({k,schluss:dreh-PLAN.schlussVor,dreh,zahl:Math.floor(H.zufall(runde.seed,'roulette',k)()*37)});
  }
  if(planCache.size>30)planCache.delete(planCache.keys().next().value);
  planCache.set(key,D);return D;
}
/* nächste Drehung, auf die man jetzt noch setzen kann */
const offeneDrehung=(D,t)=>{for(const d of D)if(t<d.schluss)return d;return null};
const laufendeDrehung=(D,t)=>{for(const d of D)if(t>=d.schluss&&t<d.dreh)return d;return null};
const letzteDrehung=(D,t)=>{let x=null;for(const d of D)if(d.dreh<=t)x=d;return x};

function simulieren(rng,einsatz,wahl){
  const zahl=Math.floor(rng()*37);
  const art=(wahl&&wahl.art)||'rot';const n=wahl&&wahl.n!=null?wahl.n:17;
  const gewinn=gewinnVon(art,n,zahl,einsatz);
  const extra={};if(gewinn>0)extra.faktor=WETTEN[art].quote;if(art==='zahl'&&gewinn>0)extra.volltreffer=true;if(zahl===0)extra.null=true;
  return {gewinn,extra,zahl};
}

/* ======================= KASSE: Wetten leben unabhängig von der Platte =======================
   kasse = {runde, jetzt(), wetten:[{k, art, n, einsatz, zug, fertig, gewinn}], hoerer:Set} */
const KASSEN=new Map();
let kassenTimer=0;
function kasseFuer(runde,jetzt){
  const key=runde.seed+'|'+runde.nr+'|'+runde.start;
  let K=KASSEN.get(key);
  if(!K){K={key,runde,jetzt,wetten:[],extraVergeben:{},hoerer:new Set()};KASSEN.set(key,K)}
  K.jetzt=jetzt||K.jetzt;
  return K;
}
function kassenTakt(){
  let offen=0;
  for(const K of KASSEN.values()){
    const D=drehungen(K.runde);let t=Date.now();try{t=K.jetzt()}catch(e){}
    for(const d of D){if(d.dreh<=t)aufloesen(K,d)}
    const rest=K.wetten.filter(w=>!w.fertig).length;offen+=rest;
    if(!rest&&!K.hoerer.size&&t>K.runde.ende+60000)KASSEN.delete(K.key);
  }
  if(!offen&&kassenTimer){clearInterval(kassenTimer);kassenTimer=0}
}
function kassenTimerAn(){if(!kassenTimer)kassenTimer=setInterval(kassenTakt,200)}
function aufloesen(K,d){
  let neu=false;
  for(const w of K.wetten){
    if(w.fertig||w.k!==d.k)continue;
    const g=gewinnVon(w.art,w.n,d.zahl,w.einsatz);const x={};
    if(g>0)x.faktor=WETTEN[w.art].quote;
    if(w.art==='zahl'&&g>0&&!K.extraVergeben['v'+d.k]){x.volltreffer=true;K.extraVergeben['v'+d.k]=1}
    if(d.zahl===0&&!K.extraVergeben['n'+d.k]){x.null=true;K.extraVergeben['n'+d.k]=1}
    w.fertig=true;w.gewinn=g;
    try{w.zug.fertig(g,x)}catch(e){if(typeof console!=='undefined')console.error(e)}
    neu=true;
  }
  if(neu)for(const f of K.hoerer){try{f(d)}catch(e){}}
}
function alleAufloesen(){
  for(const K of KASSEN.values()){const D=drehungen(K.runde);
    for(const d of D)aufloesen(K,d);
    /* Wetten ohne Drehung (sollte es nicht geben) → Einsatz zurück */
    for(const w of K.wetten)if(!w.fertig){w.fertig=true;w.gewinn=w.einsatz;try{w.zug.fertig(w.einsatz,{zurueck:true})}catch(e){}}
  }
  kassenTakt();
}

/* ======================= KESSEL ZEICHNEN ======================= */
const ZWEI_PI=Math.PI*2,SEG=ZWEI_PI/37;
/* Drehende Scheibe (Zahlenring, Taschen, Kegel, Kreuz) – einmal je Größe */
function scheibe(px){
  return H.sprite('ccr-scheibe-'+px,px,px,(c,s)=>{
    const m=s/2,R=s/2;
    c.translate(m,m);
    /* Zahlenring */
    for(let i=0;i<37;i++){const n=KESSEL[i],a0=i*SEG-SEG/2-Math.PI/2,a1=a0+SEG;
      c.beginPath();c.arc(0,0,R*.995,a0,a1);c.arc(0,0,R*.74,a1,a0,true);c.closePath();
      const g=c.createRadialGradient(0,0,R*.74,0,0,R);const f=FARBE[farbeVon(n)];g.addColorStop(0,f);g.addColorStop(1,n===0?'#0B6B35':istRot(n)?'#9A0E22':'#050508');c.fillStyle=g;c.fill();
      c.save();c.rotate(i*SEG);c.fillStyle='#FFFFFF';c.font='700 '+Math.round(R*.12)+'px Georgia,"Times New Roman",serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),0,-R*.87);c.restore()}
    /* Goldene Ringe */
    c.strokeStyle='#E8C068';c.lineWidth=R*.018;c.beginPath();c.arc(0,0,R*.74,0,ZWEI_PI);c.stroke();c.beginPath();c.arc(0,0,R*.995,0,ZWEI_PI);c.stroke();
    /* Taschen */
    for(let i=0;i<37;i++){const n=KESSEL[i],a0=i*SEG-SEG/2-Math.PI/2,a1=a0+SEG;
      c.beginPath();c.arc(0,0,R*.735,a0,a1);c.arc(0,0,R*.56,a1,a0,true);c.closePath();
      const g=c.createRadialGradient(0,0,R*.56,0,0,R*.74);g.addColorStop(0,'#1A0C06');g.addColorStop(.5,n===0?'#0C4A26':istRot(n)?'#4A0812':'#08080C');g.addColorStop(1,'#1A0C06');c.fillStyle=g;c.fill()}
    /* Stege (Frets) */
    for(let i=0;i<37;i++){const a=i*SEG-SEG/2-Math.PI/2;c.strokeStyle='#F2D58A';c.lineWidth=R*.012;c.beginPath();c.moveTo(Math.cos(a)*R*.56,Math.sin(a)*R*.56);c.lineTo(Math.cos(a)*R*.995,Math.sin(a)*R*.995);c.stroke()}
    /* Kegel (Holz) */
    const k=c.createRadialGradient(-R*.12,-R*.14,R*.02,0,0,R*.56);k.addColorStop(0,'#E0A868');k.addColorStop(.55,'#8A4A1E');k.addColorStop(1,'#3A1A08');
    c.beginPath();c.arc(0,0,R*.56,0,ZWEI_PI);c.fillStyle=k;c.fill();
    c.strokeStyle='rgba(255,220,150,.35)';c.lineWidth=R*.01;for(const r of [.5,.42,.34]){c.beginPath();c.arc(0,0,R*r,0,ZWEI_PI);c.stroke()}
    /* Kreuz (Turm) */
    const gold=c.createLinearGradient(-R*.3,-R*.3,R*.3,R*.3);gold.addColorStop(0,'#FFF4C0');gold.addColorStop(.5,'#D8A030');gold.addColorStop(1,'#7A4A00');
    c.fillStyle=gold;c.strokeStyle='rgba(60,30,0,.6)';c.lineWidth=R*.01;
    for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2);c.beginPath();c.moveTo(-R*.03,0);c.lineTo(-R*.02,-R*.3);c.arc(0,-R*.32,R*.035,Math.PI*.8,Math.PI*2.2);c.lineTo(R*.03,0);c.closePath();c.fill();c.stroke();c.restore()}
    c.beginPath();c.arc(0,0,R*.08,0,ZWEI_PI);c.fill();c.stroke();
    c.beginPath();c.arc(-R*.025,-R*.03,R*.03,0,ZWEI_PI);c.fillStyle='rgba(255,255,255,.8)';c.fill();
  });
}
/* Fester Rand: Holz, Kugelbahn, Rauten */
function rand(px){
  return H.sprite('ccr-rand-'+px,px,px,(c,s)=>{
    const m=s/2,R=s/2;c.translate(m,m);
    const h=c.createRadialGradient(0,0,R*.8,0,0,R);h.addColorStop(0,'#5A2A10');h.addColorStop(.5,'#9A5A28');h.addColorStop(.85,'#4A200A');h.addColorStop(1,'#1A0800');
    c.beginPath();c.arc(0,0,R,0,ZWEI_PI);c.arc(0,0,R*.66,0,ZWEI_PI,true);c.fillStyle=h;c.fill('evenodd');
    /* Kugelbahn (poliert, dunkel) */
    const b=c.createRadialGradient(0,0,R*.8,0,0,R*.94);b.addColorStop(0,'#2A140A');b.addColorStop(.6,'#120804');b.addColorStop(1,'#3A1C0A');
    c.beginPath();c.arc(0,0,R*.94,0,ZWEI_PI);c.arc(0,0,R*.8,0,ZWEI_PI,true);c.fillStyle=b;c.fill('evenodd');
    c.strokeStyle='#E8C068';c.lineWidth=R*.012;c.beginPath();c.arc(0,0,R*.94,0,ZWEI_PI);c.stroke();c.beginPath();c.arc(0,0,R*.8,0,ZWEI_PI);c.stroke();
    c.beginPath();c.arc(0,0,R*.995,0,ZWEI_PI);c.lineWidth=R*.02;c.stroke();
    /* Abhang zur Scheibe */
    const a=c.createRadialGradient(0,0,R*.66,0,0,R*.8);a.addColorStop(0,'#2A1206');a.addColorStop(1,'#6A3416');
    c.beginPath();c.arc(0,0,R*.8,0,ZWEI_PI);c.arc(0,0,R*.665,0,ZWEI_PI,true);c.fillStyle=a;c.fill('evenodd');
    /* Rauten (Ablenker) */
    for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4+Math.PI/8);c.beginPath();c.moveTo(0,-R*.79);c.lineTo(R*.025,-R*.735);c.lineTo(0,-R*.68);c.lineTo(-R*.025,-R*.735);c.closePath();
      c.fillStyle='#F2D58A';c.fill();c.restore()}
  });
}
function glanzBild(px){
  return H.sprite('ccr-glanz-'+px,px,px,(c,s)=>{const R=s/2;const g=c.createRadialGradient(R*.7,R*.55,R*.05,R,R,R);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(.4,'rgba(255,255,255,.05)');g.addColorStop(1,'rgba(0,0,0,.25)');
    c.beginPath();c.arc(R,R,R,0,ZWEI_PI);c.fillStyle=g;c.fill()});
}
const WINKEL_TEMPO=.32;                       // Kessel dreht mit 0,32 rad/s (an der Leitungs-Uhr)
const KUGEL_RUNDEN=ZWEI_PI*8;
const TASCHE_R=.665*.6475;                 // Mitte der Taschen (Anteil vom Kesselradius)
const kesselWinkel=t=>((t/1000)*WINKEL_TEMPO)%ZWEI_PI;
const taschenWinkel=zahl=>KESSEL.indexOf(zahl)*SEG;
/* Kugel: Winkel (absolut) und Radius (Anteil von R) zur Zeit t – für alle gleich */
function kugelLage(D,t){
  const lauf=laufendeDrehung(D,t);
  if(lauf){
    const dauer=lauf.dreh-lauf.schluss,u=(lauf.dreh-t)/dauer;
    let w=kesselWinkel(t)+taschenWinkel(lauf.zahl)+KUGEL_RUNDEN*u*u,r;
    if(u>.3)r=.87+.01*Math.sin(t/90);
    else if(u>.11){const x=(.3-u)/.19;r=H.lerp(.87,.68,x*x)}
    else{const x=(.11-u)/.11;r=TASCHE_R+(.68-TASCHE_R)*Math.pow(1-x,1.4)*Math.abs(Math.cos(x*Math.PI*2.5));w+=Math.sin(x*Math.PI*3)*.12*(1-x)}
    return {w,r,sicht:1,phase:'lauf',d:lauf,u};
  }
  const l=letzteDrehung(D,t);
  if(l){const naechste=D.find(d=>d.k===l.k+1);let sicht=1;
    if(naechste){const bis=naechste.schluss-t;sicht=H.klemm((bis-800)/700,0,1)}
    return {w:kesselWinkel(t)+taschenWinkel(l.zahl),r:TASCHE_R,sicht,phase:'liegt',d:l};}
  return null;
}

/* ======================= DIE PLATTE ======================= */
const STIL=`
.ccr-strip{position:absolute;left:56px;right:0;top:0;height:50px;z-index:3;display:flex;align-items:center;gap:8px;padding:0 8px 0 4px;background:linear-gradient(180deg,rgba(0,0,0,.6),rgba(0,0,0,.25));border-bottom:1px solid rgba(255,214,120,.22)}
.ccr-status{flex:1;min-width:0;line-height:1.1}
.ccr-status b{display:block;font-family:var(--font-display,${H.SCHRIFT});font-weight:400;font-size:16px;letter-spacing:.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ccr-status small{display:block;font-size:11.5px;font-weight:900;color:rgba(255,255,255,.75);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.ccr-balken{height:4px;border-radius:2px;background:rgba(255,255,255,.14);margin-top:4px;overflow:hidden}
.ccr-balken i{display:block;height:100%;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,#3DFF9A,#FFD84A);border-radius:2px}
.ccr-strip.knapp .ccr-balken i{background:#FF5A6E}
.ccr-strip.knapp b{color:#FFB36B}
.ccr-verlauf{display:flex;gap:3px;flex:none}
.ccr-verlauf span{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:10.5px;font-weight:900;color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}
.ccr-verlauf span:first-child{width:26px;height:26px;font-size:12px;box-shadow:0 0 0 2px #FFE27A,0 0 10px rgba(255,220,100,.6)}
.ccr-mini{position:absolute;left:0;top:0;width:56px;height:50px;z-index:4;border-radius:12px}
.ccr-tisch{position:absolute;left:0;right:0;top:50px;bottom:0;z-index:2;display:flex;flex-direction:column;gap:4px;padding:5px 6px 6px;overflow-y:auto;overflow-x:hidden;
 background:radial-gradient(120% 90% at 50% 0%,#1A7A4A 0%,#0C4A2C 55%,#062616 100%);transition:transform .5s cubic-bezier(.3,1.15,.4,1),opacity .35s;--zh:44px}
.ccr-tisch{scrollbar-width:none;overscroll-behavior:contain}
.ccr-tisch::-webkit-scrollbar{display:none}
.ccr-tisch.weg{transform:translateY(104%);opacity:0;pointer-events:none}
.ccr-reihe{display:flex;gap:4px;flex:none;height:var(--zh)}
.ccr-feld{flex:1;min-width:0;position:relative;border-radius:10px;display:flex;align-items:center;justify-content:center;white-space:nowrap;font-family:var(--font-display,${H.SCHRIFT});font-size:15px;letter-spacing:.3px;color:#fff;
 background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.03));box-shadow:inset 0 0 0 1.5px rgba(242,213,138,.55),0 2px 0 rgba(0,0,0,.35);text-shadow:0 1px 0 rgba(0,0,0,.5);transition:transform .08s,box-shadow .2s}
.ccr-feld:active{transform:scale(.96)}
.ccr-feld.rot{background:linear-gradient(180deg,#EE3A52,#A80E26)}
.ccr-feld.schwarz{background:linear-gradient(180deg,#3A3A48,#121218)}
.ccr-feld.gruen{background:linear-gradient(180deg,#22C06A,#0B6B39)}
.ccr-feld .raute{display:inline-block;width:14px;height:14px;transform:rotate(45deg);border-radius:2px;margin-right:6px;vertical-align:-1px;box-shadow:0 0 0 1.5px rgba(255,255,255,.7)}
.ccr-zahlen{flex:none;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;border-radius:10px;position:relative}
.ccr-zahlen::-webkit-scrollbar{display:none}
.ccr-raster{display:grid;grid-template-columns:50px repeat(12,48px);grid-template-rows:repeat(3,var(--zh));gap:3px;width:max-content;padding-right:2px}
.ccr-raster .ccr-feld{font-family:Georgia,"Times New Roman",serif;font-weight:700;font-size:17px;border-radius:8px}
.ccr-raster .ccr-null{grid-row:1/span 3}
.ccr-wisch{position:absolute;right:8px;bottom:6px;z-index:3;font-size:11px;font-weight:900;color:#fff;background:rgba(0,0,0,.55);border-radius:99px;padding:3px 9px;pointer-events:none;animation:ccrWisch 1.6s ease-in-out 3}
.ccr-marke{position:absolute;right:2px;bottom:2px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-family:var(--font-body,"Nunito",sans-serif);font-size:10px;font-weight:900;color:#fff;z-index:2;pointer-events:none;
 background:radial-gradient(circle,var(--c,#2C6FE8) 0 50%,#fff 51% 55%,var(--c,#2C6FE8) 56% 64%,transparent 65%),repeating-conic-gradient(#fff 0 15deg,var(--c,#2C6FE8) 15deg 45deg);box-shadow:0 2px 0 rgba(0,0,0,.5),0 0 0 1px rgba(0,0,0,.4);text-shadow:0 1px 1px #000;animation:ccrPlopp .25s cubic-bezier(.2,1.8,.4,1)}
.ccr-feld.treffer{animation:ccrTreffer .5s ease-in-out infinite alternate;z-index:1}
.ccr-feld.zahltreffer{box-shadow:0 0 0 3px #FFE27A,0 0 20px 4px rgba(255,220,90,.85)!important}
.ccr-tisch.zu .ccr-feld{filter:saturate(.6) brightness(.75)}
.ccr-flug{position:absolute;z-index:20;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,var(--c) 0 50%,#fff 51% 55%,var(--c) 56% 64%,transparent 65%),repeating-conic-gradient(#fff 0 15deg,var(--c) 15deg 45deg);box-shadow:0 4px 8px rgba(0,0,0,.6)}
.ccr-reihe .ccr-marke{bottom:auto;top:-6px;right:-3px}
.ccr-raster .ccr-marke{right:-3px;bottom:-3px;width:22px;height:22px;font-size:9.5px}
.ccr-tisch{padding-top:9px}
@keyframes ccrTreffer{from{box-shadow:inset 0 0 0 1.5px rgba(242,213,138,.55),0 0 0 0 rgba(255,220,90,0)}to{box-shadow:inset 0 0 0 2px #FFE27A,0 0 16px 3px rgba(255,220,90,.75)}}
@keyframes ccrPlopp{from{transform:scale(1.8);opacity:0}}
@keyframes ccrWisch{0%,100%{transform:translateX(0)}50%{transform:translateX(-10px)}}
@media (prefers-reduced-motion: reduce){.ccr-tisch{transition:opacity .2s}.ccr-feld.treffer{animation:none;box-shadow:0 0 0 2px #FFE27A}}
`;
const markenFarbe=n=>n>=500?'#7B35D6':n>=100?'#139A5B':n>=50?'#E0304E':'#2C6FE8';

function oeffnen(el,opt){
  H.stil('ccr-stil',STIL);
  const P=H.platte(el,opt,DEF,{farbe:['#2BD67B','#FFD447'],lichter:false,titel:'🎡 '+((opt.station&&opt.station.name)||'Roulette')});
  const jetzt=P.jetzt;
  const runde=opt.runde||{nr:1,seed:1,start:Date.now(),ende:Date.now()+180000};
  const D=drehungen(runde);
  const K=kasseFuer(runde,opt.jetzt||(()=>Date.now()));

  const L=P.leinwand(P.buehne);const c=L.ctx;
  /* --- DOM: Kopfzeile, Mini-Kessel-Knopf, Tisch --- */
  const strip=H.el('div','ccr-strip',P.buehne);
  const status=H.el('div','ccr-status',strip);const sTitel=H.el('b','',status,'');const sUnter=H.el('small','',status,'');
  const balken=H.el('div','ccr-balken',status);const balkenI=H.el('i','',balken);
  const verlauf=H.el('div','ccr-verlauf',strip);
  const mini=H.el('button','ccr-mini',P.buehne);mini.setAttribute('aria-label','Kessel groß/klein');
  const tisch=H.el('div','ccr-tisch',P.buehne);
  const felder=[];      // {el, art, n}
  function feld(eltern,art,text,klasse,n){
    const f=H.el('button','ccr-feld '+(klasse||''),eltern);
    if(art==='rot'||art==='schwarz'){const r=H.el('span','raute',f);r.style.background=art==='rot'?'#FF2E4C':'#111';f.appendChild(document.createTextNode(text))}
    else f.textContent=text;
    const F={el:f,art,n:n==null?null:n,marke:null};felder.push(F);
    f.onclick=()=>setzeChip(F);
    return F;
  }
  {
    const r1=H.el('div','ccr-reihe',tisch);
    feld(r1,'rot','ROT','rot');feld(r1,'schwarz','SCHWARZ','schwarz');feld(r1,'gerade','GERADE');feld(r1,'ungerade','UNGERADE');
    const r2=H.el('div','ccr-reihe',tisch);
    feld(r2,'tief','1–18');feld(r2,'d1','1–12');feld(r2,'d2','13–24');feld(r2,'d3','25–36');feld(r2,'hoch','19–36');
    const zw=H.el('div','ccr-zahlen',tisch);const ra=H.el('div','ccr-raster',zw);
    feld(ra,'zahl','0','gruen ccr-null',0);
    /* Rasterreihenfolge: Zeile oben 3,6,…,36 / Mitte 2,5,…,35 / unten 1,4,…,34 */
    for(let row=0;row<3;row++)for(let col=0;col<12;col++){const n=col*3+(3-row);const F=feld(ra,'zahl',String(n),farbeVon(n),n);F.el.style.gridRow=String(row+1);F.el.style.gridColumn=String(col+2)}
    let hinweisGezeigt=false;try{hinweisGezeigt=localStorage.getItem('cc_roulette_wisch')==='1'}catch(e){}
    if(!hinweisGezeigt){const w=H.el('div','ccr-wisch',zw,'‹ wischen ›');zw.addEventListener('scroll',()=>{w.remove();try{localStorage.setItem('cc_roulette_wisch','1')}catch(e){}},{once:true});P.nach(6000,()=>w.remove())}
  }
  /* Zeilenhöhe an die Bühne anpassen (5 Reihen, mindestens 36 px, sonst scrollt der Tisch) */
  function zeilen(){const h=tisch.clientHeight-11-4*4;tisch.style.setProperty('--zh',Math.round(H.klemm(h/5,36,54))+'px')}
  if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(zeilen);ro.observe(tisch);P.beimStopp(()=>ro.disconnect())}
  zeilen();

  /* --- Ansicht: 0 = Tisch, 1 = Kessel groß --- */
  let v=0,vZiel=0,manuell=null,manuellBis=0;
  mini.onclick=()=>{P.ton('klick');manuell=vZiel>.5?0:1;manuellBis=jetzt()+20000};
  L.c.addEventListener('click',()=>{if(vZiel>.5){P.ton('klick');manuell=0;manuellBis=jetzt()+20000}});

  /* --- Wetten setzen --- */
  const meine=k=>K.wetten.filter(w=>w.k===k&&w.meins);
  function setzeChip(F){
    const t=jetzt();const d=offeneDrehung(D,t);
    if(!P.darf()){P.hinweis('Runde vorbei');return}
    if(!d){P.hinweis('Keine Drehung mehr in dieser Runde');return}
    if(laufendeDrehung(D,t)){P.hinweis('Nichts geht mehr – gleich wieder!');return}
    const e=EL.wert();if(e<DEF.minEinsatz){P.hinweis('Zu wenig Chips');return}
    if(!wetteAnlegen(d,F.art,F.n,e))return;
    flug(F,e);P.ton('chip',Math.min(1,meine(d.k).length/10));P.vibrieren(8);
    anzeigen();
  }
  function wetteAnlegen(d,art,n,e){
    let z=null;try{z=opt.setzen?opt.setzen(e,{spiel:'roulette',wette:art,zahl:n==null?-1:n,drehung:d.k}):null}catch(x){z=null}
    if(!z){P.hinweis('Nicht genug Chips');return false}
    const w={k:d.k,art,n,einsatz:e,zug:z,fertig:false,gewinn:0,meins:true};
    K.wetten.push(w);kassenTimerAn();P.chips();return true;
  }
  function flug(F,e){
    try{
      const an=P._einsatz&&P._einsatz.el.querySelector('.ccs-chip.an');const quelle=(an||P.fuss).getBoundingClientRect();
      const ziel=F.el.getBoundingClientRect(),basis=P.buehne.getBoundingClientRect();
      const f=H.el('div','ccr-flug',P.buehne);f.style.setProperty('--c',markenFarbe(e));
      const x0=quelle.left+quelle.width/2-basis.left,y0=quelle.top+quelle.height/2-basis.top,x1=ziel.left+ziel.width/2-basis.left,y1=ziel.top+ziel.height/2-basis.top;
      f.style.left=x1+'px';f.style.top=y1+'px';
      const a=f.animate([{transform:'translate('+(x0-x1)+'px,'+(y0-y1)+'px) scale(1.3)'},{transform:'translate(0,0) scale(1)'}],{duration:P.ruhig?60:260,easing:'cubic-bezier(.3,.8,.4,1)'});
      a.onfinish=()=>f.remove();P.nach(400,()=>f.remove());
    }catch(x){}
  }
  function loeschen(){
    const t=jetzt();const d=offeneDrehung(D,t);if(!d||laufendeDrehung(D,t))return;
    const m=meine(d.k).filter(w=>!w.fertig);if(!m.length)return;
    for(const w of m){w.fertig=true;w.gewinn=w.einsatz;try{w.zug.fertig(w.einsatz,{zurueck:true})}catch(x){}}
    K.wetten=K.wetten.filter(w=>m.indexOf(w)<0);P.ton('chip');P.chips();anzeigen();
  }
  function nochmal(){
    const t=jetzt();const d=offeneDrehung(D,t);if(!d||laufendeDrehung(D,t)||!P.darf())return;
    const alt=letzteMeine();if(!alt.length)return;
    let n=0;for(const w of alt){if(!wetteAnlegen(d,w.art,w.n,w.einsatz))break;n++}
    if(n){P.ton('chip',.5);anzeigen()}
  }
  function letzteMeine(){
    /* Wetten der jüngsten Drehung, auf die ich gesetzt hatte (nicht die offene) */
    const t=jetzt();const d=offeneDrehung(D,t);
    const ks=K.wetten.filter(w=>w.meins&&(!d||w.k!==d.k)).map(w=>w.k);
    if(!ks.length)return [];const k=Math.max.apply(null,ks);return K.wetten.filter(w=>w.meins&&w.k===k);
  }

  /* --- Anzeige des Tisches (Marken, Treffer) --- */
  let anzeigeK=-1,trefferZahl=null;
  function anzeigen(){
    const t=jetzt();const lauf=laufendeDrehung(D,t),offen=offeneDrehung(D,t),letzte=letzteDrehung(D,t);
    const frisch=letzte&&t<letzte.dreh+PLAN.zeigen;
    const k=lauf?lauf.k:(frisch&&meine(letzte.k).length&&!meine(offen?offen.k:-1).length)?letzte.k:(offen?offen.k:-1);
    anzeigeK=k;
    const summe=new Map();for(const w of meine(k)){const key=w.art+':'+w.n;summe.set(key,(summe.get(key)||0)+w.einsatz)}
    const zeigeTreffer=frisch&&k===letzte.k?letzte.zahl:null;trefferZahl=zeigeTreffer;
    for(const F of felder){
      const s=summe.get(F.art+':'+F.n)||0;
      if(s){if(!F.marke){F.marke=H.el('span','ccr-marke',F.el)}F.marke.textContent=H.kurz(s);F.marke.style.setProperty('--c',markenFarbe(s));
        F.marke.style.opacity=zeigeTreffer!=null&&!WETTEN[F.art].trifft(zeigeTreffer,F.n)?'.3':''}
      else if(F.marke){F.marke.remove();F.marke=null}
      const trifft=zeigeTreffer!=null&&WETTEN[F.art].trifft(zeigeTreffer,F.n);
      F.el.classList.toggle('treffer',!!trifft&&F.art!=='zahl');
      F.el.classList.toggle('zahltreffer',F.art==='zahl'&&zeigeTreffer===F.n);
    }
    tisch.classList.toggle('zu',!!lauf||!offen||!P.darf());
    knopfSetzen();
  }

  /* --- Fuß --- */
  const EL=P.einsatzLeiste(P.fuss,{beiWahl:()=>knopfSetzen()});
  const knopf=P.knopf(P.fuss,'NOCHMAL','zweit',()=>{const t=jetzt();const d=offeneDrehung(D,t);if(d&&meine(d.k).length)loeschen();else nochmal()});
  function knopfSetzen(){
    const t=jetzt();const d=offeneDrehung(D,t);const lauf=laufendeDrehung(D,t);
    if(P.vorbei()){knopf.setze('Runde vorbei');knopf.disabled=true;return}
    if(!d){knopf.setze('Ende','keine Drehung mehr');knopf.disabled=true;return}
    const m=meine(d.k);
    if(m.length&&!lauf){knopf.setze('LÖSCHEN','Einsatz '+H.chipsText(m.reduce((a,w)=>a+w.einsatz,0)));knopf.disabled=false;return}
    const alt=letzteMeine();
    knopf.setze('NOCHMAL',alt.length?H.chipsText(alt.reduce((a,w)=>a+w.einsatz,0))+' wie eben':'');
    knopf.disabled=!alt.length||!!lauf;
  }

  /* --- Ereignisse aus der Kasse (Drehung aufgelöst) --- */
  const hoerer=d=>{
    if(!P.aktiv)return;
    const m=K.wetten.filter(w=>w.meins&&w.k===d.k);
    const gesetzt=m.reduce((a,w)=>a+w.einsatz,0),gewonnen=m.reduce((a,w)=>a+w.gewinn,0);
    if(gesetzt>0){
      if(gewonnen>0){const voll=m.some(w=>w.art==='zahl'&&w.gewinn>0);
        P.gewinn(gewonnen,gesetzt,{titel:voll?'VOLLTREFFER!':undefined,oben:'74%',x:lay.cx,y:lay.cy});if(voll)P.konfetti(40)}
      else{P.ton('verloren');P.hinweis(d.zahl===0?'Null! Alles an die Bank':'Diesmal nicht – '+d.zahl+' '+(d.zahl===0?'':istRot(d.zahl)?'Rot':'Schwarz'),2600)}
    }
    anzeigen();
  };
  K.hoerer.add(hoerer);P.beimStopp(()=>K.hoerer.delete(hoerer));

  /* --- Zeichnen --- */
  let lay={cx:0,cy:0,R:10};
  let letztePhase='',letzteK=-1,letzterTick=-1,faelltGespielt=-1,rollGespielt=-1;
  function zeichne(dt){
    const t=jetzt(),b=L.b,h=L.h;
    const lauf=laufendeDrehung(D,t),letzte=letzteDrehung(D,t),offen=offeneDrehung(D,t);
    /* Automatik: Kessel groß beim Drehen und kurz danach */
    const auto=(lauf||(letzte&&t<letzte.dreh+PLAN.zeigen))?1:0;
    if(manuell!=null&&t>manuellBis)manuell=null;
    if(lauf&&lauf.k!==letzteK){manuell=null}
    vZiel=manuell!=null?manuell:auto;
    v+=(vZiel-v)*Math.min(1,dt*(P.ruhig?20:6));
    tisch.classList.toggle('weg',vZiel>.5);
    /* Kessel-Lage: klein (oben links) ↔ groß (Mitte) */
    const oben=50,Rg=Math.max(30,Math.min(b*.46,(h-oben-10)/2)),Rk=21;
    const R=H.lerp(Rk,Rg,v),cx=H.lerp(28,b/2,v),cy=H.lerp(25,oben+(h-oben)/2,v);
    lay={cx,cy,R};
    c.clearRect(0,0,b,h);
    if(v<.98){c.fillStyle='rgba(0,0,0,.6)';c.fillRect(0,0,56,50)}
    /* Hintergrund (nur sichtbar, wenn der Tisch weg ist) */
    if(v>.02){c.globalAlpha=Math.min(1,v*1.4);const g=c.createRadialGradient(b/2,h/2,10,b/2,h/2,Math.max(b,h)*.7);g.addColorStop(0,'#2A124A');g.addColorStop(1,'#07020F');c.fillStyle=g;c.fillRect(0,50*(1-v),b,h);
      const s=c.createRadialGradient(cx,cy,R*.5,cx,cy,R*1.35);s.addColorStop(0,'rgba(255,220,140,.18)');s.addColorStop(1,'rgba(255,220,140,0)');c.fillStyle=s;c.fillRect(0,0,b,h);c.globalAlpha=1}
    /* Kessel */
    const px=Math.max(64,Math.round(R*2*L.dpr/32)*32);
    c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=v>.5&&!P.ruhig?18:0;c.drawImage(rand(px),cx-R,cy-R,R*2,R*2);c.restore();
    const ws=kesselWinkel(t);
    c.save();c.translate(cx,cy);c.rotate(ws);c.drawImage(scheibe(px),-R*.665,-R*.665,R*1.33,R*1.33);c.restore();
    /* Kugel */
    const k=kugelLage(D,t);
    if(k&&k.sicht>0){
      const rr=k.r*R;
      const kx=cx+Math.cos(k.w-Math.PI/2)*rr,ky=cy+Math.sin(k.w-Math.PI/2)*rr,kr=Math.max(2.2,R*.045);
      c.save();c.globalAlpha=k.sicht;
      c.fillStyle='rgba(0,0,0,.4)';c.beginPath();c.arc(kx+kr*.3,ky+kr*.4,kr,0,ZWEI_PI);c.fill();
      const g=c.createRadialGradient(kx-kr*.35,ky-kr*.4,kr*.1,kx,ky,kr);g.addColorStop(0,'#FFFFFF');g.addColorStop(.6,'#E8E8F0');g.addColorStop(1,'#8A8A9A');c.fillStyle=g;c.beginPath();c.arc(kx,ky,kr,0,ZWEI_PI);c.fill();c.restore();
      /* Töne an Phasenwechseln */
      if(k.phase==='lauf'&&k.d.k!==rollGespielt){rollGespielt=k.d.k;if(k.u>.85)P.ton('kugelRoll')}
      if(k.phase==='lauf'&&k.u<=.11&&k.d.k!==faelltGespielt){faelltGespielt=k.d.k;P.ton('kugelFaellt')}
    }
    c.drawImage(glanzBild(px),cx-R,cy-R,R*2,R*2);
    /* Ergebnis in der Mitte */
    if(letzte&&!lauf&&t<letzte.dreh+PLAN.zeigen+1500&&v>.3){
      const a=(t-letzte.dreh)/1000,s=H.ausBack(H.klemm(a/.35,0,1),2);const rz=R*.2*s;
      c.save();c.globalAlpha=Math.min(1,v);c.beginPath();c.arc(cx,cy,rz,0,ZWEI_PI);c.fillStyle=FARBE[farbeVon(letzte.zahl)];c.fill();
      c.lineWidth=3;c.strokeStyle='#FFE27A';c.shadowColor='#FFE27A';c.shadowBlur=P.ruhig?0:16;c.stroke();c.shadowBlur=0;
      c.fillStyle='#fff';c.font='700 '+Math.round(rz*1.05)+'px Georgia,"Times New Roman",serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(letzte.zahl),cx,cy+1);c.restore();
    }
    /* Mini-Ansicht: Ring „Zeit bis Schluss“ um den kleinen Kessel */
    if(v<.5&&offen&&!lauf){const vorher=D.find(d=>d.k===offen.k-1);const start=vorher?vorher.dreh:runde.start;const anteil=H.klemm((offen.schluss-t)/(offen.schluss-start),0,1);
      c.save();c.globalAlpha=1-v*2;c.strokeStyle=anteil<.2?'#FF5A6E':'#3DFF9A';c.lineWidth=3;c.lineCap='round';c.beginPath();c.arc(cx,cy,R+3,-Math.PI/2,-Math.PI/2+anteil*ZWEI_PI);c.stroke();c.restore()}
    /* Status oben */
    const frisch=letzte&&t<letzte.dreh+PLAN.zeigen;
    const phase=(lauf?'lauf:'+lauf.k:(offen?'offen:'+offen.k:'ende'))+(frisch?':frisch':'')+(P.darf()?'':':vorbei');
    if(phase!==letztePhase){letztePhase=phase;anzeigen()}
    if(lauf&&lauf.k!==letzteK){letzteK=lauf.k}
    statusZeigen(t,lauf,offen,letzte);
  }
  let verlaufStand='';
  function statusZeigen(t,lauf,offen,letzte){
    let titel,unter='',anteil=0,knapp=false;
    const mEinsatz=k=>meine(k).reduce((a,w)=>a+w.einsatz,0);
    if(!P.darf()){titel='Runde vorbei';unter='Wetten werden noch ausgezahlt'}
    else if(lauf){titel='Nichts geht mehr';const e=mEinsatz(lauf.k);unter=e?'Dein Einsatz '+H.chipsText(e)+' – Daumen drücken!':'Die Kugel rollt …';anteil=0}
    else if(letzte&&t<letzte.dreh+PLAN.zeigen){titel=letzte.zahl+' '+(letzte.zahl===0?'Null':istRot(letzte.zahl)?'Rot':'Schwarz');const m=meine(letzte.k);
      const g=m.reduce((a,w)=>a+w.gewinn,0);unter=m.length?(g>0?'Gewonnen: +'+H.chipsText(g):'Leider nichts'):'Nächste Drehung in '+Math.ceil(((offen?offen.dreh:t)-t)/1000)+' s'}
    else if(offen){const vorher=D.find(d=>d.k===offen.k-1);const start=vorher?vorher.dreh+PLAN.zeigen:runde.start;const rest=Math.max(0,offen.schluss-t);
      anteil=H.klemm(rest/Math.max(1,offen.schluss-start),0,1);knapp=rest<5000;
      titel='Wetten offen · 0:'+String(Math.ceil(rest/1000)).padStart(2,'0');const e=mEinsatz(offen.k);unter=e?'Dein Einsatz '+H.chipsText(e):'Chip wählen, Feld antippen';
      const s=Math.ceil(rest/1000);if(knapp&&s!==letzterTick&&s<=3&&s>0){letzterTick=s;P.ton('tick')}}
    else{titel='Keine Drehung mehr';unter='Diese Runde ist der Kessel fertig'}
    if(sTitel.textContent!==titel)sTitel.textContent=titel;if(sUnter.textContent!==unter)sUnter.textContent=unter;
    balkenI.style.transform='scaleX('+anteil.toFixed(3)+')';balken.style.visibility=anteil>0?'':'hidden';
    strip.classList.toggle('knapp',knapp);
    /* letzte Zahlen (neueste zuerst) */
    const fertig=D.filter(d=>d.dreh<=t).slice(-5).reverse();const st=fertig.map(d=>d.zahl).join(',');
    if(st!==verlaufStand){verlaufStand=st;verlauf.textContent='';for(const d of fertig){const s=H.el('span','',verlauf,String(d.zahl));s.style.background=FARBE[farbeVon(d.zahl)]}}
  }
  P.schleife(zeichne);
  P.beiRundenende=()=>anzeigen();
  anzeigen();

  return {
    /* Wetten bleiben stehen – die Kasse rechnet sie bei der Drehung ab. */
    schliessen(){P.zu()},
    rundenende(){alleAufloesen();anzeigen()}
  };
}

const DEF={
  id:'roulette',name:'Roulette',emoji:'🎡',
  regel:'Setz auf Farbe, Zahl oder Dutzend – die Kugel entscheidet für alle.',
  anleitung:'Chip wählen und auf ein Feld tippen, Zahlen seitlich wischen. Der große Kessel dreht alle 30 Sekunden für alle gleichzeitig. Volltreffer auf eine Zahl zahlt 36-fach.',
  minEinsatz:10,maxEinsatz:null,
  maxQuote:36,
  gemeinsam:true,
  PLAN,WETTEN,KESSEL,
  drehungen,
  simulieren,
  /* Bot: setzt 1–3 Chips auf die nächste offene Drehung. faellig = Zeitpunkt der Drehung. */
  bot(rng,chips,ctx){
    const runde=ctx&&ctx.runde;const t=ctx&&isFinite(ctx.jetzt)?ctx.jetzt:(runde?runde.start:0);
    const d=runde?offeneDrehung(drehungen(runde),t):null;
    if(!d)return [];
    let budget=H.botEinsatz(rng,chips,DEF.minEinsatz,DEF.maxEinsatz);if(!budget)return [];
    const n=1+Math.floor(rng()*3);const out=[];let voll=false,nul=false;
    const EINFACH=['rot','schwarz','gerade','ungerade','tief','hoch'];
    for(let i=0;i<n&&budget>=DEF.minEinsatz;i++){
      const e=i===n-1?budget:Math.max(DEF.minEinsatz,Math.round(budget/(n-i)/10)*10);budget-=e;
      const x=rng();let art,zahl=-1;
      if(x<.55)art=EINFACH[Math.floor(rng()*EINFACH.length)];else if(x<.8)art='d'+(1+Math.floor(rng()*3));else{art='zahl';zahl=Math.floor(rng()*37)}
      const g=gewinnVon(art,zahl,d.zahl,e);const extra={};
      if(g>0)extra.faktor=WETTEN[art].quote;
      if(art==='zahl'&&g>0&&!voll){extra.volltreffer=true;voll=true}
      if(d.zahl===0&&!nul){extra.null=true;nul=true}
      out.push({einsatz:e,gewinn:g,extra,faellig:d.dreh,drehung:d.k});
    }
    return out;
  },
  rundenende(){alleAufloesen()},
  oeffnen,
  _kassen:KASSEN,_kugelLage:kugelLage,_gewinnVon:gewinnVon,_kasse:{fuer:kasseFuer,takt:kassenTakt,alle:alleAufloesen}   // nur für Tests
};
CC.registrieren(DEF);
})(this);
