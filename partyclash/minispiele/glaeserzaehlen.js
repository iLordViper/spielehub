/* ==========================================================================
   PARTYCLASH · MINISPIEL „GLÄSER ZÄHLEN“ 🍺 (minispiele/glaeserzaehlen.js)
   --------------------------------------------------------------------------
   Was:       6 Runden. Ganz kurz (2,0 s in Runde 1 bis 1,25 s in Runde 6)
              blitzt ein Tablett voller Gläser auf – Bier, Wein, Sekt,
              Cocktails, Milch … Danach ist das Tablett weg und die Frage
              lautet: „Wie viele 🍺?“ – nur die Biergläser zählen. Wie viele
              Gläser welcher Sorte wo stehen, kommt aus dem Seed (für alle
              gleich). Es wird von Runde zu Runde schwerer (mehr Bier, mehr
              andere Gläser, mehr Sorten, kürzer sichtbar).
   Steuerung: Zahl antippen (Zahlenfeld 1–15, 3 Reihen à 5 Knöpfe unten).
              Laptop: Ziffern tippen (zweistellig: zweite Ziffer gleich danach),
              Enter schickt sofort ab.
   Wertung:   je Runde: genau = 100, 1 daneben = 50, sonst 0. Bei 100 oder 50
              kommt ein kleiner Tempobonus dazu (bis 20: Antwort in der ersten
              halben Sekunde = 20, bei 3 s = 0). Keine Antwort binnen 3 s = 0.
              Wert = Summe (0–720) – HOCH ist besser.
   Dauer:     36 s (schlimmster Fall 6 × (0,5 s + Blitz + 3 s + 0,8 s) ≈ 35,6 s;
              wer flott tippt, ist nach ≈ 25–28 s durch).
   Zeitleiste: Oben läuft je Runde die 3-Sekunden-Antwortzeit.
   Töne:      countdown, los, wusch (Tablett blitzt auf), tipp (Eingabe),
              tick (letzte Sekunde), super (genau), gut (1 daneben),
              schlecht (weiter daneben / zu langsam), ende.
   Bot:       schätzt die echte Anzahl mit Streuung (stark ≈ ±0,2, schwach
              ≈ ±1–1,6, mehr Gläser = mehr Streuung), antwortet in ≈ 0,8 s
              (stark) bis ≈ 2,2 s (schwach).

   SO ÄNDERST DU …
     Schwierigkeit:  STUFEN (je Runde: Bier min/max, andere Gläser min/max,
                     Anzahl anderer Sorten, Blitzzeit in ms). Summe Gläser
                     höchstens 25 (5 × 5 Plätze auf dem Tablett).
     Antwortzeit:    ANTWORT_S (dann DEF.dauer anpassen, s. o.)
     Zahlenfeld:     MAX_ZAHL (größte Zahl auf den Knöpfen; muss ≥ größtem Bier-max sein)
     Glassorten:     ANDERE (Emoji, die NICHT gezählt werden)
   ========================================================================== */
(function(root){
'use strict';
const PCM=(typeof module!=='undefined'&&module.exports)?require('./register.js'):root.PCMinispiele;
const H=PCM.helfer;

const ID='glaeserzaehlen';
const ZIEL='🍺';                                         // diese Sorte wird gezählt
const ANDERE=['🍷','🥂','🍸','🍹','🥛','🥃'];             // Ablenkung
const STUFEN=[   // bier [min,max], andere [min,max], sorten, blitz ms
  {bier:[3,5], andere:[2,4],sorten:1,blitz:2000},
  {bier:[4,7], andere:[3,5],sorten:2,blitz:1850},
  {bier:[5,8], andere:[4,6],sorten:2,blitz:1700},
  {bier:[6,10],andere:[5,7],sorten:3,blitz:1550},
  {bier:[7,12],andere:[6,8],sorten:3,blitz:1400},
  {bier:[9,14],andere:[7,9],sorten:4,blitz:1250}
];
const RUNDEN=STUFEN.length;
const RASTER=5;           // 5 × 5 Plätze auf dem Tablett
const VORLAUF_MS=500;     // „Achtung“ vor dem Aufblitzen
const ANTWORT_S=3;        // Zeit für die Eingabe
const PAUSE_MS=800;       // Auflösung zeigen
const MAX_ZAHL=15;
const BONUS_MAX=20,VOLL_S=0.5;

const punkteFuer=(geraten,echt)=>{const d=Math.abs(geraten-echt);return d===0?100:d===1?50:0};
const bonusVon=t=>Math.round(BONUS_MAX*H.klemm((ANTWORT_S-t)/(ANTWORT_S-VOLL_S),0,1));

/* Aufgabe: je Runde Anzahl Bier und alle Gläser mit Platz (x,y 0…1),
   Sorte g und kleiner Drehung d. Nur Daten. */
function aufgabe(seed){
  const r=H.zufall(seed,ID);
  const runden=STUFEN.map(st=>{
    const n=H.ganz(r,st.bier[0],st.bier[1]),m=H.ganz(r,st.andere[0],st.andere[1]);
    const sorten=H.mischen(r,ANDERE).slice(0,st.sorten);
    const plaetze=H.mischen(r,Array.from({length:RASTER*RASTER},(_,i)=>i)).slice(0,n+m);
    const glaeser=plaetze.map((p,j)=>({
      x:+(((p%RASTER)+0.5+(r()-0.5)*0.45)/RASTER).toFixed(3),
      y:+((Math.floor(p/RASTER)+0.5+(r()-0.5)*0.45)/RASTER).toFixed(3),
      g:j<n?ZIEL:sorten[(j-n)%sorten.length],
      d:H.ganz(r,-14,14)
    }));
    return {anzahl:n,blitz:st.blitz,glaeser};
  });
  return {runden};
}
const fmt=w=>{const n=Math.round(w);return n+(n===1?' Punkt':' Punkte')};
const MAX=RUNDEN*(100+BONUS_MAX);

const DEF={
  id:ID,name:'Gläser zählen',emoji:'🍺',
  arten:['alle','team','einer'],
  dauer:36,besser:'hoch',
  regel:'Das Tablett blitzt kurz auf – wie viele Biergläser waren drauf?',
  anleitung:'Ein Tablett voller Gläser ist nur ganz kurz zu sehen. Zähl NUR die Biergläser und tipp danach die Zahl. Genau gibt 100 Punkte, eins daneben 50 – schnell sein bringt einen kleinen Bonus.',
  schlechtester:0,
  bereich:[0,MAX],
  format:fmt,
  aufgabe,

  starten(el,opt){
    const s=H.sitzung(el,opt,DEF);
    const A=aufgabe(opt&&opt.seed);
    H.stil('pcm-stil-'+ID,`
.pcm-glaeserzaehlen{--pcm-hg:radial-gradient(90% 45% at 50% 0%,rgba(255,197,61,.32),rgba(255,197,61,0) 70%),radial-gradient(70% 40% at 0% 100%,rgba(0,214,201,.25),rgba(0,214,201,0) 70%),linear-gradient(180deg,#203A5E 0%,#152443 60%,#0E1A2B 100%)}
.gz-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));gap:8px}
.gz-oben{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px}
.gz-punkte{font-family:var(--font-display,${H.SCHRIFT});font-size:28px;line-height:1;color:#FFC53D;text-shadow:0 3px 0 #6E4600;font-variant-numeric:tabular-nums}
.gz-pillen{display:flex;gap:6px}
.gz-pillen i{min-width:22px;height:22px;padding:0 4px;border-radius:11px;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:900;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.22)}
.gz-pillen i.jetzt{border-color:#FFC53D;box-shadow:0 0 10px rgba(255,197,61,.6)}
.gz-pillen i.ok{background:#3DDC97;border-color:#3DDC97;color:#0E3A26}
.gz-pillen i.fast{background:#FFC53D;border-color:#FFC53D;color:#5A3A00}
.gz-pillen i.nein{background:#FF6B57;border-color:#FF6B57;color:#4A1008}
.gz-mitte{flex:1;min-height:0;position:relative}
.gz-tablett{position:absolute;inset:0;margin:auto;width:min(100%,340px);aspect-ratio:1/1;border-radius:50%;
 background:radial-gradient(circle at 50% 50%,#D9DEE6 0 58%,#B5BDC9 59% 63%,#E9EDF2 64% 68%,#8C95A3 69%);border:4px solid #5D6675;
 box-shadow:0 10px 0 rgba(0,0,0,.35),inset 0 0 24px rgba(0,0,0,.25)}
.gz-glas{position:absolute;line-height:1;pointer-events:none;filter:drop-shadow(0 2px 0 rgba(0,0,0,.35))}
.gz-tablett.zu .gz-glas{visibility:hidden}
.gz-tablett.aufl .gz-glas{opacity:.22}
.gz-tablett.aufl .gz-glas.bier{opacity:1;filter:drop-shadow(0 0 6px rgba(255,197,61,.95))}
.gz-deckel{position:absolute;inset:0;display:none;place-items:center;font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(42px,15vw,70px);color:#5D6675;text-shadow:0 2px 0 rgba(255,255,255,.6)}
.gz-tablett.zu .gz-deckel{display:grid}
.gz-tablett.blitz{animation:pcmPop .2s cubic-bezier(.2,1.6,.4,1)}
.gz-frage{flex:none;text-align:center;font-family:var(--font-display,${H.SCHRIFT});font-size:clamp(24px,7.5vw,32px);line-height:1.1;text-shadow:0 3px 0 rgba(0,0,0,.45);min-height:1.15em}
.gz-frage.ok{color:#3DDC97}.gz-frage.fast{color:#FFC53D}.gz-frage.nein{color:#FF6B57}
.gz-zahlen{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.gz-zahl.pcm-knopf{min-height:52px;height:clamp(52px,8.5vh,64px);font-size:clamp(24px,7.5vw,30px);border-radius:16px;font-variant-numeric:tabular-nums;
 background:linear-gradient(180deg,#5BC0FF,#2A6FD1);text-shadow:0 2px 0 rgba(0,0,0,.35);transition:transform .06s,box-shadow .06s,background .12s,opacity .12s}
.gz-zahlen.zu .gz-zahl{opacity:.45}
.gz-zahlen.zu .gz-zahl.ok,.gz-zahlen.zu .gz-zahl.nein,.gz-zahlen.zu .gz-zahl.fast{opacity:1}
.gz-zahl.ok{background:linear-gradient(180deg,#3DDC97,#178A5A)}
.gz-zahl.fast{background:linear-gradient(180deg,#FFC53D,#C98A00)}
.gz-zahl.nein{background:linear-gradient(180deg,#FF6B57,#B43A28)}`);

    const wrap=H.el('div','gz-wrap',s.feld);
    const oben=H.el('div','gz-oben',wrap);
    const punkteEl=H.el('div','gz-punkte',oben,'0');
    const pillenBox=H.el('div','gz-pillen',oben);
    const pillen=[];for(let i=0;i<RUNDEN;i++)pillen.push(H.el('i','',pillenBox,''));
    const mitte=H.el('div','gz-mitte',wrap);
    const tablett=H.el('div','gz-tablett zu',mitte);
    H.el('div','gz-deckel',tablett,'?');

    /* Quadrat in der Mitte: Seitenlänge = kleinere Seite der Fläche (höchstens max px).
       Per JS, weil height:100% + aspect-ratio + max-width auf schmalen Handys kein Quadrat ergibt. */
    const quadrat=(flaeche,elem,max)=>{
      const pass=()=>{const r=flaeche.getBoundingClientRect();const a=Math.max(120,Math.floor(Math.min(r.width,r.height,max)));elem.style.width=a+'px';elem.style.height=a+'px';if(elem._beiGroesse)elem._beiGroesse()};
      pass();
      if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(pass);ro.observe(flaeche);s.beimStopp(()=>ro.disconnect())}
      else if(typeof window!=='undefined'){window.addEventListener('resize',pass);s.beimStopp(()=>window.removeEventListener('resize',pass))}
    };
    const frageEl=H.el('div','gz-frage',wrap,'Zähl nur die '+ZIEL+'!');
    const zahlenBox=H.el('div','gz-zahlen zu',wrap);
    const zahlen=[];
    for(let z=1;z<=MAX_ZAHL;z++){
      const k=H.el('div','pcm-knopf gz-zahl',zahlenBox,String(z));
      s.zeiger(k,{runter(){k.classList.add('druck');antwort(z)},hoch(){k.classList.remove('druck')}});
      zahlen.push(k);
    }

    let phase='start';     // start | vorlauf | blitz | antwort | pause | aus
    let runde=0,punkte=0,tStart=0,letzterTick=99,sicher=0,genaue=0;
    let glasEls=[];
    quadrat(mitte,tablett,340);
    tablett._beiGroesse=()=>{const gr=glasGroesse();glasEls.forEach(e=>{e.style.fontSize=gr+'px'})};
    const ergebnis=[];     // je Runde 'ok' | 'fast' | 'nein'
    s.notwert=()=>punkte;

    function zeigePillen(){
      pillen.forEach((p,i)=>{p.className=ergebnis[i]||(i===runde&&phase!=='aus'&&phase!=='start'?'jetzt':'');
        p.textContent=ergebnis[i]==='ok'?'✓':ergebnis[i]==='fast'?'±1':ergebnis[i]==='nein'?'✗':''});
    }
    /* Glasgröße passt sich dem Tablett an */
    function glasGroesse(){const b=tablett.getBoundingClientRect().width||300;return Math.max(22,Math.round(b*0.125))}
    function baueTablett(){
      glasEls.forEach(g=>g.remove());glasEls=[];
      const R=A.runden[runde];
      const gr=glasGroesse();
      R.glaeser.forEach(g=>{
        const e=H.el('div','gz-glas'+(g.g===ZIEL?' bier':''),tablett,g.g);
        e.style.left=(9+g.x*82).toFixed(1)+'%';e.style.top=(9+g.y*82).toFixed(1)+'%';
        e.style.fontSize=gr+'px';
        e.style.transform='translate(-50%,-50%) rotate('+g.d+'deg)';
        glasEls.push(e);
      });
    }
    function neueRunde(){
      if(phase==='aus')return;
      if(runde>=RUNDEN){fertigMachen();return}
      phase='vorlauf';
      s.info('Runde '+(runde+1)+'/'+RUNDEN);
      tablett.className='gz-tablett zu';zahlenBox.classList.add('zu');
      zahlen.forEach(k=>k.classList.remove('ok','nein','fast','druck'));
      frageEl.className='gz-frage';frageEl.textContent='Achtung …';
      s.zeit(ANTWORT_S,ANTWORT_S);s.wurzel.classList.remove('knapp');
      zeigePillen();baueTablett();
      s.nach(VORLAUF_MS,()=>{
        if(phase!=='vorlauf')return;
        phase='blitz';tablett.className='gz-tablett blitz';frageEl.textContent='Zähl die '+ZIEL+'!';s.ton('wusch');
        s.nach(A.runden[runde].blitz,()=>{
          if(phase!=='blitz')return;
          phase='antwort';tablett.className='gz-tablett zu';zahlenBox.classList.remove('zu');
          frageEl.textContent='Wie viele '+ZIEL+'?';
          tStart=s.jetzt();letzterTick=99;
          sicher=s.nach(ANTWORT_S*1000+40,()=>{if(phase==='antwort')aufloesen(-1)});
        });
      });
    }
    function antwort(z){if(phase==='antwort'){s.ton('tipp');aufloesen(z)}}
    /* z = getippte Zahl, −1 = Zeit um */
    function aufloesen(z){
      phase='pause';s.abbrechen(sicher);zahlenBox.classList.add('zu');s.wurzel.classList.remove('knapp');
      const n=A.runden[runde].anzahl,t=(s.jetzt()-tStart)/1000;
      const grund=z<0?0:punkteFuer(z,n),p=grund?grund+bonusVon(t):0;
      punkte+=p;
      ergebnis[runde]=grund===100?'ok':grund===50?'fast':'nein';
      if(grund===100)genaue++;
      tablett.className='gz-tablett aufl';
      if(n<=MAX_ZAHL)zahlen[n-1].classList.add('ok');
      if(z>0&&z!==n)zahlen[z-1].classList.add(grund?'fast':'nein');
      frageEl.className='gz-frage '+ergebnis[runde];
      frageEl.textContent=(z<0?'Zu langsam! ':'')+'Es waren '+n+' '+ZIEL;
      if(grund===100)s.ton('super');else if(grund===50)s.ton('gut');else{s.ton('schlecht');s.vibrieren(80)}
      if(p){const r=tablett.getBoundingClientRect(),f=s.feld.getBoundingClientRect();s.schwebe('+'+p,r.left-f.left+r.width/2,r.top-f.top+r.height/2,grund===100?'#3DDC97':'#FFC53D')}
      punkteEl.textContent=String(punkte);
      runde++;zeigePillen();
      s.nach(PAUSE_MS,neueRunde);
    }
    function fertigMachen(){
      if(phase==='aus')return;phase='aus';stoppSchleife();zahlenBox.classList.add('zu');s.wurzel.classList.remove('knapp');
      s.ende(punkte,{titel:genaue>=5?'Röntgenblick! 👀':genaue>=3?'Gut gezählt!':punkte>0?'Doppelt gesehen? 🥴':'Blindflug!',
        text:fmt(punkte),unter:genaue+' von '+RUNDEN+' genau',gut:punkte>0});
    }

    /* Antwortzeit oben + Ticken in der letzten Sekunde */
    const stoppSchleife=s.schleife(()=>{
      if(phase!=='antwort')return;
      const rest=Math.max(0,ANTWORT_S-(s.jetzt()-tStart)/1000);
      s.zeit(rest,ANTWORT_S);s.wurzel.classList.toggle('knapp',rest<=1&&rest>0);
      if(rest<=1&&rest>0&&letzterTick>1){letzterTick=1;s.ton('tick')}
      if(rest<=0)aufloesen(-1);
    });

    /* Laptop: Ziffern; zweite Ziffer innerhalb 450 ms macht zweistellig, Enter schickt sofort */
    if(typeof window!=='undefined'){
      let puffer='',pt=0;
      const schick=()=>{s.abbrechen(pt);pt=0;const z=+puffer;puffer='';if(z>=1&&z<=MAX_ZAHL)antwort(z)};
      const taste=e=>{
        if(phase!=='antwort'||e.repeat)return;
        if(e.key==='Enter'){if(puffer){e.preventDefault();schick()}return}
        if(!/^[0-9]$/.test(e.key))return;e.preventDefault();
        puffer+=e.key;frageEl.textContent='Wie viele '+ZIEL+'? '+puffer;
        if(puffer.length>=2||+puffer>1)schick();      // 2–9 sofort, „1“ wartet kurz auf 10–15
        else{s.abbrechen(pt);pt=s.nach(450,schick)}
      };
      window.addEventListener('keydown',taste);s.beimStopp(()=>window.removeEventListener('keydown',taste));
    }

    s.zeit(ANTWORT_S,ANTWORT_S);zeigePillen();
    s.countdown(neueRunde);
    return {stopp:s.stopp};
  },

  /* Bot: geht die echten Runden durch. Schätzung = echte Anzahl + Streuung
     (0,15 + 0,9·(1−k) + Anzahl·0,04·(1,3−k)), gerundet. Antwortzeit
     (0,8 + 1,4·(1−k)) s ± 25 %; über 3 s = 0 Punkte. */
  bot(seed,staerke){
    const k=H.staerke(staerke),A=aufgabe(seed),r=H.zufall(seed,ID+':bot:'+Math.round(k*100));
    let p=0;
    for(const R of A.runden){
      const n=R.anzahl,sd=0.15+0.9*(1-k)+n*0.04*(1.3-k);
      const z=H.klemm(Math.round(n+H.normal(r)*sd),1,MAX_ZAHL);
      const t=(0.8+1.4*(1-k))*(0.75+r()*0.5);
      if(t>ANTWORT_S)continue;
      const g=punkteFuer(z,n);
      if(g)p+=g+bonusVon(t);
    }
    return p;
  }
};
PCM.registrieren(DEF);
})(this);
