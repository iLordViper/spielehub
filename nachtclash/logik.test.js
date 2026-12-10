/* ==========================================================================
   NACHTCLASH · REGEL-TESTS (logik.test.js)
   Start: node nachtclash/logik.test.js   → am Ende „N ok, 0 Fehler“
   Prüft: Rollenvorschläge 5–16, Prüfung der Zusammenstellung, Verteilen,
   Nachtaufgaben, Nachtauflösung (Beschützer, Hexe, Wölfe, Schlafwandler,
   Nachtwächter), Jäger, Liebespaar-Kette, Dorftrottel, Abstimmung mit
   Gleichstand/Stichwahl, Siegbedingungen, Leiterwechsel, Verbuchen.
   ========================================================================== */
const L=require('./logik.js');
let ok=0,bad=0;
const gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const t=(name,ist,soll)=>{if(gleich(ist,soll))ok++;else{bad++;console.log(`FEHLER ${name}:\n  ist  ${JSON.stringify(ist)}\n  soll ${JSON.stringify(soll)}`)}};
const wahr=(name,b)=>t(name,!!b,true);

/* Hilfen: Zustand aus Kurzschreibweise {a:'werwolf', b:'dorf', …} */
const Z=(rollen,extra)=>({...L.neuerZustand(Object.keys(rollen),rollen),...(extra||{})});
const tote=r=>r.tote.map(x=>x.uid+':'+x.grund);

/* ---------- 1. Vorschläge 5–16 ---------- */
for(let n=5;n<=16;n++){
 const v=L.vorschlag(n);
 t(`Vorschlag ${n}: Summe`,L.summe(v),n);
 t(`Vorschlag ${n}: gültig`,L.pruefeRollen(v,n),[]);
 wahr(`Vorschlag ${n}: Wölfe < Hälfte`,v.werwolf>=1&&v.werwolf*2<n);
 wahr(`Vorschlag ${n}: Seherin dabei`,v.seherin===1);
 wahr(`Vorschlag ${n}: mind. 1 Dorfbewohner`,v.dorf>=1);
 for(const [id,k] of Object.entries(v))wahr(`Vorschlag ${n}: ${id} ≤ max`,k<=L.REGELN[id].max);
}
t('Vorschlag 5',L.vorschlag(5),{werwolf:1,seherin:1,hexe:1,dorf:2});
t('Vorschlag 8',L.vorschlag(8),{werwolf:2,seherin:1,hexe:1,jaeger:1,amor:1,dorftrottel:1,dorf:1});
t('Vorschlag 12 Wölfe',L.vorschlag(12).werwolf,3);
t('Vorschlag 16 Wölfe',L.vorschlag(16).werwolf,4);
t('Vorschlag 16 Nachtwächter',L.vorschlag(16).nachtwaechter,1);
t('Vorschlag 3 → wie 5',L.vorschlag(3),L.vorschlag(5));
t('Vorschlag 20 → wie 16',L.vorschlag(20),L.vorschlag(16));
let steigend=true;for(let n=6;n<=16;n++)if(L.vorschlag(n).werwolf<L.vorschlag(n-1).werwolf)steigend=false;
wahr('Wölfe steigen nie ab',steigend);

/* ---------- 2. Prüfen & Verteilen ---------- */
wahr('zu wenige Spieler',L.pruefeRollen({werwolf:1,dorf:3},4).length>0);
wahr('Summe falsch',L.pruefeRollen({werwolf:1,dorf:3},5).some(f=>f.includes('5 Spieler')));
wahr('ohne Wolf',L.pruefeRollen({dorf:5},5).some(f=>f.includes('Werwolf')));
wahr('zu viele Wölfe',L.pruefeRollen({werwolf:3,dorf:3},6).some(f=>f.includes('Zu viele')));
wahr('2 Seherinnen verboten',L.pruefeRollen({werwolf:1,seherin:2,dorf:2},5).length>0);
wahr('unbekannte Rolle',L.pruefeRollen({werwolf:1,vampir:1,dorf:3},5).length>0);
t('gültig manuell',L.pruefeRollen({werwolf:2,dorftrottel:1,schlafwandler:1,nachtwaechter:1,dorf:2},7),[]);
const spieler=['a','b','c','d','e','f','g','h'];
const vert=L.verteilen(spieler,L.vorschlag(8),L.zufall(7));
t('Verteilen: alle haben Rolle',Object.keys(vert).sort(),spieler.slice().sort());
t('Verteilen: Rollen passen',Object.values(vert).sort(),L.rollenListe(L.vorschlag(8)).sort());
t('Verteilen wiederholbar',L.verteilen(spieler,L.vorschlag(8),L.zufall(7)),vert);
let anders=false;for(let s=1;s<20;s++)if(!gleich(L.verteilen(spieler,L.vorschlag(8),L.zufall(s)),vert))anders=true;
wahr('Verteilen zufällig',anders);
let fehler=null;try{L.verteilen(['a','b'],{werwolf:1,dorf:2},L.zufall(1))}catch(e){fehler=e.message}
wahr('Verteilen: falsche Zahl wirft',fehler);
for(let s=1;s<=30;s++){const c=L.raumCode(L.zufall(s));wahr(`Code ${c}`,/^[A-HJ-NP-Z]{4}$/.test(c))}

/* ---------- 3. Nachtaufgaben ---------- */
const z0=Z({w1:'werwolf',w2:'werwolf',se:'seherin',hx:'hexe',ja:'jaeger',am:'amor',be:'beschuetzer',tr:'dorftrottel',sw:'schlafwandler',nw:'nachtwaechter',d1:'dorf'});
t('Aufgabe Wolf',L.aufgabe(z0,'w1','nacht'),'woelfe');
t('Aufgabe Seherin',L.aufgabe(z0,'se','nacht'),'seherin');
t('Aufgabe Hexe nachts = Verdacht',L.aufgabe(z0,'hx','nacht'),'verdacht');
t('Aufgabe Hexe in Hexenphase',L.aufgabe(z0,'hx','hexe'),'hexe');
t('Aufgabe Dorf in Hexenphase = Traum',L.aufgabe(z0,'d1','hexe'),'traum');
t('Aufgabe Wolf in Hexenphase = Traum',L.aufgabe(z0,'w1','hexe'),'traum');
t('Aufgabe Amor Nacht 1',L.aufgabe(z0,'am','nacht'),'amor');
t('Aufgabe Amor Nacht 2',L.aufgabe({...z0,runde:2},'am','nacht'),'verdacht');
t('Aufgabe Jäger',L.aufgabe(z0,'ja','nacht'),'verdacht');
t('Aufgabe Trottel',L.aufgabe(z0,'tr','nacht'),'verdacht');
t('Aufgabe Schlafwandler',L.aufgabe(z0,'sw','nacht'),'schlafwandler');
t('Aufgabe Nachtwächter',L.aufgabe(z0,'nw','nacht'),'nachtwaechter');
t('Aufgabe Beschützer',L.aufgabe(z0,'be','nacht'),'beschuetzer');
t('Aufgabe Tote',L.aufgabe({...z0,lebend:z0.lebend.filter(p=>p!=='d1')},'d1','nacht'),null);
let alleHaben=true;for(const p of z0.lebend)if(!L.aufgabe(z0,p,'nacht')||!L.aufgabe(z0,p,'hexe'))alleHaben=false;
wahr('Jeder Lebende hat nachts etwas zu tippen',alleHaben);
wahr('Wölfe können keine Wölfe wählen',!L.ziele(z0,'w1','woelfe').includes('w2'));
wahr('Seherin nicht sich selbst',!L.ziele(z0,'se','seherin').includes('se'));
wahr('Beschützer darf sich selbst',L.ziele(z0,'be','beschuetzer').includes('be'));
wahr('Beschützer nicht zweimal denselben',!L.ziele({...z0,schutzLetzter:'d1'},'be','beschuetzer').includes('d1'));
wahr('Amor darf sich selbst',L.ziele(z0,'am','amor').includes('am'));
wahr('Schlafwandler nicht eigenes Haus',!L.ziele(z0,'sw','schlafwandler').includes('sw'));
wahr('Hexe-Gift nicht sich selbst',!L.ziele(z0,'hx','gift').includes('hx'));

/* ---------- 4. Mehrheit der Wölfe ---------- */
t('Mehrheit klar',L.mehrheit({w1:'d1',w2:'d1',w3:'se'}).ziel,'d1');
t('Mehrheit leer',L.mehrheit({}).ziel,null);
const gl=L.mehrheit({w1:'d1',w2:'se'},L.zufall(3));
wahr('Gleichstand → einer der beiden',['d1','se'].includes(gl.ziel));
t('Gleichstand gemeldet',gl.gleichstand,['d1','se']);
const zielSet=new Set();for(let s=1;s<40;s++)zielSet.add(L.mehrheit({w1:'d1',w2:'se'},L.zufall(s)).ziel);
t('Gleichstand wirklich zufällig',[...zielSet].sort(),['d1','se']);

/* ---------- 5. Nacht einsammeln ---------- */
const docs={w1:{nacht1:{ziel:'d1'}},w2:{nacht1:{ziel:'d1'}},se:{nacht1:{ziel:'w1'}},be:{nacht1:{ziel:'d1'}},am:{nacht1:{amor:['ja','w2']}},
 sw:{nacht1:{ziel:'hx'}},nw:{nacht1:{ziel:'se'}},ja:{nacht1:{ziel:'w1'}},tr:{nacht1:{ziel:'w1'}},d1:{nacht1:{ziel:'tr'}},hx:{nacht1:{ziel:'w2'},hexe1:{heil:true,gift:'w2'}}};
const ges=L.sammleNacht(z0,docs,'nacht1',L.zufall(1));
t('Sammeln: Wolfsziel',ges.wolfZiel,'d1');
t('Sammeln: Seherin',ges.seher,'w1');
t('Sammeln: Schutz',ges.schutz,'d1');
t('Sammeln: Amor',ges.amor,['ja','w2']);
t('Sammeln: Schlafwandler',ges.schlafwandel,'hx');
t('Sammeln: Nachtwächter',ges.waechter,'se');
t('Sammeln: Verdacht anonym gezählt',Object.entries(ges.verdacht).sort(),[['tr',1],['w1',2],['w2',1]]);
const falsch=L.sammleNacht(z0,{w1:{nacht1:{ziel:'w2'}},se:{nacht1:{ziel:'se'}},am:{nacht1:{amor:['ja','ja']}},be:{nacht2:{ziel:'d1'}}},'nacht1');
t('Sammeln: ungültige Eingaben ignoriert',[falsch.wolfZiel,falsch.seher,falsch.amor,falsch.schutz],[null,null,null,null]);
const hx=L.sammleHexe(z0,{...docs,d1:{hexe1:{traum:'kuchen'}},w1:{hexe1:{traum:'kuchen'}}},'hexe1','d1');
t('Hexe sammeln',[hx.heil,hx.gift,hx.traum],[true,'w2',{kuchen:2}]);
t('Hexe ohne Opfer kann nicht heilen',L.sammleHexe(z0,docs,'hexe1',null).heil,false);
t('Hexe ohne Gifttrank',L.sammleHexe({...z0,traenke:{heil:true,gift:false}},docs,'hexe1','d1').gift,null);

/* ---------- 6. Nachtauflösung ---------- */
const einfach=Z({w:'werwolf',a:'dorf',b:'dorf',c:'dorf',d:'dorf'});
let r=L.nachtAufloesen(einfach,{wolfZiel:'a'});
t('Wolf tötet',tote(r),['a:wolf']);
t('lebend danach',r.zustand.lebend,['w','b','c','d']);
t('Zustand unverändert (Kopie)',einfach.lebend.length,5);
r=L.nachtAufloesen(einfach,{});t('kein Opfer',tote(r),[]);
wahr('kein Opfer protokolliert',r.ereignisse.some(e=>e.art==='keinOpfer'));
r=L.nachtAufloesen(einfach,{wolfZiel:'w'});t('Wolf kann keinen Wolf töten',tote(r),[]);

const mitB=Z({w:'werwolf',be:'beschuetzer',a:'dorf',b:'dorf',c:'dorf'});
r=L.nachtAufloesen(mitB,{wolfZiel:'a',schutz:'a'});
t('Beschützer rettet',tote(r),[]);t('schutzLetzter gesetzt',r.zustand.schutzLetzter,'a');
wahr('geschützt protokolliert',r.ereignisse.some(e=>e.art==='geschuetzt'));
r=L.nachtAufloesen({...mitB,schutzLetzter:'a'},{wolfZiel:'a',schutz:'a'});
t('Beschützer 2x hintereinander wirkt nicht',tote(r),['a:wolf']);
r=L.nachtAufloesen({...mitB,schutzLetzter:'a'},{wolfZiel:'b',schutz:null});
t('Beschützer setzt aus → schutzLetzter leer',r.zustand.schutzLetzter,null);
r=L.nachtAufloesen(mitB,{wolfZiel:'be',schutz:'be'});t('Beschützer schützt sich selbst',tote(r),[]);
r=L.nachtAufloesen(mitB,{wolfZiel:'a',schutz:'b'});t('Beschützer am falschen Haus',tote(r),['a:wolf']);
const bTot={...mitB,lebend:mitB.lebend.filter(p=>p!=='be')};
r=L.nachtAufloesen(bTot,{wolfZiel:'a',schutz:'a'});t('toter Beschützer schützt nicht',tote(r),['a:wolf']);

const mitH=Z({w:'werwolf',hx:'hexe',a:'dorf',b:'dorf',c:'dorf'});
r=L.nachtAufloesen(mitH,{wolfZiel:'a',heil:true});
t('Hexe heilt',tote(r),[]);t('Heiltrank verbraucht',r.zustand.traenke,{heil:false,gift:true});
r=L.nachtAufloesen({...mitH,traenke:{heil:false,gift:true}},{wolfZiel:'a',heil:true});
t('Heiltrank leer → stirbt',tote(r),['a:wolf']);
r=L.nachtAufloesen(mitH,{wolfZiel:'a',gift:'b'});
t('Gift + Wolf: zwei Tote',tote(r),['a:wolf','b:gift']);t('Gifttrank verbraucht',r.zustand.traenke,{heil:true,gift:false});
r=L.nachtAufloesen(mitH,{wolfZiel:'a',heil:true,gift:'w'});
t('Heilen + Wolf vergiften',tote(r),['w:gift']);t('beide Tränke weg',r.zustand.traenke,{heil:false,gift:false});
r=L.nachtAufloesen(mitH,{wolfZiel:'hx',heil:true});t('Hexe heilt sich selbst',tote(r),[]);
r=L.nachtAufloesen(mitH,{gift:'hx'});t('Hexe vergiftet sich nicht',tote(r),[]);
r=L.nachtAufloesen(mitH,{wolfZiel:'a',gift:'a'});t('Gift auf Wolfsopfer: einmal tot',tote(r),['a:wolf']);
r=L.nachtAufloesen(mitH,{wolfZiel:null,heil:true});t('Heilen ohne Opfer verbraucht nichts',r.zustand.traenke.heil,true);
const hTot={...mitH,lebend:mitH.lebend.filter(p=>p!=='hx')};
r=L.nachtAufloesen(hTot,{wolfZiel:'a',heil:true,gift:'b'});t('tote Hexe wirkt nicht',tote(r),['a:wolf']);
const mitBH=Z({w:'werwolf',be:'beschuetzer',hx:'hexe',a:'dorf',b:'dorf',c:'dorf'});
r=L.nachtAufloesen(mitBH,{wolfZiel:'a',schutz:'a',heil:true});
t('Schutz + Heilen: Heiltrank trotzdem verbraucht',[tote(r),r.zustand.traenke.heil],[[],false]);

const mitS=Z({w:'werwolf',sw:'schlafwandler',a:'dorf',b:'dorf',c:'dorf',be:'beschuetzer'});
r=L.nachtAufloesen(mitS,{wolfZiel:'sw',schlafwandel:'a'});
t('Schlafwandler unterwegs überlebt',tote(r),[]);wahr('unterwegs protokolliert',r.ereignisse.some(e=>e.art==='unterwegs'));
r=L.nachtAufloesen(mitS,{wolfZiel:'sw'});t('Schlafwandler zuhause stirbt',tote(r),['sw:wolf']);
r=L.nachtAufloesen(mitS,{wolfZiel:'a',schlafwandel:'a'});t('Schlafwandler im Opferhaus stirbt mit',tote(r),['a:wolf','sw:schlafwandel']);
r=L.nachtAufloesen(mitS,{wolfZiel:'a',schlafwandel:'a',schutz:'a'});t('Opferhaus geschützt → beide leben',tote(r),[]);
r=L.nachtAufloesen(mitS,{wolfZiel:'a',schlafwandel:'b'});t('Schlafwandler anderswo sicher',tote(r),['a:wolf']);
r=L.nachtAufloesen(mitS,{wolfZiel:'a',schlafwandel:'sw'});t('eigenes Haus zählt nicht als Wandern',tote(r),['a:wolf']);

const mitN=Z({w:'werwolf',nw:'nachtwaechter',se:'seherin',sw:'schlafwandler',hx:'hexe',a:'dorf',am:'amor'});
const lichtVon=(ziel,e)=>L.nachtAufloesen(mitN,{waechter:ziel,...(e||{})}).waechter.ergebnis;
t('Nachtwächter: Wolf = Licht',lichtVon('w'),'licht');
t('Nachtwächter: Seherin = Licht',lichtVon('se'),'licht');
t('Nachtwächter: Dorf = dunkel',lichtVon('a'),'dunkel');
t('Nachtwächter: Schlafwandler unterwegs = leer',lichtVon('sw',{schlafwandel:'a'}),'leer');
t('Nachtwächter: Schlafwandler daheim = dunkel',lichtVon('sw'),'dunkel');
t('Nachtwächter: Hexe mit Tränken = Licht',lichtVon('hx'),'licht');
t('Nachtwächter: Hexe ohne Tränke = dunkel',L.licht({...mitN,traenke:{heil:false,gift:false}},'hx',{}),'dunkel');
t('Nachtwächter: Amor Nacht 1 = Licht',lichtVon('am'),'licht');
t('Nachtwächter: Amor Nacht 2 = dunkel',L.licht({...mitN,runde:2},'am',{}),'dunkel');
r=L.nachtAufloesen(mitN,{seher:'w'});t('Seherin-Ergebnis',r.seher,{ziel:'w',rolle:'werwolf'});

/* ---------- 7. Liebespaar ---------- */
const mitA=Z({w:'werwolf',am:'amor',a:'dorf',b:'dorf',c:'dorf',d:'dorf'});
r=L.nachtAufloesen(mitA,{amor:['a','b'],wolfZiel:'a'});
t('Amor Nacht 1 + Kette',tote(r),['a:wolf','b:liebe']);t('Liebespaar gespeichert',r.zustand.liebe,['a','b']);
r=L.nachtAufloesen({...mitA,runde:2},{amor:['a','b']});t('Amor wirkt nur in Nacht 1',r.zustand.liebe,null);
r=L.nachtAufloesen({...mitA,liebe:['c','d']},{amor:['a','b']});t('Liebespaar bleibt',r.zustand.liebe,['c','d']);
r=L.nachtAufloesen(mitA,{amor:['a','a']});t('Amor gleiche Person ungültig',r.zustand.liebe,null);
r=L.nachtAufloesen(mitA,{amor:['am','c']});t('Amor verliebt sich selbst',r.zustand.liebe,['am','c']);
const paar={...mitA,liebe:['a','b']};
t('Hinrichtung + Liebe',tote(L.hinrichten(paar,'b')),['b:dorf','a:liebe']);
const jl=Z({w:'werwolf',ja:'jaeger',a:'dorf',b:'dorf',c:'dorf'},{liebe:['ja','a']});
r=L.nachtAufloesen(jl,{wolfZiel:'a'});t('Liebe-Kette trifft Jäger',[tote(r),r.jaeger],[['a:wolf','ja:liebe'],['ja']]);
const jl2=Z({w:'werwolf',ja:'jaeger',a:'dorf',b:'dorf',c:'dorf'},{liebe:['b','c']});
r=L.jaegerSchuss(jl2,'ja','b','tag');t('Jäger trifft Verliebten → Kette',tote(r),['b:jaeger','c:liebe']);
const hexeGiftPaar=Z({w:'werwolf',hx:'hexe',a:'dorf',b:'dorf',c:'dorf'},{liebe:['hx','b']});
r=L.nachtAufloesen(hexeGiftPaar,{wolfZiel:'a',gift:'b'});t('Hexe vergiftet eigenen Partner → stirbt mit',tote(r),['a:wolf','b:gift','hx:liebe']);
r=L.verlassen(paar,['a']);t('Verlassen löst keine Kette aus',tote(r),['a:weg']);

/* ---------- 8. Jäger ---------- */
const mitJ=Z({w:'werwolf',ja:'jaeger',a:'dorf',b:'dorf',c:'dorf'});
r=L.nachtAufloesen(mitJ,{wolfZiel:'ja'});t('Jäger stirbt nachts → darf schießen',r.jaeger,['ja']);
r=L.jaegerSchuss(r.zustand,'ja','w','nacht');t('Jäger erschießt Wolf',tote(r),['w:jaeger']);t('danach Dorfsieg',L.sieg(r.zustand),'dorf');
r=L.hinrichten(mitJ,'ja');t('Jäger hingerichtet → schießt',r.jaeger,['ja']);
t('Jäger ungültiges Ziel',tote(L.jaegerSchuss(mitJ,'ja','ja')),[]);
t('Jäger ohne Ziel',tote(L.jaegerSchuss(mitJ,'ja',null)),[]);
t('Jäger auf Tote',tote(L.jaegerSchuss({...mitJ,lebend:['w','ja','b','c']},'ja','a')),[]);
const mitHJ=Z({w:'werwolf',ja:'jaeger',hx:'hexe',a:'dorf',b:'dorf'});
r=L.nachtAufloesen(mitHJ,{wolfZiel:'a',gift:'ja'});t('vergifteter Jäger schießt auch',r.jaeger,['ja']);
t('Verlassen: Jäger schießt nicht',L.verlassen(mitJ,['ja']).jaeger,[]);

/* ---------- 9. Tag & Dorftrottel ---------- */
const tag=Z({w:'werwolf',tr:'dorftrottel',a:'dorf',b:'dorf',c:'dorf',d:'dorf'});
const wl=L.waehler(tag);
t('Abstimmung klar',L.tagAuswerten({w:'a',tr:'a',b:'c'},wl).ziel,'a');
t('Abstimmung Gleichstand ohne Stichwahl',L.tagAuswerten({w:'a',b:'c'},wl,{stichwahl:false}).art,'gleichstand');
const sw1=L.tagAuswerten({w:'a',b:'c',c:'a',d:'c'},wl,{stichwahl:true});
t('Gleichstand → Stichwahl',[sw1.art,sw1.kandidaten.sort()],['stichwahl',['a','c']]);
t('Stichwahl entscheidet',L.tagAuswerten({w:'a',b:'c',c:'a',d:'a'},wl,{stichwahl:true,istStichwahl:true,kandidaten:['a','c']}).ziel,'a');
t('Stichwahl wieder Gleichstand → niemand',L.tagAuswerten({w:'a',b:'c'},wl,{stichwahl:true,istStichwahl:true,kandidaten:['a','c']}).art,'gleichstand');
t('Stichwahl: Stimmen für Nicht-Kandidaten zählen nicht',L.tagAuswerten({w:'b',a:'c',b2:'b'},wl,{istStichwahl:true,kandidaten:['a','c']}).ziel,'c');
t('keine Stimmen → niemand',L.tagAuswerten({},wl).art,'niemand');
t('Niemand gewinnt',L.tagAuswerten({w:'niemand',b:'niemand',c:'a'},wl).art,'niemand');
t('Niemand gleichauf → niemand stirbt',L.tagAuswerten({w:'niemand',c:'a'},wl).art,'niemand');
t('Stimme von Nicht-Wählern zählt nicht',L.tagAuswerten({x:'a',y:'a',b:'c'},wl).ziel,'c');
t('Stimme für Tote zählt nicht',L.tagAuswerten({w:'zz',b:'c'},wl,{lebend:tag.lebend}).ziel,'c');
r=L.hinrichten(tag,'tr');t('Dorftrottel überlebt',[tote(r),r.trottel,r.zustand.stumm],[[],true,['tr']]);
t('Dorftrottel verliert Stimmrecht',L.waehler(r.zustand).includes('tr'),false);
t('Stimme des stummen Trottels zählt nicht',L.tagAuswerten({tr:'a',b:'c'},L.waehler(r.zustand)).ziel,'c');
const r2=L.hinrichten(r.zustand,'tr');t('Dorftrottel zweite Hinrichtung tot',tote(r2),['tr:dorf']);
r=L.nachtAufloesen(tag,{wolfZiel:'tr'});t('Dorftrottel stirbt nachts normal',tote(r),['tr:wolf']);
t('Hinrichtung Wolf',tote(L.hinrichten(tag,'w')),['w:dorf']);
t('Hinrichtung Tote ohne Wirkung',tote(L.hinrichten({...tag,lebend:['w','a']},'b')),[]);

/* ---------- 10. Siegbedingungen ---------- */
const S=(rollen,lebend,liebe)=>({...L.neuerZustand(Object.keys(rollen),rollen),lebend,liebe:liebe||null});
const R5={w:'werwolf',a:'dorf',b:'dorf',c:'seherin',d:'hexe'};
t('Sieg: läuft',L.sieg(S(R5,['w','a','b'])),null);
t('Sieg: Dorf',L.sieg(S(R5,['a','b'])),'dorf');
t('Sieg: Wölfe 1:1',L.sieg(S(R5,['w','a'])),'woelfe');
const R7={w1:'werwolf',w2:'werwolf',a:'dorf',b:'dorf',c:'dorf',d:'dorf',e:'dorf'};
t('Sieg: Wölfe 2:2',L.sieg(S(R7,['w1','w2','a','b'])),'woelfe');
t('Sieg: 2:3 läuft',L.sieg(S(R7,['w1','w2','a','b','c'])),null);
t('Sieg: Wölfe 2:1',L.sieg(S(R7,['w1','w2','a'])),'woelfe');
t('Sieg: alle tot = remis',L.sieg(S(R7,[])),'remis');
t('Sieg: Liebespaar gemischt allein',L.sieg(S(R7,['w1','a'],['w1','a'])),'liebe');
t('Sieg: Liebespaar + Dritter läuft',L.sieg(S(R7,['w1','a','b'],['w1','a'])),null);
t('Sieg: Liebespaar beide Dorf → Dorfsieg',L.sieg(S(R7,['a','b'],['a','b'])),'dorf');
t('Sieg: Liebespaar beide Wolf → Wolfsieg',L.sieg(S(R7,['w1','w2'],['w1','w2'])),'woelfe');
t('Gewinner Dorf',L.gewinner(S(R5,['a','b']),'dorf').sort(),['a','b','c','d']);
t('Gewinner Wölfe',L.gewinner(S(R7,['w1','a']),'woelfe'),['w1','w2']);
t('Gewinner Liebe',L.gewinner(S(R7,['w1','a'],['w1','a']),'liebe'),['w1','a']);
t('Gemischtes Paar verliert mit Team',L.gewinner(S(R7,['w2','b'],['w1','a']),'woelfe'),['w2']);
t('Gemischtes Paar verliert mit Dorf',L.gewinner(S(R7,['b','c'],['w1','a']),'dorf').includes('a'),false);
t('Gleiches-Team-Paar gewinnt mit Team',L.gewinner(S(R7,['a','b'],['a','b']),'dorf').includes('a'),true);
t('Gewinner remis',L.gewinner(S(R7,[]),'remis'),[]);

/* ---------- 11. Eine ganze Partie (Erzähler-Logik) ---------- */
(function(){
 let z=Z({w1:'werwolf',w2:'werwolf',se:'seherin',hx:'hexe',ja:'jaeger',am:'amor',d1:'dorf',d2:'dorf'});
 let n=L.nachtAufloesen(z,{amor:['d1','w1'],wolfZiel:'d2',seher:'w2'});z=n.zustand;
 t('Partie N1 tot',tote(n),['d2:wolf']);t('Partie N1 Sieg?',L.sieg(z),null);
 let h=L.hinrichten(z,'w2');z=h.zustand;t('Partie T1 Wolf hingerichtet',tote(h),['w2:dorf']);
 z={...z,runde:2};n=L.nachtAufloesen(z,{wolfZiel:'ja'});z=n.zustand;t('Partie N2 Jäger tot',n.jaeger,['ja']);
 const j=L.jaegerSchuss(z,'ja','se','nacht');z=j.zustand;t('Partie Jäger trifft Seherin',tote(j),['se:jaeger']);
 t('Partie: noch nicht vorbei',L.sieg(z),null);
 h=L.hinrichten(z,'hx');z=h.zustand;t('Partie: nach Hexe noch 3 übrig',[z.lebend.slice().sort(),L.sieg(z)],[['am','d1','w1'],null]);
 z={...z,runde:3};n=L.nachtAufloesen(z,{wolfZiel:'am'});z=n.zustand;
 t('Partie Ende: Liebespaar gewinnt',L.sieg(z),'liebe');t('Partie Gewinner',L.gewinner(z,'liebe'),['d1','w1']);
})();

/* ---------- 12. Erzähler-Schritte ---------- */
t('Schritte Nacht 1 voll',L.nachtSchritte(new Set(['werwolf','amor','hexe','seherin','beschuetzer','schlafwandler','nachtwaechter','dorf']),1),
 ['einschlafen','amor','verliebte','beschuetzer','schlafwandler','seherin','nachtwaechter','woelfe','hexe','aufwachen']);
t('Schritte Nacht 2 ohne Amor',L.nachtSchritte(['werwolf','amor','seherin'],2),['einschlafen','seherin','woelfe','aufwachen']);
t('Schritte minimal',L.nachtSchritte(['werwolf','dorf'],1),['einschlafen','woelfe','aufwachen']);

/* ---------- 13. Leiterwechsel ---------- */
const raum={status:'laeuft',host:'a',leiter:'a',players:['a','b','c','d','e'],weg:[],phaseBis:10000};
t('Leiter ok',L.neuerLeiter(raum,12000),null);
t('Leiter knapp überfällig',L.neuerLeiter(raum,29000),null);
t('Leiter hängt → nächster',L.neuerLeiter(raum,31000),'b');
t('Leiter weg → erster aktiver',L.neuerLeiter({...raum,weg:['a']},12000),'b');
t('Leiter weg, b auch weg → c',L.neuerLeiter({...raum,weg:['a','b']},12000),'c');
t('Vertretung c hängt → d',L.neuerLeiter({...raum,leiter:'c',leiterSeit:5000},31000),'d');
t('Nach Übernahme neue Frist',L.neuerLeiter({...raum,leiter:'b',leiterSeit:31000},40000),null);
t('Nach Übernahme Frist ab leiterSeit',L.neuerLeiter({...raum,leiter:'b',leiterSeit:31000},52000),'c');
t('Letzter hängt → zurück zum Anfang',L.neuerLeiter({...raum,leiter:'e'},31000),'a');
t('Hängender überspringt Weggegangene',L.neuerLeiter({...raum,leiter:'a',weg:['b']},31000),'c');
t('Lobby → nie',L.neuerLeiter({...raum,status:'lobby',weg:['a']},99999),null);
t('Fertig → nie',L.neuerLeiter({...raum,status:'fertig',weg:['a']},99999),null);
t('ohne leiter-Feld gilt host',L.neuerLeiter({...raum,leiter:undefined,weg:['a']},1),'b');
t('alle weg → niemand',L.neuerLeiter({...raum,weg:['a','b','c','d','e']},1),null);
t('allein übrig, hängt → niemand anders',L.neuerLeiter({...raum,players:['a'],weg:[]},99999),null);

/* ---------- 14. Punkte & Verbuchen nur einmal ---------- */
t('Punkte min',L.punkteFuer({sieg:false,ueberlebt:false,runden:1}),30);
t('Punkte max',L.punkteFuer({sieg:true,ueberlebt:true,runden:20}),120);
t('Punkte Sieg R3',L.punkteFuer({sieg:true,ueberlebt:false,runden:3}),88);
const partie={id:'p1',status:'fertig',players:['a','b','c','d','e'],weg:['e'],aufgedeckt:{a:'werwolf',b:'dorf',c:'seherin',d:'dorf',e:'dorf'},gewinner:['a'],lebend:['a','b'],runde:3,winner:'woelfe'};
let v=L.verbuchen({},partie,'a');
t('Wolfsieg verbucht',[v.stand.siege,v.stand.wolfSiege,v.stand.alsWolf,v.stand.ueberlebt,v.stand.muenzen,v.stand.spiele],[1,1,1,1,5,1]);
t('Punkte im Bereich',v.erg.pts>=30&&v.erg.pts<=120,true);
t('Verbuchen nur einmal',L.verbuchen(v.stand,partie,'a'),null);
v=L.verbuchen({punkte:100,muenzen:7,gezaehlt:['x']},partie,'c');
t('Verlierer: 1 Münze, kein Sieg',[v.stand.muenzen,v.stand.siege,v.stand.dorfSiege,v.stand.ueberlebt,v.stand.punkte],[8,0,0,0,138]);
t('alte gezaehlt bleiben',v.stand.gezaehlt,['x','p1']);
t('Weggegangene bekommen nichts',L.verbuchen({},partie,'e'),null);
t('Fremde bekommen nichts',L.verbuchen({},partie,'zz'),null);
t('laufende Partie nicht verbuchen',L.verbuchen({},{...partie,status:'laeuft'},'a'),null);
v=L.verbuchen({},{...partie,winner:'dorf',gewinner:['b','c','d']},'b');
t('Dorfsieg verbucht',[v.stand.dorfSiege,v.stand.wolfSiege,v.stand.siege],[1,0,1]);
let st={gezaehlt:[]};for(let i=0;i<60;i++)st=L.verbuchen(st,{...partie,id:'p'+i},'a').stand;
t('gezaehlt auf 50 gekürzt',[st.gezaehlt.length,st.gezaehlt[0],st.spiele],[50,'p10',60]);
t('Spielstand hat alle Pflichtfelder',Object.keys(L.neuStand()).sort(),['alsWolf','dorfSiege','gezaehlt','muenzen','punkte','siege','spiele','ueberlebt','wolfSiege']);

/* ---------- 15. Zufallspartien: nichts darf kaputtgehen ---------- */
(function(){
 let kaputt=0,enden=0;
 for(let s=1;s<=400;s++){
  const rng=L.zufall(s);const n=5+Math.floor(rng()*12);const sp=Array.from({length:n},(_,i)=>'p'+i);
  let z=L.neuerZustand(sp,L.verteilen(sp,L.vorschlag(n),rng));let ende=null;
  for(let runde=1;runde<=20&&!ende;runde++){
   z={...z,runde};const docs={};
   for(const p of z.lebend){const auf=L.aufgabe(z,p,'nacht');const zi=L.ziele(z,p,auf);const x=auf==='amor'?{amor:L.mischen(zi,rng).slice(0,2)}:{ziel:zi[Math.floor(rng()*zi.length)]};docs[p]={['nacht'+runde]:x}}
   const e=L.sammleNacht(z,docs,'nacht'+runde,rng);
   const hx=L.mitRolle(z,'hexe',true)[0];if(hx){const zi=L.ziele(z,hx,'gift');docs[hx]['hexe'+runde]={heil:rng()<.5,gift:rng()<.3?zi[Math.floor(rng()*zi.length)]:null}}
   const h=L.sammleHexe(z,docs,'hexe'+runde,e.wolfZiel);
   const nr=L.nachtAufloesen(z,{...e,...h});z=nr.zustand;
   for(const j of nr.jaeger){const zi=L.ziele(z,j,'jaeger');z=L.jaegerSchuss(z,j,zi[0],'nacht').zustand}
   if((ende=L.sieg(z)))break;
   const w=L.waehler(z);const stimmen={};for(const p of w)stimmen[p]=z.lebend[Math.floor(rng()*z.lebend.length)];
   const ta=L.tagAuswerten(stimmen,w,{stichwahl:true,lebend:z.lebend});
   if(ta.art==='tot'){const hr=L.hinrichten(z,ta.ziel);z=hr.zustand;for(const j of hr.jaeger){const zi=L.ziele(z,j,'jaeger');z=L.jaegerSchuss(z,j,zi[0],'tag').zustand}}
   ende=L.sieg(z);
  }
  if(ende)enden++;
  const lebendDoppelt=new Set(z.lebend).size!==z.lebend.length;const toteDoppelt=new Set(z.tote.map(x=>x.uid)).size!==z.tote.length;
  const summeOk=z.lebend.length+z.tote.length===n;
  if(lebendDoppelt||toteDoppelt||!summeOk||(z.liebe&&z.liebe.length!==2))kaputt++;
  if(ende&&L.gewinner(z,ende).some(p=>!sp.includes(p)))kaputt++;
 }
 t('400 Zufallspartien ohne Widerspruch',kaputt,0);
 wahr('fast alle Zufallspartien enden in 20 Runden',enden>=390);
})();

console.log(`${ok} ok, ${bad} Fehler`);
if(bad)process.exitCode=1;
