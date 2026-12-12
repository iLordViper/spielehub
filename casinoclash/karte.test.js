/* Prüft die Casino-Karte.  Start:  node casinoclash/karte.test.js
   Geprüft:
     - Pflichtfelder der Karte und jeder Station (Vertrag Abschnitt 2), ids eindeutig
     - Inhalt Abschnitt A: 9 Automaten (3 Themen × 3), 2 Blackjack-Tische, Roulette mit
       mehreren Plätzen, 2 Kugelfall-Wände
     - jedes Stations-Möbel steht auch in hindernisse, liegt in der Karte
     - platz jeder Station frei und innerhalb der Karte, naheStation(platz) = diese Station
     - keine Überlappung: Möbel verschiedener Tische/Automaten überlappen nicht,
       Plätze mindestens 1 m auseinander
     - jede Station vom Start über weg() erreichbar, weg() führt nur über freie Punkte
     - bewegen(): Zufallslauf mit tausenden Schritten verlässt nie die Karte und landet nie
       in einem Hindernis; Gleiten an einer Wand; Bots kommen mit bewegen() am Ziel an
     - Lauf Ecke→Ecke (Weglänge / TEMPO) höchstens ≈ 6 s
     - startPunkt(i) frei und verschieden
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
'use strict';
const C=require('./karte.js');
const K=C.KARTE;
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info):''))}};
const abst=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
/* eigener, fester Zufall (Test soll immer gleich laufen) */
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
const R=rng(4711);
const drin=(p)=>p.x>=0&&p.y>=0&&p.x<=K.breite&&p.y<=K.hoehe;

/* ---------- Pflichtfelder ---------- */
pruefe('Größe 20–24 × 28–32 m',K.breite>=20&&K.breite<=24&&K.hoehe>=28&&K.hoehe<=32,[K.breite,K.hoehe]);
pruefe('start frei',C.frei(K.start.x,K.start.y),K.start);
pruefe('TEMPO/FIGUR_R Zahlen',C.TEMPO>0&&C.FIGUR_R>0);
['hindernisse','bereiche','stationen','deko'].forEach(f=>pruefe('Feld '+f,Array.isArray(K[f])));
const ARTEN=['automaten','tische','kessel','kugelfall','bar','eingang'];
for(const b of K.bereiche)pruefe('Bereich-Art '+b.id,ARTEN.includes(b.art),b.art);
ARTEN.forEach(a=>pruefe('Bereich vorhanden '+a,K.bereiche.some(b=>b.art===a)));
const ids=new Set();
for(const s of K.stationen){
 pruefe('id eindeutig '+s.id,!ids.has(s.id));ids.add(s.id);
 pruefe('Pflichtfelder '+s.id,typeof s.id==='string'&&typeof s.spiel==='string'&&typeof s.name==='string'&&
  [s.x,s.y,s.b,s.h,s.radius,s.platz&&s.platz.x,s.platz&&s.platz.y].every(v=>typeof v==='number'&&isFinite(v)),s);
 pruefe('spiel bekannt '+s.id,['automat','blackjack','roulette','kugelfall'].includes(s.spiel),s.spiel);
 pruefe('station(id) '+s.id,C.station(s.id)===s);
 pruefe('Möbel in der Karte '+s.id,s.x>=0&&s.y>=0&&s.x+s.b<=K.breite&&s.y+s.h<=K.hoehe);
 pruefe('Möbel ist Hindernis '+s.id,K.hindernisse.some(o=>o.x===s.x&&o.y===s.y&&o.b===s.b&&o.h===s.h));
 pruefe('platz in der Karte '+s.id,drin(s.platz),s.platz);
 pruefe('platz frei '+s.id,C.frei(s.platz.x,s.platz.y),s.platz);
 pruefe('radius 0,8–1,6 '+s.id,s.radius>=0.8&&s.radius<=1.6,s.radius);
 pruefe('naheStation(platz) '+s.id,C.naheStation(s.platz.x,s.platz.y)===s);
 const neben=C.naheStation(s.platz.x+s.radius*0.5,s.platz.y);
 pruefe('naheStation daneben trifft eine Station '+s.id,neben!==null);
}
pruefe('station(unbekannt) = null',C.station('gibtsnicht')===null);
pruefe('naheStation weit weg = null',C.naheStation(K.start.x,K.start.y)===null);

/* ---------- Inhalt Abschnitt A ---------- */
const aut=C.stationenFuer('automat');
pruefe('9 Automaten',aut.length===9,aut.length);
['frucht','gold','weltall'].forEach(t=>pruefe('3 Automaten '+t,aut.filter(s=>s.thema===t).length===3));
pruefe('Automaten-ids 1…9',aut.every((s,i)=>s.id==='automat-'+(i+1)));
const bj=C.stationenFuer('blackjack');const tische=new Set(bj.map(s=>s.tisch));
pruefe('2 Blackjack-Tische',tische.size===2,[...tische]);
pruefe('Blackjack je 5 Plätze',[...tische].every(t=>bj.filter(s=>s.tisch===t).length===5));
const rou=C.stationenFuer('roulette');
pruefe('Roulette mehrere Plätze, ein Kessel',rou.length>=6&&new Set(rou.map(s=>s.x+','+s.y)).size===1,rou.length);
pruefe('2 Kugelfall-Wände',C.stationenFuer('kugelfall').length===2);
pruefe('Bar-Deko',K.deko.some(d=>d.art==='bar'));
pruefe('Pflanzen/Säulen/Neonschilder',['pflanze','saeule','neonschild'].every(a=>K.deko.some(d=>d.art===a)));

/* ---------- Überlappungen ---------- */
const moebel={};for(const s of K.stationen)moebel[s.tisch||s.id]=s;
const ML=Object.entries(moebel);
const ueber=(a,b)=>a.x<b.x+b.b&&b.x<a.x+a.b&&a.y<b.y+b.h&&b.y<a.y+a.h;
for(let i=0;i<ML.length;i++)for(let j=i+1;j<ML.length;j++)pruefe('Möbel überlappen nicht '+ML[i][0]+'/'+ML[j][0],!ueber(ML[i][1],ML[j][1]));
for(let i=0;i<K.stationen.length;i++)for(let j=i+1;j<K.stationen.length;j++){const a=K.stationen[i],b=K.stationen[j];
 pruefe('Plätze ≥ 1 m auseinander '+a.id+'/'+b.id,abst(a.platz,b.platz)>=1.0,abst(a.platz,b.platz).toFixed(2))}
for(const o of K.hindernisse)pruefe('Hindernis in der Karte',o.x>=0&&o.y>=0&&o.x+o.b<=K.breite+1e-9&&o.y+o.h<=K.hoehe+1e-9,o);

/* ---------- keine abgeschlossenen Taschen: jede freie Stelle ist vom Start aus erreichbar ----------
   Feines Raster (0,1 m), Flutfüllung mit 8 Nachbarn über freie Punkte. */
{const D=0.1,NX=Math.floor(K.breite/D)+1,NY=Math.floor(K.hoehe/D)+1;const fr=new Uint8Array(NX*NY),ges=new Uint8Array(NX*NY);
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)fr[j*NX+i]=C.frei(i*D,j*D)?1:0;
 const s0=Math.round(K.start.y/D)*NX+Math.round(K.start.x/D);const q=[s0];ges[s0]=1;
 while(q.length){const c=q.pop();const ci=c%NX,cj=(c/NX)|0;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const i=ci+di,j=cj+dj;if(i<0||j<0||i>=NX||j>=NY)continue;const n=j*NX+i;if(fr[n]&&!ges[n]){ges[n]=1;q.push(n)}}}
 const taschen=[];for(let n=0;n<NX*NY;n++)if(fr[n]&&!ges[n])taschen.push({x:+((n%NX)*D).toFixed(1),y:+(((n/NX)|0)*D).toFixed(1)});
 pruefe('keine abgeschlossenen Taschen',taschen.length===0,taschen.slice(0,8));}

/* ---------- weg(): erreichbar und frei ---------- */
function wegFrei(von,w){let p=von;for(const q of w){const L=abst(p,q),n=Math.max(1,Math.ceil(L/0.05));
  for(let k=0;k<=n;k++){const x=p.x+(q.x-p.x)*k/n,y=p.y+(q.y-p.y)*k/n;if(!C.frei(x,y))return{x,y}}p=q}return null}
const wegLaenge=(von,w)=>{let p=von,L=0;for(const q of w){L+=abst(p,q);p=q}return L};
for(const s of K.stationen){
 const w=C.weg(K.start,s.platz);
 pruefe('erreichbar vom Start '+s.id,w.length>0);
 if(w.length){pruefe('weg endet am platz '+s.id,abst(w[w.length-1],s.platz)<1e-6);
  const f=wegFrei(K.start,w);pruefe('weg nur über freie Punkte '+s.id,!f,f)}
}
/* zwischen allen Stationen (Bots laufen von Station zu Station) */
let paare=0,paarFehler=0;
for(const a of K.stationen)for(const b of K.stationen){if(a===b)continue;paare++;const w=C.weg(a.platz,b.platz);
 if(!w.length||wegFrei(a.platz,w))paarFehler++}
pruefe('weg Station→Station frei ('+paare+' Paare)',paarFehler===0,paarFehler);
/* zufällige freie Punkte */
let zf=0;for(let i=0;i<300;i++){const a=C.naechsterFreier(R()*K.breite,R()*K.hoehe),b=C.naechsterFreier(R()*K.breite,R()*K.hoehe);
 const w=C.weg(a,b);if(!w.length||wegFrei(a,w))zf++}
pruefe('weg zwischen 300 Zufallspunkten',zf===0,zf);
pruefe('weg(null) = []',Array.isArray(C.weg(null,K.start))&&C.weg(null,K.start).length===0);

/* ---------- Ecke → Ecke ---------- */
const r=C.FIGUR_R+0.05;
const ecken=[{x:r,y:r},{x:K.breite-r,y:r},{x:r,y:K.hoehe-r},{x:K.breite-r,y:K.hoehe-r}].map(p=>C.naechsterFreier(p.x,p.y));
let laengste=0;
for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(i===j)continue;const w=C.weg(ecken[i],ecken[j]);pruefe('Ecke '+i+'→'+j+' erreichbar',w.length>0);
 laengste=Math.max(laengste,wegLaenge(ecken[i],w)/C.TEMPO)}
pruefe('Ecke→Ecke ≤ 6 s',laengste<=6.0,laengste.toFixed(2)+' s');
console.log('  längster Ecke→Ecke-Lauf: '+laengste.toFixed(2)+' s bei TEMPO '+C.TEMPO+' m/s');

/* ---------- bewegen(): Zufallslauf ---------- */
let p={x:K.start.x,y:K.start.y},raus=0,imHindernis=0,zuWeit=0;let richt={x:1,y:0};
for(let i=0;i<40000;i++){
 if(R()<0.04){const a=R()*Math.PI*2,l=R()<0.2?R():1;richt={x:Math.cos(a)*l,y:Math.sin(a)*l}}
 const dt=R()<0.01?0.6:R()*0.05;const q=C.bewegen(p,richt,dt);
 if(!drin(q))raus++;if(!C.frei(q.x,q.y))imHindernis++;
 if(abst(p,q)>C.TEMPO*Math.min(dt,0.5)+1e-6)zuWeit++;
 p=q}
pruefe('Zufallslauf bleibt in der Karte',raus===0,raus);
pruefe('Zufallslauf nie im Hindernis',imHindernis===0,imHindernis);
pruefe('bewegen nie schneller als TEMPO',zuWeit===0,zuWeit);
/* Gleiten: schräg gegen die Rückwand → läuft seitlich weiter */
{const a={x:11,y:C.FIGUR_R+0.01};const b=C.bewegen(a,{x:0.7,y:-0.7},0.2);pruefe('gleitet an der Wand',b.x>a.x+0.5&&Math.abs(b.y-a.y)<0.05,b)}
/* Gleiten am runden Kessel */
{const rs=C.stationenFuer('roulette')[0];const cx=rs.x+rs.b/2,cy=rs.y+rs.h/2;const a={x:cx,y:rs.y-C.FIGUR_R-0.01};
 const b=C.bewegen(a,{x:0.3,y:1},0.3);pruefe('gleitet am Kessel',C.frei(b.x,b.y)&&b.x>a.x+0.2,b)}
/* Startpunkt im Hindernis wird herausgeschoben */
{const s=C.station('automat-5');const b=C.bewegen({x:s.x+0.5,y:s.y+0.5},{x:0,y:0},0.1);pruefe('aus Hindernis geschoben',C.frei(b.x,b.y),b)}
pruefe('Stillstand bleibt stehen',abst(C.bewegen(K.start,{x:0,y:0},1),K.start)<1e-9);
pruefe('Länge > 1 wird gekappt',abst(C.bewegen(K.start,{x:0,y:-5},0.1),K.start)<=C.TEMPO*0.1+1e-6);

/* ---------- Bots: mit weg() + bewegen() kommt man an ---------- */
let botFehler=[];
for(const s of K.stationen){
 let q={x:K.start.x,y:K.start.y};const w=C.weg(q,s.platz);let k=0,t=0;
 while(k<w.length&&t<20){const z=w[k];const dx=z.x-q.x,dy=z.y-q.y,L=Math.hypot(dx,dy);
  if(L<0.08){k++;continue}const dt=1/60;const f=Math.min(1,L/(C.TEMPO*dt));q=C.bewegen(q,{x:dx/L*f,y:dy/L*f},dt);t+=dt}
 if(abst(q,s.platz)>0.15||C.naheStation(q.x,q.y)!==s)botFehler.push(s.id)}
pruefe('Bot läuft mit bewegen() zu jeder Station',botFehler.length===0,botFehler);

/* ---------- Startplätze ---------- */
const sp=[];for(let i=0;i<10;i++)sp.push(C.startPunkt(i));
pruefe('10 Startplätze frei',sp.every(q=>C.frei(q.x,q.y)));
pruefe('Startplätze verschieden',new Set(sp.map(q=>q.x+','+q.y)).size>=10);
pruefe('Startplätze nah am Eingang',sp.every(q=>abst(q,K.start)<2.5));

/* ---------- zweite Karte über fuer() ---------- */
{const K2={breite:10,hoehe:10,start:{x:5,y:9},hindernisse:[{x:4,y:4,b:2,h:2}],bereiche:[],stationen:[],deko:[]};
 const C2=C.fuer(K2);pruefe('fuer(): eigene Karte',C2.frei(1,1)&&!C2.frei(5,5)&&C2.weg({x:5,y:9},{x:5,y:1}).length>1)}

console.log((bad?'❌ ':'✅ ')+ok+' Prüfungen ok, '+bad+' Fehler');
process.exit(bad?1:0);
