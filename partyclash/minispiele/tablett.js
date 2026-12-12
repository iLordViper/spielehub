/* ==========================================================================
   PARTYCLASH · MINISPIEL „TABLETT BALANCIEREN“ 🍽️ (minispiele/tablett.js)
   --------------------------------------------------------------------------
   Was:       Ein Kellner-Tablett (schräg von oben) mit 5 vollen Gläsern. Der
              leuchtende Schwerpunkt-Punkt wandert von selbst nach außen (das
              Tablett ist wackelig), dazu kommen „Rempler“ – Stöße von der
              Seite, die mit der Zeit immer häufiger und stärker werden.
              Zeitpunkte, Richtungen und Stärke der Stöße sowie das Schaukeln
              kommen aus dem Seed – alle balancieren dasselbe Tablett.
   Steuerung: Finger irgendwo auflegen und ziehen wie einen Joystick: der
              Punkt wird in die Zugrichtung geschoben (je weiter weg vom
              Aufsetzpunkt, desto kräftiger). Loslassen = keine Kraft.
              Laptop: Pfeiltasten oder WASD.
   Gläser:    Rutscht der Punkt bis an den Rand (Abstand ≥ 1), fällt das Glas,
              das am weitesten in dieser Richtung steht, vom Tablett (klirrt).
              Danach steht das Tablett kurz still und der Punkt ist wieder in
              der Mitte. 3 Gläser weg = vorbei.
   Wertung:   Wert = Zehntelsekunden, die der Punkt im GRÜNEN Bereich war
              (höchstens 250) + BONUS je Glas, das am Ende noch steht.
              HOCH ist besser. Beispiel: 18,4 s grün + 4 Gläser = 184 + 80 = 264.
              Den Glas-Bonus gibt es nur, wenn man die 25 s durchhält (sonst
              bekäme Nichtstun 2 × BONUS geschenkt).
   Dauer:     25 s.
   Töne:      countdown, los, wusch (Rempler), platsch (Glas fällt), knall
              (drittes Glas = vorbei), tipp (Finger aufgelegt), tick (letzte
              3 s), ende.
   Bot:       spielt dieselbe Physik mit einem einfachen Regler (Lage +
              Geschwindigkeit gegensteuern), aber mit Reaktionszeit (stark
              0,12 s, schwach 0,45 s), Zittern und schwächerem Zugriff.

   SO ÄNDERST DU …
     … wie wackelig das Tablett ist:   INSTAB (größer = Punkt läuft schneller weg)
     … wie träge alles ist:            DAEMPF (größer = ruhiger, leichter)
     … wie stark der Finger wirkt:     STEUER und JOY_R (px für vollen Ausschlag)
     … die Rempler:                    STOSS_ABSTAND (Sekunden am Anfang/Ende)
                                       und STOSS_KRAFT (Anfang/Ende) in aufgabe()
     … das Schaukeln:                  DRIFT (Anfang/Ende)
     … den grünen Bereich:             GRUEN (Anteil vom Tablett-Radius)
     … die Wertung:                    BONUS je Glas, GLAESER, VERLUST_MAX
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='tablett';
const DAUER=25;               // s
const GLAESER=5;              // Gläser auf dem Tablett
const VERLUST_MAX=3;          // so viele dürfen fallen, dann ist Schluss
const BONUS=20;               // Punkte je stehendem Glas am Ende
const GRUEN=0.4;              // grüner Bereich (Anteil des Radius)
const INSTAB=2.0;             // 1/s² – der Punkt „will“ nach außen (wackeliges Tablett)
const DAEMPF=2.6;             // 1/s  – Reibung/Trägheit
const STEUER=7;               // Einheiten/s² bei vollem Finger-Ausschlag
const JOY_R=70;               // px Fingerweg für vollen Ausschlag
const RUHE=1.0;               // s Pause nach einem gefallenen Glas
const STOSS_ABSTAND=[2.3,0.95];   // s zwischen Remplern: Anfang → Ende
const STOSS_KRAFT=[1.1,2.8];      // Geschwindigkeitsstoß: Anfang → Ende
const DRIFT=[0.5,1.9];            // Schaukel-Kraft: Anfang → Ende
const SCHRITT=1/120;          // s – feste Physik-Schrittweite (gleich für Spieler und Bot)
const MAXWERT=DAUER*10+GLAESER*BONUS;
const TAU=Math.PI*2;

/* Gläser-Sorten: [Name, Flüssigkeit, Rand/Schaum] – nur Optik. */
const SORTEN=[
  ['bier','#F2A81D','#FFF7E4'],
  ['wein','#9E1238','#D8486E'],
  ['cocktail','#FF5FA8','#FFD1E6'],
  ['limo','#7DDC4A','#E4FFD2'],
  ['cola','#4A1E10','#C89C7A']
];
/* Feste Plätze der Gläser auf dem Tablett (Einheitskreis, y nach unten). */
const PLAETZE=[[-0.5,-0.34],[0.5,-0.34],[0,-0.66],[-0.56,0.36],[0.56,0.36]];

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const stoesse=[];
  let t=1.6+r()*0.8;
  while(t<DAUER-0.3){
    const f=t/DAUER;
    stoesse.push({t:+t.toFixed(3),w:+(r()*TAU).toFixed(3),k:+(H.lerp(STOSS_KRAFT[0],STOSS_KRAFT[1],f)*(0.8+r()*0.4)).toFixed(3)});
    t+=H.lerp(STOSS_ABSTAND[0],STOSS_ABSTAND[1],f)*(0.7+r()*0.6);
  }
  const drift={ax:+(0.7+r()*0.6).toFixed(3),wx:+(0.9+r()*1.1).toFixed(3),px:+(r()*TAU).toFixed(3),
               ay:+(0.7+r()*0.6).toFixed(3),wy:+(0.9+r()*1.1).toFixed(3),py:+(r()*TAU).toFixed(3)};
  const glaeser=PLAETZE.map(p=>({x:+(p[0]+(r()-0.5)*0.08).toFixed(3),y:+(p[1]+(r()-0.5)*0.08).toFixed(3),sorte:H.ganz(r,0,SORTEN.length-1)}));
  return {stoesse,drift,glaeser};
}

/* ---------- Physik (ohne DOM, für Spiel UND Bot) ----------
   Z = {t, px, py, vx, vy, ns (nächster Stoß), ruhe (s), weg (gefallene Gläser),
        gruen (s im grünen Bereich)}. ux/uy = Finger-Ausschlag (Länge ≤ 1).
   Gibt bei einem Ereignis {stoss:{…}} oder {fall:winkel} zurück. */
function neuerZustand(){return {t:0,px:0,py:0,vx:0,vy:0,ns:0,ruhe:0,weg:0,gruen:0}}
function schritt(Z,A,ux,uy,dt,ereignisse){
  Z.t+=dt;
  const st=A.stoesse;
  while(Z.ns<st.length&&st[Z.ns].t<=Z.t){
    const s=st[Z.ns++];
    if(Z.ruhe<=0){Z.vx+=Math.cos(s.w)*s.k;Z.vy+=Math.sin(s.w)*s.k;if(ereignisse)ereignisse.push({stoss:s})}
  }
  if(Z.ruhe>0){Z.ruhe-=dt;Z.px=Z.py=Z.vx=Z.vy=0;return}
  const f=Math.min(1,Z.t/DAUER),d=A.drift,stk=H.lerp(DRIFT[0],DRIFT[1],f);
  const fx=stk*d.ax*Math.sin(d.wx*Z.t+d.px),fy=stk*d.ay*Math.sin(d.wy*Z.t+d.py);
  const ax=INSTAB*Z.px+fx+STEUER*ux-DAEMPF*Z.vx;
  const ay=INSTAB*Z.py+fy+STEUER*uy-DAEMPF*Z.vy;
  Z.vx+=ax*dt;Z.vy+=ay*dt;Z.px+=Z.vx*dt;Z.py+=Z.vy*dt;
  const r=Math.hypot(Z.px,Z.py);
  if(r<GRUEN)Z.gruen+=dt;
  if(r>=1){
    const w=Math.atan2(Z.py,Z.px);
    Z.weg++;Z.ruhe=RUHE;Z.px=Z.py=Z.vx=Z.vy=0;
    if(ereignisse)ereignisse.push({fall:w});
  }
}
const wertAus=Z=>Math.round(Math.min(DAUER,Z.gruen)*10)+(Z.weg<VERLUST_MAX?BONUS*(GLAESER-Z.weg):0);
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Punkt':' Punkte')};

const DEF={
  id:ID,name:'Tablett balancieren',emoji:'🍽️',
  arten:['alle','duell','einer'],
  dauer:DAUER,besser:'hoch',
  regel:'Halte den Punkt mit dem Finger im grünen Kreis!',
  anleitung:'Leg den Finger auf und zieh – der Punkt wird in diese Richtung geschoben. Rempler stoßen das Tablett an; am Rand fällt ein Glas, nach 3 ist Schluss. Zählt: Zeit im Grünen + Bonus je Glas.',
  schlechtester:0,
  bereich:[0,MAXWERT],
  format:fmt,
  aufgabe,
  _schritt:schritt,_neuerZustand:neuerZustand,_wertAus:wertAus,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-tablett{--pcm-hg:radial-gradient(80% 45% at 50% 38%,rgba(255,197,61,.22),rgba(255,197,61,0) 70%),radial-gradient(70% 40% at 50% 100%,rgba(0,214,201,.25),rgba(0,214,201,0) 70%),linear-gradient(180deg,#2B1B3F 0%,#1B1430 60%,#0E1A2B 100%)}`);
    const L=s.leinwand();

    const Z=neuerZustand();
    let phase='start';             // start | spiel | aus
    let acc=0,ux=0,uy=0;
    let anker=null,finger=null,beruehrt=false;
    const tasten={l:0,r:0,o:0,u:0};
    let wackel=0,wackelW=0,gefahr=0,letzterTick=99;
    const fallend=[];              // fallende Gläser (Animation)
    const scherben=[];             // Splitter/Spritzer
    const spur=[];                 // Leuchtspur des Punkts
    const stehend=A.glaeser.map(()=>true);
    s.notwert=()=>wertAus(Z);

    /* ---------- Eingabe ---------- */
    function ausschlag(){
      let x=0,y=0;
      if(anker&&finger){x=(finger.x-anker.x)/JOY_R;y=(finger.y-anker.y)/JOY_R}
      x+=tasten.r-tasten.l;y+=tasten.u-tasten.o;
      const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
      ux=x;uy=y;
    }
    s.zeiger(s.feld,{
      runter(p,n){if(n>1)return;anker={x:p.x,y:p.y};finger={x:p.x,y:p.y};
        if(!beruehrt){beruehrt=true;s.hinweis('')}
        if(phase==='spiel')s.ton('tipp');ausschlag()},
      bewegen(p){if(!anker)return;finger={x:p.x,y:p.y};ausschlag()},
      hoch(p,n){if(n===0){anker=null;finger=null;ausschlag()}}
    });
    if(typeof window!=='undefined'){
      const map={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'o',ArrowDown:'u',a:'l',d:'r',w:'o',s:'u',A:'l',D:'r',W:'o',S:'u'};
      const runter=e=>{const k=map[e.key];if(!k)return;e.preventDefault();tasten[k]=1;if(!beruehrt){beruehrt=true;s.hinweis('')}ausschlag()};
      const hoch=e=>{const k=map[e.key];if(!k)return;tasten[k]=0;ausschlag()};
      window.addEventListener('keydown',runter);window.addEventListener('keyup',hoch);
      s.beimStopp(()=>{window.removeEventListener('keydown',runter);window.removeEventListener('keyup',hoch)});
    }

    /* ---------- Geometrie ---------- */
    const G={};
    function geometrie(){
      const W=L.b,Hh=L.h;
      G.cx=W/2;G.cy=Math.max(150,Hh*0.47);
      G.R=Math.max(90,Math.min(W*0.43,Hh*0.36,200));
      G.ry=0.74;                         // Schräge: Ellipse
      G.glas=G.R*0.17;
    }
    const aufTablett=(x,y)=>({x:G.cx+x*G.R,y:G.cy+y*G.R*G.ry});

    /* Welches stehende Glas liegt am weitesten in Richtung w? */
    function glasInRichtung(w){
      let best=-1,bw=-9;const cx=Math.cos(w),cy=Math.sin(w);
      A.glaeser.forEach((g,i)=>{if(!stehend[i])return;const d=g.x*cx+g.y*cy;if(d>bw){bw=d;best=i}});
      return best;
    }
    function glasFaellt(w){
      const i=glasInRichtung(w);
      if(i>=0){
        stehend[i]=false;
        const g=A.glaeser[i],p=aufTablett(g.x,g.y);
        fallend.push({x:p.x,y:p.y,vx:Math.cos(w)*240,vy:Math.sin(w)*120-160,rot:0,vr:(Math.cos(w)>=0?1:-1)*7,t:0,sorte:g.sorte,boden:Math.min(L.h-30,G.cy+G.R*G.ry+90)});
      }
      wackel=1;wackelW=w;
      s.ton(Z.weg>=VERLUST_MAX?'knall':'platsch');s.vibrieren(Z.weg>=VERLUST_MAX?220:120);s.wackeln();s.blitz('rgba(255,77,109,.45)');
      s.info('🥂 '+(GLAESER-Z.weg)+'/'+GLAESER);
      if(Z.weg<VERLUST_MAX)s.ansage('KLIRR!',{klein:true,farbe:'#FF6B57',ms:800});
    }
    function stoss(st){
      wackel=Math.max(wackel,0.6+st.k*0.15);wackelW=st.w;
      s.ton('wusch');s.vibrieren(40);
      /* Der Rempler kommt von der Gegenseite */
      const p=aufTablett(-Math.cos(st.w)*1.12,-Math.sin(st.w)*1.12);
      s.schwebe('💥',H.klemm(p.x,24,L.b-24),H.klemm(p.y,24,L.h-24),'#FFC53D');
    }

    /* ---------- Spiel-Takt ---------- */
    let letzterTakt=0;
    function takt(dt){
      if(phase!=='spiel')return;
      letzterTakt=s.jetzt();
      acc+=dt;
      const ev=[];
      while(acc>=SCHRITT){acc-=SCHRITT;schritt(Z,A,ux,uy,SCHRITT,ev);if(Z.weg>=VERLUST_MAX||Z.t>=DAUER)break}
      for(const e of ev){if(e.stoss)stoss(e.stoss);if(e.fall!==undefined)glasFaellt(e.fall)}
      const rest=Math.max(0,DAUER-Z.t);
      s.zeit(rest,DAUER);
      if(rest<=3&&rest>0){const k=Math.ceil(rest);if(k<letzterTick){letzterTick=k;s.ton('tick')}}
      if(Z.weg>=VERLUST_MAX)fertigMachen(false);
      else if(Z.t>=DAUER)fertigMachen(true);
    }
    function fertigMachen(geschafft){
      if(phase!=='spiel')return;phase='aus';
      s.wurzel.classList.remove('knapp');s.hinweis('');
      const w=wertAus(Z),gr=H.zahl(Math.min(DAUER,Z.gruen),1),ueb=GLAESER-Z.weg;
      s.nach(geschafft?0:600,()=>s.ende(w,{
        titel:!geschafft?'Alles runter! 💥':ueb===GLAESER?(w>=300?'Oberkellner! 🏆':'Kein Tropfen verloren!'):'Gerade so gehalten!',
        text:fmt(w),
        unter:geschafft?gr+' s im Grünen · '+ueb+(ueb===1?' Glas':' Gläser')+' übrig (+'+ueb*BONUS+')':gr+' s im Grünen · kein Glas-Bonus',
        gut:geschafft}));
    }

    /* ---------- Zeichnen ---------- */
    function boden(ctx,W,Hh){
      /* Schachbrett-Fliesen in Schräglage */
      const k=46;ctx.save();ctx.globalAlpha=0.5;
      for(let y=-1;y*k<Hh+k;y++)for(let x=-1;x*k<W+k;x++){
        if((x+y)&1)continue;ctx.fillStyle='rgba(255,255,255,.05)';
        ctx.beginPath();const ox=x*k+(y*k)*0.25,oy=y*k;ctx.moveTo(ox,oy);ctx.lineTo(ox+k,oy);ctx.lineTo(ox+k+k*0.25,oy+k);ctx.lineTo(ox+k*0.25,oy+k);ctx.fill();
      }
      ctx.restore();
    }
    function glasZeichnen(ctx,x,y,r,sorte,neig){
      const S=SORTEN[sorte];
      ctx.save();ctx.translate(x,y);if(neig)ctx.rotate(neig);
      /* Schatten */
      ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(r*0.18,r*0.95,r*1.05,r*0.45,0,0,TAU);ctx.fill();
      /* Körper (kurzer Zylinder schräg von oben) */
      const h=r*1.25;
      ctx.fillStyle='rgba(220,235,255,.22)';
      ctx.beginPath();ctx.ellipse(0,0,r,r*0.55,0,Math.PI,0,true);ctx.lineTo(r,-h);ctx.ellipse(0,-h,r,r*0.55,0,0,Math.PI);ctx.closePath();ctx.fill();
      /* Inhalt */
      ctx.fillStyle=S[1];
      ctx.beginPath();ctx.ellipse(0,0,r*0.86,r*0.47,0,Math.PI,0,true);ctx.lineTo(r*0.86,-h*0.72);ctx.ellipse(0,-h*0.72,r*0.86,r*0.47,0,0,Math.PI);ctx.closePath();ctx.fill();
      /* Oberfläche / Schaum */
      ctx.fillStyle=S[2];ctx.beginPath();ctx.ellipse(0,-h*0.72,r*0.86,r*0.47,0,0,TAU);ctx.fill();
      if(S[0]==='cocktail'){ctx.fillStyle='#3DDC97';ctx.beginPath();ctx.arc(r*0.35,-h*0.8,r*0.22,0,TAU);ctx.fill();
        ctx.strokeStyle='#FFC53D';ctx.lineWidth=Math.max(2,r*0.12);ctx.beginPath();ctx.moveTo(-r*0.2,-h*0.75);ctx.lineTo(-r*0.55,-h*1.45);ctx.stroke()}
      if(S[0]==='limo'||S[0]==='cola'){ctx.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<3;i++){ctx.beginPath();ctx.arc((i-1)*r*0.35,-h*0.72+(i%2?2:-2),r*0.09,0,TAU);ctx.fill()}}
      /* Rand + Glanz */
      ctx.strokeStyle='rgba(235,245,255,.9)';ctx.lineWidth=Math.max(1.5,r*0.1);
      ctx.beginPath();ctx.ellipse(0,-h,r,r*0.55,0,0,TAU);ctx.stroke();
      ctx.beginPath();ctx.moveTo(-r,-h);ctx.lineTo(-r,0);ctx.moveTo(r,-h);ctx.lineTo(r,0);ctx.stroke();
      ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=Math.max(1.5,r*0.14);ctx.beginPath();ctx.moveTo(-r*0.6,-h*0.9);ctx.lineTo(-r*0.6,-h*0.15);ctx.stroke();
      ctx.restore();
    }
    function zeichne(dt,nun){
      geometrie();
      if(phase==='spiel')takt(dt);
      const ctx=L.ctx,W=L.b,Hh=L.h;
      ctx.clearRect(0,0,W,Hh);
      boden(ctx,W,Hh);
      const r=Math.hypot(Z.px,Z.py);
      gefahr+=((r>0.72?1:0)-gefahr)*Math.min(1,dt*8);
      wackel=Math.max(0,wackel-dt*2.2);
      const wx=Math.cos(wackelW)*wackel*10*Math.sin(nun/28),wy=Math.sin(wackelW)*wackel*6*Math.sin(nun/28);

      ctx.save();ctx.translate(wx+Z.px*G.R*0.06,wy+Z.py*G.R*0.05);
      const cx=G.cx,cy=G.cy,R=G.R,ry=R*G.ry;
      /* Schatten des Tabletts (verschiebt sich zur gekippten Seite) */
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(cx+Z.px*R*0.12,cy+ry*0.16+Z.py*ry*0.1,R*1.04,ry*1.04,0,0,TAU);ctx.fill();
      /* Tablett: Rand + Fläche (Neigung = Ellipse in Richtung des Punkts gestreckt) */
      const neigW=Math.atan2(Z.py,Z.px),neigK=Math.min(1,r)*0.06;
      ctx.save();ctx.translate(cx,cy);ctx.rotate(neigW);ctx.scale(1+neigK,1-neigK*0.5);ctx.rotate(-neigW);
      const rg=ctx.createLinearGradient(-R,-ry,R,ry);rg.addColorStop(0,'#F4F7FB');rg.addColorStop(0.5,'#A9B4C6');rg.addColorStop(1,'#6E7A90');
      ctx.fillStyle=rg;ctx.beginPath();ctx.ellipse(0,0,R*1.06,ry*1.06,0,0,TAU);ctx.fill();
      const fg=ctx.createRadialGradient(-R*0.3,-ry*0.4,R*0.1,0,0,R);fg.addColorStop(0,'#E3E9F2');fg.addColorStop(1,'#8E99AD');
      ctx.fillStyle=fg;ctx.beginPath();ctx.ellipse(0,0,R*0.97,ry*0.97,0,0,TAU);ctx.fill();
      /* Gefahrenring außen */
      ctx.strokeStyle='rgba(255,77,109,'+(0.35+gefahr*0.45*(0.6+0.4*Math.sin(nun/90)))+')';ctx.lineWidth=R*0.1;
      ctx.beginPath();ctx.ellipse(0,0,R*0.9,ry*0.9,0,0,TAU);ctx.stroke();
      /* gelber Zwischenring */
      ctx.strokeStyle='rgba(255,197,61,.35)';ctx.lineWidth=2;ctx.setLineDash([6,6]);
      ctx.beginPath();ctx.ellipse(0,0,R*0.7,ry*0.7,0,0,TAU);ctx.stroke();ctx.setLineDash([]);
      /* grüner Bereich */
      const drin=r<GRUEN&&phase!=='start';
      const gg=ctx.createRadialGradient(0,0,0,0,0,R*GRUEN);gg.addColorStop(0,drin?'rgba(61,220,151,.55)':'rgba(61,220,151,.28)');gg.addColorStop(1,drin?'rgba(61,220,151,.25)':'rgba(61,220,151,.1)');
      ctx.fillStyle=gg;ctx.beginPath();ctx.ellipse(0,0,R*GRUEN,ry*GRUEN,0,0,TAU);ctx.fill();
      ctx.strokeStyle=drin?'#3DDC97':'rgba(61,220,151,.75)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,R*GRUEN,ry*GRUEN,0,0,TAU);ctx.stroke();
      ctx.restore();

      /* Gläser (rutschen leicht zur gekippten Seite) */
      const reihen=A.glaeser.map((g,i)=>({g,i})).filter(o=>stehend[o.i]).sort((a,b)=>a.g.y-b.g.y);
      for(const {g,i} of reihen){
        const zit=wackel*Math.sin(nun/40+i*1.7)*0.05;
        const p=aufTablett(g.x+Z.px*0.07,g.y+Z.py*0.07);
        glasZeichnen(ctx,p.x,p.y,G.glas,g.sorte,zit+Z.px*0.08);
      }

      /* Punkt + Spur */
      const pp=aufTablett(Z.px,Z.py);
      if(phase==='spiel'){spur.push({x:pp.x,y:pp.y});if(spur.length>14)spur.shift()}
      for(let k=0;k<spur.length;k++){ctx.fillStyle='rgba(255,255,255,'+(k/spur.length*0.25)+')';ctx.beginPath();ctx.arc(spur[k].x,spur[k].y,4+k*0.5,0,TAU);ctx.fill()}
      const farbe=r<GRUEN?'#3DDC97':r<0.7?'#FFC53D':'#FF4D6D';
      ctx.save();ctx.shadowColor=farbe;ctx.shadowBlur=22;
      const bg=ctx.createRadialGradient(pp.x-4,pp.y-5,2,pp.x,pp.y,15);bg.addColorStop(0,'#FFFFFF');bg.addColorStop(0.45,farbe);bg.addColorStop(1,'rgba(0,0,0,.35)');
      ctx.fillStyle=bg;ctx.beginPath();ctx.arc(pp.x,pp.y,14,0,TAU);ctx.fill();ctx.restore();
      ctx.restore();

      /* Fallende Gläser + Scherben */
      for(let k=fallend.length-1;k>=0;k--){
        const f=fallend[k];f.t+=dt;f.vy+=900*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.rot+=f.vr*dt;
        if(f.y>=f.boden&&f.vy>0){
          for(let j=0;j<14;j++){const w=-Math.PI*(0.1+0.8*(j/13));scherben.push({x:f.x,y:f.boden,vx:Math.cos(w)*(80+(j*37)%140),vy:Math.sin(w)*(140+(j*53)%160),t:0,
            farbe:j%3?'rgba(220,240,255,.9)':SORTEN[f.sorte][1],r:j%3?2.5:4})}
          fallend.splice(k,1);continue;
        }
        glasZeichnen(ctx,f.x,f.y,G.glas,f.sorte,f.rot);
      }
      for(let k=scherben.length-1;k>=0;k--){
        const p=scherben[k];p.t+=dt;p.vy+=700*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
        if(p.t>0.9){scherben.splice(k,1);continue}
        ctx.globalAlpha=1-p.t/0.9;ctx.fillStyle=p.farbe;ctx.fillRect(p.x-p.r/2,p.y-p.r/2,p.r,p.r);ctx.globalAlpha=1;
      }

      /* Joystick-Anzeige */
      if(anker&&phase!=='aus'){
        ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(anker.x,anker.y,JOY_R,0,TAU);ctx.stroke();
        const kx=anker.x+ux*JOY_R,ky=anker.y+uy*JOY_R;
        ctx.strokeStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.moveTo(anker.x,anker.y);ctx.lineTo(kx,ky);ctx.stroke();
        ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(kx,ky,22,0,TAU);ctx.fill();
        ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
      }

      /* Anzeige oben: Zeit im Grünen + Gläser */
      ctx.font='22px '+H.SCHRIFT;ctx.textBaseline='middle';ctx.textAlign='left';
      ctx.fillStyle='rgba(0,0,0,.35)';H.rundRechteck(ctx,10,10,128,36,14);ctx.fill();
      ctx.fillStyle=drin?'#3DDC97':'#BFE6D0';ctx.fillText('🟢 '+H.zahl(Math.min(DAUER,Z.gruen),1)+' s',20,29);
      const gx=W-14-GLAESER*24;
      ctx.fillStyle='rgba(0,0,0,.35)';H.rundRechteck(ctx,gx-8,10,GLAESER*24+12,36,14);ctx.fill();
      for(let i=0;i<GLAESER;i++){
        const ok=i<GLAESER-Z.weg;ctx.globalAlpha=ok?1:0.25;
        glasZeichnen(ctx,gx+i*24+10,33,7,ok?0:4,0);
      }
      ctx.globalAlpha=1;
      /* Rote Ränder bei Gefahr */
      if(gefahr>0.02){const vg=ctx.createRadialGradient(W/2,Hh/2,Math.min(W,Hh)*0.35,W/2,Hh/2,Math.max(W,Hh)*0.75);
        vg.addColorStop(0,'rgba(255,77,109,0)');vg.addColorStop(1,'rgba(255,77,109,'+(0.35*gefahr)+')');ctx.fillStyle=vg;ctx.fillRect(0,0,W,Hh)}
    }

    geometrie();
    s.info('🥂 '+GLAESER+'/'+GLAESER);
    s.hinweis('Finger auflegen und ziehen ↔ ↕');
    s.schleife(zeichne);
    s.countdown(()=>{
      phase='spiel';acc=0;s.zeit(DAUER,DAUER);
      /* Notfall-Takt, falls requestAnimationFrame im Hintergrund pausiert */
      letzterTakt=s.jetzt();
      const wache=()=>{if(phase!=='spiel')return;const n=s.jetzt();if(n-letzterTakt>300)takt(Math.min(0.5,(n-letzterTakt)/1000));s.nach(250,wache)};
      s.nach(250,wache);
    });
    return {stopp:s.stopp};
  },

  /* Bot: spielt dieselbe Physik (Schrittweite SCHRITT) mit einem PD-Regler:
     Ausschlag = −(kp·Lage + kd·Tempo), gesehen mit Reaktionszeit (stark
     0,12 s, schwach 0,45 s), plus Zittern; schwache Bots greifen weniger
     kräftig zu. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    const verz=Math.round((0.45-0.33*k)/SCHRITT),kp=1.0+1.4*k,kd=0.35+0.35*k,zitter=0.35-0.25*k,max=0.55+0.45*k;
    const Z=neuerZustand(),hist=[];
    let ux=0,uy=0,nx=0,ny=0;
    while(Z.t<DAUER&&Z.weg<VERLUST_MAX){
      hist.push([Z.px,Z.py,Z.vx,Z.vy]);
      const h=hist.length>verz?hist[hist.length-1-verz]:[0,0,0,0];
      if(hist.length%12===0){nx=H.normal(r)*zitter;ny=H.normal(r)*zitter}
      ux=-(kp*h[0]+kd*h[2])+nx;uy=-(kp*h[1]+kd*h[3])+ny;
      const l=Math.hypot(ux,uy);if(l>max){ux*=max/l;uy*=max/l}
      schritt(Z,A,ux,uy,SCHRITT,null);
    }
    return H.klemm(wertAus(Z),0,MAXWERT);
  }
};
PCM.registrieren(DEF);
})(this);
