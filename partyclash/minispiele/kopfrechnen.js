/* ==========================================================================
   PARTYCLASH · MINISPIEL „KOPFRECHNEN-SPRINT“ 🧮 (minispiele/kopfrechnen.js)
   --------------------------------------------------------------------------
   Was:       30 Sekunden Rechenaufgaben aus der Kneipe: Plus, Minus, Mal und
              kleine Textaufgaben („Runde für 7 Leute à 4 Taler“, „Zahlst 50,
              Deckel 37 – Rückgeld?“). Es wird langsam schwerer (erst kleine
              Zahlen, ab Aufgabe 7 mittlere, ab Aufgabe 15 große). Die ganze
              Aufgabenfolge samt falscher Antworten kommt aus dem Seed – alle
              bekommen dieselben Aufgaben in derselben Reihenfolge.
   Steuerung: 4 große Antwortknöpfe unten (2 × 2, Daumenzone). Keine
              Bildschirmtastatur. Laptop: Tasten 1–4 (Reihenfolge wie Knöpfe).
   Wertung:   richtig +1, falsch −1 (nie unter 0). Nach einem Fehler kurz
              (0,35 s) gesperrt, die richtige Antwort blinkt grün.
              Wert = Punkte – HOCH ist besser.
   Dauer:     30 s.
   Töne:      countdown, los, gut (richtig), super (jede 5er-Serie),
              schlecht (falsch), tick (letzte 3 s), ende.
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='kopfrechnen';
const AUFGABEN=150;          // mehr schafft in 30 s niemand (danach geht es von vorn los)
const SPERRE=350;            // ms Sperre nach falscher Antwort
const ARTEN_NACH_STUFE=[     // Gewichte [plus, minus, mal, runde, rueckgeld]
  [4,3,3,2,0],
  [3,3,3,2,2],
  [3,3,3,2,2]
];

/* Stufe 0 = leicht (Aufgabe 1–6), 1 = mittel (7–14), 2 = schwer (ab 15). */
const stufeVon=i=>i<6?0:i<14?1:2;
function gewichtet(r,g){let sum=0;for(const x of g)sum+=x;let z=r()*sum;for(let i=0;i<g.length;i++){z-=g[i];if(z<0)return i}return g.length-1}

/* Eine Aufgabe: {text, sub, loesung, antworten[4], richtig, stufe} – nur Daten. */
function neueAufgabe(r,i){
  const st=stufeVon(i),art=gewichtet(r,ARTEN_NACH_STUFE[st]);
  let a,b,loesung,text,sub='';const nah=[];   // nah = verwechselbare falsche Antworten
  if(art===0){            // Plus
    if(st===0){a=H.ganz(r,2,19);b=H.ganz(r,2,19)}else if(st===1){a=H.ganz(r,12,59);b=H.ganz(r,6,39)}else{a=H.ganz(r,24,99);b=H.ganz(r,13,89)}
    loesung=a+b;text=a+' + '+b;nah.push(loesung+10,loesung-10,loesung+1,loesung-1);
  }else if(art===1){      // Minus (Ergebnis immer ≥ 1)
    if(st===0){b=H.ganz(r,2,9);loesung=H.ganz(r,2,15)}else if(st===1){b=H.ganz(r,6,29);loesung=H.ganz(r,4,40)}else{b=H.ganz(r,13,59);loesung=H.ganz(r,8,70)}
    a=loesung+b;text=a+' − '+b;nah.push(loesung+10,loesung-10,loesung+1,loesung-1,loesung+2);
  }else if(art===2){      // Mal
    if(st===0){a=H.ganz(r,2,5);b=H.ganz(r,2,9)}else if(st===1){a=H.ganz(r,3,9);b=H.ganz(r,3,9)}else if(r()<0.6){a=H.ganz(r,4,9);b=H.ganz(r,6,12)}else{a=H.ganz(r,11,19);b=H.ganz(r,2,5)}
    loesung=a*b;text=a+' × '+b;nah.push(a*(b+1),a*(b-1),(a+1)*b,loesung+1,loesung-1,loesung+10);
  }else if(art===3){      // Runde ausgeben
    a=H.ganz(r,st===0?2:3,st===0?6:9);b=H.ganz(r,2,st===0?5:9);
    loesung=a*b;text=a+' × '+b;sub='🍻 Runde für '+a+' Leute à '+b+' Taler';nah.push(a*(b+1),(a-1)*b,loesung+2,loesung-2,loesung+10);
  }else{                  // Rückgeld
    const schein=wahlSchein(r,st);b=H.ganz(r,Math.max(3,Math.round(schein*0.25)),schein-2);
    a=schein;loesung=a-b;text=a+' − '+b;sub='💶 Zahlst '+a+', Deckel '+b+' Taler – Rückgeld?';nah.push(loesung+10,loesung-10,loesung+1,loesung-1,loesung+5);
  }
  /* drei falsche Antworten: erst verwechselbare, dann Auffüller */
  const falsch=[];
  for(const x of H.mischen(r,nah))if(x>0&&x!==loesung&&falsch.indexOf(x)<0&&falsch.length<3)falsch.push(x);
  let z=2;while(falsch.length<3){const x=loesung+(z%2?z:-z);if(x>0&&falsch.indexOf(x)<0)falsch.push(x);z++}
  const richtig=H.ganz(r,0,3);
  const antworten=falsch.slice();antworten.splice(richtig,0,loesung);
  return {text,sub,loesung,antworten,richtig,stufe:st};
}
function wahlSchein(r,st){return st===0?H.wahl(r,[10,20]):st===1?H.wahl(r,[20,50]):H.wahl(r,[50,100])}

function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const liste=[];
  for(let i=0;i<AUFGABEN;i++)liste.push(neueAufgabe(r,i));
  return {aufgaben:liste};
}
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Punkt':' Punkte')};

const DEF={
  id:ID,name:'Kopfrechnen-Sprint',emoji:'🧮',
  arten:['alle','team','einer'],
  dauer:30,besser:'hoch',
  regel:'Rechne schnell und tipp die richtige Antwort!',
  anleitung:'Oben steht eine Rechenaufgabe, unten vier Antworten. Richtig gibt +1, falsch −1. 30 Sekunden – wer am meisten Punkte hat, ist der Kneipen-Rechenkönig.',
  schlechtester:0,
  bereich:[0,AUFGABEN],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-kopfrechnen{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(91,192,255,.3),rgba(91,192,255,0) 70%),radial-gradient(60% 40% at 100% 70%,rgba(255,79,160,.22),rgba(255,79,160,0) 70%),linear-gradient(180deg,#22306A 0%,#141B45 60%,#0E1A2B 100%)}
.kr-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:12px}
.kr-oben{flex:none;display:flex;justify-content:center;align-items:baseline;gap:10px}
.kr-punkte{font-family:var(--font-display,${H.SCHRIFT});font-size:44px;line-height:1;color:#FFC53D;text-shadow:0 4px 0 #6E4600;font-variant-numeric:tabular-nums}
.kr-serie{font-size:14px;font-weight:900;color:rgba(255,255,255,.75)}
.kr-mitte{flex:1;min-height:0;display:grid;place-items:center}
.kr-tafel{width:min(94%,360px);min-height:150px;border-radius:24px;padding:16px 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;
 background:linear-gradient(165deg,#25463A,#16302A);border:6px solid #8A5A2E;box-shadow:0 10px 0 rgba(0,0,0,.35),inset 0 0 30px rgba(0,0,0,.35)}
.kr-tafel.neu{animation:pcmPop .22s cubic-bezier(.2,1.6,.4,1)}
.kr-tafel.falsch{animation:pcmWackel .35s;border-color:#FF6B57}
.kr-text{font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(40px,12.5vw,64px);line-height:1;color:#F5F0E6;text-shadow:0 3px 0 rgba(0,0,0,.4);white-space:nowrap;font-variant-numeric:tabular-nums}
.kr-text i{font-style:normal;color:#FFC53D}
.kr-sub{font-size:15px;font-weight:900;color:#BFE6D0;text-align:center;line-height:1.25}
.kr-sub:empty{display:none}
.kr-knoepfe{flex:none;height:min(42%,290px);display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:10px}
.kr-knoepfe .pcm-knopf{font-size:clamp(30px,10vw,42px);border-radius:22px;min-height:64px;font-variant-numeric:tabular-nums;
 background:linear-gradient(180deg,#5BC0FF,#2A6FD1);text-shadow:0 2px 0 rgba(0,0,0,.35)}
.kr-knoepfe .pcm-knopf.ok{background:linear-gradient(180deg,#3DDC97,#178A5A)}
.kr-knoepfe .pcm-knopf.nein{background:linear-gradient(180deg,#FF6B57,#B43A28)}`);

    const wrap=H.el('div','kr-wrap',s.feld);
    const oben=H.el('div','kr-oben',wrap);
    const punkteEl=H.el('div','kr-punkte',oben,'0');
    const serieEl=H.el('div','kr-serie',oben,'Punkte');
    const mitte=H.el('div','kr-mitte',wrap);
    const tafel=H.el('div','kr-tafel',mitte);
    const textEl=H.el('div','kr-text',tafel,'? ');
    const subEl=H.el('div','kr-sub',tafel,'');
    const box=H.el('div','kr-knoepfe',wrap);
    const knoepfe=[0,1,2,3].map(i=>{
      const k=H.el('div','pcm-knopf',box,'–');
      s.zeiger(k,{runter(){k.classList.add('druck');antwort(i,k)},hoch(){k.classList.remove('druck')}});
      return k;
    });

    let phase='start',idx=0,punkte=0,serie=0,sperreBis=0;
    s.notwert=()=>punkte;
    function zeigeAufgabe(){
      const a=A.aufgaben[idx%AUFGABEN];
      textEl.textContent='';textEl.appendChild(document.createTextNode(a.text+' = '));H.el('i','',textEl,'?');
      subEl.textContent=a.sub;
      knoepfe.forEach((k,i)=>{k.textContent=String(a.antworten[i]);k.classList.remove('ok','nein')});
      tafel.classList.remove('neu','falsch');void tafel.offsetWidth;tafel.classList.add('neu');
    }
    function zeigePunkte(){punkteEl.textContent=String(punkte);serieEl.textContent=serie>=3?'🔥 Serie '+serie:(punkte===1?'Punkt':'Punkte')}
    function antwort(i,knopf){
      if(phase!=='spiel')return;
      const nun=s.jetzt();if(nun<sperreBis)return;
      const a=A.aufgaben[idx%AUFGABEN];
      const r=knopf.getBoundingClientRect(),f=s.feld.getBoundingClientRect();
      const x=r.left-f.left+r.width/2,y=r.top-f.top;
      if(i===a.richtig){
        punkte++;serie++;
        if(serie%5===0){s.ton('super');s.schwebe('Serie '+serie+'!',x,y,'#FFC53D')}else{s.ton('gut');s.schwebe('+1',x,y,'#3DDC97')}
        idx++;zeigeAufgabe();
      }else{
        const vorher=punkte;punkte=Math.max(0,punkte-1);serie=0;sperreBis=nun+SPERRE;
        s.ton('schlecht');s.vibrieren(60);s.schwebe(vorher>0?'−1':'✗',x,y,'#FF6B57');
        knopf.classList.add('nein');knoepfe[a.richtig].classList.add('ok');
        tafel.classList.remove('neu','falsch');void tafel.offsetWidth;tafel.classList.add('falsch');
        idx++;s.nach(SPERRE,()=>{if(phase==='spiel')zeigeAufgabe()});
      }
      zeigePunkte();
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';uhr.stopp();
      s.ende(punkte,{titel:punkte>=18?'Rechenkönig! 👑':punkte>=10?'Flinker Kopf!':punkte>0?'Zettel und Stift? 😜':'Rechnung offen!',text:fmt(punkte),unter:'richtig +1 · falsch −1',gut:punkte>0});
    }
    let uhr={stopp(){}};

    /* Laptop: Tasten 1–4 */
    if(typeof window!=='undefined'){
      const taste=e=>{const n='1234'.indexOf(e.key);if(n<0||e.repeat)return;e.preventDefault();antwort(n,knoepfe[n])};
      window.addEventListener('keydown',taste);s.beimStopp(()=>window.removeEventListener('keydown',taste));
    }

    zeigePunkte();
    s.countdown(()=>{
      phase='spiel';zeigeAufgabe();
      uhr=s.uhr(DEF.dauer,fertigMachen,{ticken:true});
    });
    return {stopp:s.stopp};
  },

  /* Bot: geht die echte Aufgabenfolge durch. Stark ≈ 1,5 s pro Aufgabe mit
     97 % Treffern (≈ 17–20 Punkte), schwach ≈ 4 s mit 80 % (≈ 4–6 Punkte).
     Schwere Aufgaben dauern länger und gehen öfter schief. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let t=0,p=0;
    for(let i=0;i<AUFGABEN;i++){
      const a=A.aufgaben[i];
      t+=(1.2+(1-k)*2.6)*(1+a.stufe*0.25)*(0.75+r()*0.5);
      if(t>DEF.dauer)break;
      if(r()<0.97-(1-k)*0.17-a.stufe*0.03)p++;else{p=Math.max(0,p-1);t+=SPERRE/1000}
    }
    return p;
  }
};
PCM.registrieren(DEF);
})(this);
