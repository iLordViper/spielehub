/* ==========================================================================
   CASINOCLASH · KUGELFALL (casinoclash/spiele/kugelfall.js)
   --------------------------------------------------------------------------
   Plinko-Art: Kugel fällt durch 12 Reihen Stifte und landet in einem von 13
   Fächern. Jeder Stift lenkt mit 50 % nach links oder rechts ab → das Fach
   ist binomialverteilt (Mitte häufig, Ränder selten). Vertrag:
   docs/casinoclash-schnittstellen.md, Abschnitt 3.

   QUOTEN (Tabelle RISIKO unten, Faktor inkl. Einsatz, Fach 0 … 12)
     Wahrscheinlichkeit Fach k = C(12,k) / 4096:
       Rand 1/4096 · 12 · 66 · 220 · 495 · 792 · Mitte 924
     niedrig  5 · 2,5 · 1,5 · 1,3 · 1,1 · 1 · 0,5   → Quote 97,05 %
     mittel  10 · 5 · 3 · 1,7 · 1 · 0,8 · 0,5        → Quote 97,73 %
     hoch    50 · 15 · 6 · 2,5 · 1 · 0,3 · 0,2       → Quote 97,73 %
     (Quote = Σ p(k)·faktor(k); quote(risiko) rechnet es exakt aus.)
     extra: faktor, ab 10× zusätzlich {gross:true}. maxQuote = 50.

   BEDIENUNG
     Risiko oben links wählen (nur, wenn keine Kugel fällt), Einsatz-Chip
     wählen, KUGEL tippen (oder oben aufs Brett) – beliebig oft hintereinander,
     bis zu MAX_KUGELN fallen gleichzeitig. Jede Kugel = ein Zug.
     Das Ergebnis steht beim Abwurf fest (Pfad aus opt.zufall); Schließen oder
     Rundenende rechnet fallende Kugeln sofort ab.

   SO FÜGST DU EINE RISIKOSTUFE HINZU
     1. In RISIKO einen Eintrag {name, kurz, faecher:[13 Faktoren]} anlegen
        (symmetrisch, Rand = selten). Quote mit der Formel oben auf 96–98 %
        bringen – am meisten wirken die Fächer 4–8 (Mitte).
     2. Fertig: der Knopf oben links entsteht automatisch, der Test prüft die
        Quote über 1 Mio. Kugeln. maxQuote passt sich an (größter Faktor).
   ========================================================================== */
(function(root){
'use strict';
const CC=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.CCSpiele;
const H=CC.helfer;

/* ======================= QUOTEN-TABELLE ======================= */
const REIHEN=12;
const sym=h=>h.concat(h.slice(0,-1).reverse());   // [Rand … Mitte] → 13 Fächer
const RISIKO={
  niedrig:{name:'Niedrig',kurz:'NIEDRIG',faecher:sym([5,2.5,1.5,1.3,1.1,1,0.5])},
  mittel: {name:'Mittel', kurz:'MITTEL', faecher:sym([10,5,3,1.7,1,0.8,0.5])},
  hoch:   {name:'Hoch',   kurz:'HOCH',   faecher:sym([50,15,6,2.5,1,0.3,0.2])}
};
const MAX_KUGELN=15;
const risikoVon=w=>RISIKO[(w&&w.risiko)||w]||RISIKO.mittel;

/* ---------- Regeln (rein) ---------- */
function pfad(rng){const p=[];for(let i=0;i<REIHEN;i++)p.push(rng()<.5?0:1);return p}
const fachVon=p=>p.reduce((a,b)=>a+b,0);
function ergebnis(einsatz,R,fach){
  const f=R.faecher[fach];const gewinn=Math.round(einsatz*f);
  const extra={faktor:f};if(f>=10)extra.gross=true;
  return {gewinn,extra,fach};
}
function simulieren(rng,einsatz,wahl){return ergebnis(einsatz,risikoVon(wahl),fachVon(pfad(rng)))}
function binom(n,k){let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r}
function quote(risiko){const R=RISIKO[risiko];let q=0;for(let k=0;k<=REIHEN;k++)q+=binom(REIHEN,k)/Math.pow(2,REIHEN)*R.faecher[k];return q}

/* Farbe eines Fachs nach Faktor */
function fachFarbe(f){return f>=10?['#FF2E63','#8A0A2E']:f>=3?['#FF7A2E','#8A3200']:f>=1.5?['#FFC83D','#8A5A00']:f>=1?['#7CE85D','#2A7A10']:['#3DC8FF','#0A4A8A']}

const offeneInstanzen=new Set();

/* ======================= DIE PLATTE ======================= */
const STIL=`
.cck-risiko{position:absolute;left:8px;top:8px;z-index:3;display:flex;flex-direction:column;gap:5px}
.cck-risiko button{width:70px;height:var(--rh,38px);border-radius:12px;font-family:var(--font-display,${H.SCHRIFT});font-size:12.5px;letter-spacing:.4px;color:rgba(255,255,255,.75);
 background:rgba(20,8,40,.75);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.16);transition:transform .1s,box-shadow .2s,color .2s}
.cck-risiko button.an{color:#fff;background:linear-gradient(180deg,#FF5CA8,#9A1E6A);box-shadow:inset 0 0 0 1.5px #FFC0E0,0 0 14px rgba(255,80,170,.6)}
.cck-risiko button:disabled:not(.an){opacity:.4}
.cck-risiko small{display:block;font-family:var(--font-body,"Nunito",sans-serif);font-size:9.5px;font-weight:900;opacity:.8;margin-top:1px}
.cck-verlauf{position:absolute;right:8px;top:8px;z-index:3;display:flex;flex-direction:column;gap:3px;align-items:flex-end}
.cck-verlauf span{min-width:40px;padding:3px 7px;border-radius:8px;font-size:11.5px;font-weight:900;text-align:center;color:#1A0A10;font-variant-numeric:tabular-nums;animation:cckRein .3s cubic-bezier(.2,1.6,.4,1)}
.cck-verlauf span:nth-child(n+2){opacity:.75}
@keyframes cckRein{from{transform:translateX(30px) scale(.6);opacity:0}}`;

function oeffnen(el,opt){
  H.stil('cck-stil',STIL);
  const P=H.platte(el,opt,DEF,{farbe:['#FF4FA0','#9B4DFF'],titel:'🔻 '+((opt.station&&opt.station.name)||'Kugelfall')});
  const L=P.leinwand(P.buehne);const c=L.ctx;
  let risiko='mittel';try{const m=localStorage.getItem('cc_kugelfall_risiko');if(RISIKO[m])risiko=m}catch(e){}

  /* --- Risiko-Knöpfe und Verlauf --- */
  const rbox=H.el('div','cck-risiko',P.buehne);const rk={};
  for(const id of Object.keys(RISIKO)){const b=H.el('button','',rbox);b.appendChild(document.createTextNode(RISIKO[id].kurz));H.el('small','',b,'bis '+H.faktorText(Math.max.apply(null,RISIKO[id].faecher)));
    b.onclick=()=>{if(b.disabled)return;risiko=id;try{localStorage.setItem('cc_kugelfall_risiko',id)}catch(e){}P.ton('klick');risikoZeigen();hintergrund=null};rk[id]=b}
  const verlauf=H.el('div','cck-verlauf',P.buehne);
  function risikoZeigen(){const fallen=kugeln.some(k=>!k.gelandet);for(const id in rk){rk[id].classList.toggle('an',id===risiko);rk[id].disabled=fallen&&id!==risiko}}

  /* --- Layout --- */
  let lay=null,hintergrund=null;
  function layout(){
    const b=L.b,h=L.h;
    const sx=Math.min((b-20)/13,(h-20)/9.5);
    const fachH=H.klemm(sx*.95,20,30);
    const oben=14;
    const sy=Math.max(9,(h-oben-fachH-14)/(REIHEN+.6));
    const y0=oben+sy*.6;              // Reihe 0
    lay={b,h,sx,sy,y0,fachY:y0+(REIHEN-1)*sy+sy*.75,fachH,stiftR:Math.max(2,Math.min(3.4,sx*.11)),kugelR:Math.max(3.6,Math.min(7,sx*.22)),mx:b/2};
    P.buehne.style.setProperty('--rh',Math.round(H.klemm(h*.13,34,42))+'px');
    hintergrund=null;
  }
  L.beiGroesse=layout;layout();
  const stiftX=(r,j)=>lay.mx+(j-(r+2)/2)*lay.sx;
  const stiftY=r=>lay.y0+r*lay.sy;
  const fachX=k=>lay.mx+(k-6)*lay.sx;

  /* Stifte, die gerade getroffen wurden (leuchten kurz) */
  const glimm=new Map();       // 'r:j' → Zeit
  const fachGlimm=new Array(13).fill(-1e9);

  /* --- Statischer Hintergrund (Brett + Stifte + Fächer-Rahmen) --- */
  function baueHintergrund(){
    const {b,h,sx,stiftR}=lay,dpr=L.dpr;const cv=document.createElement('canvas');cv.width=Math.round(b*dpr);cv.height=Math.round(h*dpr);const g=cv.getContext('2d');g.scale(dpr,dpr);
    const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#1E0B3E');bg.addColorStop(1,'#0A0418');g.fillStyle=bg;g.fillRect(0,0,b,h);
    /* Neon-Dreieck als Rahmen der Pyramide */
    g.save();g.strokeStyle='rgba(255,79,160,.35)';g.lineWidth=2;g.shadowColor='#FF4FA0';g.shadowBlur=10;g.beginPath();
    g.moveTo(stiftX(0,0)-sx*.6,stiftY(0)-lay.sy*.5);g.lineTo(stiftX(REIHEN-1,0)-sx*.6,stiftY(REIHEN-1)+lay.sy*.3);g.moveTo(stiftX(0,2)+sx*.6,stiftY(0)-lay.sy*.5);g.lineTo(stiftX(REIHEN-1,REIHEN+1)+sx*.6,stiftY(REIHEN-1)+lay.sy*.3);g.stroke();g.restore();
    /* Stifte */
    const stift=H.sprite('cck-stift-'+Math.round(stiftR*dpr*10),stiftR*2*dpr+4,stiftR*2*dpr+4,(cc,s)=>{const r=s/2-2;const gr=cc.createRadialGradient(s/2-r*.35,s/2-r*.4,r*.1,s/2,s/2,r);gr.addColorStop(0,'#FFFFFF');gr.addColorStop(.5,'#C8C0E8');gr.addColorStop(1,'#6A5A9A');cc.fillStyle=gr;cc.beginPath();cc.arc(s/2,s/2,r,0,7);cc.fill()});
    for(let r=0;r<REIHEN;r++)for(let j=0;j<r+3;j++){const x=stiftX(r,j),y=stiftY(r);g.drawImage(stift,x-stiftR-2/dpr,y-stiftR-2/dpr,stiftR*2+4/dpr,stiftR*2+4/dpr)}
    hintergrund=cv;
  }

  /* --- Kugeln --- */
  const kugeln=[];   // {pfad, fach, R, einsatz, zug, t0, seg, dauerSeg:[…], hub:[…], spur:[], gelandet, x, y, farbe}
  function abwurf(){
    if(!P.darf()){P.hinweis('Runde vorbei – keine neuen Kugeln');return}
    if(kugeln.filter(k=>!k.gelandet).length>=MAX_KUGELN){P.hinweis('Moment – zu viele Kugeln unterwegs');return}
    const e=EL.wert();if(e<DEF.minEinsatz){P.hinweis('Zu wenig Chips');return}
    const R=RISIKO[risiko];
    const z=P.setzen(e,{spiel:'kugelfall',risiko});if(!z){P.hinweis('Einsatz geht nicht');return}
    const p=pfad(P.zufall);const fach=fachVon(p);const erg=ergebnis(e,R,fach);
    /* Animation: je Abschnitt Dauer und Abprall-Stärke etwas verschieden */
    const dauer=[],hub=[];for(let i=0;i<=REIHEN;i++){dauer.push((P.ruhig?.07:.13)+P.zufall()*(P.ruhig?.01:.05));hub.push(.35+P.zufall()*.7)}
    const k={pfad:p,fach,R,risiko,einsatz:e,zug:z,erg,t:-(P.ruhig?.15:.32),seg:-1,dauer,hub,spur:[],gelandet:false,abgerechnet:false,
      startX:lay.mx+(P.zufall()-.5)*lay.sx*.3,farbe:['#FFE27A','#FF7AD9','#7AF0FF','#B6FF7A'][kugeln.length%4]};
    kugeln.push(k);P.ton('chip');P.vibrieren(6);risikoZeigen();knopfSetzen();
  }
  function abrechnen(k){if(k.abgerechnet)return;k.abgerechnet=true;k.zug.ende(k.erg.gewinn,k.erg.extra)}
  function landen(k){
    k.gelandet=true;abrechnen(k);fachGlimm[k.fach]=performance.now();
    const f=k.erg.extra.faktor,x=fachX(k.fach),y=lay.fachY;
    const rang=k.R.faecher.slice().sort((a,b)=>a-b);const wert=rang.indexOf(f)/(rang.length-1);
    P.ton('fach',f<1?.1:Math.max(.3,wert));
    const farbe=fachFarbe(f)[0];
    if(f>=10){P.gewinn(k.erg.gewinn,k.einsatz,{titel:H.faktorText(f)+' TREFFER!',x,y,oben:'40%'})}
    else if(f>1){P.schwebe('+'+H.chipsText(k.erg.gewinn),x,y-14,farbe);P.muenzen(Math.min(14,Math.round(f*4)),x,y);if(f>=3){P.licht('gewinn',900);P.ton('gewinnKlein')}}
    else P.schwebe(H.faktorText(f),x,y-14,'rgba(200,220,255,.8)');
    P.funken(10,x,y,farbe);
    const s=H.el('span','',null,H.faktorText(f));s.style.background=farbe;verlauf.insertBefore(s,verlauf.firstChild);while(verlauf.children.length>Math.max(3,Math.floor((lay.h-20)/26)))verlauf.lastChild.remove();
    risikoZeigen();knopfSetzen();
  }
  /* Position einer Kugel zum Zeitpunkt k.t (Abschnitt seg von Kontakt r zu r+1) */
  function kontakt(k,r){
    /* Kontaktpunkt auf Stift r (Kugel sitzt oben auf dem Stift) */
    let rechts=0;for(let i=0;i<r;i++)rechts+=k.pfad[i];
    const x=lay.mx+(rechts-r/2)*lay.sx,y=stiftY(r)-lay.stiftR-lay.kugelR*.9;
    return {x,y,j:rechts+1};
  }
  function bewegen(k,dt){
    k.t+=dt;
    if(k.gelandet){k.ruhe=(k.ruhe||0)+dt;return}
    /* Anflug von oben auf Stift 0 */
    if(k.t<0){const u=1+k.t/(P.ruhig?.15:.32);const z=kontakt(k,0);k.x=H.lerp(k.startX,z.x,u);k.y=H.lerp(z.y-lay.sy*1.6,z.y,u*u);return}
    /* Abschnitt seg (0 … REIHEN-1) führt von Stift seg zu Stift seg+1 bzw. vom letzten Stift ins Fach */
    let t=k.t,seg=0;while(seg<REIHEN&&t>=k.dauer[seg]){t-=k.dauer[seg];seg++}
    if(seg!==k.seg){
      for(let s=k.seg+1;s<=Math.min(seg,REIHEN-1);s++){const z=kontakt(k,s);glimm.set(s+':'+z.j,performance.now());P.ton('stift',s/(REIHEN-1))}
      k.seg=seg;
      if(seg>=REIHEN){landen(k);k.x=fachX(k.fach);k.y=lay.fachY+lay.fachH*.45;return}
    }
    const u=t/k.dauer[seg];
    const a=kontakt(k,seg);
    const ziel=seg<REIHEN-1?kontakt(k,seg+1):{x:fachX(k.fach),y:lay.fachY+lay.fachH*.45};
    const dy=ziel.y-a.y,dx=ziel.x-a.x;const A=dy*k.hub[seg];
    k.x=a.x+dx*(u*.55+.45*(1-(1-u)*(1-u)));
    k.y=a.y-A*u+(dy+A)*u*u;
  }

  /* --- Zeichnen --- */
  function zeichne(dt,tt){
    const {b,h,sx,stiftR,kugelR,fachH}=lay;
    if(!hintergrund)baueHintergrund();
    c.clearRect(0,0,b,h);c.drawImage(hintergrund,0,0,b,h);
    /* leuchtende Stifte */
    if(glimm.size){c.save();c.globalCompositeOperation='lighter';
      for(const [key,t0] of glimm){const a=(tt-t0)/260;if(a>1){glimm.delete(key);continue}const [r,j]=key.split(':').map(Number);const x=stiftX(r,j),y=stiftY(r);
        const g=c.createRadialGradient(x,y,0,x,y,stiftR*4.5);g.addColorStop(0,'rgba(255,190,240,'+(1-a)+')');g.addColorStop(1,'rgba(255,120,220,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,stiftR*4.5,0,7);c.fill()}
      c.restore()}
    /* Fächer */
    const R=RISIKO[risiko];
    c.save();c.textAlign='center';c.textBaseline='middle';
    const fs=Math.round(H.klemm(sx*.36,8.5,13));
    for(let k=0;k<=REIHEN;k++){
      const f=R.faecher[k],[f1,f2]=fachFarbe(f);const x=fachX(k)-sx/2+1.5,w=sx-3;
      const a=(tt-fachGlimm[k])/1000;const hupf=a<.35?Math.sin(a/.35*Math.PI)*5:0;const y=lay.fachY+hupf;
      const gr=c.createLinearGradient(0,y,0,y+fachH);gr.addColorStop(0,f1);gr.addColorStop(1,f2);
      H.rundRechteck(c,x,y,w,fachH,5);c.fillStyle=gr;c.fill();
      if(a<1.2){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.max(0,1-a/1.2);c.shadowColor=f1;c.shadowBlur=P.ruhig?0:18;c.fill();c.restore()}
      c.fillStyle='rgba(20,5,10,.85)';c.font='900 '+fs+'px '+H.SCHRIFT;
      c.fillText(String(f).replace('.',',')+(sx>26||String(f).length<3?'×':''),fachX(k),y+fachH/2+1);
    }
    c.restore();
    /* Kugeln mit Leuchtspur */
    c.save();
    for(let i=kugeln.length-1;i>=0;i--){
      const k=kugeln[i];bewegen(k,dt);
      if(k.gelandet&&k.ruhe>.45){kugeln.splice(i,1);continue}
      if(!P.ruhig){k.spur.push(k.x,k.y);if(k.spur.length>14)k.spur.splice(0,2)}
      c.globalCompositeOperation='lighter';
      for(let s=0;s<k.spur.length;s+=2){const a=s/k.spur.length;c.fillStyle=k.farbe;c.globalAlpha=a*.35;c.beginPath();c.arc(k.spur[s],k.spur[s+1],kugelR*(.4+a*.6),0,7);c.fill()}
      c.globalAlpha=k.gelandet?Math.max(0,1-k.ruhe/.45):1;c.globalCompositeOperation='source-over';
      const g=c.createRadialGradient(k.x-kugelR*.35,k.y-kugelR*.4,kugelR*.1,k.x,k.y,kugelR);g.addColorStop(0,'#FFFFFF');g.addColorStop(.45,k.farbe);g.addColorStop(1,'#5A1040');
      c.shadowColor=k.farbe;c.shadowBlur=P.ruhig?0:10;c.fillStyle=g;c.beginPath();c.arc(k.x,k.y,kugelR,0,7);c.fill();c.shadowBlur=0;
    }
    c.restore();c.globalAlpha=1;
    if(!kugeln.length&&!erstWurf&&P.darf()){c.save();c.font='14px '+H.SCHRIFT;c.fillStyle='rgba(255,255,255,.55)';c.textAlign='center';c.fillText('KUGEL tippen – so oft du willst',b/2,stiftY(4)+lay.sy*.3);c.restore()}
  }
  let erstWurf=false;
  P.schleife(zeichne);

  /* Tippen aufs Brett oben = Kugel */
  L.c.addEventListener('pointerdown',e=>{const r=L.c.getBoundingClientRect();if(e.clientY-r.top<lay.fachY-lay.sy*2){erstWurf=true;abwurf()}});

  /* --- Fuß --- */
  const EL=P.einsatzLeiste(P.fuss,{beiWahl:()=>knopfSetzen()});
  const knopf=P.knopf(P.fuss,'KUGEL','',()=>{erstWurf=true;abwurf()});
  function knopfSetzen(){
    if(P.vorbei()){knopf.setze('Runde vorbei');knopf.disabled=true;return}
    const e=EL.wert();knopf.disabled=e<DEF.minEinsatz;
    const n=kugeln.filter(k=>!k.gelandet).length;
    knopf.setze('KUGEL',e<DEF.minEinsatz?'zu wenig Chips':(n?n+' unterwegs':'Einsatz '+H.chipsText(e)));
  }
  P.beiRundenende=()=>knopfSetzen();
  const iv=setInterval(knopfSetzen,700);P.beimStopp(()=>clearInterval(iv));
  const taste=e=>{if(e.target&&/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName))return;if(e.code==='Space'||e.key==='Enter'){e.preventDefault();erstWurf=true;abwurf()}};
  window.addEventListener('keydown',taste);P.beimStopp(()=>window.removeEventListener('keydown',taste));
  risikoZeigen();knopfSetzen();

  function abschliessen(){for(const k of kugeln)abrechnen(k)}
  const inst={abschliessen};offeneInstanzen.add(inst);
  return {
    schliessen(){abschliessen();offeneInstanzen.delete(inst);P.zu()},
    rundenende(){abschliessen();knopfSetzen()}
  };
}

const DEF={
  id:'kugelfall',name:'Kugelfall',emoji:'🔻',
  regel:'Lass Kugeln durch die Stifte fallen – das Fach zeigt den Gewinn.',
  anleitung:'Risiko wählen, Einsatz-Chip wählen und KUGEL tippen – so oft du willst. Die Mitte ist häufig, die Ränder selten. Bei hohem Risiko zahlt der äußerste Rand 50-fach.',
  minEinsatz:10,maxEinsatz:null,
  maxQuote:Math.max.apply(null,Object.keys(RISIKO).map(k=>Math.max.apply(null,RISIKO[k].faecher))),
  gemeinsam:false,
  RISIKO,REIHEN,
  simulieren,
  /* Bot: eine Kugel mit zufälliger Risikostufe (eher kleiner Einsatz) */
  bot(rng,chips){
    const ids=Object.keys(RISIKO);const risiko=ids[Math.floor(rng()*ids.length)];
    let e=H.botEinsatz(rng,chips,DEF.minEinsatz,DEF.maxEinsatz);if(!e)return [];
    e=Math.max(DEF.minEinsatz,Math.round(e/2/10)*10);
    const r=simulieren(rng,e,{risiko});
    return [{einsatz:e,gewinn:r.gewinn,extra:r.extra}];
  },
  rundenende(){for(const i of offeneInstanzen)i.abschliessen()},
  oeffnen,
  _quote:quote,_pfad:pfad
};
CC.registrieren(DEF);
})(this);
