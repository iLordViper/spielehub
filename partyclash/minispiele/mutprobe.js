/* ==========================================================================
   PARTYCLASH · MINISPIEL „MUTPROBE“ 💣 (minispiele/mutprobe.js)
   --------------------------------------------------------------------------
   Was:       Finger auf den Knopf – die Zündschnur brennt. Irgendwann knallt
              es. Der Knall-Zeitpunkt (5,5–19 s nach dem eigenen Drücken) kommt
              aus dem Seed, ist für alle gleich und wird NICHT angezeigt – auch
              hinterher nicht (sonst könnte ihn jemand vorsagen).
              Ticken, Flackern und Funken werden mit der Zeit hektischer, haben
              aber nichts mit dem echten Knall-Zeitpunkt zu tun.
   Steuerung: Irgendwo auf der Fläche drücken und halten (mehrere Finger
              erlaubt – es zählt, wann der LETZTE Finger losgelassen wird).
              Wer schon beim Countdown drückt, startet bei LOS. Wer 6 s lang
              gar nicht drückt, gilt als „zu feige“ (0). (Laptop: Leertaste.)
   Wertung:   gehaltene Zeit in ms – HOCH ist besser. Wer explodiert: 0.
   Dauer:     30 s (6 s Wartezeit + höchstens 19 s Zündschnur).
   Töne:      countdown, los, tick (immer schneller), zisch (Funken),
              knall (Explosion), gut (rechtzeitig losgelassen), schlecht, ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='mutprobe';
const KNALL_MIN=5.5,KNALL_MAX=19;   // Sekunden
const WARTEN=6;                     // so lange darf man mit dem Drücken warten
const SCHNUR=22;                    // so viele Sekunden reicht die gezeichnete Schnur (> KNALL_MAX!)

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  return {knall:+(KNALL_MIN+r()*(KNALL_MAX-KNALL_MIN)).toFixed(3)};
}
const fmt=w=>H.zahl(w/1000,2)+' s';

const DEF={
  id:ID,name:'Mutprobe',emoji:'💣',
  arten:['alle','team','duell'],
  dauer:30,besser:'hoch',
  regel:'Halten, solange du dich traust – aber lass los, bevor es knallt!',
  anleitung:'Drück auf den Knopf und halte ihn, die Zündschnur brennt. Wer am längsten hält, gewinnt – wer beim Knall noch drückt, fliegt raus und bekommt null.',
  schlechtester:0,
  bereich:[0,KNALL_MAX*1000],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    const deko=H.zufall(opt&&opt.seed,ID+':deko');   // nur Optik, unabhängig vom Knall
    H.stil('pcm-stil-'+ID,`
.pcm-mutprobe{--pcm-hg:radial-gradient(80% 50% at 50% 40%,rgba(255,107,87,.3),rgba(255,107,87,0) 70%),radial-gradient(70% 40% at 50% 100%,rgba(255,197,61,.18),rgba(255,197,61,0) 70%),linear-gradient(180deg,#3B1030 0%,#22091E 60%,#140612 100%)}
.mp-zeit{position:absolute;top:12px;left:0;right:0;text-align:center;z-index:3;pointer-events:none;font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(38px,13vw,56px);color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.5);font-variant-numeric:tabular-nums}
.mp-zeit small{display:block;font-family:var(--font-body,system-ui);font-size:13px;font-weight:900;color:rgba(255,255,255,.65);letter-spacing:.08em;text-transform:uppercase}
.mp-knopf{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom,0px));width:min(46vw,170px);aspect-ratio:1;transform:translateX(-50%);border-radius:50%;z-index:3;pointer-events:none;
 display:grid;place-items:center;font-family:var(--font-display,${H.SCHRIFT});font-size:26px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.4);
 background:radial-gradient(circle at 40% 30%,#FF9AA8,#FF2E4D 45%,#A3112E);box-shadow:0 10px 0 #6A0A1D,0 0 0 8px rgba(255,255,255,.08),0 0 40px rgba(255,46,77,.5);transition:transform .06s,box-shadow .06s}
.mp-knopf.an{transform:translateX(-50%) translateY(8px);box-shadow:0 2px 0 #6A0A1D,0 0 0 10px rgba(255,197,61,.35),0 0 60px rgba(255,46,77,.85)}
.mp-knopf.weg{opacity:.25}
.pcm-mutprobe .pcm-hinweis{bottom:calc(min(46vw,170px) + 40px + env(safe-area-inset-bottom,0px))}`);
    const L=s.leinwand();
    const zeitEl=H.el('div','mp-zeit',s.feld);zeitEl.innerHTML='<small>gehalten</small>0,00 s';
    const knopf=H.el('div','mp-knopf',s.feld,'HALTEN');

    let phase='start',tStart=0,knallId=0,wartenId=0,tBumm=0,naechsterTick=0,naechstesZisch=0,flacker=0,puls=0,gehalten=0;
    const funken=[],truemmer=[];
    s.notwert=()=>0;
    const zeiger=s.zeiger(s.feld,{
      runter(){knopf.classList.add('an');if(phase==='warten')losHalten()},
      hoch(p,anzahl){if(anzahl>0)return;knopf.classList.remove('an');
        if(phase==='halten'){const ms=s.jetzt()-tStart;if(ms>=A.knall*1000)bumm();else sicher(ms)}}
    },{leertaste:true});

    function losHalten(){
      phase='halten';tStart=s.jetzt();s.abbrechen(wartenId);s.hinweis('');s.ton('zisch');
      naechsterTick=0.9;naechstesZisch=1.2+deko()*1.5;
      knallId=s.nach(A.knall*1000,bumm);
    }
    function bumm(){
      if(phase!=='halten')return;
      phase='bumm';gehalten=0;tBumm=s.jetzt();s.abbrechen(knallId);knopf.classList.add('weg');
      s.ton('knall');s.vibrieren(450);s.blitz('#FFE08A');s.wackeln();s.ansage('BUMM!',{farbe:'#FF6B57',ms:1000});
      for(let i=0;i<34;i++){const w=deko()*Math.PI*2,v=120+deko()*380;truemmer.push({x:0,y:0,vx:Math.cos(w)*v,vy:Math.sin(w)*v-120,r:2+deko()*6,f:deko()<0.5?'#FFC53D':'#FF6B57'})}
      zeitEl.innerHTML='<small>explodiert</small>0,00 s';
      s.nach(1100,()=>fertigMachen(0,{titel:'BUMM! 💥',unter:'Zu lange gehalten – null Punkte',gut:false}));
    }
    function sicher(ms){
      phase='sicher';gehalten=Math.round(ms);s.abbrechen(knallId);
      s.ton('gut');s.ansage('Sicher!',{klein:true,farbe:'#3DDC97',ms:800});
      zeitEl.innerHTML='<small>gehalten</small>'+fmt(gehalten);
      s.nach(700,()=>fertigMachen(gehalten,{titel:'Puh, sicher! 😅',unter:'Wann es geknallt hätte, bleibt geheim 🤫'}));
    }
    function feige(){
      if(phase!=='warten')return;phase='sicher';knopf.classList.add('weg');s.hinweis('');
      s.ton('schlecht');
      fertigMachen(0,{titel:'Zu feige! 🐔',unter:'Du hast gar nicht gedrückt',gut:false});
    }
    function fertigMachen(w,o){
      if(phase==='aus')return;phase='aus';uhr.stopp();
      s.ende(w,Object.assign({text:fmt(w)},o));
    }
    let uhr={stopp(){}};

    /* ---------- Zeichnen ---------- */
    s.schleife((dt,nun)=>{
      const ctx=L.ctx,W=L.b,Hh=L.h;
      const t=phase==='halten'?(nun-tStart)/1000:0;
      if(phase==='halten'){
        zeitEl.innerHTML='<small>gehalten</small>'+fmt(nun-tStart);
        naechsterTick-=dt;
        if(naechsterTick<=0){naechsterTick=Math.max(0.17,0.9-t*0.045);s.ton('tick');s.vibrieren(12);puls=1}
        naechstesZisch-=dt;if(naechstesZisch<=0){naechstesZisch=1+deko()*2;s.ton('zisch')}
        flacker=Math.min(1,t/14)*(0.5+0.5*Math.sin(nun/(70-Math.min(50,t*3))))*(deko()<0.15?1.6:1);
      }else flacker*=0.9;
      puls=Math.max(0,puls-dt*5);

      const R=Math.min(W*0.26,Hh*0.18),cx=W/2,cy=Math.max(R*1.85+80,Hh*0.42);
      ctx.clearRect(0,0,W,Hh);
      /* Flackern (rotes Licht) */
      if(flacker>0.02){ctx.fillStyle='rgba(255,46,77,'+(0.18*flacker)+')';ctx.fillRect(0,0,W,Hh)}

      if(phase!=='bumm'&&!(phase==='aus'&&tBumm)){
        const sk=1+puls*0.05+(phase==='halten'?Math.sin(nun/60)*0.01*Math.min(1,t/8):0);
        ctx.save();ctx.translate(cx,cy);ctx.scale(sk,sk);
        /* Schatten */
        ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,R*1.05,R*0.85,R*0.16,0,0,Math.PI*2);ctx.fill();
        /* Zündschnur (Bezier) – abgebrannter Teil verschwindet */
        const p0={x:R*0.48,y:-R*0.98},p1={x:R*1.15,y:-R*1.45},p2={x:R*0.3,y:-R*1.65},p3={x:R*0.98,y:-R*1.85};
        const pkt=u=>{const a=1-u;return {x:a*a*a*p0.x+3*a*a*u*p1.x+3*a*u*u*p2.x+u*u*u*p3.x,y:a*a*a*p0.y+3*a*a*u*p1.y+3*a*u*u*p2.y+u*u*u*p3.y}};
        const rest=1-Math.min(0.97,t/SCHNUR);
        ctx.strokeStyle='#D9C08A';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();
        for(let k=0;k<=30;k++){const q=pkt(k/30*rest);if(k===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y)}ctx.stroke();
        ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=2;ctx.setLineDash([4,5]);ctx.stroke();ctx.setLineDash([]);
        /* Funken am Ende der Schnur */
        const fp=pkt(rest);
        if(phase==='halten'){for(let k=0;k<3;k++){const w=deko()*Math.PI*2,v=40+deko()*110;funken.push({x:fp.x,y:fp.y,vx:Math.cos(w)*v,vy:Math.sin(w)*v-40,l:0.25+deko()*0.35})}}
        for(let k=funken.length-1;k>=0;k--){const f=funken[k];f.l-=dt;if(f.l<=0){funken.splice(k,1);continue}f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=260*dt;
          ctx.fillStyle=f.l>0.2?'#FFF6C7':'#FFC53D';ctx.beginPath();ctx.arc(f.x,f.y,1.5+f.l*4,0,Math.PI*2);ctx.fill()}
        if(phase==='halten'){const g=ctx.createRadialGradient(fp.x,fp.y,0,fp.x,fp.y,18);g.addColorStop(0,'rgba(255,246,199,1)');g.addColorStop(0.4,'rgba(255,197,61,.8)');g.addColorStop(1,'rgba(255,107,87,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(fp.x,fp.y,18,0,Math.PI*2);ctx.fill()}
        /* Kappe */
        ctx.save();ctx.translate(R*0.42,-R*0.86);ctx.rotate(0.5);ctx.fillStyle='#4A4A5A';H.rundRechteck(ctx,-R*0.22,-R*0.18,R*0.44,R*0.3,5);ctx.fill();ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(-R*0.18,-R*0.15,R*0.36,4);ctx.restore();
        /* Kugel */
        const bg=ctx.createRadialGradient(-R*0.35,-R*0.4,R*0.1,0,0,R);bg.addColorStop(0,'#5A5A6E');bg.addColorStop(0.5,'#22222C');bg.addColorStop(1,'#0B0B10');
        ctx.fillStyle=bg;ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.28)';ctx.beginPath();ctx.ellipse(-R*0.38,-R*0.42,R*0.2,R*0.12,-0.6,0,Math.PI*2);ctx.fill();
        if(flacker>0.05){ctx.fillStyle='rgba(255,46,77,'+(0.25*flacker)+')';ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fill()}
        /* Totenkopf-Aufkleber */
        ctx.font=Math.round(R*0.62)+'px system-ui,"Segoe UI Emoji","Apple Color Emoji",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=0.9;ctx.fillText('💀',0,R*0.12);ctx.globalAlpha=1;
        ctx.restore();
      }else{
        /* Explosion */
        const e=(nun-tBumm)/1000;
        for(const [f,rr,a] of [['#FFF6C7',1,1],['#FFC53D',1.5,0.9],['#FF6B57',2.1,0.7],['#5A2030',2.8,0.5]]){
          const r=R*rr*H.ausBack(Math.min(1,e*3));ctx.globalAlpha=Math.max(0,a*(1-e/1.4));ctx.fillStyle=f;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill()}
        ctx.globalAlpha=1;
        for(const q of truemmer){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=420*dt;ctx.fillStyle=q.f;ctx.beginPath();ctx.arc(cx+q.x,cy+q.y,q.r,0,Math.PI*2);ctx.fill()}
      }
    });

    s.hinweis('Gleich geht’s los – Finger bereit!');
    s.countdown(()=>{
      uhr=s.uhr(DEF.dauer,()=>{if(phase==='warten')feige();else if(phase==='halten')bumm()});
      phase='warten';
      if(zeiger.anzahl()>0)losHalten();
      else{s.hinweis('Finger auf den Knopf! 👇');wartenId=s.nach(WARTEN*1000,feige)}
    });
    return {stopp:s.stopp};
  },

  /* Bot: kennt den Knall nicht. Stark = hält um 9,5 s (bester Erwartungswert),
     schwach = irgendwo zwischen 2 und 17 s. */
  bot(seed,staerke){
    const k=H.staerke(staerke),r=H.zufall(seed,ID+':bot:'+Math.round(k*100)),T=aufgabe(seed).knall;
    const wild=2+r()*15,klug=9.5+H.normal(r)*1.6;
    const h=Math.max(1,H.lerp(wild,klug,k));
    return h<T?Math.round(h*1000):0;
  }
};
PCM.registrieren(DEF);
})(this);
