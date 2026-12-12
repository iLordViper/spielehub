/* ==========================================================================
   CASINOCLASH · TV-ANSICHT (casinoclash/tv.js)  →  CCTV
   --------------------------------------------------------------------------
   Das ganze Casino groß auf Fernseher oder Laptop (Querformat):
     links    Rangliste (Chips gesamt = Chips − Kredit, Rundengewinn, getrunken, Schilde)
     Mitte    die Casino-Halle (grafik.js mit tv:true = ganze Karte), alle Figuren laufen
              weich – aus Position + Richtung weitergerechnet wie auf den Handys (R.fig)
     rechts   „Gerade im Casino“ (wer spielt was), Rekorde des Abends, Verlauf
     oben     Runde, Rundenuhr/Phase, Code zum Mitspielen, Ton- und Vollbild-Knopf
     Einblendungen: Rundenstart, „Rien ne va plus“, JACKPOT, Freispiele, Trink- und
     Schild-Ereignisse („🛡️ Kai wehrt 2 Schlucke ab“), Pleiten; in der Shop-Phase
     (Phase „abrechnung“, 1 Minute) die Abrechnung der Runde mit Prost-Liste und Laden live;
     am Ende die Siegerehrung (Podest, Ehrungen, Kassenbuch). Nach „Nochmal“ folgt der
     Fernseher automatisch ins neue Casino.

   NUR LESEN: Die TV-Ansicht ist KEIN Spieler und schreibt NICHTS in die Datenbank.
   Sie meldet sich (wie Partyclash-TV) nur anonym an, sucht den Raum per Code und
   hört mit onSnapshot auf das Raum-Dokument partien/casinoclash/liste/{id}
   (Kosten: 1 Lesevorgang je Raum-Änderung – wie ein Handy). Ausnahme nur im Testmodus:
   ?demo&tv startet im selben Tab eine Bot-Partie in der Speicher-Datenbank (DemoDB)
   und leitet sie selbst (siehe „Testmodus“ unten) – das berührt keine echte Datenbank.

   START (index.html, ganz unten in boot()):
     if(Q.has('tv')){CCTV.starten({...});return}
   Adressen:
     casinoclash/?tv=CODE        Fernseher zeigt das Casino mit diesem Code (Warteraum zeigt ihn)
     casinoclash/?tv             Code-Eingabe am Fernseher
     casinoclash/?demo&tv        Testmodus: Bot-Partie (8 Leute, 3 Runden) im Hintergrund, als TV
     casinoclash/?demo&tv&schnell  dasselbe mit kurzen Runden (45 s, Shop 30 s)

   API (global CCTV bzw. module.exports)
     CCTV.starten(opt)              TV-Ansicht aufbauen und loslegen. opt:
        demo        bool   Testmodus (DemoDB + Bot-Partie im Hintergrund)
        schnell     bool   kurze Runden im Testmodus
        code        string Raumcode aus ?tv=CODE (leer → Code-Eingabe)
        pfad        string 'partien/casinoclash/liste'
        verbinden   async () → {fs, uid} | null   (echte Seite: HubFirebase.start, Demo: DemoDB.neu)
        quoten      {spiel: maxQuote}  nur Testmodus (für CCLeiter.startPatch)
        botNamen    [string]           nur Testmodus
        ehrungen    EHRUNG aus index.html  {id: [emoji, titel, text, wert→string]}
        gruende     GRUND aus index.html   {grund: text}
     CCTV.warteraumHTML(R, {demo})  kleiner Knopf „📺 TV-Ansicht“ für den Warteraum (Link öffnen/kopieren)
     CCTV.KONST                     Zeiten und Grenzen (unten)

   BRAUCHT (im Browser vorher geladen): CCLogik, CCKarte, CCGrafik, CCLeiter (nur Demo), CCToene
   (optional), aus shared/core.js avatarSVG, toast, confetti, randomAvatar (alle optional geprüft).

   AUFBAU (wo steckt was)
     T              Zustand (Raum, Uhr-Versatz, Grafik, Warteschlangen)
     seite(n)       Vollbild-Seiten: 'lade' | 'start' (Code-Eingabe) | 'lobby' | 'ende'; 'spiel' = Casino-Raster
     beiRaum()      jede Raum-Änderung: Uhr angleichen, Ereignisse, Figuren, Rangliste, Seitenleiste, Abrechnung
     beiEreignis()  ein Ereignis aus R.ev (CCLogik) → Effekt, Einblendung, Verlauf, Ton
     tick()         alle 250 ms: Uhr, Lichter, Musik, Countdown (nur Text, kein Neuaufbau)
     proFrame()     jedes Bild (von grafik.js): Fortschrittsbalken (nur transform)
     demoStarten()  Testmodus: Bot-Partie anlegen und leiten

   FLÜSSIG: Neu gezeichnet wird nur, was sich geändert hat (HTML-Vergleich); Ranglisten-
   Zeilen bleiben stehen und rutschen per transform an ihren Platz; Zeilenhöhe und Schrift
   passen sich per Container-Einheiten (cqh) der Spielerzahl an – keine Layout-Sprünge.

   SO FÜGST DU … HINZU
     … eine neue Einblendung für ein Ereignis: in beiEreignis() einen case für e.art
       (Ereignisse kommen aus CCLogik, siehe logik.js „ev.push“) und darin
       banner(text, art, uid) (kleine Leiste oben in der Halle), karte(html, ms, art)
       (große Karte in der Mitte) oder verlauf(text, uid) aufrufen. Farben: CSS „.tvbn.<art>“.
     … ein neues Feld in der Rangliste: zeileNeu() (HTML der Zeile) und rangZeichnen()
       (Text setzen) – Werte stehen in S.spieler[uid] (logik.js, neuesSpiel).
     … eine neue Kachel rechts: rechtsHTML() erweitern (z. B. aus S.spieler-Statistik).
     … etwas in der Abrechnung / Siegerehrung: abrHTML() bzw. endeHTML().
     … eine neue Phase: phaseText() (Leiste), phaseWechsel() (Karte), tick() (Uhr).
     Aussehen: alles im CSS-Block STIL unten (Klassen beginnen mit .tv / .cctv).
   ========================================================================== */
(function(root){
'use strict';

/* ---------- Stellschrauben ---------- */
const KONST={
 TAKT_MS:250,          // Uhr, Lichter, Countdown
 KARTE_MS:2800,        // große Karte in der Mitte (Rundenstart, Kassensturz)
 JACKPOT_MS:4200,      // Jackpot-Karte
 BANNER_MS:5600,       // kleine Einblendung oben in der Halle
 BANNER_MAX:4,         // so viele gleichzeitig
 VERLAUF_MAX:16,       // Einträge rechts im Verlauf
 LADEN_MAX:7,          // Laden live (Shop-Phase)
 ENDE_VERZUG:2600,     // so lange nach dem Spielende bis zur Siegerehrung (wie am Handy)
 NOCHMAL_VERZUG:1500,  // „Nochmal“: so lange, bis der Fernseher ins neue Casino wechselt
 FERTIG_ALTER:30*60e3, // ?tv=CODE findet auch ein beendetes Casino, wenn es jünger ist (Siegerehrung)
 DEMO:{bots:7,runden:3,einlassPause:3200,nochmal:25000,schnell:{runde:45000,abrechnung:30000}},
 TON_KEY:'cc_tv_ton'   // localStorage: 0 aus, 1 Töne, 2 Töne + Musik
};
const MEDAILLE=['🥇','🥈','🥉'];
const SPIEL_EMOJI={automat:'🎰',blackjack:'🃏',roulette:'🎡',kugelfall:'🔻'};

/* ---------- kleine Helfer ---------- */
const imBrowser=typeof window!=='undefined'&&typeof document!=='undefined';
const $id=id=>document.getElementById(id);
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LG=()=>root.CCLogik,KA=()=>root.CCKarte,GR=()=>root.CCGrafik,LT=()=>root.CCLeiter,TN=()=>root.CCToene;
const chips=n=>LG()?LG().chipsText(n):String(Math.round(n));
const vorz=n=>(n>0?'+':n<0?'−':'±')+chips(Math.abs(n));
const wort=(n,ohne)=>ohne?(n===1?'1 Strafpunkt':n+' Strafpunkte'):(n===1?'1 Schluck':n+' Schlucke');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const codeSauber=c=>String(c||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
const avSVG=a=>{try{return typeof root.avatarSVG==='function'?root.avatarSVG(a):''}catch(e){return''}};
const meldeToast=t=>{try{if(typeof root.toast==='function')root.toast(t)}catch(e){}};
const konfetti=n=>{try{if(typeof root.confetti==='function')root.confetti(n)}catch(e){}};
const reduziert=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const dauerText=ms=>ms<60000?Math.round(ms/1000)+' Sekunden':String(Math.round(ms/6000)/10).replace('.',',')+' Minuten';
const uhrzeit=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};

/* ---------- Zustand ---------- */
const T={
 opt:{},fs:null,ref:null,abo:null,R:null,raumNeu:false,ansicht:'',seiteHTML:'',
 versatz:0,proben:[],                 // Uhr der Spielleitung (wie am Handy: größte der letzten 10 Proben)
 G:null,gFuer:null,spielerSig:'',farben:{},
 evFuer:null,evGespielt:0,phaseAlt:'',
 zeilen:{},                           // Ranglisten-Zeilen je uid {el, pl, nm, un, ch, gw, wert}
 karten:[],karteAn:null,karteT:0,     // große Karten (Warteschlange)
 prost:{},laden:[],                   // Shop-Phase: wer trinkt wie viel, Laden live
 endeFuer:null,folgt:null,
 ton:0,lichtAlt:'',musikAlt:'',zeitAlt:'',infoAlt:'',tickSek:-1,trinkTonT:0,
 barHTML:'',rechtsHTML:'',abrHTML:'',fortAlt:-1,demo:null
};
const jetztL=()=>Date.now()+T.versatz;
const infoVon=u=>((T.R&&T.R.info)||{})[u]||(T.R&&T.R.spiel&&T.R.spiel.spieler[u])||{};
const nameVon=u=>u?(infoVon(u).name||'?'):'das Casino';
const avVon=(u,kl)=>`<span class="av${kl?' '+kl:''}"${T.farben[u]?` style="--fc:${T.farben[u]}"`:''}>${avSVG(infoVon(u).avatar)}</span>`;
const grundText=g=>((T.opt.gruende||{})[g])||'';
const zeitenVon=S=>Object.assign({},(LG()&&LG().KONST.ZEIT)||{},(S&&S.zeiten)||{});
const stationName=id=>{const s=id&&KA()&&KA().station?KA().station(id):null;return s?s.name||'':''};

/* ======================================================================
   START
   ====================================================================== */
async function starten(opt){
 if(!imBrowser)return;
 T.opt=opt||{};
 stilEinbauen();
 document.body.classList.add('cctv-an');
 document.title='Casinoclash · TV';
 geruestBauen();
 T.ton=Number(lsGet(KONST.TON_KEY,0))||0;tonStellen();
 setInterval(tick,KONST.TAKT_MS);
 wachHalten();document.addEventListener('visibilitychange',wachHalten);
 seite('lade');
 let v=null;try{v=await T.opt.verbinden()}catch(e){console.warn(e)}
 if(!v||!v.fs){seite('start','Keine Verbindung zur Datenbank.');return}
 T.fs=v.fs;
 if(T.opt.demo){try{const d=await demoStarten();suchen(d.code)}catch(e){console.error(e);seite('start','Die Test-Partie ließ sich nicht starten.')}return}
 const code=codeSauber(T.opt.code);
 if(code)suchen(code);else seite('start');
}
function geruestBauen(){
 let c=$id('cctv');if(c)c.remove();
 c=document.createElement('div');c.id='cctv';c.className='cctv';
 c.innerHTML=`<header class="tvbar" id="tvbar"></header>
 <div class="tvfort" aria-hidden="true"><i id="tvfort"></i></div>
 <aside class="tvl" aria-label="Rangliste"><h2 class="tvh">Rangliste <small id="tvlinfo">🟡 Chips · ± Runde</small></h2><div class="tvrangw"><div class="tvrang" id="tvrang"></div></div></aside>
 <main class="tvhalle" id="tvhalle"><canvas id="tvcv" aria-label="Casino-Halle"></canvas>
  <div class="tvbanner" id="tvbanner" aria-live="polite"></div><div class="tvkarte" id="tvkarte"></div><section class="tvabr" id="tvabr" hidden></section></main>
 <aside class="tvr" id="tvr"><div id="tvrechts"></div><h2 class="tvh">Verlauf</h2><div class="tvfeed" id="tvfeed"></div></aside>
 <section class="tvseite" id="tvseite" hidden></section>`;
 document.body.appendChild(c);
}

/* Raum per Code suchen: neuestes offenes Casino (Warteraum oder läuft), sonst ein gerade beendetes. */
async function suchen(code){
 code=codeSauber(code);
 if(code.length!==4)return seite('start','Der Code hat 4 Buchstaben.');
 if(!T.fs)return seite('start','Keine Verbindung zur Datenbank.');
 seite('lade');
 try{
  const s=await T.fs.collection(T.opt.pfad).where('code','==',code).get();
  const l=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));
  const offen=l.filter(r=>r.status==='lobby'||r.status==='laeuft').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const fertig=l.filter(r=>r.status==='fertig'&&Date.now()-(r.updatedAt||0)<KONST.FERTIG_ALTER).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  const r=offen[0]||fertig[0];
  if(!r)return seite('start',`Kein offenes Casino mit Code ${code}.`);
  if(!T.opt.demo)try{history.replaceState(null,'',location.pathname+'?tv='+code)}catch(e){}
  raumOeffnen(r.id);
 }catch(e){console.warn(e);seite('start','Suchen hat nicht geklappt.')}
}
function raumOeffnen(id){
 raumSchliessen();
 T.ref=T.fs.doc(`${T.opt.pfad}/${id}`);T.R=null;T.raumNeu=true;T.proben=[];T.versatz=0;T.endeFuer=null;
 T.abo=T.ref.onSnapshot(s=>{
  if(!s.exists){raumSchliessen();seite('start','Das Casino wurde geschlossen.');return}
  const alt=T.R;T.R=Object.assign({},s.data(),{id:s.id});
  try{beiRaum(alt)}catch(e){console.error(e)}
  T.raumNeu=false;
 },e=>{console.warn(e);banner('⚠️ Verbindung verloren – neuer Versuch …','warn');const id2=id;setTimeout(()=>{if(T.ref&&T.ref.id===id2)raumOeffnen(id2)},5000)});
}
function raumSchliessen(){
 if(T.abo){try{T.abo()}catch(e){}T.abo=null}
 T.ref=null;
}

/* ======================================================================
   SEITEN (Vollbild über allem) und Spiel-Raster
   ====================================================================== */
function seite(n,meldung){
 const c=$id('cctv');if(!c)return;
 if(n!==T.ansicht){T.ansicht=n;c.className='cctv v-'+n;if(n!=='spiel')grafikStoppen()}
 const s=$id('tvseite');
 if(n==='spiel'){if(!s.hidden){s.hidden=true;s.innerHTML='';T.seiteHTML=''}return}
 if(n==='start'){if(meldung===undefined)meldung=T.meldung;T.meldung=meldung}
 const h=n==='lade'?ladeHTML():n==='start'?startHTML(meldung):n==='lobby'?lobbyHTML():n==='ende'?endeHTML():'';
 if(h!==T.seiteHTML){const fokus=document.activeElement&&document.activeElement.id==='tvIn';const wert=fokus?$id('tvIn').value:'';
  s.innerHTML=h;T.seiteHTML=h;if(fokus&&$id('tvIn')){$id('tvIn').value=wert;$id('tvIn').focus()}}
 s.hidden=false;
}
const knoepfe=()=>`<button class="tvb" data-tv="ton" aria-label="Ton">${['🔇','🔉','🎷'][T.ton]||'🔇'}</button><button class="tvb" data-tv="vollbild" aria-label="Vollbild">⛶</button>`;
function ladeHTML(){return `<div class="tvmitte"><div class="tvslot">🎰</div><div class="tvhero">CASINO<span>CLASH</span></div><p class="tvleise">Das Casino öffnet …</p></div>`}
function startHTML(meldung){
 return `<div class="tvmitte"><div class="tvslot">📺</div><div class="tvhero">CASINO<span>CLASH</span></div>
 <p class="tvleise">Fernseher-Ansicht · das ganze Casino für alle</p>
 ${meldung?`<div class="tvmeld">${escH(meldung)}</div>`:''}
 <form class="tvform" id="tvForm"><input id="tvIn" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" aria-label="Casino-Code"><button>📺 Zeigen</button></form>
 <p class="tvleise">Den Code zeigt das Handy im Warteraum. Der Fernseher spielt nicht mit – gezockt wird am eigenen Handy.</p>
 ${T.opt.demo?'<p class="tvleise">Testmodus: <a href="?demo&tv">neue Bot-Partie starten</a></p>':''}
 <div class="tvknr">${knoepfe()}</div></div>`;
}
function lobbyHTML(){
 const R=T.R;if(!R)return ladeHTML();
 const e=R.einst||{};const K=LG().KONST;const n=(R.players||[]).length;
 const adr=(location.origin+location.pathname).replace(/^https?:\/\//,'');
 const hz=K.HAERTE[e.haerte]||K.HAERTE.normal;
 return `<div class="tvmitte tvlobby"><div class="tvhero">CASINO<span>CLASH</span></div>
 <div class="tvjoin"><div><small>So macht ihr mit</small><p>1. Am Handy öffnen:<br><b>${escH(adr)}</b></p><p>2. Diesen Code eingeben:</p></div><div class="tvcodegross">${escH(R.code||'????')}</div></div>
 <h2 class="tvh" style="justify-content:center">Gäste <small>${n} / ${K.MAX_SPIELER}</small></h2>
 <div class="tvgaeste">${(R.players||[]).map(u=>`<div class="tvgast">${u===R.host?'<span class="kr">👑</span>':''}${avVon(u)}<span>${escH(nameVon(u))}</span></div>`).join('')||'<p class="tvleise">Noch niemand da …</p>'}</div>
 <div class="tvein"><span>🔁 ${e.runden||K.RUNDEN_STANDARD} Runden à ${dauerText(T.opt.demo&&T.opt.schnell?KONST.DEMO.schnell.runde:zeitenVon(null).runde)}</span><span>${e.haerte==='locker'?'🧃':e.haerte==='eskalation'?'🔥':'🍺'} ${escH(hz.name)}</span>${e.ohneAlkohol?'<span>🧃 Ohne Alkohol</span>':''}${T.opt.demo?'<span>🤖 Testmodus</span>':''}</div>
 <p class="tvleise">Warte, bis ${R.info&&R.info[R.host]?`<b>${escH(nameVon(R.host))}</b>`:'der Gastgeber'} am Handy öffnet …</p>
 <div class="tvknr">${knoepfe()}</div></div>`;
}

/* ======================================================================
   RAUM-ÄNDERUNG
   ====================================================================== */
function beiRaum(alt){
 const R=T.R;
 if(R.status==='abgebrochen'){raumSchliessen();seite('start','Das Casino wurde geschlossen.');return}
 if(R.status==='lobby'||!R.spiel){seite('lobby');return}
 /* Uhr der Leitung angleichen – genau wie am Handy (index.html nachRaumUpdate) */
 if(R.leiterZeit&&(!alt||alt.leiterZeit!==R.leiterZeit)){
  if(alt&&alt.leiter!==R.leiter)T.proben=[];
  T.proben.push(R.leiterZeit-Date.now());if(T.proben.length>10)T.proben.shift();T.versatz=Math.max(...T.proben);
 }
 if(R.status==='fertig'){
  if(R.nochmal&&T.folgt!==R.nochmal){const id=R.nochmal;T.folgt=id;setTimeout(()=>{if(T.R&&T.R.nochmal===id)raumOeffnen(id)},KONST.NOCHMAL_VERZUG)}
  if(T.endeFuer!==R.id){T.endeFuer=R.id;
   if(T.raumNeu||T.ansicht!=='spiel'){seite('ende');ehrungStart();return}
   setTimeout(()=>{if(T.R&&T.R.id===R.id&&T.R.status==='fertig'){seite('ende');ehrungStart()}},KONST.ENDE_VERZUG)}
  else if(T.ansicht==='ende'){seite('ende');return}
 }
 spielSicherstellen();
 spielerAbgleich();
 ereignisse();
 figuren();
 phasePruefen();
 barZeichnen();rangZeichnen();rechtsZeichnen();abrZeichnen();
 tick();
}
function ehrungStart(){konfetti(reduziert()?0:120);ton('jackpot');musik(false)}

function spielSicherstellen(){
 const R=T.R;
 if(T.ansicht!=='spiel')seite('spiel');
 if(T.G&&T.gFuer===R.id)return;
 grafikStoppen();
 T.zeilen={};const rb=$id('tvrang');if(rb)rb.innerHTML='';
 const fd=$id('tvfeed');if(fd){fd.innerHTML='';for(const l of (R.spiel.log||[]).slice(-8))verlauf(escH(l.t),null,'alt')}
 T.spielerSig='';T.phaseAlt='';T.lichtAlt='';T.barHTML='';T.rechtsHTML='';T.abrHTML='';T.prost={};T.laden=[];
 T.G=GR().neu($id('tvcv'),{karte:KA().KARTE,tv:true,jetzt:jetztL,proFrame});
 T.gFuer=R.id;
}
function grafikStoppen(){
 if(T.G){try{T.G.stopp()}catch(e){}T.G=null}T.gFuer=null;
 T.karten=[];T.karteAn=null;clearTimeout(T.karteT);const k=$id('tvkarte');if(k)k.innerHTML='';
 const b=$id('tvbanner');if(b)b.innerHTML='';
 musik(false);
}
/* Figuren: Liste in Beitrittsreihenfolge (Farben wie am Handy: CCGrafik.FARBEN nach Index) */
function spielerAbgleich(){
 const R=T.R,S=R.spiel;const weg=R.weg||[];
 const liste=(S.reihenfolge||[]).filter(u=>S.spieler[u]&&!weg.includes(u));
 const sig=liste.map(u=>u+'|'+nameVon(u)).join(',');
 if(sig===T.spielerSig||!T.G)return;T.spielerSig=sig;
 const F=GR().FARBEN||[];T.farben={};liste.forEach((u,i)=>{T.farben[u]=F[i%F.length]});
 T.G.setzeSpieler(liste.map(u=>({uid:u,name:nameVon(u),avatar:infoVon(u).avatar||null})),null);
 for(const u in T.zeilen){const z=T.zeilen[u];z.wert=null;z.el.style.setProperty('--fc',T.farben[u]||'#888')}
}
/* Fremde Figuren aus R.fig – die Grafik rechnet x + vx·(jetzt − t) weiter und zieht weich nach. */
function figuren(){
 const R=T.R;if(!T.G)return;const j=jetztL();
 for(const [u,f] of Object.entries(R.fig||{}))if(f)T.G.lage(u,f,j);
}
const figOrt=u=>{const f=((T.R&&T.R.fig)||{})[u];return f?{x:f.x,y:f.y}:null};

/* ======================================================================
   EREIGNISSE (R.ev = letzte Pakete der Leitung, je {n, l:[ereignisse]})
   ====================================================================== */
function ereignisse(){
 const R=T.R;
 if(T.evFuer!==R.id){T.evFuer=R.id;T.evGespielt=R.evN||0;return}   // Altes beim Öffnen nicht nachspielen
 const pk=(R.ev||[]).filter(p=>p.n>T.evGespielt).sort((a,b)=>a.n-b.n);if(!pk.length)return;
 const luecke=pk[0].n!==T.evGespielt+1;   // Pakete verpasst → nur Verlauf, keine Effekte
 for(const p of pk)for(const e of p.l||[])try{beiEreignis(e,luecke)}catch(x){console.warn(x)}
 T.evGespielt=Math.max(R.evN||0,pk[pk.length-1].n);
}
function beiEreignis(e,still){
 const S=T.R.spiel;const ohne=!!S.ohneAlkohol;const G=T.G;const n=u=>escH(nameVon(u));
 const inShop=()=>T.R.spiel.phase==='abrechnung';
 switch(e.art){
  case'zug':{const x=e.extra||{};
   if(x.freispiele){verlauf(`🎰 ${n(e.uid)} hat Freispiele${e.station?' am '+escH(stationName(e.station)):''}!`,e.uid);
    if(!still){banner(`<b>★ FREISPIELE ★</b> ${n(e.uid)}${e.station?' · '+escH(stationName(e.station)):''}`,'frei',e.uid);if(G&&e.station&&G.stationsLicht)G.stationsLicht(e.station,'freispiel',4500);ton('freispiele')}}
   if(x.blackjack)verlauf(`🃏 Blackjack für ${n(e.uid)}!`,e.uid);
   if(x.volltreffer)verlauf(`🎯 Roulette-Volltreffer für ${n(e.uid)}: ${vorz(e.netto)}`,e.uid);
   if(x.gross)verlauf(`🔻 ${n(e.uid)} trifft im Kugelfall ${x.faktor?x.faktor+'×':'groß'}!`,e.uid);
   if(!x.jackpot&&e.netto>=1000&&!x.volltreffer&&!x.gross)verlauf(`🤑 ${n(e.uid)} gewinnt ${vorz(e.netto)} Chips`,e.uid);
   if(still||!G)break;
   if(e.netto>=100)G.blase(e.uid,'💰 '+vorz(e.netto),2000);
   if(e.station&&!x.jackpot&&e.netto>=e.einsatz*5&&e.netto>=300)G.effekt('grossgewinn',e.station);
   else if(e.station&&e.netto>=500&&!x.jackpot)G.effekt('gewinn',e.station);
   break}
  case'jackpot':
   verlauf(`💰 JACKPOT für ${n(e.uid)}: ${chips(e.gewinn)} Chips!`,e.uid,'gold');
   if(!still){karte(`<div class="ober">${escH(stationName(e.station))||'Automat'}</div><div class="em">💰</div><h3>JACKPOT!</h3><div class="wer">${avVon(e.uid)}<b>${n(e.uid)}</b></div><div class="gross">${chips(e.gewinn)}</div><p>Chips!</p>`,KONST.JACKPOT_MS,'jackpot');
    if(G)G.effekt('jackpot',e.station||figOrt(e.uid));ton('jackpot');konfetti(reduziert()?0:70)}
   break;
  case'pleite':
   verlauf(`💸 ${n(e.uid)} ist pleite – Notkredit ${chips(LG().KONST.NOTKREDIT)} Chips`,e.uid);
   if(!still){banner(`💸 <b>${n(e.uid)}</b> ist pleite! Notkredit über ${chips(LG().KONST.NOTKREDIT)} Chips`,'pleite',e.uid);const o=figOrt(e.uid);if(G&&o)G.effekt('pleite',o);ton('pleite')}
   break;
  case'trink':{
   const g=grundText(e.grund);const was=ohne||e.strafe?'📝':'🍺';
   const t=`${was} <b>${n(e.an)}</b>: ${escH(wort(e.anzahl,ohne||e.strafe))}${e.von?' von '+n(e.von):''}${g?` <small>· ${escH(g)}</small>`:''}`;
   verlauf(t,e.an);
   T.prost[e.an]=T.prost[e.an]||{n:0,ab:0};T.prost[e.an].n+=e.anzahl||0;
   if(inShop())ladenLive(t,e.an);
   if(!still){banner(t,'trink',e.an);const o=figOrt(e.an);if(G&&o)G.effekt('trink',o);if(G)G.blase(e.an,was+' '+e.anzahl,2200);
    if(Date.now()-T.trinkTonT>1500){T.trinkTonT=Date.now();ton('trink')}}
   break}
  case'abgewehrt':{
   const t=`🛡️ <b>${n(e.uid)}</b> wehrt ${escH(wort(e.anzahl,ohne))}${e.von?' von '+n(e.von):''} ab!${e.rest?` <small>· noch ${e.rest} 🛡️</small>`:''}`;
   verlauf(t,e.uid,'schild');
   T.prost[e.uid]=T.prost[e.uid]||{n:0,ab:0};T.prost[e.uid].ab+=e.anzahl||0;
   if(inShop())ladenLive(t,e.uid);
   if(!still){banner(t,'schild',e.uid);if(G)G.blase(e.uid,'🛡️ −'+e.anzahl,2200);ton('chip')}
   break}
  case'gekauft':{const t=`🛒 <b>${n(e.uid)}</b> kauft ${escH(wort(e.anzahl,ohne))} für ${chips(e.preis)} Chips`;verlauf(t,e.uid);ladenLive(t,e.uid);if(!still)ton('muenzen');break}
  case'schild':{const t=`🛡️ <b>${n(e.uid)}</b> kauft ein Schild <small>(${e.schild} 🛡️)</small>`;verlauf(t,e.uid,'schild');ladenLive(t,e.uid);if(!still)ton('chip');break}
  case'wasserpause':verlauf(`💧 ${n(e.uid)}: Zeit für ein Glas Wasser!`,e.uid);break;
  case'rundeStart':T.prost={};T.laden=[];verlauf(e.highroller?`💎 Highroller-Runde ${e.nr}/${e.runden} – Platz-Schlucke doppelt!`:`🎰 Runde ${e.nr}/${e.runden} beginnt`,null,'runde');break;
  case'phase':if(e.phase==='kasse'){T.prost={};T.laden=[];verlauf('🛑 Rien ne va plus!',null,'runde')}break;
  case'abrechnung':{const erst=(e.ergebnis||[]).filter(x=>x.platz===1);
   if(erst.length&&erst.length<(e.ergebnis||[]).length)verlauf(`🏆 Runde ${e.nr}: ${erst.map(x=>n(x.uid)).join(' & ')} mit ${vorz(erst[0].gewinn)} Chips`,erst[0].uid,'gold');break}
  case'ende':verlauf(e.sieger&&e.sieger!=='remis'?`👑 ${n(e.sieger)} sprengt die Bank!`:'Unentschieden an der Spitze!',e.sieger!=='remis'?e.sieger:null,'gold');break;
 }
}
/* Phasenwechsel → große Karte in der Mitte, Ton */
function phasePruefen(){
 const S=T.R.spiel;const k=S.phase+':'+S.runde;
 if(k===T.phaseAlt)return;const erstes=!T.phaseAlt;T.phaseAlt=k;
 if(!erstes)phaseWechsel(S);
}
function phaseWechsel(S){
 switch(S.phase){
  case'runde':{const hr=S.runde===S.runden&&S.runden>1;
   karte(`<div class="ober">${hr?'💎 Highroller-Runde':'Runde '+S.runde+' von '+S.runden}</div><div class="em">🎰</div><h3>${hr?'Letzte Runde!':'Faites vos jeux!'}</h3><p>${hr?'Platz-Schlucke doppelt. ':''}${dauerText(S.rundeInfo.ende-S.rundeInfo.start)} – wer am meisten gewinnt, verteilt am meisten.</p>`,KONST.KARTE_MS,hr?'hr':'');
   ton('rundeStart');break}
  case'kasse':karte(`<div class="em">🛑</div><h3>Rien ne va plus!</h3><p>Kassensturz – gleich wird abgerechnet.</p>`,KONST.KARTE_MS,'rot');ton('rundeEnde');break;
  case'abrechnung':ton('muenzen');break;
 }
}

/* ---------- Einblendungen ---------- */
/* Große Karte in der Mitte (eine nach der anderen; Jackpots werden nie verworfen) */
function karte(html,ms,art){
 T.karten.push({html,ms,art:art||''});
 while(T.karten.length>3){const i=T.karten.findIndex(k=>k.art!=='jackpot');if(i<0)break;T.karten.splice(i,1)}
 if(!T.karteAn)naechsteKarte();
}
function naechsteKarte(){
 const el=$id('tvkarte');const k=T.karten.shift();T.karteAn=k||null;if(!el)return;
 if(!k){el.innerHTML='';return}
 el.innerHTML=`<div class="tvkk ${k.art}">${k.html}</div>`;
 clearTimeout(T.karteT);T.karteT=setTimeout(()=>{const c=el.firstChild;if(c&&c.classList)c.classList.add('raus');T.karteT=setTimeout(naechsteKarte,280)},k.ms);
}
/* Kleine Leiste oben in der Halle (Trinken, Schild, Freispiele, Pleite) */
function banner(html,art,uid){
 const box=$id('tvbanner');if(!box||T.ansicht!=='spiel')return;
 /* In der Shop-Phase stehen Trinken/Schild schon im Abrechnungs-Blatt („Laden live“) – Leisten würden es verdecken */
 if((art==='trink'||art==='schild')&&T.R&&T.R.spiel&&T.R.spiel.phase==='abrechnung'&&innerWidth>760)return;
 const d=document.createElement('div');d.className='tvbn '+(art||'');d.innerHTML=(uid?avVon(uid):'')+`<span>${html}</span>`;
 box.appendChild(d);
 while(box.children.length>KONST.BANNER_MAX)box.firstChild.remove();
 setTimeout(()=>{d.classList.add('raus');setTimeout(()=>d.remove(),380)},KONST.BANNER_MS);
}
/* Verlauf rechts (neueste oben, alte fallen unten raus) */
function verlauf(html,uid,art){
 const box=$id('tvfeed');if(!box)return;
 const d=document.createElement('div');d.className='tvf'+(art?' '+art:'');
 d.innerHTML=`<span class="zt">${art==='alt'?'':uhrzeit()}</span>${uid?avVon(uid):''}<span class="tt">${html}</span>`;
 box.insertBefore(d,box.firstChild);
 while(box.children.length>KONST.VERLAUF_MAX)box.lastChild.remove();
}
/* Laden live (nur Shop-Phase, im Abrechnungs-Blatt) */
function ladenLive(html,uid){T.laden.unshift({html,uid});T.laden=T.laden.slice(0,KONST.LADEN_MAX)}

/* ======================================================================
   LEISTE, RANGLISTE, SEITENLEISTE, ABRECHNUNG
   ====================================================================== */
function phaseText(S){
 const hr=S.runde===S.runden&&S.runden>1;
 switch(S.phase){
  case'einlass':return{uhr:'Start in',info:'🚪 Einlass – gleich öffnet das Casino'};
  case'runde':return{uhr:'Restzeit',info:hr?'💎 Highroller-Runde – Platz-Schlucke doppelt!':'🎰 Faites vos jeux! Automaten · Blackjack · Roulette · Kugelfall'};
  case'kasse':return{uhr:'Kasse',info:'🛑 Rien ne va plus – Kassensturz'};
  case'abrechnung':return{uhr:'Shop',info:S.runde>=S.runden?'🛒 Shop-Phase – danach Siegerehrung':'🛒 Shop-Phase – Schlucke kaufen, verteilen, 🛡️ Schilde'};
  default:return{uhr:'',info:'🏁 Siegerehrung'};
 }
}
function barZeichnen(){
 const R=T.R,S=R.spiel;const el=$id('tvbar');if(!el)return;
 const hr=S.runde===S.runden&&S.runden>1;const pt=phaseText(S);
 const h=`<div class="tvlogo">CASINO<span>CLASH</span></div>
 <div class="tvrunde${hr&&S.phase!=='einlass'?' hr':''}"><small>${hr&&S.phase!=='einlass'?'💎 Runde':'Runde'}</small><b>${Math.max(1,S.runde||0)}/${S.runden}</b></div>
 <div class="tvuhr" id="tvuhr"><small>${escH(pt.uhr)}</small><b id="tvzeit">${escH(T.zeitAlt||'–:––')}</b></div>
 <div class="tvinfo" id="tvinfo">${escH(T.infoAlt||pt.info)}</div>
 ${T.opt.demo?'<span class="tvtest">🤖 Testmodus</span>':''}
 <div class="tvcode"><small>Code</small><b>${escH(R.code||'')}</b></div>
 ${knoepfe()}`;
 if(h!==T.barHTML){T.barHTML=h;el.innerHTML=h}
}
/* Rangliste: Zeilen bleiben bestehen und rutschen per transform an ihren Platz. */
function zeileNeu(u){
 const el=document.createElement('div');el.className='tvz';el.dataset.u=u;el.style.setProperty('--fc',T.farben[u]||'#888');
 el.innerHTML=`<span class="pl"></span>${avVon(u)}<span class="tx"><span class="nm"></span><span class="un"></span></span><span class="zl"><b class="ch"></b><small class="gw"></small></span>`;
 const q=s=>el.querySelector(s);
 return{el,pl:q('.pl'),nm:q('.nm'),un:q('.un'),ch:q('.ch'),gw:q('.gw'),wert:null,txt:{}};
}
const setzeText=(z,k,el,t)=>{if(z.txt[k]!==t){z.txt[k]=t;el.textContent=t}};
function rangZeichnen(){
 const R=T.R,S=R.spiel;const box=$id('tvrang');if(!box)return;
 const rl=LG().rangliste(S);const weg=R.weg||[];const ohne=S.ohneAlkohol;
 const lauf=S.phase==='runde'||S.phase==='kasse'||S.phase==='abrechnung';
 box.style.setProperty('--n',Math.max(rl.length,5));
 const da={};
 rl.forEach((x,i)=>{
  let z=T.zeilen[x.uid];if(!z){z=T.zeilen[x.uid]=zeileNeu(x.uid);box.appendChild(z.el)}
  da[x.uid]=1;const p=S.spieler[x.uid];
  z.el.style.setProperty('--i',i);
  z.el.classList.toggle('p1',x.platz===1);z.el.classList.toggle('weg',weg.includes(x.uid));
  setzeText(z,'pl',z.pl,MEDAILLE[x.platz-1]||x.platz+'.');
  setzeText(z,'nm',z.nm,nameVon(x.uid)+(weg.includes(x.uid)?' 🚪':''));
  const un=[`${ohne?'📝':'🍺'} ${p.getrunken}`];if(p.schild)un.push('🛡️ '+p.schild);if(p.zuVerteilen)un.push('🎁 '+p.zuVerteilen);if(p.kredit)un.push('Kredit −'+chips(p.kredit));
  setzeText(z,'un',z.un,un.join(' · '));
  setzeText(z,'ch',z.ch,chips(x.vermoegen));
  const gw=lauf?vorz(p.gewinn||0):'';setzeText(z,'gw',z.gw,gw);
  z.gw.className='gw'+(!lauf?'':p.gewinn>0?' plus':p.gewinn<0?' minus':'');
  /* Aufblitzen, wenn sich der Stand ändert (nur Farbe → kein Layout) */
  if(z.wert!=null&&z.wert!==x.vermoegen){const k=x.vermoegen>z.wert?'hoch':'runter';z.ch.classList.remove('hoch','runter');void z.ch.offsetWidth;z.ch.classList.add(k)}
  z.wert=x.vermoegen;
 });
 for(const u in T.zeilen)if(!da[u]){T.zeilen[u].el.remove();delete T.zeilen[u]}
}
/* Rechte Spalte: wer spielt gerade was, Rekorde des Abends */
function rechtsHTML(){
 const R=T.R,S=R.spiel;const ohne=S.ohneAlkohol;
 const anz={automat:0,blackjack:0,roulette:0,kugelfall:0};let laufen=0,stehen=0;
 for(const [u,f] of Object.entries(R.fig||{})){if(!f||!S.spieler[u])continue;const st=f.tun&&KA().station?KA().station(f.tun):null;
  if(st&&anz[st.spiel]!=null)anz[st.spiel]++;else if(f.vx||f.vy)laufen++;else stehen++}
 let best=null,jp=0,pl=0,ge=0;
 for(const u of S.reihenfolge||[]){const p=S.spieler[u];if(!p)continue;const st=p.statistik||{};
  if((st.besterZug||0)>0&&(!best||st.besterZug>best.w))best={u,w:st.besterZug};jp+=st.jackpots||0;pl+=p.pleiten||0;ge+=p.getrunken||0}
 return `<h2 class="tvh">Gerade im Casino</h2>
 <div class="tvjetzt">${Object.keys(anz).map(k=>`<span><i>${SPIEL_EMOJI[k]}</i><b>${anz[k]}</b></span>`).join('')}<span><i>🚶</i><b>${laufen+stehen}</b></span></div>
 <h2 class="tvh">Rekorde</h2>
 <div class="tvrek"><div><small>💎 Größter Gewinn</small><b>${best?escH(nameVon(best.u))+' '+vorz(best.w):'–'}</b></div>
 <div><small>🎰 Jackpots</small><b>${jp}</b></div><div><small>💸 Pleiten</small><b>${pl}</b></div><div><small>${ohne?'📝 Strafpunkte':'🍺 Schlucke'}</small><b>${ge}</b></div></div>`;
}
function rechtsZeichnen(){const el=$id('tvrechts');if(!el)return;const h=rechtsHTML();if(h!==T.rechtsHTML){T.rechtsHTML=h;el.innerHTML=h}}
/* Shop-Phase (abrechnung): Rundenergebnis + Prost-Liste + Laden live, über der Halle */
function abrHTML(S){
 const erg=S.rundenErgebnis||[];const ohne=S.ohneAlkohol;const hr=S.runde===S.runden&&S.runden>1;const was=ohne?'📝':'🍺';
 const sek=Math.max(0,Math.ceil((S.phaseBis-jetztL())/1000));
 const prost=Object.entries(T.prost).filter(([,v])=>v.n||v.ab).sort((a,b)=>b[1].n-a[1].n||b[1].ab-a[1].ab).slice(0,8);
 return `<div class="tvabrkopf"><div><div class="ober">Runde ${S.runde} von ${S.runden} ist vorbei</div><h2>🛒 Shop-Phase</h2>
  <p>${hr?'💎 Highroller: Platz-Schlucke doppelt!':'Platz 1/2/3 verteilt 3/2/1 gratis, der größte Verlierer trinkt.'} Mehr Schlucke und 🛡️ Schilde gibt’s im Laden – am Handy.</p></div>
  <div class="tvabruhr"><b class="tvcd" data-bis="${S.phaseBis}">${sek}</b><small>${S.runde>=S.runden?'Sek. bis zur Siegerehrung':'Sek. bis Runde '+(S.runde+1)}</small></div></div>
 <div class="tvabrgrid"><div class="tvabrerg" style="--n:${Math.max(erg.length,5)}">${erg.map(x=>{const p=S.spieler[x.uid]||{};return `<div class="tvaz${x.platz===1&&x.gewinn>0?' p1':''}"><span class="pl">${MEDAILLE[x.platz-1]||x.platz+'.'}</span>${avVon(x.uid)}<span class="nm">${escH(nameVon(x.uid))}</span><b class="${x.gewinn>0?'plus':x.gewinn<0?'minus':''}">${vorz(x.gewinn)}</b><span class="sl">${x.verteilen?'🎁 '+x.verteilen:''}${x.trinken?` ${was} ${x.trinken}`:''}${p.gekauft?` · 🛒 ${p.gekauft}`:''}${p.schild?` · 🛡️ ${p.schild}`:''}</span></div>`}).join('')}</div>
 <div class="tvabrladen"><h3>${ohne?'📝 Strafpunkte':'🍻 Prost-Liste'}</h3>
  <div class="tvprost">${prost.length?prost.map(([u,v])=>`<div>${avVon(u)}<span class="nm">${escH(nameVon(u))}</span><b>${v.n?was+' '+v.n:''}${v.ab?` <small>🛡️ −${v.ab}</small>`:''}</b></div>`).join(''):'<p class="tvleise">Noch niemand – die Gewinner verteilen gleich am Handy …</p>'}</div>
  <h3>🛒 Laden live</h3><div class="tvlive">${T.laden.length?T.laden.map(l=>`<div>${l.uid?avVon(l.uid):''}<span>${l.html}</span></div>`).join(''):'<p class="tvleise">Noch nichts gekauft.</p>'}</div></div></div>`;
}
function abrZeichnen(){
 const S=T.R.spiel;const el=$id('tvabr');if(!el)return;
 if(S.phase!=='abrechnung'){if(!el.hidden){el.hidden=true;el.innerHTML='';T.abrHTML=''}return}
 const h=abrHTML(S).replace(/(class="tvcd" data-bis="\d+">)\d+/,'$1');   // Countdown-Zahl nicht vergleichen (setzt tick)
 if(h!==T.abrHTML){T.abrHTML=h;el.innerHTML=abrHTML(S)}
 el.hidden=false;
}

/* ---------- Siegerehrung ---------- */
function endeHTML(){
 const R=T.R;const S=R&&R.spiel;if(!S)return ladeHTML();
 const L=LG();const rl=L.rangliste(S);const ohne=S.ohneAlkohol;const sieg=S.sieger&&S.sieger!=='remis'?S.sieger:null;
 const top=[2,1,3].map(pl=>{const a=rl.filter(x=>x.platz===pl);return a.length?a:null});
 const sock=(arr,pl)=>arr?`<div class="p${pl}">${arr.slice(0,2).map(x=>avVon(x.uid)).join('')}<span class="nm">${escH(arr.map(x=>nameVon(x.uid)).join(' & '))}</span><span class="wert">🟡 ${chips(arr[0].vermoegen)}</span><div class="sock">${pl}</div></div>`:'<div></div>';
 const ET=T.opt.ehrungen||{};
 const ehr=L.ehrungen(S).filter(x=>x.uids&&x.uids.length&&ET[x.id]);
 const hostDa=R.info&&R.info[R.host];
 return `<div class="tvende">
 <div class="tvendekopf"><div class="tvslot">${sieg?'👑':'🎰'}</div><div class="tvhero">${sieg?escH(nameVon(sieg))+' sprengt die Bank!':'Unentschieden!'}</div></div>
 <div class="tvendegrid">
  <div><div class="tvpodest">${sock(top[0],2)}${sock(top[1],1)}${sock(top[2],3)}</div></div>
  <div>${ehr.length?`<h2 class="tvh">Ehrungen</h2><div class="tvehr">${ehr.map(x=>{const t=ET[x.id];let w='';try{w=String(t[3](x.wert))}catch(e){w=String(x.wert)}
   return `<div><span class="em">${t[0]}</span><span><b>${escH(t[1])}</b><small>${escH(x.uids.map(nameVon).join(', '))} · ${escH(t[2])} (${escH(w)})</small></span></div>`}).join('')}</div>`:''}</div>
  <div><h2 class="tvh">Kassenbuch</h2><table class="tvtab"><tr><th>Spieler</th><th>🟡</th><th>💸</th><th>${ohne?'📝':'🍺'}</th><th>🎁</th></tr>
   ${rl.map(x=>{const p=S.spieler[x.uid];return `<tr><td><span class="nmz">${avVon(x.uid)}<b>${x.platz}. ${escH(nameVon(x.uid))}</b></span></td><td>${chips(x.vermoegen)}</td><td>${p.pleiten}</td><td>${p.getrunken}</td><td>${p.verteilt}</td></tr>`}).join('')}</table>
   <p class="tvleise" style="text-align:left">🟡 Chips minus Kredit · 💸 Pleiten · ${ohne?'📝 Strafpunkte':'🍺 getrunken'} · 🎁 verteilt</p></div>
 </div>
 <p class="tvleise">${R.nochmal?'🎰 Gleich geht’s ins neue Casino …':`📱 Nochmal? Das startet ${hostDa?'<b>'+escH(nameVon(R.host))+'</b>':'der Gastgeber'} am Handy – der Fernseher kommt automatisch mit.`}</p>
 <div class="tvknr">${knoepfe()}</div></div>`;
}

/* ======================================================================
   TAKT (250 ms) und BILD (grafik.js ruft proFrame jedes Bild)
   ====================================================================== */
function tick(){
 const R=T.R,S=R&&R.spiel;if(!S||T.ansicht!=='spiel')return;
 const K=LG().KONST;const rest=Math.max(0,(S.phaseBis||0)-jetztL());const s=Math.ceil(rest/1000);
 const z=S.phase==='ende'?'🏁':`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
 const ze=$id('tvzeit');if(ze&&ze.textContent!==z)ze.textContent=z;T.zeitAlt=z;
 const knapp=S.phase==='runde'&&rest<10000;const schluss=S.phase==='runde'&&rest<K.SCHLUSS_MS;
 const ub=$id('tvuhr');if(ub&&ub.classList.contains('knapp')!==knapp)ub.classList.toggle('knapp',knapp);
 const info=schluss?(knapp?'🔥 Letzte Sekunden – schnell noch setzen!':'🔥 Letzte 30 Sekunden!'):phaseText(S).info;
 const ie=$id('tvinfo');if(ie&&ie.textContent!==info)ie.textContent=info;T.infoAlt=info;
 const licht=S.phase==='runde'?(schluss?'schluss':'normal'):'pause';
 if(T.G&&licht!==T.lichtAlt){T.lichtAlt=licht;try{T.G.rundenLicht(licht)}catch(e){}}
 musik(S.phase==='runde',schluss);
 if(S.phase==='runde'&&s<=5&&s>0&&s!==T.tickSek){T.tickSek=s;ton('tick')}
 document.querySelectorAll('#cctv .tvcd[data-bis]').forEach(c=>{const t=String(Math.max(0,Math.ceil((+c.dataset.bis-jetztL())/1000)));if(c.textContent!==t)c.textContent=t});
}
/* Fortschrittsbalken unter der Leiste: Anteil der Phase (nur transform → flüssig) */
function proFrame(){
 const S=T.R&&T.R.spiel;const el=$id('tvfort');if(!S||!el)return;
 let a=0;const z=zeitenVon(S);
 if(S.phase==='runde'&&S.rundeInfo){a=(jetztL()-S.rundeInfo.start)/Math.max(1,S.rundeInfo.ende-S.rundeInfo.start)}
 else if(S.phase!=='ende'&&z[S.phase]){a=1-(S.phaseBis-jetztL())/z[S.phase]}
 a=Math.round(Math.max(0,Math.min(1,a))*2000)/2000;
 if(a!==T.fortAlt){T.fortAlt=a;el.style.transform=`scaleX(${a})`}
 const ph=S.phase;if(el.dataset.p!==ph)el.dataset.p=ph;
}

/* ---------- Ton (optional, aus bis zum Knopf) ---------- */
function tonStellen(){const t=TN();if(!t)return;try{t.stumm(T.ton===0);t.musikStumm(T.ton<2)}catch(e){}}
function ton(n){if(!T.ton)return;try{TN()&&TN().spielen(n)}catch(e){}}
function musik(an,schnell){const k=an&&T.ton>=2?(schnell?'s':'n'):'';if(k===T.musikAlt)return;T.musikAlt=k;try{TN()&&TN().musik(!!k,{schnell:k==='s'})}catch(e){}}
let WL=null;
async function wachHalten(){try{if(!WL&&navigator.wakeLock&&document.visibilityState==='visible'){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>{WL=null})}}catch(e){}}

/* ---------- Knöpfe (eigene data-tv-Attribute, stören die Seite nicht) ---------- */
function klick(ev){
 const el=ev.target.closest&&ev.target.closest('[data-tv]');if(!el)return;const a=el.dataset.tv;
 if(a==='ton'){ev.preventDefault();T.ton=(T.ton+1)%3;lsSet(KONST.TON_KEY,T.ton);T.musikAlt='?';tonStellen();ton('klick');
  T.barHTML='';if(T.ansicht==='spiel'&&T.R&&T.R.spiel){barZeichnen();tick()}else{T.seiteHTML='';seite(T.ansicht)}
  meldeToast(['🔇 Ton aus','🔉 Töne an (leise Effekte)','🎷 Töne und Musik an'][T.ton])}
 else if(a==='vollbild'){ev.preventDefault();try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()}catch(e){}}
 else if(a==='kopieren'){ev.preventDefault();const url=el.dataset.url||'';
  try{navigator.clipboard.writeText(url).then(()=>meldeToast('📺 TV-Link kopiert!'),()=>meldeToast(url))}catch(e){meldeToast(url)}}
}
function absenden(ev){if(ev.target&&ev.target.id==='tvForm'){ev.preventDefault();const i=$id('tvIn');suchen(i?i.value:'')}}
if(imBrowser){document.addEventListener('click',klick);document.addEventListener('submit',absenden)}

/* Kleiner Hinweis für den Warteraum (index.html VIEWS.raum, nur Gastgeber) */
function warteraumHTML(R,o){
 o=o||{};if(!imBrowser||!R||!R.code)return'';
 const url=o.demo?`${location.origin}${location.pathname}?demo&tv`:`${location.origin}${location.pathname}?tv=${R.code}`;
 return `<div class="optrow" style="margin-top:10px"><span style="min-width:0">📺 TV-Ansicht<small style="overflow-wrap:anywhere">${o.demo?'Testmodus: eigene Bot-Partie im neuen Tab':escH(url.replace(/^https?:\/\//,''))+' – am Fernseher/Laptop öffnen'}</small></span>
 <span style="display:flex;gap:6px;flex:none"><a class="tag" href="${escH(url)}" target="_blank" rel="noopener">Öffnen</a><button class="tag go" data-tv="kopieren" data-url="${escH(url)}">Kopieren</button></span></div>`;
}

/* ======================================================================
   TESTMODUS (?demo&tv): Bot-Partie in der Speicher-Datenbank
   Es gibt nur diesen einen Tab – darum legt die TV-Ansicht selbst ein Demo-Casino an,
   lässt 7 Bots beitreten, startet es und leitet es mit dem ECHTEN Leiter-Takt
   (CCLeiter.leiten, wie das Leiter-Handy). Die Leitung ist eine eigene uid
   'demo-leitung', die nicht mitspielt (kein Bot – Bots leiten nie). Die Anzeige selbst
   liest wie im Live-Betrieb nur per Code-Suche + onSnapshot. Nach dem Ende kommt nach
   25 s automatisch „Nochmal“ (neues Casino, der Fernseher folgt wie live).
   ====================================================================== */
async function demoStarten(){
 const fs=T.fs,CL=LT(),o=T.opt,D=KONST.DEMO;const LEITUNG='demo-leitung';
 const id='demo'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);const code=CL.raumCode();
 const ref=fs.doc(`${o.pfad}/${id}`);
 await ref.set({id,host:LEITUNG,leiter:LEITUNG,leiterSeit:0,players:[],info:{},invited:[],status:'lobby',code,weg:[],
  createdAt:Date.now(),updatedAt:Date.now(),winner:null,einst:{runden:D.runden,haerte:'normal',ohneAlkohol:false},spiel:null,nochmal:null});
 (async()=>{
  const namen=(o.botNamen||['Kai','Lena','Tom','Mia','Ben','Sophie','Jonas','Lea']).slice().sort(()=>Math.random()-.5);
  const players=[],info={};
  for(let i=0;i<D.bots;i++){await sleep(450);const u='bot-'+Date.now().toString(36)+i;players.push(u);
   info[u]={name:namen[i%namen.length],avatar:typeof root.randomAvatar==='function'?root.randomAvatar():null};
   await ref.update({players:players.slice(),info:Object.assign({},info),updatedAt:Date.now()})}
  await sleep(D.einlassPause);
  const s0=await ref.get();const R0=Object.assign({},s0.data(),{id});
  const patch=CL.startPatch(R0,{jetzt:Date.now(),seed:Math.floor(Math.random()*2147483647),quoten:o.quoten||{},zeiten:o.schnell?D.schnell:null});
  patch.leiter=LEITUNG;await ref.update(patch);
  let R=null;const ab=ref.onSnapshot(s=>{R=s.exists?Object.assign({},s.data(),{id:s.id}):null});
  const mem=CL.neuerSpeicher();let letzt=Date.now(),busy=false;
  const t=setInterval(async()=>{
   if(busy||!R)return;
   if(R.status==='fertig'){clearInterval(t);ab();setTimeout(async()=>{try{const neu=await demoStarten();await ref.update({nochmal:neu.id,updatedAt:Date.now()})}catch(e){console.warn(e)}},D.nochmal);return}
   if(R.status!=='laeuft')return;
   busy=true;const j=Date.now();const dt=Math.min(1,(j-letzt)/1000);letzt=j;
   try{await CL.leiten(fs,ref,R,{},j,{ich:LEITUNG,mem,dt,bots:(R.players||[]).filter(CL.istBot)})}catch(e){console.warn(e)}
   busy=false},450);
  T.demo={id,ref,stopp:()=>{clearInterval(t);ab()}};
 })().catch(e=>console.error(e));
 return{id,code};
}

/* ======================================================================
   STIL (wird nur in der TV-Ansicht eingebaut)
   ====================================================================== */
function stilEinbauen(){
 if($id('cctv-stil'))return;const st=document.createElement('style');st.id='cctv-stil';st.textContent=STIL;document.head.appendChild(st);
}
const STIL=`
body.cctv-an{overflow:hidden}
body.cctv-an #app,body.cctv-an #spiel,body.cctv-an #trink{display:none!important}
.cctv{position:fixed;inset:0;z-index:30;display:grid;grid-template-columns:var(--tvl) minmax(0,1fr) var(--tvr);grid-template-rows:auto 6px minmax(0,1fr);
 --tvl:clamp(240px,22vw,460px);--tvr:clamp(230px,20vw,420px);--f:clamp(14px,calc(.72vw + .5vh),28px);
 background:#0B0314;color:var(--ink);font-size:var(--f);font-weight:800;overflow:hidden;-webkit-user-select:none;user-select:none}
.cctv .av{display:block;flex:none;overflow:hidden;border-radius:50%;box-shadow:0 0 0 .16em var(--fc,rgba(255,255,255,.25))}
.cctv .av svg{display:block;width:100%;height:100%}
.cctv b{font-weight:900}
/* Leiste */
.tvbar{grid-column:1/-1;display:flex;align-items:center;gap:.9em;padding:.4em .9em;background:linear-gradient(#2A0F3F,#170828);box-shadow:0 2px 0 rgba(255,197,61,.35);z-index:3;min-height:3.6em}
.tvlogo{font-family:var(--font-display);font-size:1.55em;flex:none;line-height:1}
.tvlogo span,.tvhero span{color:var(--gold);text-shadow:0 3px 0 #6E4600}
.tvrunde{flex:none;text-align:center;line-height:1;padding:.3em .8em;border-radius:99px;background:rgba(0,0,0,.35);border:2px solid rgba(255,197,61,.45)}
.tvrunde.hr{border-color:var(--pink);box-shadow:0 0 18px rgba(255,62,165,.5)}
.tvrunde small,.tvuhr small,.tvcode small{display:block;font-size:.55em;color:var(--muted);font-weight:900;letter-spacing:.06em;text-transform:uppercase;margin-bottom:.2em}
.tvrunde b{font-family:var(--font-display);font-weight:400;font-size:1.45em}
.tvuhr{flex:none;text-align:center;line-height:1;min-width:4.4em}
.tvuhr b{font-family:var(--font-display);font-weight:400;font-size:2.2em;font-variant-numeric:tabular-nums}
.tvuhr.knapp b{color:var(--rot);animation:tvblink .5s steps(2) infinite}
.tvinfo{flex:1;min-width:0;font-weight:900;font-size:1.1em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tvtest{flex:none;font-size:.7em;padding:.35em .7em;border-radius:99px;background:var(--surface-2)}
.tvcode{flex:none;text-align:center;line-height:1}
.tvcode b{font-family:var(--font-display);font-weight:400;font-size:1.8em;letter-spacing:.14em;color:var(--gold)}
.tvb{flex:none;width:2.3em;height:2.3em;border-radius:.7em;background:var(--surface-2);border:2px solid var(--line);display:grid;place-items:center;font-size:1em;cursor:pointer;color:inherit}
.tvfort{grid-column:1/-1;background:rgba(255,255,255,.06);overflow:hidden}
.tvfort i{display:block;height:100%;background:linear-gradient(90deg,var(--cyan),var(--gold),var(--pink));transform-origin:0 50%;transform:scaleX(0);will-change:transform}
.tvfort i[data-p=abrechnung]{background:linear-gradient(90deg,var(--gold),#FFE27A)}
.tvfort i[data-p=einlass],.tvfort i[data-p=kasse]{background:var(--rot)}
/* Spalten */
.tvl,.tvr{grid-row:3;min-height:0;overflow:hidden;padding:.7em;background:linear-gradient(#1A0A2C,#0F0519);display:flex;flex-direction:column}
.tvl{grid-column:1;border-right:2px solid rgba(255,197,61,.18)}
.tvr{grid-column:3;border-left:2px solid rgba(255,197,61,.18)}
.tvh{font-family:var(--font-display);font-weight:400;font-size:1.2em;margin:0 0 .45em;display:flex;justify-content:space-between;align-items:baseline;gap:.5em;flex:none;line-height:1.1}
.tvh small{font-family:var(--font-body);font-size:.58em;color:var(--muted);font-weight:900}
/* Rangliste: Höhe je Zeile aus der Spaltenhöhe (Container-Einheit cqh) */
.tvrangw{position:relative;flex:1;min-height:0;container-type:size}
.tvrang{position:relative;--zh:clamp(46px,calc(100cqh / var(--n,5)),112px)}
.tvz{position:absolute;left:0;right:0;top:0;height:calc(var(--zh) - 6px);display:flex;align-items:center;gap:.45em;padding:0 .55em;border-radius:14px;background:rgba(255,255,255,.05);
 transform:translateY(calc(var(--i,0) * var(--zh)));transition:transform .7s cubic-bezier(.2,.9,.25,1),opacity .4s;will-change:transform;font-size:clamp(12px,min(calc(var(--zh) * .24),calc(var(--tvl) * .064)),30px)}
.tvz.p1{background:linear-gradient(90deg,rgba(255,197,61,.3),rgba(255,197,61,.06));box-shadow:inset 0 0 0 2px rgba(255,197,61,.75)}
.tvz.weg{opacity:.45}
.tvz .pl{flex:none;width:1.6em;text-align:center;font-size:1.15em}
.tvz .av{width:min(calc(var(--zh) * .6),2.6em);height:min(calc(var(--zh) * .6),2.6em)}
.tvz .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:.1em;line-height:1.15}
.tvz .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:900}
.tvz .un{font-size:.68em;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tvz .zl{flex:none;display:flex;flex-direction:column;align-items:flex-end;line-height:1.15;font-variant-numeric:tabular-nums}
.tvz .ch{color:var(--gold);white-space:nowrap}
.tvz .ch.hoch{animation:tvhoch 1s ease-out}.tvz .ch.runter{animation:tvrunter 1s ease-out}
.tvz .gw{font-size:.72em;font-weight:900;color:var(--muted);white-space:nowrap}
.cctv .plus{color:var(--gruen)!important}.cctv .minus{color:#FF8FA3!important}
@keyframes tvhoch{0%{color:#fff;text-shadow:0 0 14px var(--gruen)}100%{color:var(--gold)}}
@keyframes tvrunter{0%{color:#FF8FA3}100%{color:var(--gold)}}
/* rechts */
.tvjetzt{display:grid;grid-template-columns:repeat(5,1fr);gap:.35em;margin-bottom:.9em}
.tvjetzt span{display:flex;flex-direction:column;align-items:center;padding:.35em 0;border-radius:12px;background:rgba(255,255,255,.05);line-height:1.1}
.tvjetzt i{font-style:normal;font-size:1.15em}.tvjetzt b{font-family:var(--font-display);font-weight:400;font-size:1.25em;font-variant-numeric:tabular-nums}
.tvrek{display:grid;grid-template-columns:1fr 1fr;gap:.35em;margin-bottom:.9em}
.tvrek div{padding:.4em .55em;border-radius:12px;background:rgba(255,255,255,.05);min-width:0}
.tvrek div:first-child{grid-column:1/-1}
.tvrek small{display:block;font-size:.66em;color:var(--muted);font-weight:900}
.tvrek b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.tvfeed{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:.35em;-webkit-mask-image:linear-gradient(#000 75%,transparent);mask-image:linear-gradient(#000 75%,transparent)}
.tvf{flex:none;display:flex;align-items:center;gap:.45em;font-size:.8em;line-height:1.3;padding:.3em .45em;border-radius:10px;background:rgba(255,255,255,.04);animation:tvfIn .45s cubic-bezier(.2,1.2,.4,1)}
.tvf .zt{flex:none;font-size:.75em;color:var(--muted);font-variant-numeric:tabular-nums}
.tvf .av{width:1.7em;height:1.7em}
.tvf .tt{min-width:0}.tvf small{color:var(--muted)}
.tvf.gold{background:rgba(255,197,61,.14)}.tvf.schild{background:rgba(34,227,210,.1)}.tvf.runde{background:rgba(138,59,255,.16)}
@keyframes tvfIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}
/* Halle */
.tvhalle{grid-column:2;grid-row:3;position:relative;min-width:0;min-height:0;overflow:hidden}
.tvhalle canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.tvbanner{position:absolute;left:50%;top:.6em;transform:translateX(-50%);width:min(94%,30em);display:flex;flex-direction:column;gap:.4em;z-index:3;pointer-events:none}
.tvbn{display:flex;align-items:center;gap:.55em;padding:.45em .8em;border-radius:16px;background:rgba(14,4,24,.92);border:2px solid rgba(255,197,61,.45);font-weight:900;line-height:1.25;box-shadow:0 4px 0 rgba(0,0,0,.35);animation:tvbnIn .45s cubic-bezier(.2,1.4,.4,1)}
.tvbn .av{width:1.9em;height:1.9em}.tvbn small{color:var(--muted)}
.tvbn.trink{border-color:#FFB21F;background:linear-gradient(90deg,rgba(90,50,0,.95),rgba(14,4,24,.92))}
.tvbn.schild{border-color:var(--cyan);background:linear-gradient(90deg,rgba(0,70,80,.95),rgba(14,4,24,.92))}
.tvbn.frei{border-color:var(--pink);background:linear-gradient(90deg,rgba(110,10,70,.95),rgba(40,10,70,.92))}
.tvbn.frei b{color:var(--gold)}
.tvbn.pleite{border-color:#8a8494}
.tvbn.warn{border-color:var(--rot)}
.tvbn.raus{animation:tvbnOut .38s ease-in forwards}
@keyframes tvbnIn{from{opacity:0;transform:translateY(-14px) scale(.96)}to{opacity:1;transform:none}}
@keyframes tvbnOut{to{opacity:0;transform:translateY(-8px)}}
.tvkarte{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;pointer-events:none;padding:1em}
.tvkk{width:min(92%,22em);text-align:center;border-radius:28px;padding:1em 1.3em 1.2em;color:#fff;background:linear-gradient(160deg,#8A3BFF,#2B0D45);
 box-shadow:0 10px 0 rgba(0,0,0,.35),0 0 0 4px rgba(255,197,61,.65) inset,0 0 60px rgba(255,197,61,.3);animation:tvkkIn .55s cubic-bezier(.2,1.5,.4,1)}
.tvkk.hr{background:linear-gradient(160deg,#FFB21F,#8A3BFF)}
.tvkk.rot{background:linear-gradient(160deg,#E5484D,#4A0E2A)}
.tvkk.jackpot{background:radial-gradient(circle at 50% 30%,#FFE27A,#FF3EA5 55%,#5A0A35);width:min(94%,26em)}
.tvkk.raus{animation:tvkkOut .26s ease-in forwards}
.tvkk .ober{font-size:.8em;font-weight:900;letter-spacing:.1em;text-transform:uppercase;opacity:.9}
.tvkk .em{font-size:3.6em;line-height:1.1}
.tvkk h3{font-family:var(--font-display);font-weight:400;font-size:2.4em;margin:.1em 0;line-height:1.05;text-shadow:0 4px 0 rgba(0,0,0,.3)}
.tvkk p{margin:.2em 0 0;font-size:1.05em;line-height:1.4}
.tvkk .wer{display:flex;align-items:center;justify-content:center;gap:.5em;font-size:1.4em;margin-top:.2em}
.tvkk .wer .av{width:2.2em;height:2.2em}
.tvkk .gross{font-family:var(--font-display);font-size:3.6em;line-height:1;color:#fff;text-shadow:0 5px 0 #6E4600,0 0 30px rgba(255,255,255,.6)}
@keyframes tvkkIn{from{transform:scale(.6) rotate(-4deg);opacity:0}to{transform:none;opacity:1}}
@keyframes tvkkOut{to{transform:scale(.88);opacity:0}}
/* Abrechnung (Shop-Phase) über der Halle */
.tvabr{position:absolute;inset:0;z-index:2;padding:.9em 1em;background:rgba(12,4,22,.95);display:flex;flex-direction:column;gap:.7em;animation:tvfade .45s ease-out}
.tvabr[hidden]{display:none}
@keyframes tvfade{from{opacity:0}to{opacity:1}}
.tvabrkopf{flex:none;display:flex;align-items:center;gap:1em}
.tvabrkopf>div:first-child{flex:1;min-width:0}
.tvabrkopf .ober{font-size:.75em;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.tvabrkopf h2{font-family:var(--font-display);font-weight:400;font-size:2em;margin:.05em 0;line-height:1;color:var(--gold);text-shadow:0 4px 0 #6E4600}
.tvabrkopf p{margin:0;font-size:.85em;color:var(--muted);line-height:1.35}
.tvabruhr{flex:none;text-align:center;padding:.35em .8em;border-radius:18px;background:rgba(0,0,0,.4);border:2px solid rgba(255,197,61,.55);line-height:1}
.tvabruhr b{display:block;font-family:var(--font-display);font-weight:400;font-size:2.6em;color:var(--gold);font-variant-numeric:tabular-nums;min-width:1.6em}
.tvabruhr small{font-size:.62em;color:var(--muted);font-weight:900}
.tvabrgrid{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:1em}
.tvabrerg{min-height:0;container-type:size;display:flex;flex-direction:column;gap:5px;--azh:clamp(40px,calc((100cqh - (var(--n,5) - 1) * 5px) / var(--n,5)),92px)}
.tvaz{flex:none;height:var(--azh);display:flex;align-items:center;gap:.5em;padding:0 .6em;border-radius:14px;background:rgba(255,255,255,.06);font-size:clamp(12px,min(calc(var(--azh) * .28),4.1cqw),30px)}
.tvaz.p1{background:linear-gradient(90deg,rgba(255,197,61,.3),rgba(255,197,61,.05));box-shadow:inset 0 0 0 2px rgba(255,197,61,.75)}
.tvaz .pl{flex:none;width:1.5em;text-align:center}
.tvaz .av{width:min(calc(var(--azh) * .66),2.6em);height:min(calc(var(--azh) * .66),2.6em)}
.tvaz .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tvaz>b{flex:none;font-family:var(--font-display);font-weight:400;font-size:1.25em;font-variant-numeric:tabular-nums;min-width:4.5em;text-align:right}
.tvaz .sl{flex:none;font-size:.78em;min-width:6.5em;text-align:right;white-space:nowrap}
.tvabrladen{min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:.35em}
.tvabrladen h3{font-family:var(--font-display);font-weight:400;font-size:1.15em;margin:.2em 0 .1em}
.tvprost,.tvlive{display:flex;flex-direction:column;gap:.3em;min-height:0;overflow:hidden}
.tvprost div,.tvlive div{display:flex;align-items:center;gap:.45em;padding:.3em .5em;border-radius:12px;background:rgba(255,178,31,.12);line-height:1.25}
.tvlive div{background:rgba(255,255,255,.05);font-size:.82em}
.tvprost .av{width:1.8em;height:1.8em}.tvlive .av{width:1.6em;height:1.6em}
.tvprost .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tvprost b{flex:none;font-variant-numeric:tabular-nums}.tvprost small,.tvlive small{color:var(--muted)}
/* Vollbild-Seiten */
.tvseite{position:absolute;inset:0;z-index:20;overflow-y:auto;background:radial-gradient(120% 70% at 50% -10%,#4A1270 0%,rgba(74,18,112,0) 60%),radial-gradient(90% 50% at 100% 100%,rgba(255,197,61,.14),rgba(255,197,61,0) 70%),#12051F;padding:1.2em}
.tvseite[hidden]{display:none}
.tvlobby,.tvmitte,.tvende{font-size:clamp(15px,calc(.8vw + .8vh),34px)}
.tvmitte{max-width:min(1300px,94vw);margin:0 auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:.6em;padding-top:4vh}
.tvslot{font-size:3.6em;line-height:1;filter:drop-shadow(0 0 22px rgba(255,197,61,.55))}
.tvhero{font-family:var(--font-display);font-size:3.2em;line-height:1.05}
.tvleise{color:var(--muted);font-weight:800;margin:.3em 0;line-height:1.45}
.tvleise a{color:var(--sky)}
.tvmeld{padding:.6em 1em;border-radius:14px;background:rgba(255,77,109,.18);border:2px solid rgba(255,77,109,.5)}
.tvform{display:flex;gap:.5em;margin-top:.4em}
.tvform input{width:6.5em;text-transform:uppercase;letter-spacing:.3em;text-align:center;font-family:var(--font-display);font-size:1.8em;padding:.25em .3em;border-radius:16px;border:3px solid var(--line);background:var(--bg2);color:var(--ink)}
.tvform button{font:inherit;font-weight:900;padding:0 1.1em;border-radius:16px;border:0;background:linear-gradient(#FFE27A,#FFB21F);color:#2A1700;box-shadow:0 5px 0 #B36B00;cursor:pointer}
.tvknr{display:flex;gap:.5em;justify-content:center;margin-top:.6em}
.tvjoin{display:flex;align-items:center;justify-content:center;gap:2em;flex-wrap:wrap;background:rgba(36,16,53,.9);border-radius:26px;padding:1em 1.6em;border:2px solid rgba(255,197,61,.35);margin-top:.4em}
.tvjoin small{font-size:.7em;font-weight:900;color:var(--muted);letter-spacing:.08em;text-transform:uppercase}
.tvjoin p{margin:.25em 0;font-size:1.2em;line-height:1.4;text-align:left}
.tvcodegross{font-family:var(--font-display);font-size:6em;letter-spacing:.16em;color:var(--gold);line-height:1;text-shadow:0 6px 0 #6E4600,0 0 40px rgba(255,197,61,.4)}
.tvgaeste{display:flex;flex-wrap:wrap;justify-content:center;gap:1em 1.2em;min-height:6em}
.tvgast{position:relative;display:flex;flex-direction:column;align-items:center;gap:.3em;width:5.5em;animation:tvkkIn .5s cubic-bezier(.2,1.5,.4,1)}
.tvgast .av{width:4.2em;height:4.2em;box-shadow:0 0 0 .15em var(--surface-2)}
.tvgast span:last-child{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tvgast .kr{position:absolute;top:-.6em;right:.3em;font-size:1.3em}
.tvein{display:flex;gap:.5em;flex-wrap:wrap;justify-content:center}
.tvein span{background:var(--surface-2);border-radius:99px;padding:.35em .8em;font-weight:900}
/* Siegerehrung */
.tvende{max-width:1700px;margin:0 auto;display:flex;flex-direction:column;gap:.8em}
.tvendekopf{text-align:center}
.tvendekopf .tvhero{font-size:2.6em}
.tvendegrid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1.1fr);gap:1.4em;align-items:start}
.tvpodest{display:flex;align-items:flex-end;justify-content:center;gap:.6em;margin-top:1em}
.tvpodest>div{flex:1;max-width:9em;display:flex;flex-direction:column;align-items:center;gap:.3em;min-width:0}
.tvpodest .av{width:4em;height:4em;box-shadow:0 0 0 .15em #fff}
.tvpodest .p1 .av{width:5.4em;height:5.4em;box-shadow:0 0 0 .18em var(--gold),0 0 30px rgba(255,197,61,.6)}
.tvpodest .nm{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tvpodest .wert{font-size:.8em;color:var(--muted)}
.tvpodest .sock{width:100%;border-radius:14px 14px 0 0;display:grid;place-items:center;font-family:var(--font-display);font-size:2em;color:#2A1700}
.tvpodest .p1 .sock{height:6.5em;background:linear-gradient(#FFE27A,#FFB21F)}
.tvpodest .p2 .sock{height:4.6em;background:linear-gradient(#EEF2FF,#B9C3DD)}
.tvpodest .p3 .sock{height:3.4em;background:linear-gradient(#FFC59A,#D9824A)}
.tvehr{display:grid;gap:.45em}
.tvehr div{display:flex;align-items:center;gap:.6em;padding:.45em .7em;border-radius:14px;background:rgba(255,255,255,.06);text-align:left}
.tvehr .em{font-size:1.8em;flex:none;width:1.4em;text-align:center}
.tvehr small{display:block;font-size:.75em;color:var(--muted);font-weight:800}
.tvtab{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;table-layout:fixed;font-size:.9em}
.tvtab th{font-size:.7em;color:var(--muted);text-transform:uppercase;text-align:right;padding:.25em .4em;font-weight:900}
.tvtab th:first-child,.tvtab td:first-child{text-align:left}
.tvtab th:first-child{width:52%}
.tvtab td{padding:.35em .4em;border-top:1px solid rgba(255,255,255,.12);text-align:right}
.tvtab .nmz{display:flex;align-items:center;gap:.4em;min-width:0}
.tvtab .nmz b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tvtab .av{width:1.6em;height:1.6em}
@keyframes tvblink{50%{opacity:.3}}
/* schmaler (Laptop 900–1100 px): rechte Spalte weg, Verlauf nur als Einblendung */
@media (max-width:1100px){.cctv{--tvr:0px}.tvr{display:none}.tvinfo{font-size:.95em}.tvendegrid{grid-template-columns:1fr 1fr}.tvendegrid>div:first-child{grid-column:1/-1}}
@media (max-width:760px){.cctv{--tvl:0px}.tvl{display:none}.tvlogo,.tvinfo{display:none}.tvabrgrid{grid-template-columns:1fr}.tvabrladen{display:none}.tvendegrid{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.cctv *{animation:none!important;transition:none!important}}
`;

const CCTV={starten,warteraumHTML,KONST,_intern:{T,seite,beiEreignis,abrHTML,endeHTML,rechtsHTML}};
if(typeof module!=='undefined'&&module.exports)module.exports=CCTV;else root.CCTV=CCTV;
})(this);
