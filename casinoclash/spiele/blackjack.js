/* ==========================================================================
   CASINOCLASH · BLACKJACK (casinoclash/spiele/blackjack.js)
   --------------------------------------------------------------------------
   Eigene Hand gegen den Geber. Vertrag: docs/casinoclash-schnittstellen.md,
   Abschnitt 3.

   REGELN (Tabelle REGELN unten – zum Nachstellen)
     6 Decks im Schlitten, neu gemischt, wenn 75 % verbraucht sind.
     Geber zieht bis 16 und steht auf jeder 17 (auch Soft 17).
     Geber schaut bei Ass/Zehn nach Blackjack (Einsatz-Verdoppeln geht dann
     nicht verloren, weil die Hand sofort endet).
     Blackjack (21 aus zwei Karten) zahlt 3:2 → gewinn = 2,5 × Einsatz.
     Normaler Gewinn 1:1 → gewinn = 2 × Einsatz, Gleichstand → Einsatz zurück.
     Karte / Stehen / Verdoppeln (auf den ersten zwei Karten, genau eine
     Karte dazu). Kein Teilen, keine Versicherung.
     Quote mit Grundstrategie (simulieren): ≈ 99 % (Test: 98–100 %).

   ZÜGE UND EXTRA
     „Geben“ = opt.setzen(einsatz) → ein Zug. „Verdoppeln“ = ZWEITER Zug mit
     demselben Einsatz (opt.setzen(einsatz,{verdoppeln:true})). Beide Züge
     werden am Ende der Hand mit je ihrem Anteil abgerechnet (gewinn je Zug
     ≤ 2,5 × Einsatz → maxQuote 2,5). extra.blackjack nur am ersten Zug.
     Schließen/Rundenende mitten in der Hand: der Spieler „steht“, der Geber
     spielt fertig, die Züge werden sofort abgerechnet.

   BEDIENUNG
     Einsatz-Chip wählen → GEBEN (danach NOCHMAL mit gleichem Einsatz).
     Während der Hand: KARTE · STEHEN · VERDOPPELN (große Knöpfe unten).

   SO FÜGST DU EINE REGEL HINZU (z. B. „Geber zieht auf Soft 17“)
     1. In REGELN den Schalter ergänzen und in geberZieht() bzw. auswerten()
        abfragen. 2. Grundstrategie (strategie) ggf. anpassen. 3. Test laufen
        lassen – die Quote muss im Band 98–100 % bleiben.
   ========================================================================== */
(function(root){
'use strict';
const CC=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.CCSpiele;
const H=CC.helfer;

/* ======================= REGELN / QUOTEN =======================
   Auszahlung = Vielfaches des Einsatzes INKLUSIVE Einsatz. */
const REGELN={
  decks:6,
  schnitt:.75,            // ab diesem Anteil verbrauchter Karten wird neu gemischt
  geberStehtSoft17:true,  // true = Geber steht auf Soft 17
  blackjack:2.5,          // 3:2
  gewinn:2,               // 1:1
  unentschieden:1         // Einsatz zurück
};

/* Karten: Zahl 0…51 → rang = k % 13 (0 = Ass, 1–9 = 2–10, 10 = Bube, 11 = Dame, 12 = König),
   farbe = floor(k/13) (0 ♠, 1 ♥, 2 ♦, 3 ♣). */
const RANG=['A','2','3','4','5','6','7','8','9','10','B','D','K'];
const rangWert=r=>r===0?11:r>=9?10:r+1;
function wert(hand){let s=0,asse=0;for(const k of hand){const r=k%13;s+=rangWert(r);if(r===0)asse++}while(s>21&&asse){s-=10;asse--}return {summe:s,weich:asse>0}}
const istBJ=h=>h.length===2&&wert(h).summe===21;
const geberZieht=h=>{const w=wert(h);return w.summe<17||(!REGELN.geberStehtSoft17&&w.summe===17&&w.weich)};

/* Grundstrategie ohne Teilen (6 Decks, Geber steht auf Soft 17). up = Wert der offenen Geberkarte (2–11). */
function strategie(hand,up,kannV){
  const w=wert(hand),s=w.summe;
  if(w.weich){
    if(s>=19)return 'S';
    if(s===18){if(up>=3&&up<=6)return kannV?'D':'S';if(up<=8)return 'S';return 'H'}
    if(s===17)return up>=3&&up<=6&&kannV?'D':'H';
    if(s>=15)return up>=4&&up<=6&&kannV?'D':'H';
    if(s>=13)return up>=5&&up<=6&&kannV?'D':'H';
    return 'H';
  }
  if(s>=17)return 'S';
  if(s>=13)return up<=6?'S':'H';
  if(s===12)return up>=4&&up<=6?'S':'H';
  if(s===11)return kannV&&up<=10?'D':'H';
  if(s===10)return kannV&&up<=9?'D':'H';
  if(s===9)return kannV&&up>=3&&up<=6?'D':'H';
  return 'H';
}
/* Ergebnis einer fertigen Hand → Faktor (inkl. Einsatz) je gesetztem Einsatz */
function auswerten(spieler,geber){
  const ps=wert(spieler).summe,gs=wert(geber).summe;
  const pBJ=istBJ(spieler),gBJ=istBJ(geber);
  if(pBJ&&gBJ)return {faktor:REGELN.unentschieden,art:'gleich'};
  if(pBJ)return {faktor:REGELN.blackjack,art:'blackjack'};
  if(gBJ)return {faktor:0,art:'geberBJ'};
  if(ps>21)return {faktor:0,art:'ueber'};
  if(gs>21)return {faktor:REGELN.gewinn,art:'geberUeber'};
  if(ps>gs)return {faktor:REGELN.gewinn,art:'gewonnen'};
  if(ps<gs)return {faktor:0,art:'verloren'};
  return {faktor:REGELN.unentschieden,art:'gleich'};
}

/* ---------- Simulation: frischer 6-Deck-Schlitten je Hand (nur rng) ---------- */
function simHand(rng,einsatz,kannVerdoppeln){
  const anz=new Array(13).fill(4*REGELN.decks);let rest=52*REGELN.decks;
  const ziehe=()=>{let x=Math.floor(rng()*rest);for(let r=0;r<13;r++){if(x<anz[r]){anz[r]--;rest--;return r}x-=anz[r]}return 12};
  const p=[ziehe(),ziehe()],g=[ziehe(),ziehe()];
  const up=rangWert(g[0]);let gesetzt=einsatz,doppelt=false;
  const frueh=up>=10&&istBJ(g);   // Geber schaut nach
  if(!frueh&&!istBJ(p)){
    for(;;){const a=strategie(p,up,p.length===2&&kannVerdoppeln!==false);
      if(a==='S')break;
      if(a==='D'){gesetzt+=einsatz;doppelt=true;p.push(ziehe());break}
      p.push(ziehe());if(wert(p).summe>21)break}
    if(wert(p).summe<=21)while(geberZieht(g))g.push(ziehe());
  }
  const e=auswerten(p,g);
  return {gewinn:Math.round(gesetzt*e.faktor),einsatz:gesetzt,art:e.art,doppelt,blackjack:e.art==='blackjack'};
}
function simulieren(rng,einsatz,wahl){
  const r=simHand(rng,einsatz,!(wahl&&wahl.ohneVerdoppeln));
  const extra={};if(r.blackjack)extra.blackjack=true;if(r.gewinn>0)extra.faktor=Math.round(r.gewinn/r.einsatz*100)/100;if(r.doppelt)extra.verdoppelt=true;
  return {gewinn:r.gewinn,einsatz:r.einsatz,extra};
}

/* ======================= KARTEN ZEICHNEN ======================= */
const ROT='#D3122E',SCHWARZ='#17172A';
function farbeForm(c,f,x,y,s){
  c.save();c.translate(x,y);c.scale(s/100,s/100);c.beginPath();
  if(f===1){c.moveTo(0,35);c.bezierCurveTo(-60,-5,-45,-55,0,-25);c.bezierCurveTo(45,-55,60,-5,0,35)}
  else if(f===2){c.moveTo(0,-45);c.quadraticCurveTo(14,-14,34,0);c.quadraticCurveTo(14,14,0,45);c.quadraticCurveTo(-14,14,-34,0);c.quadraticCurveTo(-14,-14,0,-45)}
  else if(f===0){c.moveTo(0,-42);c.bezierCurveTo(-55,0,-48,40,-6,22);c.lineTo(-14,44);c.lineTo(14,44);c.lineTo(6,22);c.bezierCurveTo(48,40,55,0,0,-42)}
  else{c.arc(0,-20,17,0,7);c.moveTo(-17,8);c.arc(-20,8,17,0,7);c.moveTo(37,8);c.arc(20,8,17,0,7);c.moveTo(-8,10);c.lineTo(-14,44);c.lineTo(14,44);c.lineTo(8,10)}
  c.fill();c.restore();
}
function kartenBild(k,b,h){
  return H.sprite('ccb-k'+k+'-'+b+'x'+h,b,h,(c)=>{
    const r=k%13,f=Math.floor(k/13)%4,farbe=(f===1||f===2)?ROT:SCHWARZ,rd=b*.09;
    H.rundRechteck(c,1,1,b-2,h-2,rd);const g=c.createLinearGradient(0,0,b,h);g.addColorStop(0,'#FFFFFF');g.addColorStop(1,'#EDE6DA');c.fillStyle=g;c.fill();
    c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=Math.max(1,b*.015);c.stroke();
    c.fillStyle=farbe;c.textAlign='center';c.textBaseline='top';
    const fs=Math.round(h*.2);c.font='700 '+fs+'px Georgia,"Times New Roman",serif';
    const ecke=(dreh)=>{c.save();if(dreh){c.translate(b,h);c.rotate(Math.PI)}c.fillText(RANG[r],b*.17,h*.04);farbeForm(c,f,b*.17,h*.04+fs*1.32,b*.17);c.restore()};
    ecke(false);ecke(true);
    if(r>=10){
      /* Bildkarte: goldener Rahmen, Krone und großer Buchstabe */
      H.rundRechteck(c,b*.27,h*.2,b*.46,h*.6,b*.05);const gg=c.createLinearGradient(0,h*.2,0,h*.8);gg.addColorStop(0,'#FFF2C4');gg.addColorStop(1,'#F2D58A');c.fillStyle=gg;c.fill();
      c.strokeStyle='#B8860B';c.lineWidth=Math.max(1,b*.025);c.stroke();
      c.fillStyle='#E0A800';c.beginPath();const kx=b*.5,ky=h*.34,kw=b*.16;c.moveTo(kx-kw,ky+kw*.5);c.lineTo(kx-kw,ky-kw*.3);c.lineTo(kx-kw*.5,ky+kw*.1);c.lineTo(kx,ky-kw*.55);c.lineTo(kx+kw*.5,ky+kw*.1);c.lineTo(kx+kw,ky-kw*.3);c.lineTo(kx+kw,ky+kw*.5);c.fill();
      c.fillStyle=farbe;c.textBaseline='middle';c.font='700 '+Math.round(h*.26)+'px Georgia,"Times New Roman",serif';c.fillText(RANG[r],b*.5,h*.58);
    }else{
      farbeForm(c,f,b*.5,h*.52,b*(r===0?.5:.38));
      if(r===0){c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.arc(b*.44,h*.45,b*.05,0,7);c.fill()}
    }
  });
}
function rueckBild(b,h){
  return H.sprite('ccb-ruecken-'+b+'x'+h,b,h,(c)=>{
    const rd=b*.09;H.rundRechteck(c,1,1,b-2,h-2,rd);c.fillStyle='#FBF6EE';c.fill();c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=Math.max(1,b*.015);c.stroke();
    const m=b*.07;H.rundRechteck(c,m,m,b-2*m,h-2*m,rd*.7);const g=c.createLinearGradient(0,0,b,h);g.addColorStop(0,'#5B1A8A');g.addColorStop(1,'#2A0848');c.fillStyle=g;c.fill();
    c.save();c.clip();c.strokeStyle='rgba(255,210,110,.35)';c.lineWidth=Math.max(1,b*.012);
    for(let i=-h;i<b+h;i+=b*.12){c.beginPath();c.moveTo(i,0);c.lineTo(i+h,h);c.stroke();c.beginPath();c.moveTo(i+h,0);c.lineTo(i,h);c.stroke()}c.restore();
    c.beginPath();c.arc(b/2,h/2,b*.22,0,7);c.fillStyle='#2A0848';c.fill();c.strokeStyle='#F2C14E';c.lineWidth=Math.max(1.5,b*.03);c.stroke();
    c.fillStyle='#F2C14E';c.font='400 '+Math.round(b*.2)+'px '+H.SCHRIFT;c.textAlign='center';c.textBaseline='middle';c.fillText('CC',b/2,h/2+1);
  });
}
/* Chip von oben (für den Einsatz auf dem Tisch) */
const CHIP_FARBE={500:'#7B35D6',100:'#139A5B',50:'#E0304E',10:'#2C6FE8'};
function chipBild(w,px){
  return H.sprite('ccb-chip-'+w+'-'+px,px,px,(c,s)=>{
    const f=CHIP_FARBE[w];c.beginPath();c.arc(s/2,s/2,s/2-1,0,7);c.fillStyle=f;c.fill();
    c.strokeStyle='#fff';c.lineWidth=s*.11;c.setLineDash([s*.16,s*.16]);c.beginPath();c.arc(s/2,s/2,s/2-s*.08,0,7);c.stroke();c.setLineDash([]);
    c.beginPath();c.arc(s/2,s/2,s*.3,0,7);c.fillStyle=f;c.fill();c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=s*.03;c.stroke();
    c.fillStyle='#fff';c.font='900 '+Math.round(s*.26)+'px '+H.SCHRIFT;c.textAlign='center';c.textBaseline='middle';c.fillText(String(w),s/2,s/2+1)});
}
function stapelWerte(n){const out=[];for(const w of [500,100,50,10]){while(n>=w&&out.length<9){out.push(w);n-=w}}if(!out.length&&n>0)out.push(10);return out}

/* ======================= Schlitten je Station (bleibt beim Schließen) ======================= */
const schlitten=Object.create(null);
function neuerSchlitten(zufall){const k=[];for(let d=0;d<REGELN.decks;d++)for(let i=0;i<52;i++)k.push(i);
  for(let i=k.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));const t=k[i];k[i]=k[j];k[j]=t}return {karten:k,pos:0}}

const offeneInstanzen=new Set();

/* ======================= DIE PLATTE ======================= */
function oeffnen(el,opt){
  const P=H.platte(el,opt,DEF,{farbe:['#2BD67B','#F2C14E'],lichter:false,titel:'🃏 '+((opt.station&&opt.station.name)||'Blackjack')});
  const L=P.leinwand(P.buehne);const c=L.ctx;
  const sid=(opt.station&&opt.station.id)||'blackjack';
  let S=schlitten[sid];
  if(!S||S.pos>S.karten.length*REGELN.schnitt)S=schlitten[sid]=neuerSchlitten(P.zufall);

  /* Logischer Zustand der Hand */
  let phase='setzen';           // 'setzen' | 'geben' | 'spieler' | 'geber' | 'ende'
  let spieler=[],geber=[],einsatz=0,zuege=[],ergebnis=null,abgerechnet=true,letzterEinsatz=0;
  /* Sichtbare Karten (Animation) */
  let bilder=[];                // {k, wer:'s'|'g', i, x,y, zx,zy, t0, dauer, offen, flipT0, rot}
  const schritte=[];let schrittLaeuft=false;
  let banner=null;              // {text, farbe, t0}
  let tischStapel=0,stapelZiel='tisch',stapelT0=0,mischT0=-1e9;

  /* --- Layout --- */
  let lay=null;
  function layout(){
    const b=L.b,h=L.h;
    const kh=Math.round(H.klemm(h*.3,54,104)),kb=Math.round(kh*.7);
    lay={b,h,kh,kb,gy:Math.max(10,h*.05),sy:h-kh-Math.max(12,h*.06),schuhX:b-30,schuhY:Math.max(8,h*.04),kreisX:Math.max(34,b*.13)};
    lay.kreisY=lay.sy+kh*.55;
  }
  L.beiGroesse=layout;layout();
  function kartenZiel(wer,i,n){
    const ab=Math.min(lay.kb*.62,(lay.b*.62-lay.kb)/Math.max(1,n-1));
    const breite=lay.kb+ab*(n-1);
    const x0=lay.b/2-breite/2+(wer==='s'?lay.b*.06:0);
    return {x:x0+i*ab,y:wer==='g'?lay.gy:lay.sy};
  }

  /* --- Ablauf-Schritte (nacheinander mit Pausen) --- */
  function schritt(fn,pause){schritte.push({fn,pause:pause==null?300:pause});if(!schrittLaeuft)naechster()}
  function naechster(){
    const s=schritte.shift();if(!s){schrittLaeuft=false;knoepfe();return}
    schrittLaeuft=true;try{s.fn()}catch(e){console.error(e)}
    P.nach(P.ruhig?Math.min(s.pause,160):s.pause,naechster);
  }
  function zieheKarte(){if(S.pos>=S.karten.length)S=schlitten[sid]=neuerSchlitten(P.zufall);return S.karten[S.pos++]}
  function zeigeKarte(k,wer,offen){
    schritt(()=>{
      const hand=wer==='s'?spieler:geber;const i=bilder.filter(x=>x.wer===wer).length;
      bilder.push({k,wer,i,x:lay.schuhX,y:lay.schuhY,t0:performance.now(),dauer:P.ruhig?.12:.34,offen,flipT0:0,flipBis:offen});
      P.ton('karte');
      void hand;
    },P.ruhig?140:330);
  }
  function aufdecken(){schritt(()=>{const b=bilder.find(x=>x.wer==='g'&&!x.offen);if(b){b.flipT0=performance.now();b.flipBis=true;P.ton('karte')}},420)}

  /* --- Logik --- */
  function geben(){
    if(phase!=='setzen'&&phase!=='ende')return;
    if(schrittLaeuft)return;
    if(!P.darf()){P.hinweis('Runde vorbei – keine neue Hand');return}
    const e=EL.wert();
    if(e<DEF.minEinsatz){P.hinweis('Zu wenig Chips');return}
    const z=P.setzen(e,{spiel:'blackjack'});if(!z){P.hinweis('Einsatz geht nicht');return}
    einsatz=e;letzterEinsatz=e;zuege=[z];abgerechnet=false;ergebnis=null;
    /* alte Karten weg */
    bilder=[];banner=null;tischStapel=e;stapelZiel='tisch';stapelT0=performance.now();
    P.ton('chip');
    /* Mischen nötig? */
    if(S.pos>S.karten.length*REGELN.schnitt){S=schlitten[sid]=neuerSchlitten(P.zufall);schritt(()=>{mischT0=performance.now();P.ton('mischen');P.hinweis('Neuer Schlitten – wird gemischt')},1500)}
    phase='geben';knoepfe();
    spieler=[zieheKarte()];geber=[zieheKarte()];spieler.push(zieheKarte());geber.push(zieheKarte());
    zeigeKarte(spieler[0],'s',true);zeigeKarte(geber[0],'g',true);zeigeKarte(spieler[1],'s',true);zeigeKarte(geber[1],'g',false);
    const up=rangWert(geber[0]%13);
    if(up>=10&&istBJ(geber)){schritt(()=>P.hinweis('Geber schaut nach …'),700);aufdecken();handEnde();return}
    if(istBJ(spieler)){aufdecken();handEnde();return}
    schritt(()=>{phase='spieler';knoepfe()},0);
  }
  function karte(){
    if(phase!=='spieler'||schrittLaeuft)return;
    phase='geben';knoepfe();
    const k=zieheKarte();spieler.push(k);zeigeKarte(k,'s',true);
    if(wert(spieler).summe>21){aufdecken();handEnde();return}
    if(wert(spieler).summe===21){geberSpielt();return}
    schritt(()=>{phase='spieler';knoepfe()},0);
  }
  function stehen(){if(phase!=='spieler'||schrittLaeuft)return;geberSpielt()}
  function verdoppeln(){
    if(phase!=='spieler'||schrittLaeuft||spieler.length!==2)return;
    const z=P.setzen(einsatz,{spiel:'blackjack',verdoppeln:true});
    if(!z){P.hinweis('Zu wenig Chips zum Verdoppeln');return}
    zuege.push(z);tischStapel=einsatz*2;stapelT0=performance.now();P.ton('chip');
    phase='geben';knoepfe();
    const k=zieheKarte();spieler.push(k);zeigeKarte(k,'s',true);
    if(wert(spieler).summe>21){aufdecken();handEnde();return}
    geberSpielt();
  }
  function geberSpielt(){
    phase='geber';knoepfe();
    aufdecken();
    while(geberZieht(geber)){const k=zieheKarte();geber.push(k);zeigeKarte(k,'g',true)}
    handEnde();
  }
  /* Ergebnis steht logisch fest – Anzeige und Abrechnung als letzter Schritt */
  function handEnde(){
    ergebnis=auswerten(spieler,geber);
    schritt(()=>{zeigeErgebnis()},900);
    schritt(()=>{phase='ende';knoepfe()},0);
  }
  function abrechnen(){
    if(abgerechnet||!ergebnis)return 0;abgerechnet=true;
    let summe=0;
    zuege.forEach((z,i)=>{const g=Math.round(z.einsatz*ergebnis.faktor);summe+=g;
      const x={};if(g>0)x.faktor=ergebnis.faktor;if(i===0&&ergebnis.art==='blackjack')x.blackjack=true;if(i>0)x.verdoppelt=true;z.ende(g,x)});
    return summe;
  }
  function zeigeErgebnis(){
    const summe=abrechnen();const gesetzt=zuege.reduce((a,z)=>a+z.einsatz,0);
    const T={blackjack:['BLACKJACK!','#FFD84A'],gewonnen:['GEWONNEN','#3DFF9A'],geberUeber:['GEBER ÜBERKAUFT','#3DFF9A'],gleich:['UNENTSCHIEDEN','#BFD4FF'],
      verloren:['VERLOREN','#FF6B7E'],ueber:['ÜBERKAUFT','#FF6B7E'],geberBJ:['GEBER HAT BLACKJACK','#FF6B7E']}[ergebnis.art];
    banner={text:T[0],farbe:T[1],t0:performance.now()};
    if(summe>gesetzt){P.gewinn(summe,gesetzt,{titel:ergebnis.art==='blackjack'?'BLACKJACK 3:2':'GEWINN',x:lay.kreisX,y:lay.kreisY});stapelZiel='gewonnen';tischStapel=summe}
    else if(summe===gesetzt){P.ton('chip');stapelZiel='zurueck'}
    else{P.ton('verloren');stapelZiel='weg';P.vibrieren(20)}
    stapelT0=performance.now();
  }
  /* Schließen / Rundenende: Spieler steht, Geber spielt fertig, sofort abrechnen */
  function abschliessen(){
    if(abgerechnet)return;
    if(!ergebnis){
      if(wert(spieler).summe<=21&&!istBJ(spieler)&&!(rangWert(geber[0]%13)>=10&&istBJ(geber)))while(geberZieht(geber))geber.push(zieheKarte());
      ergebnis=auswerten(spieler,geber);
    }
    abrechnen();
  }

  /* --- Knöpfe --- */
  const EL=P.einsatzLeiste(P.fuss,{beiWahl:()=>knoepfe()});
  const kGeben=P.knopf(P.fuss,'GEBEN','gruen',geben);
  const kKarte=P.knopf(P.fuss,'KARTE','gruen',karte);
  const kStehen=P.knopf(P.fuss,'STEHEN','rot',stehen);
  const kDoppel=P.knopf(P.fuss,'×2','gold',verdoppeln);
  function knoepfe(){
    const hand=phase==='spieler'||phase==='geben'||phase==='geber';
    EL.el.style.display=hand?'none':'';kGeben.style.display=hand?'none':'';
    [kKarte,kStehen,kDoppel].forEach(k=>k.style.display=hand?'':'none');
    if(hand){
      const frei=phase==='spieler'&&!schrittLaeuft;
      kKarte.disabled=!frei;kStehen.disabled=!frei;
      const kannV=frei&&spieler.length===2&&(+opt.chips()>=einsatz);
      kDoppel.disabled=!kannV;kKarte.setze('KARTE');kStehen.setze('STEHEN');kDoppel.setze('×2','verdoppeln');
      return;
    }
    if(P.vorbei()){kGeben.setze('Runde vorbei');kGeben.disabled=true;return}
    const e=EL.wert();kGeben.disabled=e<DEF.minEinsatz||schrittLaeuft;
    kGeben.setze(letzterEinsatz&&phase==='ende'?'NOCHMAL':'GEBEN',e<DEF.minEinsatz?'zu wenig Chips':'Einsatz '+H.chipsText(e));
  }
  P.beiRundenende=()=>knoepfe();
  const iv=setInterval(()=>{if(phase==='setzen'||phase==='ende')knoepfe()},700);P.beimStopp(()=>clearInterval(iv));
  knoepfe();
  const taste=e=>{if(e.target&&/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName))return;
    if(e.code==='Space'||e.key==='Enter'){e.preventDefault();phase==='spieler'?stehen():geben()}
    else if(e.key==='k'||e.key==='h')karte();else if(e.key==='d'||e.key==='2')verdoppeln();else if(e.key==='s')stehen()};
  window.addEventListener('keydown',taste);P.beimStopp(()=>window.removeEventListener('keydown',taste));

  /* --- Zeichnen --- */
  let tisch=null;
  function baueTisch(){
    const {b,h}=lay,dpr=L.dpr;const cv=document.createElement('canvas');cv.width=Math.round(b*dpr);cv.height=Math.round(h*dpr);const g=cv.getContext('2d');g.scale(dpr,dpr);
    const f=g.createRadialGradient(b/2,h*.45,10,b/2,h*.5,Math.max(b,h)*.75);f.addColorStop(0,'#1E8A55');f.addColorStop(.55,'#0F5E3A');f.addColorStop(1,'#062818');g.fillStyle=f;g.fillRect(0,0,b,h);
    /* Filz-Struktur */
    g.globalAlpha=.05;g.fillStyle='#000';for(let i=0;i<500;i++){g.fillRect((i*73)%b,(i*131)%h,1,1)}g.globalAlpha=1;
    /* Bogen-Aufdruck */
    const mx=b/2,my=lay.gy+lay.kh+h*.02-b*.9;const rr=b*.9+h*.12;
    g.save();g.strokeStyle='rgba(242,193,78,.55)';g.lineWidth=1.5;g.beginPath();g.arc(mx,my,rr,Math.PI*.28,Math.PI*.72);g.stroke();
    g.beginPath();g.arc(mx,my,rr+24,Math.PI*.3,Math.PI*.7);g.stroke();g.restore();
    const bogenText=(t,r,gr,farbe)=>{g.save();g.font=gr+'px '+H.SCHRIFT;g.fillStyle=farbe;g.textAlign='center';g.textBaseline='middle';
      const breite=g.measureText(t).width,winkel=breite/r;let a=Math.PI/2+winkel/2;
      for(const ch of t){const w=g.measureText(ch).width/r;a-=w/2;g.save();g.translate(mx+Math.cos(a)*r,my+Math.sin(a)*r);g.rotate(a-Math.PI/2);g.fillText(ch,0,0);g.restore();a-=w/2}g.restore()};
    if(h>=200){bogenText('BLACKJACK ZAHLT 3 ZU 2',rr+12,Math.round(H.klemm(b*.045,12,18)),'rgba(242,193,78,.85)');
      bogenText('Geber zieht bis 16 · steht auf 17',rr+36,Math.round(H.klemm(b*.03,9,12)),'rgba(255,255,255,.45)')}
    /* Einsatzkreis */
    g.beginPath();g.arc(lay.kreisX,lay.kreisY,24,0,7);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.stroke();
    g.beginPath();g.arc(lay.kreisX,lay.kreisY,19,0,7);g.strokeStyle='rgba(242,193,78,.4)';g.lineWidth=1;g.stroke();
    /* Schlitten (Schuh) */
    g.save();g.translate(lay.schuhX,lay.schuhY);g.rotate(.25);
    H.rundRechteck(g,-16,-2,36,lay.kh*.62,6);g.fillStyle='#120A1E';g.fill();g.strokeStyle='rgba(242,193,78,.6)';g.lineWidth=1.5;g.stroke();
    g.fillStyle='#5B1A8A';g.fillRect(-12,4,28,lay.kh*.5);g.restore();
    /* Ablage links */
    g.save();g.translate(14,lay.schuhY+4);H.rundRechteck(g,0,0,lay.kb*.55,lay.kh*.45,5);g.strokeStyle='rgba(255,255,255,.2)';g.setLineDash([4,3]);g.stroke();g.restore();
    /* Lichtkegel von oben */
    const l=g.createRadialGradient(b/2,-h*.2,10,b/2,h*.3,h*.9);l.addColorStop(0,'rgba(255,240,200,.18)');l.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=l;g.fillRect(0,0,b,h);
    tisch=cv;
  }
  const altLay=L.beiGroesse;L.beiGroesse=()=>{altLay();tisch=null};
  function summenSchild(x,y,text,farbe){
    c.save();c.font='900 14px '+H.SCHRIFT;const w=Math.max(30,c.measureText(text).width+16);
    H.rundRechteck(c,x,y-12,w,24,12);c.fillStyle='rgba(8,4,16,.82)';c.fill();c.strokeStyle=farbe||'rgba(255,255,255,.4)';c.lineWidth=1.5;c.stroke();
    c.fillStyle=farbe||'#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x+w/2,y+1);c.restore();
  }
  function handText(hand,nurErste){
    const sichtbar=nurErste?[hand[0]]:hand;const w=wert(sichtbar);
    if(!nurErste&&istBJ(hand))return 'BJ';
    if(w.weich&&w.summe<21)return (w.summe-10)+'/'+w.summe;
    return String(w.summe);
  }
  function zeichne(dt,t){
    const {b,h,kb,kh}=lay;
    if(!tisch)baueTisch();
    c.clearRect(0,0,b,h);c.drawImage(tisch,0,0,b,h);
    /* Mischen: Karten flattern am Schlitten */
    const ms=(t-mischT0)/1000;
    if(ms<1.4){for(let i=0;i<6;i++){const a=Math.sin(ms*14+i)*.4;c.save();c.translate(b/2+(i-2.5)*kb*.18,h*.45);c.rotate(a);c.drawImage(rueckBild(Math.round(kb*.7*L.dpr),Math.round(kh*.7*L.dpr)),-kb*.35,-kh*.35,kb*.7,kh*.7);c.restore()}}
    /* Karten */
    const pxB=Math.round(kb*L.dpr),pxH=Math.round(kh*L.dpr);
    const nS=bilder.filter(x=>x.wer==='s').length,nG=bilder.filter(x=>x.wer==='g').length;
    for(const k of bilder){
      const z=kartenZiel(k.wer,k.i,k.wer==='s'?nS:nG);
      const u=H.klemm((t-k.t0)/1000/k.dauer,0,1),e=H.ausKubisch(u);
      const x=H.lerp(lay.schuhX-kb/2,z.x,e),y=H.lerp(lay.schuhY,z.y,e)-Math.sin(u*Math.PI)*kh*.12;
      const rot=H.lerp(.5,0,e);
      /* Umdrehen: erst wenn angekommen */
      let skx=1,offen=false;
      if(k.flipBis){if(!k.flipT0&&u>=1)k.flipT0=t;
        const f=k.flipT0?H.klemm((t-k.flipT0)/(P.ruhig?60:200),0,1):0;skx=Math.abs(Math.cos(f*Math.PI));offen=f>=.5;if(f>=1){k.offen=true;skx=1;offen=true}}
      if(k.offen)offen=true;
      c.save();c.translate(x+kb/2,y+kh/2);c.rotate(rot);
      c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=P.ruhig?0:8;c.shadowOffsetY=3;
      c.scale(Math.max(.02,skx),1);
      c.drawImage(offen?kartenBild(k.k,pxB,pxH):rueckBild(pxB,pxH),-kb/2,-kh/2,kb,kh);
      c.restore();
    }
    /* Summen */
    const fertigG=bilder.filter(x=>x.wer==='g'&&x.offen);
    if(fertigG.length){const alle=fertigG.length===geber.length&&bilder.filter(x=>x.wer==='g').length===geber.length;
      const z=kartenZiel('g',nG-1,nG);summenSchild(Math.min(b-56,z.x+kb+8),lay.gy+kh/2,alle?handText(geber):handText(geber.slice(0,fertigG.length)),wert(alle?geber:geber.slice(0,fertigG.length)).summe>21?'#FF6B7E':null)}
    const sichtS=bilder.filter(x=>x.wer==='s'&&(t-x.t0)/1000>=x.dauer);
    if(sichtS.length){const hand=spieler.slice(0,sichtS.length);const z=kartenZiel('s',nS-1,nS);const s=wert(hand).summe;
      summenSchild(Math.min(b-56,z.x+kb+8),lay.sy+kh/2,handText(hand),s>21?'#FF6B7E':(s===21?'#FFD84A':null))}
    /* Einsatz-Stapel */
    if(tischStapel>0){
      const a=(t-stapelT0)/1000;let sx=lay.kreisX,sy=lay.kreisY,alpha=1;
      if(stapelZiel==='weg'&&a>.5){const u=H.klemm((a-.5)/.5,0,1);sy=H.lerp(lay.kreisY,lay.gy+kh/2,H.glatt(u));sx=H.lerp(lay.kreisX,b/2,H.glatt(u));alpha=1-u}
      if(stapelZiel==='gewonnen'&&a>1.6){const u=H.klemm((a-1.6)/.5,0,1);sy=H.lerp(lay.kreisY,h+30,H.glatt(u));alpha=1-u}
      if(stapelZiel==='zurueck'&&a>1.2){const u=H.klemm((a-1.2)/.5,0,1);sy=H.lerp(lay.kreisY,h+30,H.glatt(u));alpha=1-u}
      if(alpha>0){
        const werte=stapelWerte(tischStapel),px=Math.round(30*L.dpr);c.save();c.globalAlpha=alpha;
        werte.forEach((w,i)=>{c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(sx,sy-i*3+3,15,9,0,0,7);c.fill();c.save();c.translate(sx,sy-i*3);c.scale(1,.62);c.drawImage(chipBild(w,px),-15,-15,30,30);c.restore()});
        c.font='900 11px '+H.SCHRIFT;c.fillStyle='#fff';c.textAlign='center';c.shadowColor='#000';c.shadowBlur=4;c.fillText(H.chipsText(tischStapel),sx,sy+22);c.restore();
      }
    }else if(phase==='setzen'){c.save();c.font='900 10px '+H.SCHRIFT;c.fillStyle='rgba(255,255,255,.5)';c.textAlign='center';c.fillText('EINSATZ',lay.kreisX,lay.kreisY+3);c.restore()}
    /* Ergebnis-Banner */
    if(banner){const a=(t-banner.t0)/1000;const s=a<.3?H.ausBack(a/.3,2.2):1;
      c.save();c.translate(b/2,(lay.gy+kh+lay.sy)/2);c.scale(s,s);
      c.font=Math.round(H.klemm(b*.075,20,32))+'px '+H.SCHRIFT;c.textAlign='center';c.textBaseline='middle';
      const w=c.measureText(banner.text).width+30;H.rundRechteck(c,-w/2,-19,w,38,19);c.fillStyle='rgba(8,4,18,.85)';c.fill();c.strokeStyle=banner.farbe;c.lineWidth=2;c.stroke();
      c.fillStyle=banner.farbe;c.shadowColor=banner.farbe;c.shadowBlur=P.ruhig?0:14;c.fillText(banner.text,0,1);c.restore()}
    else if(phase==='setzen'&&!bilder.length){c.save();c.font='15px '+H.SCHRIFT;c.fillStyle='rgba(255,255,255,.6)';c.textAlign='center';c.fillText('Einsatz wählen und GEBEN tippen',b/2,lay.gy+kh*.55);c.restore()}
  }
  P.schleife(zeichne);

  const inst={abschliessen};offeneInstanzen.add(inst);
  return {
    schliessen(){abschliessen();offeneInstanzen.delete(inst);P.zu()},
    rundenende(){abschliessen();knoepfe()}
  };
}

const DEF={
  id:'blackjack',name:'Blackjack',emoji:'🃏',
  regel:'Komm näher an 21 als der Geber, ohne drüber zu gehen.',
  anleitung:'Einsatz wählen und GEBEN tippen. Dann KARTE für eine weitere Karte, STEHEN zum Aufhören oder ×2 zum Verdoppeln (genau eine Karte). Blackjack zahlt 3:2, der Geber steht auf 17.',
  minEinsatz:10,maxEinsatz:null,
  maxQuote:REGELN.blackjack,
  gemeinsam:false,
  REGELN,
  simulieren,
  /* Bot: eine Hand mit Grundstrategie. Verdoppeln → zweiter Eintrag (wie in der Platte). */
  bot(rng,chips){
    const e=H.botEinsatz(rng,chips,DEF.minEinsatz,DEF.maxEinsatz);
    if(!e)return [];
    const r=simHand(rng,e,chips>=2*e);
    const f=r.gewinn/r.einsatz;
    const erst={};if(r.blackjack)erst.blackjack=true;if(f>0)erst.faktor=f;
    const out=[{einsatz:e,gewinn:Math.round(e*f),extra:erst}];
    if(r.doppelt){const x={verdoppelt:true};if(f>0)x.faktor=f;out.push({einsatz:e,gewinn:Math.round(e*f),extra:x})}
    return out;
  },
  rundenende(){for(const i of offeneInstanzen)i.abschliessen()},
  oeffnen,
  _wert:wert,_strategie:strategie,_auswerten:auswerten
};
CC.registrieren(DEF);
})(this);
