/* ==========================================================================
   CASINOCLASH · STEUERUNG (steuerung.js)  →  CCSteuerung
   --------------------------------------------------------------------------
   Schwebender Joystick für Handys + Tastatur (WASD / Pfeiltasten) für den PC.
   Der Joystick erscheint dort, wo der Daumen im UNTEREN Bereich von el aufsetzt
   (oben bleibt frei für Leiste, Mini-Karte usw.). Nur der erste Finger steuert,
   weitere Finger werden ignoriert. Knöpfe, Links und Felder in el bekommen ihre
   Berührungen ganz normal (Joystick startet dort nicht).

   BENUTZUNG  (Vertrag: docs/casinoclash-schnittstellen.md Abschnitt 7)
     const J = CCSteuerung.joystick(el, {
        aendern(richtung),   // bei jeder Änderung: {x, y} mit Länge 0…1 (y nach unten = zum Eingang)
        bereich: 0.38,       // optional: oberer Anteil von el, in dem KEIN Joystick startet
        radius: 54,          // optional: Weg des Knaufs in px bis „volle Kraft“
        totzone: 0.14,       // optional: Anteil des Radius ohne Wirkung
        hinweis: true,       // optional: blasser Ring unten links „Hier ziehen“, bis zum ersten Benutzen
        tasten: true         // optional: WASD/Pfeile an
     });
     J.richtung() → {x, y}   J.aktiv(bool)   J.zerstoeren()
     aktiv(false): Joystick verschwindet, laufende Berührung wird beendet, Richtung = 0 (aendern wird
     gerufen), Tasten werden ignoriert – z. B. solange eine Spiel-Platte offen ist.

   VERHALTEN
     - Länge 0…1: unter der Totzone 0, danach linear bis 1 am Rand. Zieht der Daumen über den Rand
       hinaus, wandert der Ring hinterher (Richtungswechsel bleiben schnell).
     - touch-action:none auf el (kein Scrollen/Zoomen beim Ziehen), Pointer Events mit setPointerCapture.
     - Tastatur: mehrere Tasten = schräg (normalisiert). Ignoriert, solange ein Eingabefeld Fokus hat.
       Fenster verliert Fokus → alle Tasten los.
     - prefers-reduced-motion: keine Einblend-Animation.

   SO ÄNDERST DU DAS AUSSEHEN: CSS unten in STIL (Klassen .ccj-…), Größe über opt.radius.
   SO FÜGST DU EINE TASTE HINZU: in TASTEN eintragen (code → [dx, dy]).
   ========================================================================== */
(function(root){
'use strict';

/* e.code = Lage der Taste (wie QWERTY) – WASD liegt damit auch auf AZERTY/QWERTZ richtig. */
const TASTEN={KeyW:[0,-1],KeyA:[-1,0],KeyS:[0,1],KeyD:[1,0],ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0]};
const STIL=`
.ccj-basis{position:absolute;left:0;top:0;border-radius:50%;pointer-events:none;z-index:5;opacity:0;will-change:transform,opacity;
 transition:opacity .14s ease-out;
 background:radial-gradient(circle,rgba(255,255,255,.05) 0 52%,rgba(255,255,255,.12) 53% 57%,rgba(10,4,24,.28) 58% 100%);
 border:2px solid rgba(255,255,255,.38);box-shadow:0 0 22px rgba(0,229,255,.35),inset 0 0 22px rgba(255,62,165,.28),0 6px 18px rgba(0,0,0,.35)}
.ccj-basis.an{opacity:1}
.ccj-basis svg{position:absolute;inset:0;width:100%;height:100%;opacity:.55}
.ccj-knauf{position:absolute;left:50%;top:50%;border-radius:50%;will-change:transform;
 background:radial-gradient(circle at 34% 28%,#fff 0,#fff3c4 16%,#ffc53d 46%,#c98a00 78%,#7a5200 100%);
 box-shadow:0 5px 12px rgba(0,0,0,.5),0 0 18px rgba(255,197,61,.65),inset 0 -3px 6px rgba(120,70,0,.5)}
.ccj-knauf::after{content:"";position:absolute;inset:22%;border-radius:50%;border:2px solid rgba(255,255,255,.45)}
.ccj-hinweis{position:absolute;left:22px;bottom:22px;border-radius:50%;pointer-events:none;z-index:4;display:grid;place-items:center;
 border:2px dashed rgba(255,255,255,.28);color:rgba(255,255,255,.6);font:800 12px/1.2 "Nunito",system-ui,sans-serif;text-align:center;
 background:radial-gradient(circle,rgba(255,197,61,.10),rgba(255,197,61,0) 70%);transition:opacity .3s}
.ccj-hinweis b{display:block;font-size:20px;line-height:1}
@media (prefers-reduced-motion:no-preference){.ccj-hinweis{animation:ccjPuls 2.2s ease-in-out infinite}}
@keyframes ccjPuls{0%,100%{transform:scale(1);opacity:.75}50%{transform:scale(1.06);opacity:1}}
`;
function stilEinbauen(){
 if(!root.document||document.getElementById('ccj-stil'))return;
 const s=document.createElement('style');s.id='ccj-stil';s.textContent=STIL;document.head.appendChild(s);
}
const PFEILE='<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">'+
 '<path d="M43 14 L50 7 L57 14"/><path d="M43 86 L50 93 L57 86"/><path d="M14 43 L7 50 L14 57"/><path d="M86 43 L93 50 L86 57"/></g></svg>';

function joystick(el,opt){
 opt=opt||{};
 if(!el)throw new Error('CCSteuerung.joystick: el fehlt');
 stilEinbauen();
 const R=opt.radius||54,TOT=opt.totzone===undefined?.14:opt.totzone,BEREICH=opt.bereich===undefined?.38:opt.bereich;
 const KNAUF=Math.round(R*1.05),GROSS=Math.round(R*2+KNAUF*.7);
 let aktivFlag=true,zeiger=null,start={x:0,y:0},joy={x:0,y:0},letzte={x:0,y:0},benutzt=false,weg=false;
 const tasten=new Set();

 if(getComputedStyle(el).position==='static')el.style.position='relative';
 el.style.touchAction='none';el.style.webkitUserSelect='none';el.style.userSelect='none';
 const basis=document.createElement('div');basis.className='ccj-basis';basis.style.width=basis.style.height=GROSS+'px';basis.innerHTML=PFEILE;
 const knauf=document.createElement('div');knauf.className='ccj-knauf';knauf.style.width=knauf.style.height=KNAUF+'px';knauf.style.margin=(-KNAUF/2)+'px 0 0 '+(-KNAUF/2)+'px';
 basis.appendChild(knauf);el.appendChild(basis);
 let hinweis=null;
 if(opt.hinweis!==false){hinweis=document.createElement('div');hinweis.className='ccj-hinweis';hinweis.style.width=hinweis.style.height=GROSS+'px';
  hinweis.innerHTML='<div><b>👆</b>ziehen<br>zum Laufen</div>';el.appendChild(hinweis)}

 const rel=e=>{const r=el.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,w:r.width,h:r.height}};
 function zeigeBasis(){basis.style.transform=`translate3d(${start.x-GROSS/2}px,${start.y-GROSS/2}px,0)`}
 function zeigeKnauf(dx,dy){knauf.style.transform=`translate3d(${dx}px,${dy}px,0)`}
 function melden(){
  const r=richtung();if(Math.abs(r.x-letzte.x)<1e-4&&Math.abs(r.y-letzte.y)<1e-4)return;letzte=r;
  if(typeof opt.aendern==='function'){try{opt.aendern({x:r.x,y:r.y})}catch(e){if(root.console)console.error(e)}}
 }
 function tastenRichtung(){let x=0,y=0;for(const k of tasten){const t=TASTEN[k];if(t){x+=t[0];y+=t[1]}}const l=Math.hypot(x,y);return l?{x:x/l,y:y/l}:{x:0,y:0}}
 function richtung(){if(!aktivFlag)return{x:0,y:0};if(zeiger!==null)return{x:joy.x,y:joy.y};return tastenRichtung()}

 function unten(e){
  if(!aktivFlag||zeiger!==null||weg)return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const z=e.target;if(z&&z!==el&&z.closest&&z.closest('button,a,input,select,textarea,label,[data-kein-joystick]'))return;
  const p=rel(e);if(p.y<p.h*BEREICH)return;
  zeiger=e.pointerId;
  const rand=GROSS/2+4;start={x:Math.min(Math.max(p.x,rand),Math.max(rand,p.w-rand)),y:Math.min(Math.max(p.y,rand),Math.max(rand,p.h-rand))};
  zeigeBasis();zeigeKnauf(0,0);basis.classList.add('an');
  if(!benutzt&&hinweis){benutzt=true;hinweis.style.opacity='0';setTimeout(()=>{if(hinweis){hinweis.remove();hinweis=null}},350)}
  try{el.setPointerCapture(e.pointerId)}catch(_){}
  e.preventDefault();ziehen(e);
 }
 function ziehen(e){
  if(e.pointerId!==zeiger)return;e.preventDefault();
  const p=rel(e);let dx=p.x-start.x,dy=p.y-start.y;let d=Math.hypot(dx,dy);
  if(d>R){const ue=d-R;start.x+=dx/d*ue;start.y+=dy/d*ue;zeigeBasis();dx=p.x-start.x;dy=p.y-start.y;d=R}
  zeigeKnauf(dx,dy);
  const l=d/R;const k=l<=TOT?0:Math.min(1,(l-TOT)/(1-TOT));
  joy=d>0?{x:dx/d*k,y:dy/d*k}:{x:0,y:0};melden();
 }
 function los(e){
  if(e&&e.pointerId!==zeiger)return;
  if(zeiger!==null){try{el.releasePointerCapture(zeiger)}catch(_){}}
  zeiger=null;joy={x:0,y:0};basis.classList.remove('an');melden();
 }
 const istFeld=t=>t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);
 function tasteRunter(e){if(opt.tasten===false||!aktivFlag||istFeld(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;const k=TASTEN[e.code]?e.code:TASTEN[e.key]?e.key:null;if(!k)return;
  if(k.startsWith('Arrow'))e.preventDefault();if(!tasten.has(k)){tasten.add(k);melden()}}
 function tasteHoch(e){const k=TASTEN[e.code]?e.code:TASTEN[e.key]?e.key:null;if(k&&tasten.delete(k))melden()}
 function blur(){if(tasten.size){tasten.clear();melden()}}

 el.addEventListener('pointerdown',unten,{passive:false});
 el.addEventListener('pointermove',ziehen,{passive:false});
 el.addEventListener('pointerup',los);el.addEventListener('pointercancel',los);el.addEventListener('lostpointercapture',los);
 root.addEventListener('keydown',tasteRunter);root.addEventListener('keyup',tasteHoch);root.addEventListener('blur',blur);
 const kontext=e=>{if(zeiger!==null)e.preventDefault()};el.addEventListener('contextmenu',kontext);

 return{
  richtung,
  aktiv(b){b=!!b;if(b===aktivFlag)return;aktivFlag=b;
   if(!b){if(zeiger!==null)los();tasten.clear();basis.classList.remove('an');if(hinweis)hinweis.style.display='none';letzte={x:NaN,y:NaN};melden()}
   else{if(hinweis)hinweis.style.display=''}},
  zerstoeren(){weg=true;aktivFlag=false;
   el.removeEventListener('pointerdown',unten);el.removeEventListener('pointermove',ziehen);el.removeEventListener('pointerup',los);
   el.removeEventListener('pointercancel',los);el.removeEventListener('lostpointercapture',los);el.removeEventListener('contextmenu',kontext);
   root.removeEventListener('keydown',tasteRunter);root.removeEventListener('keyup',tasteHoch);root.removeEventListener('blur',blur);
   basis.remove();if(hinweis)hinweis.remove()}
 };
}

const CCSteuerung={joystick,TASTEN};
if(typeof module!=='undefined'&&module.exports)module.exports=CCSteuerung;else root.CCSteuerung=CCSteuerung;
})(this);
