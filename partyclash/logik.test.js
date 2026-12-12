/* Prüft die Spielregeln von Partyclash.  Start:  node partyclash/logik.test.js
   Geprüft:
     - neuesSpiel, Zufall (deterministisch), Reihenfolge-Würfeln
     - ungültige Eingaben ({fehler}, Stand bleibt unverändert)
     - Laufen (Goldwürfel = genaue Schritte), Kreuzung, Maut, alle Feldtypen
     - Pokal kaufen/wandern, Laden, Bank, Beutel max 3, alle Gegenstände
     - Schild/Spiegel, Verteilen (Summen, locker max 2), Härtegrade, ohne Alkohol
     - Duell, Minispiel-Wertung (alle/team/einer/duell, Gleichstand, fehlende Werte)
     - Rundenereignisse, Endspurt, Bonuspokale, Rangliste, Ehrungen
     - ganze Partien mit 2, 5, 10 Bots × mehrere Seeds × alle Härtegrade (+ ohne Alkohol)
       bis 'ende', nach JEDEM Schritt: Firestore-tauglich, wartetAuf, Grenzen, Schluck-Summen
     - Determinismus (gleicher Seed + Eingaben = gleicher Stand), zeitAbgelaufen-Partien
     - Neon-Stadt: Bot-Partien (2/4/7/10 Spieler × 3 Seeds × alle Härtegrade) enden sauber,
       Pokale werden gekauft, alle Abzweige + jedes Feld betreten, Taxi-Maut; jedes ns_-Ereignis
       wird gezielt ausgelöst und seine Wirkung geprüft
   Für genaue Fälle werden kleine Test-Bretter (Ringe) mit PCBretter.registrieren angelegt.
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
const L=require('./logik.js');
const PCB=require('./bretter.js');
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info).slice(0,400):''))}};
const K=L.KONST;
const SP=n=>Array.from({length:n},(_,i)=>({uid:'s'+(i+1),name:'Spieler '+(i+1),avatar:{farbe:'#f00',form:i}}));
const kopie=o=>JSON.parse(JSON.stringify(o));

/* ---------- Werkzeuge ---------- */
/* Firestore-tauglich? Liefert Fehlertext oder null. */
function fsFehler(o,pfad,inArray){
 if(o===undefined)return pfad+' ist undefined';
 if(typeof o==='function')return pfad+' ist Funktion';
 if(typeof o==='number'&&!isFinite(o))return pfad+' ist NaN/Infinity';
 if(Array.isArray(o)){if(inArray)return pfad+' Array in Array';for(let i=0;i<o.length;i++){const f=fsFehler(o[i],pfad+'['+i+']',true);if(f)return f}return null}
 if(o&&typeof o==='object'){for(const k of Object.keys(o)){const f=fsFehler(o[k],pfad+'.'+k,false);if(f)return f}}
 return null;
}
/* Tiefer Vergleich (findet auch undefined-Schlüssel, die JSON verschluckt). */
function gleich(a,b){
 if(a===b)return true;if(typeof a!==typeof b||a===null||b===null||typeof a!=='object')return false;
 if(Array.isArray(a)!==Array.isArray(b))return false;
 const ka=Object.keys(a),kb=Object.keys(b);if(ka.length!==kb.length)return false;
 return ka.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&gleich(a[k],b[k]));
}
const fsOk=S=>!fsFehler(S,'S',false)&&gleich(JSON.parse(JSON.stringify(S)),S);
/* Eingabe, die klappen MUSS. */
function ein(S,u,e){const r=L.eingabe(S,u,e);if(r.fehler)throw new Error('Eingabe abgelehnt: '+r.fehler+' '+JSON.stringify(e)+' phase='+S.phase+' offen='+JSON.stringify(S.offen));return r.S}
function einE(S,u,e){const r=L.eingabe(S,u,e);if(r.fehler)throw new Error('Eingabe abgelehnt: '+r.fehler+' '+JSON.stringify(e));return r}
/* Neues Spiel und gleich die Reihenfolge auswürfeln → Phase zug. */
function start(o){
 o=o||{};
 let S=L.neuesSpiel({brett:o.brett||'partyinsel',spieler:SP(o.n||3),runden:o.runden||10,haerte:o.haerte,ohneAlkohol:o.ohneAlkohol,seed:o.seed===undefined?1:o.seed,minispiele:o.minispiele,bonuspokale:o.bonuspokale});
 for(const u of S.reihenfolge.slice())S=ein(S,u,{art:'wuerfeln'});
 return S;
}
const dran=S=>S.offen&&S.offen.uid;
/* Stand ändern (auf Kopie). */
const mit=(S,f)=>{const T=kopie(S);f(T);return T};
/* Der Spieler am Zug würfelt mit dem Goldwürfel genau k (Beutel wird dafür gesetzt). */
function gold(S,k,vorher){
 const T=mit(S,T=>{const u=T.offen.uid;T.spieler[u].beutel=['goldwuerfel'];T.offen.optionen=['goldwuerfel'];T.rundenEreignis=null;if(vorher)vorher(T,u)});
 return einE(T,T.offen.uid,{art:'wuerfeln',gegenstand:'goldwuerfel',ziel:k});
}
/* Offene Entscheidungen im laufenden Zug per zeitAbgelaufen auflösen, bis der nächste würfelt. */
function aufloesen(S){
 let n=0;
 while(n++<50&&(S.phase==='zug'&&S.offen&&S.offen.art!=='wuerfeln')){const u=L.wartetAuf(S)[0];S=ein(S,u,L.zeitAbgelaufen(S,u))}
 return S;
}
/* Test-Brett: Ring f0 (start) → f1 … fn → f0 mit den angegebenen Typen. */
function ring(id,typen,x){
 x=x||{};
 const felder=[{id:'f0',x:0,y:0,typ:'start',nach:['f1'],bereich:'a'}];
 typen.forEach((t,i)=>felder.push({id:'f'+(i+1),x:80*(i+1),y:0,typ:t,nach:['f'+((i+2)%(typen.length+1))],bereich:i%2?'b':'a'}));
 const b={id,test:true,name:id,emoji:'🧪',start:'f0',felder,pokalKandidaten:x.pokal||['f1','f5'],ereignisse:x.ereignisse||[],wirkungen:x.wirkungen||{},bereiche:{a:{name:'A',emoji:'🅰️'},b:{name:'B',emoji:'🅱️'}}};
 if(x.mod)x.mod(b);
 PCB.registrieren(b);return b;
}
const blau10=Array(12).fill('blau');
ring('t_blau',blau10);
const ev=(r,art)=>r.ereignisse.filter(e=>e.art===art);
const summe=(S,f)=>Object.values(S.spieler).reduce((a,p)=>a+f(p),0);

/* ========== neuesSpiel ========== */
{
 const S=L.neuesSpiel({spieler:SP(4),runden:15,haerte:'eskalation',seed:42});
 pruefe('neu: Phase reihenfolge',S.phase==='reihenfolge');
 pruefe('neu: v=1, Brett partyinsel',S.v===1&&S.brett==='partyinsel');
 pruefe('neu: 4 Spieler',Object.keys(S.spieler).length===4&&S.reihenfolge.length===4);
 pruefe('neu: Start-Taler 10, auf Startfeld',Object.values(S.spieler).every(p=>p.taler===K.START_TALER&&p.feld==='f0'&&p.pokale===0));
 pruefe('neu: Beutel leer, kein Schutz',Object.values(S.spieler).every(p=>p.beutel.length===0&&p.schild===0&&p.spiegel===0));
 pruefe('neu: Pokal auf Kandidat',PCB.hole('partyinsel').pokalKandidaten.includes(S.pokalFeld));
 pruefe('neu: Härte übernommen',S.haerte==='eskalation'&&S.runden===15);
 pruefe('neu: Firestore-tauglich',fsOk(S),fsFehler(S,'S'));
 pruefe('neu: avatar übernommen',S.spieler.s1.avatar.farbe==='#f00');
 pruefe('neu: ohne avatar → null',L.neuesSpiel({spieler:[{uid:'a'},{uid:'b'}]}).spieler.a.avatar===null);
 const D=L.neuesSpiel({spieler:SP(2)});
 pruefe('neu: Standard normal / 15 Runden / Partyinsel',D.haerte==='normal'&&D.runden===15&&D.brett==='partyinsel');
 pruefe('neu: Standard-Minispielliste',D.minispielListe.length===K.MINISPIELE_STANDARD.length);
 pruefe('neu: unbekannte Härte → normal',L.neuesSpiel({spieler:SP(2),haerte:'brutal'}).haerte==='normal');
 const M=L.neuesSpiel({spieler:SP(2),minispiele:[{id:'x',arten:['alle'],besser:'niedrig'},{id:'y'}]});
 pruefe('neu: Minispielliste bereinigt',M.minispielListe[0].besser==='niedrig'&&M.minispielListe[1].arten[0]==='alle'&&M.minispielListe[1].besser==='hoch');
 const wirft=f=>{try{f();return false}catch(e){return true}};
 pruefe('neu: 1 Spieler → Fehler',wirft(()=>L.neuesSpiel({spieler:SP(1)})));
 pruefe('neu: 11 Spieler → Fehler',wirft(()=>L.neuesSpiel({spieler:SP(11)})));
 pruefe('neu: 10 Spieler ok',!wirft(()=>L.neuesSpiel({spieler:SP(10)})));
 pruefe('neu: doppelte uid → Fehler',wirft(()=>L.neuesSpiel({spieler:[{uid:'a'},{uid:'a'}]})));
 pruefe('neu: unbekanntes Brett → Fehler',wirft(()=>L.neuesSpiel({brett:'mond',spieler:SP(2)})));
 pruefe('neu: gleicher Seed = gleicher Stand',gleich(L.neuesSpiel({spieler:SP(3),seed:5}),L.neuesSpiel({spieler:SP(3),seed:5})));
}

/* ========== Zufall ========== */
{
 const S={seed:99,zaehler:0};const a=[];for(let i=0;i<1000;i++)a.push(L.zufall(S));
 pruefe('zufall: 0 ≤ x < 1',a.every(x=>x>=0&&x<1));
 pruefe('zufall: zaehler zählt mit',S.zaehler===1000);
 const T={seed:99,zaehler:0};pruefe('zufall: gleich bei gleichem Seed',a.slice(0,50).every(x=>x===L.zufall(T)));
 const U={seed:100,zaehler:0};pruefe('zufall: anders bei anderem Seed',a.slice(0,20).some(x=>x!==L.zufall(U)));
 const m=a.reduce((x,y)=>x+y,0)/a.length;pruefe('zufall: Mittelwert ≈ 0,5',m>0.45&&m<0.55,m);
 const V={seed:99,zaehler:500};pruefe('zufall: Fortsetzen ab zaehler',L.zufall(V)===a[500]);
}

/* ========== Reihenfolge ========== */
{
 let S=L.neuesSpiel({spieler:SP(4),seed:3});
 pruefe('reihenfolge: alle werden erwartet',L.wartetAuf(S).length===4);
 pruefe('reihenfolge: botEingabe würfeln',L.botEingabe(S,'s2').art==='wuerfeln'&&L.zeitAbgelaufen(S,'s2').art==='wuerfeln');
 S=ein(S,'s2',{art:'wuerfeln'});
 pruefe('reihenfolge: s2 hat Wurf 1–10',S.startWurf.s2>=1&&S.startWurf.s2<=10);
 pruefe('reihenfolge: noch 3 offen',L.wartetAuf(S).length===3&&!L.wartetAuf(S).includes('s2'));
 pruefe('reihenfolge: zweimal würfeln → fehler',!!L.eingabe(S,'s2',{art:'wuerfeln'}).fehler);
 pruefe('reihenfolge: falsche Art → fehler',!!L.eingabe(S,'s1',{art:'weg',nach:'f1'}).fehler);
 pruefe('reihenfolge: botEingabe für Fertigen = null',L.botEingabe(S,'s2')===null);
 for(const u of ['s1','s3','s4'])S=ein(S,u,{art:'wuerfeln'});
 pruefe('reihenfolge: danach Phase zug, Runde 1',S.phase==='zug'&&S.runde===1&&S.dran===0);
 pruefe('reihenfolge: sortiert nach Wurf',S.reihenfolge.every((u,i)=>i===0||S.startWurf[S.reihenfolge[i-1]]>=S.startWurf[u]),S.startWurf);
 pruefe('reihenfolge: Erster ist dran (wuerfeln)',S.offen.uid===S.reihenfolge[0]&&S.offen.art==='wuerfeln');
 pruefe('reihenfolge: wartetAuf = nur der Erste',JSON.stringify(L.wartetAuf(S))===JSON.stringify([S.reihenfolge[0]]));
 pruefe('reihenfolge: alle Spieler enthalten',S.reihenfolge.slice().sort().join()==='s1,s2,s3,s4');
}

/* ========== Ungültige Eingaben ========== */
{
 const S=start({n:3});const u=dran(S);const anderer=S.reihenfolge.find(x=>x!==u);const vorher=JSON.stringify(S);
 pruefe('ungültig: unbekannter Spieler',L.eingabe(S,'zz',{art:'wuerfeln'}).fehler==='Unbekannter Spieler');
 pruefe('ungültig: nicht dran',L.eingabe(S,anderer,{art:'wuerfeln'}).fehler==='Du bist nicht dran');
 pruefe('ungültig: falsche Art',!!L.eingabe(S,u,{art:'pokal',kaufen:true}).fehler);
 pruefe('ungültig: e fehlt',!!L.eingabe(S,u,null).fehler&&!!L.eingabe(S,u,{}).fehler);
 pruefe('ungültig: kein Stand',!!L.eingabe(null,u,{art:'wuerfeln'}).fehler);
 pruefe('ungültig: Gegenstand nicht im Beutel',!!L.eingabe(S,u,{art:'wuerfeln',gegenstand:'goldwuerfel',ziel:3}).fehler);
 pruefe('ungültig: unbekannter Gegenstand',!!L.eingabe(S,u,{art:'wuerfeln',gegenstand:'rakete'}).fehler);
 const G=mit(S,T=>{T.spieler[u].beutel=['goldwuerfel','magnet','falle'];T.offen.optionen=['goldwuerfel','magnet','falle']});
 pruefe('ungültig: Goldwürfel ohne Zahl',!!L.eingabe(G,u,{art:'wuerfeln',gegenstand:'goldwuerfel'}).fehler);
 pruefe('ungültig: Goldwürfel 11',!!L.eingabe(G,u,{art:'wuerfeln',gegenstand:'goldwuerfel',ziel:11}).fehler);
 pruefe('ungültig: Goldwürfel 2.5',!!L.eingabe(G,u,{art:'wuerfeln',gegenstand:'goldwuerfel',ziel:2.5}).fehler);
 pruefe('ungültig: Magnet auf sich selbst',!!L.eingabe(G,u,{art:'wuerfeln',gegenstand:'magnet',ziel:u}).fehler);
 pruefe('ungültig: Falle auf Startfeld',!!L.eingabe(G,u,{art:'wuerfeln',gegenstand:'falle',ziel:'f0'}).fehler);
 pruefe('ungültig: Falle auf unbekanntes Feld',!!L.eingabe(G,u,{art:'wuerfeln',gegenstand:'falle',ziel:'f999'}).fehler);
 pruefe('ungültig: Stand unverändert',JSON.stringify(S)===vorher);
 pruefe('ungültig: minispiel-Eingabe im Zug',!!L.eingabe(S,u,{art:'minispiel',wert:3}).fehler);
 pruefe('weiter: wird angenommen, ändert nichts Wesentliches',(()=>{const r=L.eingabe(S,u,{art:'weiter'});return !r.fehler&&r.S.phase===S.phase&&r.ereignisse.length===0})());
 const E=mit(S,T=>{T.phase='ende';T.offen=null});
 pruefe('ungültig: Partie vorbei',L.eingabe(E,u,{art:'wuerfeln'}).fehler==='Die Partie ist vorbei');
 pruefe('ende: wartetAuf leer, bot null',L.wartetAuf(E).length===0&&L.botEingabe(E,u)===null&&L.zeitAbgelaufen(E,u)===null);
}

/* ========== Laufen & Felder ========== */
{
 let S=start({brett:'t_blau'});const u=dran(S);
 const r=gold(S,4);
 pruefe('laufen: Goldwürfel 4 → Feld f4',r.S.spieler[u].feld==='f4',r.S.spieler[u].feld);
 pruefe('laufen: 4 Schritt-Ereignisse',ev(r,'schritt').length===4);
 pruefe('laufen: statistik.felder 4',r.S.spieler[u].statistik.felder===4);
 pruefe('laufen: Wurf-Ereignis mit Zahl 4',ev(r,'wurf')[0].zahl===4);
 pruefe('blau: +3 Taler',r.S.spieler[u].taler===K.START_TALER+3);
 pruefe('blau: Farbe blau',r.S.spieler[u].farbe==='blau');
 pruefe('laufen: Goldwürfel verbraucht',r.S.spieler[u].beutel.length===0);
 pruefe('laufen: nächster Spieler dran',dran(r.S)===r.S.reihenfolge[1]&&r.S.dran===1);
 pruefe('laufen: zug-Objekt des Nächsten',r.S.zug.uid===r.S.reihenfolge[1]&&r.S.zug.stufe==='wuerfeln');
 /* Normaler Wurf 1–10 */
 const n=einE(S,u,{art:'wuerfeln'});const w=ev(n,'wurf')[0];
 pruefe('würfeln: Zahl 1–10',w.zahl>=1&&w.zahl<=10&&w.wuerfel.length===1);
 /* Doppel- und Dreifachwürfel */
 const d=einE(mit(S,T=>{T.spieler[u].beutel=['doppelwuerfel'];T.offen.optionen=['doppelwuerfel']}),u,{art:'wuerfeln',gegenstand:'doppelwuerfel'});
 pruefe('Doppelwürfel: 2 Würfel',ev(d,'wurf')[0].wuerfel.length===2&&ev(d,'wurf')[0].zahl>=2&&ev(d,'wurf')[0].zahl<=20);
 const t=einE(mit(S,T=>{T.spieler[u].beutel=['dreifachwuerfel'];T.offen.optionen=['dreifachwuerfel']}),u,{art:'wuerfeln',gegenstand:'dreifachwuerfel'});
 pruefe('Dreifachwürfel: 3 Würfel',ev(t,'wurf')[0].wuerfel.length===3&&ev(t,'wurf')[0].zahl>=3&&ev(t,'wurf')[0].zahl<=30);
 /* Über den Start hinweg */
 const um=gold(mit(S,T=>{T.spieler[u].feld='f11'}),3);
 pruefe('laufen: Ring über Start (f11 → f1)',um.S.spieler[u].feld==='f1');
}
/* rot */
ring('t_rot',['rot','blau','blau','blau','blau','blau']);
{
 const S=start({brett:'t_rot'});const u=dran(S);const r=gold(S,1);
 pruefe('rot: −3 Taler',r.S.spieler[u].taler===K.START_TALER-3);
 pruefe('rot: 1 Schluck selbst',r.S.spieler[u].getrunken===1&&r.S.befehle.slice(-1)[0].grund==='rot'&&r.S.befehle.slice(-1)[0].von===null);
 pruefe('rot: Farbe rot',r.S.spieler[u].farbe==='rot');
 const arm=gold(mit(S,T=>{T.spieler[T.offen.uid].taler=1}),1);
 pruefe('rot: Taler nie unter 0',arm.S.spieler[u].taler===0);
 const esk=gold(start({brett:'t_rot',haerte:'eskalation'}),1);
 pruefe('eskalation: rotes Feld 2 Schlucke',esk.S.spieler[dran(start({brett:'t_rot',haerte:'eskalation'}))].getrunken===2);
 const hh=gold(S,1);const HH=gold(mit(S,T=>{}),1,(T)=>{T.rundenEreignis='happyhour'});
 pruefe('happy hour: rotes Feld 2 Schlucke',HH.S.spieler[u].getrunken===2&&hh.S.spieler[u].getrunken===1);
 const es=gold(mit(S,T=>{T.runde=T.runden}),1);
 pruefe('endspurt: rot −6',es.S.spieler[u].taler===K.START_TALER-6);
 const eb=gold(mit(start({brett:'t_blau'}),T=>{T.runde=T.runden}),2);
 pruefe('endspurt: blau +6',eb.S.spieler[eb.S.reihenfolge[0]].taler===K.START_TALER+6);
}
/* Schluckfeld + Verteilen */
ring('t_schluck',['schluck','blau','blau','blau','blau','blau']);
{
 const S=start({brett:'t_schluck',n:4});const u=dran(S);const r=gold(S,1);const T=r.S;const [a,b,c]=T.reihenfolge.filter(x=>x!==u);
 /* Seit 12.12.2026: Schluck-Guthaben – der Zug geht sofort weiter, verteilt wird nebenbei. */
 pruefe('schluck: 3 ins Guthaben, Zug blockiert nicht',T.spieler[u].zuVerteilen===3&&!(T.offen&&T.offen.art==='verteilen')&&dran(T)===T.reihenfolge[1]);
 pruefe('verteilen: Verteiler wird nicht abgewartet',!L.wartetAuf(T).includes(u));
 const teil=einE(T,u,{art:'verteilen',an:{[a]:2}});
 pruefe('verteilen: teilweise erlaubt, Rest bleibt',teil.S.spieler[u].zuVerteilen===1&&teil.S.spieler[a].getrunken===2&&dran(teil.S)===T.reihenfolge[1]);
 pruefe('verteilen: 0 → fehler',!!L.eingabe(T,u,{art:'verteilen',an:{[a]:0}}).fehler);
 pruefe('verteilen: ohne Guthaben → fehler',!!L.eingabe(T,a,{art:'verteilen',an:{[u]:1}}).fehler);
 pruefe('verteilen: Bot-Guthaben gültig',!L.eingabe(T,u,L.botGuthaben(T,u)).fehler&&L.botGuthaben(T,a)===null);
 pruefe('verteilen: Summe zu groß → fehler',!!L.eingabe(T,u,{art:'verteilen',an:{[a]:4}}).fehler);
 pruefe('verteilen: an sich selbst → fehler',!!L.eingabe(T,u,{art:'verteilen',an:{[u]:3}}).fehler);
 pruefe('verteilen: Unbekannter → fehler',!!L.eingabe(T,u,{art:'verteilen',an:{zz:3}}).fehler);
 pruefe('verteilen: negative Zahl → fehler',!!L.eingabe(T,u,{art:'verteilen',an:{[a]:4,[b]:-1}}).fehler);
 pruefe('verteilen: Kommazahl → fehler',!!L.eingabe(T,u,{art:'verteilen',an:{[a]:1.5,[b]:1.5}}).fehler);
 pruefe('verteilen: Liste statt Objekt → fehler',!!L.eingabe(T,u,{art:'verteilen',an:[a,b,c]}).fehler);
 pruefe('verteilen: andere Person → fehler',!!L.eingabe(T,a,{art:'verteilen',an:{[b]:3}}).fehler);
 const v=einE(T,u,{art:'verteilen',an:{[a]:2,[c]:1,[b]:0}});
 pruefe('verteilen: Empfänger trinken',v.S.spieler[a].getrunken===2&&v.S.spieler[c].getrunken===1&&v.S.spieler[b].getrunken===0);
 pruefe('verteilen: verteilt gezählt',v.S.spieler[u].verteilt===3&&v.S.spieler[u].zuVerteilen===0);
 pruefe('verteilen: Befehle mit von',ev(v,'trink').every(e=>e.von===u)&&ev(v,'trink').length===2);
 pruefe('verteilen: Rache-Statistik',v.S.spieler[u].statistik.an[a]===2);
 pruefe('verteilen: nächster Spieler bleibt dran',dran(v.S)===v.S.reihenfolge[1]);
 pruefe('verteilen: Summe getrunken = verteilt + selbst',summe(v.S,p=>p.getrunken)===summe(v.S,p=>p.verteilt)+summe(v.S,p=>p.statistik.selbst));
 /* locker: höchstens 2 pro Person */
 const Lk=gold(start({brett:'t_schluck',n:2,haerte:'locker'}),1).S;const lu=Lk.reihenfolge[0],lo=Lk.reihenfolge.find(x=>x!==lu);
 pruefe('locker: 3 Schlucke, 1 Mitspieler → nur 2 zu verteilen',L.verteilBedarf(Lk,lu)===2);
 pruefe('locker: 3 an eine Person → fehler',!!L.eingabe(mit(Lk,T=>{T.spieler[lu].zuVerteilen=2}),lu,{art:'verteilen',an:{[lo]:3}}).fehler);
 const lv=einE(Lk,lu,{art:'verteilen',an:{[lo]:2}});
 pruefe('locker: Teil-Verteilen umgeht den Deckel nicht',(()=>{const x=einE(mit(Lk,T=>{T.spieler[lu].zuVerteilen=6}),lu,{art:'verteilen',an:{[lo]:1}});return x.S.spieler[lu].zuVerteilen===1})());
 pruefe('locker: Rest verfällt',lv.S.spieler[lu].zuVerteilen===0&&lv.S.spieler[lo].getrunken===2);
 const L4=gold(start({brett:'t_schluck',n:4,haerte:'locker'}),1).S;
 const l4u=L4.reihenfolge[0],l4o=L4.reihenfolge.filter(x=>x!==l4u);
 pruefe('locker: 3 Schlucke werden halbiert → 2 zu verteilen',L.verteilBedarf(L4,l4u)===2);
 pruefe('locker: 1+1 an zwei Leute erlaubt',!L.eingabe(L4,l4u,{art:'verteilen',an:{[l4o[0]]:1,[l4o[1]]:1}}).fehler);
 /* Bot und Zeitlimit verteilen gültig */
 /* Rest am Rundenende: Phase verteilen wartet auf alle mit Guthaben */
 const VP=mit(T,X=>{X.phase='verteilen';X.offen=null;X.zug=null});
 pruefe('Rundenende: Verteiler wird abgewartet',L.wartetAuf(VP).includes(u));
 pruefe('verteilen: botEingabe gültig',!L.eingabe(VP,u,L.botEingabe(VP,u)).fehler);
 pruefe('verteilen: zeitAbgelaufen gültig',!L.eingabe(VP,u,L.zeitAbgelaufen(VP,u)).fehler);
 const zv=L.zeitAbgelaufen(VP,u).an;pruefe('zeitAbgelaufen verteilt gleichmäßig',Object.values(zv).every(x=>x===1));
 /* eskalation: doppelt */
 const E=gold(start({brett:'t_schluck',n:3,haerte:'eskalation'}),1).S;
 pruefe('eskalation: Schluckfeld 6 zu verteilen',E.spieler[E.reihenfolge[0]].zuVerteilen===6);
}
/* Kreuzung + Maut */
ring('t_kreuz',['blau','blau','blau','blau','blau','blau'],{mod:b=>{b.felder[1].nach=['f2','f7'];b.felder.push({id:'f7',x:80,y:80,typ:'blau',nach:['f3'],bereich:'a',maut:{schlucke:1}})}});
ring('t_mauttaler',['blau','blau','blau','blau','blau','blau'],{mod:b=>{b.felder[1].nach=['f2','f7'];b.felder.push({id:'f7',x:80,y:80,typ:'blau',nach:['f3'],bereich:'a',maut:{taler:50}})}});
{
 const S=start({brett:'t_kreuz'});const u=dran(S);const r=gold(S,3);
 pruefe('kreuzung: offen weg nach 1 Schritt',r.S.offen.art==='weg'&&r.S.spieler[u].feld==='f1'&&r.S.zug.rest===2);
 pruefe('kreuzung: zwei Optionen',JSON.stringify(r.S.offen.optionen)==='["f2","f7"]');
 pruefe('kreuzung: falscher Weg → fehler',!!L.eingabe(r.S,u,{art:'weg',nach:'f3'}).fehler);
 pruefe('kreuzung: nicht dran → fehler',!!L.eingabe(r.S,r.S.reihenfolge[1],{art:'weg',nach:'f2'}).fehler);
 const h=einE(r.S,u,{art:'weg',nach:'f2'});
 pruefe('kreuzung: Hauptweg → f3, keine Maut',h.S.spieler[u].feld==='f3'&&h.S.spieler[u].getrunken===0);
 const m=einE(r.S,u,{art:'weg',nach:'f7'});
 pruefe('maut: Abkürzung → f3',m.S.spieler[u].feld==='f3');
 pruefe('maut: 1 Schluck',m.S.spieler[u].getrunken===1&&ev(m,'trink')[0].grund==='maut');
 pruefe('maut: Ereignis maut',ev(m,'maut').length===1);
 pruefe('kreuzung: bot wählt gültig',r.S.offen.optionen.includes(L.botEingabe(r.S,u).nach));
 pruefe('kreuzung: Zeitlimit = erster Weg',L.zeitAbgelaufen(r.S,u).nach==='f2');
 const MT=gold(start({brett:'t_mauttaler'}),3).S;
 pruefe('maut taler: zu teuer → keine Kreuzung (nur Hauptweg)',MT.phase==='zug'&&MT.offen.art==='wuerfeln'&&MT.spieler[MT.reihenfolge[0]].feld==='f3');
 const sperr=gold(mit(S,T=>{T.sperren={f7:5}}),3).S;
 pruefe('sperre: gesperrter Abzweig fällt weg',sperr.spieler[u].feld==='f3'&&sperr.offen.art==='wuerfeln');
 const frei=gold(mit(S,T=>{T.sperren={f7:1}}),3).S;
 pruefe('sperre: abgelaufene Sperre zählt nicht',frei.offen.art==='weg');
}
/* Pokal */
ring('t_pokal',blau10,{pokal:['f3','f7']});
{
 const S0=start({brett:'t_pokal'});const u=dran(S0);
 const S=mit(S0,T=>{T.pokalFeld='f3';T.spieler[u].taler=25});
 const r=gold(S,5);
 pruefe('pokal: im Vorbeigehen angeboten',r.S.offen.art==='pokal'&&r.S.spieler[u].feld==='f3'&&r.S.zug.rest===2);
 pruefe('pokal: Bot kauft',L.botEingabe(r.S,u).kaufen===true);
 pruefe('pokal: kaufen muss boolean sein',!!L.eingabe(r.S,u,{art:'pokal',kaufen:'ja'}).fehler);
 const k=einE(r.S,u,{art:'pokal',kaufen:true});
 pruefe('pokal: gekauft',k.S.spieler[u].pokale===1&&ev(k,'pokal').length===1);
 pruefe('pokal: 20 Taler weg (+3 blau am Ende)',k.S.spieler[u].taler===25-20+3);
 pruefe('pokal: wandert auf anderen Kandidaten',k.S.pokalFeld==='f7'&&ev(k,'pokalWandert')[0].feld==='f7');
 pruefe('pokal: läuft danach weiter bis f5',k.S.spieler[u].feld==='f5');
 pruefe('pokal: Statistik pokaleGekauft',k.S.spieler[u].statistik.pokaleGekauft===1);
 const n=einE(r.S,u,{art:'pokal',kaufen:false});
 pruefe('pokal: nicht gekauft → bleibt',n.S.spieler[u].pokale===0&&n.S.pokalFeld==='f3'&&n.S.spieler[u].taler===28);
 const arm=gold(mit(S,T=>{T.spieler[u].taler=19}),5);
 pruefe('pokal: zu wenig Taler → kein Angebot',arm.S.offen.art==='wuerfeln'&&ev(arm,'pokalZuTeuer').length===1);
 const land=gold(S,3);
 pruefe('pokal: auch beim Landen angeboten',land.S.offen.art==='pokal'&&land.S.zug.rest===0);
 const l2=einE(land.S,u,{art:'pokal',kaufen:true});
 pruefe('pokal: danach Feld ausgelöst (blau +3)',l2.S.spieler[u].taler===25-20+3&&l2.S.spieler[u].pokale===1);
 pruefe('pokal: Zeitlimit kauft, wenn genug Taler',L.zeitAbgelaufen(r.S,u).kaufen===true);
 /* Wandern auf Partyinsel: nie derselbe Kandidat */
 const P=start({n:2});let okW=true;
 for(let i=0;i<30;i++){const T=mit(P,T=>{T.zaehler=i*7;T.pokalFeld='f23'});const u2=dran(T);const pre=PCB.vorgaenger(PCB.hole('partyinsel'),'f23')[0];
  const r2=gold(mit(T,X=>{X.spieler[u2].feld=pre;X.spieler[u2].taler=30}),1);const k2=einE(r2.S,u2,{art:'pokal',kaufen:true});
  if(k2.S.pokalFeld==='f23'||!PCB.hole('partyinsel').pokalKandidaten.includes(k2.S.pokalFeld))okW=false}
 pruefe('pokal: wandert immer auf anderen Kandidaten (30×)',okW);
}
/* Laden */
ring('t_laden',['blau','laden','blau','blau','blau','blau']);
ring('t_laden2',['blau','laden','blau','blau','blau','blau'],{mod:b=>{b.felder[2].sortiment=['schild','spiegel']}});
{
 const S0=start({brett:'t_laden'});const u=dran(S0);
 const S=mit(S0,T=>{T.spieler[u].taler=7});
 const r=gold(S,4);
 pruefe('laden: im Vorbeigehen angeboten',r.S.offen.art==='laden'&&r.S.spieler[u].feld==='f2');
 pruefe('laden: nur Bezahlbares',r.S.offen.optionen.every(g=>K.GEGENSTAENDE[g].preis<=7)&&r.S.offen.optionen.includes('lokalrunde')&&!r.S.offen.optionen.includes('magnet'));
 pruefe('laden: Unbekanntes → fehler',!!L.eingabe(r.S,u,{art:'laden',kauf:'magnet'}).fehler);
 const k=einE(r.S,u,{art:'laden',kauf:'schild'});
 pruefe('laden: gekauft',k.S.spieler[u].beutel.join()==='schild'&&ev(k,'kauf').length===1);
 pruefe('laden: Preis bezahlt (+3 blau)',k.S.spieler[u].taler===7-6+3);
 const n=einE(r.S,u,{art:'laden',kauf:null});
 pruefe('laden: nichts kaufen geht',n.S.spieler[u].beutel.length===0&&n.S.spieler[u].feld==='f4');
 const voll=gold(mit(S,T=>{T.spieler[u].taler=50}),4,(T,x)=>{T.spieler[x].beutel=['goldwuerfel','schild','spiegel','falle'].slice(0,1)});
 pruefe('laden: Beutel mit 1 → Angebot',voll.S.offen.art==='laden');
 const T3=mit(S,T=>{T.spieler[u].beutel=['goldwuerfel','schild','spiegel'];T.offen.optionen=['goldwuerfel'];T.spieler[u].taler=50});
 const v3=einE(T3,u,{art:'wuerfeln',gegenstand:'goldwuerfel',ziel:4});
 pruefe('laden: Beutel 2 nach Goldwürfel → Angebot',v3.S.offen.art==='laden');
 const T4=mit(T3,T=>{T.spieler[u].beutel=['goldwuerfel','schild','spiegel','lokalrunde'].slice(0,3)});
 const v4=einE(mit(T4,T=>{T.spieler[u].beutel.push('magnet')}),u,{art:'wuerfeln',gegenstand:'goldwuerfel',ziel:4});
 pruefe('laden: Beutel voll (3) → kein Angebot',v4.S.offen.art==='wuerfeln'&&ev(v4,'ladenZu')[0].grund==='voll');
 const leer=gold(mit(S,T=>{T.spieler[u].taler=2}),4);
 pruefe('laden: pleite → kein Angebot',ev(leer,'ladenZu')[0].grund==='pleite');
 const so=gold(mit(start({brett:'t_laden2'}),T=>{T.spieler[T.offen.uid].taler=50}),2);
 pruefe('laden: Sortiment des Feldes',JSON.stringify(so.S.offen.optionen)==='["schild","spiegel"]');
 pruefe('laden: bot-Eingabe gültig',!L.eingabe(r.S,u,L.botEingabe(r.S,u)).fehler);
}
/* Bank */
ring('t_bank',['blau','bank','blau','blau','blau','blau']);
{
 const S=start({brett:'t_bank'});const u=dran(S);
 const r=gold(S,4);
 pruefe('bank: im Vorbeigehen 2 Taler eingezahlt',r.S.bank===2&&r.S.spieler[u].taler===K.START_TALER-2+3);
 const v=r.S.reihenfolge[1];
 const l=gold(r.S,2);
 pruefe('bank: genau landen kassiert alles',l.S.bank===0&&l.S.spieler[v].taler===K.START_TALER+2&&ev(l,'bankKassiert')[0].taler===2);
 const arm=gold(mit(S,T=>{T.spieler[u].taler=1}),4);
 pruefe('bank: zahlt höchstens, was da ist',arm.S.bank===1);
}
/* Teleport */
ring('t_tele',['teleport','blau','blau','blau','blau','blau','blau','blau']);
{
 const S=start({brett:'t_tele'});const u=dran(S);let alle=true;const ziele=new Set();
 for(let i=0;i<20;i++){const r=gold(mit(S,T=>{T.zaehler=i*3}),1);const f=r.S.spieler[u].feld;ziele.add(f);if(f==='f0'||f==='f1')alle=false}
 pruefe('teleport: nie Start oder Teleporter',alle);
 pruefe('teleport: verschiedene Ziele',ziele.size>=3,[...ziele]);
 pruefe('teleport: Ereignis',ev(gold(S,1),'teleport').length===1);
}
/* Glücksrad, Pechrad, Shotrad */
ring('t_glueck',['glueck','blau','blau','blau','blau','blau'],{pokal:['f4','f5']});
ring('t_pech',['pech','blau','blau','blau','blau','blau']);
ring('t_shot',['shot','blau','blau','blau','blau','blau']);
{
 const S=start({brett:'t_glueck',n:3});const u=dran(S);const r=gold(S,1);
 pruefe('glück: offen rad',r.S.offen.art==='rad'&&r.S.offen.quelle==='glueck'&&r.S.offen.optionen.length===K.GLUECKSRAD.length);
 const rad=(T,seg)=>einE(mit(T,X=>{X.offen.optionen=[seg]}),T.offen.uid,{art:'rad'});
 pruefe('glück: Rad-Ergebnis aus den Optionen',K.GLUECKSRAD.includes(ev(einE(r.S,u,{art:'rad'}),'rad')[0].ergebnis));
 pruefe('glück taler5',rad(r.S,'taler5').S.spieler[u].taler===K.START_TALER+5);
 pruefe('glück taler10',rad(r.S,'taler10').S.spieler[u].taler===K.START_TALER+10);
 pruefe('glück gegenstand',rad(r.S,'gegenstand').S.spieler[u].beutel.length===1);
 const voll=rad(mit(r.S,T=>{T.spieler[u].beutel=['schild','schild','spiegel']}),'gegenstand');
 pruefe('glück gegenstand: Beutel voll → 5 Taler, max 3',voll.S.spieler[u].beutel.length===3&&voll.S.spieler[u].taler===K.START_TALER+5);
 const v5=rad(r.S,'verteilen5');
 pruefe('glück verteilen5: 5 ins Guthaben',v5.S.spieler[u].zuVerteilen===5);
 const tp=rad(mit(r.S,T=>{T.pokalFeld='f4'}),'teleportPokal');
 pruefe('glück teleportPokal: vor dem Pokal',tp.S.spieler[u].feld==='f3');
 pruefe('glück schild',rad(r.S,'schild').S.spieler[u].schild===1);
 const P=gold(start({brett:'t_pech',n:3}),1).S;const pu=dran(P);const [o1,o2]=P.reihenfolge.filter(x=>x!==pu);
 pruefe('pech: offen rad pech',P.offen.quelle==='pech');
 const tA=rad(P,'talerAnAlle').S;
 pruefe('pech talerAnAlle: je 2 an jeden',tA.spieler[pu].taler===K.START_TALER-4&&tA.spieler[o1].taler===K.START_TALER+2&&tA.spieler[o2].taler===K.START_TALER+2);
 const pt=rad(mit(P,T=>{T.spieler[o1].feld='f4';T.spieler[o2].feld='f4'}),'platztausch').S;
 pruefe('pech platztausch',pt.spieler[pu].feld==='f4'&&[pt.spieler[o1].feld,pt.spieler[o2].feld].includes('f1'));
 const ad=rad(P,'alleAnDich');
 pruefe('pech alleAnDich: jeder schickt 1',ad.S.spieler[pu].getrunken===2&&ad.S.spieler[o1].verteilt===1&&ad.S.spieler[o2].verteilt===1);
 const tv=rad(P,'talerVerlust').S;pruefe('pech talerVerlust → Bank',tv.spieler[pu].taler===K.START_TALER-5&&tv.bank===5);
 pruefe('pech trinken2',rad(P,'trinken2').S.spieler[pu].getrunken===2);
 const td=rad(mit(P,T=>{T.spieler[pu].beutel=['schild']}),'taschendieb');
 pruefe('pech taschendieb: Gegenstand weg',td.S.spieler[pu].beutel.length===0&&ev(td,'gegenstandWeg').length===1);
 pruefe('pech taschendieb: leer → trinken 1',rad(P,'taschendieb').S.spieler[pu].getrunken===1);
 /* Shotrad je Härte */
 const N=gold(start({brett:'t_shot',n:3}),1).S;const nu=dran(N);
 pruefe('shot normal: Rad',N.offen.art==='rad'&&N.offen.quelle==='shot');
 const nd=rad(N,'du');pruefe('shot normal du: 2 Schlucke (shotrad)',nd.S.spieler[nu].getrunken===2&&ev(nd,'trink')[0].grund==='shotrad');
 const nn=rad(N,'nachbar').S;const nb=N.reihenfolge[(N.reihenfolge.indexOf(nu)+1)%3];
 pruefe('shot normal nachbar: Nächster in der Reihenfolge',nn.spieler[nb].getrunken===2&&nn.spieler[nu].getrunken===0);
 pruefe('shot normal alle',summe(rad(N,'alle').S,p=>p.getrunken)===6);
 const E=gold(start({brett:'t_shot',n:3,haerte:'eskalation'}),1).S;const ed=rad(E,'du');
 pruefe('shot eskalation: echter Shot (Wert 3, grund shot)',ed.S.spieler[dran(E)].getrunken===K.SHOT_WERT&&ev(ed,'trink')[0].grund==='shot');
 const Lo=gold(start({brett:'t_shot',n:3,haerte:'locker'}),1);
 pruefe('shot locker: kein Rad, nichts getrunken',Lo.S.offen.art==='wuerfeln'&&ev(Lo,'wasserfeld').length===1&&summe(Lo.S,p=>p.getrunken)===0);
 pruefe('rad: bot/zeit = rad',L.botEingabe(N,nu).art==='rad'&&L.zeitAbgelaufen(N,nu).art==='rad');
}
/* Duell */
ring('t_duell',['duell','blau','blau','blau','blau','blau']);
{
 const S=start({brett:'t_duell',n:3,minispiele:[{id:'revolver',arten:['duell'],besser:'niedrig'},{id:'alles',arten:['alle'],besser:'hoch'}]});const u=dran(S);
 const r=gold(S,1);const g=r.S.offen.optionen[0];
 pruefe('duell: Gegner wählen',r.S.offen.art==='duellGegner'&&r.S.offen.optionen.length===2&&!r.S.offen.optionen.includes(u));
 pruefe('duell: falscher Gegner → fehler',!!L.eingabe(r.S,u,{art:'duellGegner',uid:u}).fehler);
 const d=einE(r.S,u,{art:'duellGegner',uid:g});const D=d.S;
 pruefe('duell: Phase minispiel, art duell',D.phase==='minispiel'&&D.minispiel.art==='duell'&&D.minispiel.id==='revolver');
 pruefe('duell: nur die zwei spielen',JSON.stringify(D.minispiel.teilnehmer)===JSON.stringify([u,g])&&L.wartetAuf(D).length===2);
 pruefe('duell: Einsatz 5 Taler / 2 Schlucke',D.minispiel.einsatz.taler===5&&D.minispiel.einsatz.schlucke===2);
 pruefe('duell: Dritter darf nicht',!!L.eingabe(D,D.reihenfolge.find(x=>x!==u&&x!==g),{art:'minispiel',wert:1}).fehler);
 pruefe('duell: Firestore-tauglich',fsOk(D));
 let E=ein(D,u,{art:'minispiel',wert:300});
 pruefe('duell: doppelt abgeben → fehler',!!L.eingabe(E,u,{art:'minispiel',wert:200}).fehler);
 const fin=einE(E,g,{art:'minispiel',wert:250});E=fin.S;
 pruefe('duell: niedriger gewinnt (Gegner)',E.spieler[g].statistik.duelleGewonnen===1&&E.spieler[u].getrunken===2);
 pruefe('duell: Verlierer zahlt 5 Taler',E.spieler[u].taler===K.START_TALER-5&&E.spieler[g].taler===K.START_TALER+5);
 pruefe('duell: Trink-Befehl vom Sieger',ev(fin,'trink')[0].von===g&&ev(fin,'trink')[0].grund==='duell');
 pruefe('duell: zurück in Zug, nächster dran',E.phase==='zug'&&dran(E)===E.reihenfolge[1]&&E.minispiel===null);
 pruefe('duell: letztesMinispiel gesetzt',E.letztesMinispiel.art==='duell'&&E.letztesMinispiel.platzierung[0].uid===g);
 const gl=ein(ein(D,u,{art:'minispiel',wert:5}),g,{art:'minispiel',wert:5});
 pruefe('duell: Gleichstand → keiner zahlt',gl.spieler[u].taler===K.START_TALER&&gl.spieler[g].taler===K.START_TALER&&gl.spieler[u].getrunken===0);
 const sc=ein(mit(D,T=>{T.spieler[u].schild=1}),u,{art:'minispiel',wert:999});const sc2=ein(sc,g,{art:'minispiel',wert:1});
 pruefe('duell: Schild blockt Duell-Schlucke',sc2.spieler[u].getrunken===0&&sc2.spieler[u].schild===0);
 const zt=L.minispielWerten(ein(D,u,{art:'minispiel',wert:400}));
 pruefe('duell: Zeit um, Gegner ohne Wert verliert',zt.S.spieler[u].statistik.duelleGewonnen===1);
 pruefe('duell: bot wählt gültigen Gegner',r.S.offen.optionen.includes(L.botEingabe(r.S,u).uid));
}
/* Brett-Ereignisse (Wirkungs-Bausteine) */
const evBrett=(id,w)=>ring(id,['ereignis','blau','blau','blau','blau','blau'],{ereignisse:['e'],wirkungen:{e:w},pokal:['f3','f5']});
evBrett('t_e_taler',[{art:'taler',wer:'alle',delta:3}]);
evBrett('t_e_bank',[{art:'taler',wer:'selbst',delta:-5,zurBank:true}]);
evBrett('t_e_bereich',[{art:'trinken',wer:'bereich',bereich:'a',anzahl:2}]);
evBrett('t_e_verteilen',[{art:'verteilen',anzahl:3}]);
evBrett('t_e_sperre',[{art:'sperre',felder:['f4'],runden:2}]);
evBrett('t_e_tele',[{art:'teleport',bereich:'b'}]);
evBrett('t_e_pokal',[{art:'pokalWandert'}]);
evBrett('t_e_geschenk',[{art:'gegenstand',id:'spiegel'}]);
evBrett('t_e_fuehrend',[{art:'vomFuehrenden',taler:5}]);
evBrett('t_e_schutz',[{art:'schild'},{art:'spiegel'}]);
evBrett('t_e_ex',[{art:'ex',sonst:2}]);
evBrett('t_e_rad',[{art:'rad',quelle:'pech'}]);
{
 const s=(b,o)=>{const S=start(Object.assign({brett:b,n:3},o||{}));return{S,u:dran(S),r:gold(S,1)}};
 let x=s('t_e_taler');pruefe('ereignis: brettEreignis-Ereignis',ev(x.r,'brettEreignis')[0].id==='e');
 pruefe('ereignis taler alle +3',Object.values(x.r.S.spieler).every(p=>p.taler===K.START_TALER+3));
 x=s('t_e_bank');pruefe('ereignis taler −5 zur Bank',x.r.S.spieler[x.u].taler===5&&x.r.S.bank===5);
 {const S=start({brett:'t_e_bereich',n:3});const u=dran(S);const weg=S.reihenfolge.find(v=>v!==u);const r=gold(mit(S,T=>{T.spieler[weg].feld='f2'}),1);
  pruefe('ereignis trinken bereich: nur dort',r.S.spieler[weg].getrunken===0&&r.S.spieler[u].getrunken===2&&summe(r.S,p=>p.getrunken)===4)}
 x=s('t_e_verteilen');pruefe('ereignis verteilen 3 (Guthaben)',x.r.S.spieler[x.u].zuVerteilen===3);
 x=s('t_e_sperre');pruefe('ereignis sperre: f4 bis Runde 3',x.r.S.sperren.f4===3);
 x=s('t_e_tele');pruefe('ereignis teleport in Bereich b',PCB.feld(PCB.hole('t_e_tele'),x.r.S.spieler[x.u].feld).bereich==='b'&&x.r.S.spieler[x.u].feld!=='f1');
 x=s('t_e_pokal');pruefe('ereignis pokal wandert',ev(x.r,'pokalWandert').length===1&&x.r.S.pokalFeld!==x.S.pokalFeld);
 x=s('t_e_geschenk');pruefe('ereignis gegenstand spiegel',x.r.S.spieler[x.u].beutel.join()==='spiegel');
 const F=start({brett:'t_e_fuehrend',n:3});const fu=dran(F);const reich=F.reihenfolge.find(u=>u!==fu);
 const fr=gold(mit(F,T=>{T.spieler[reich].pokale=1}),1);
 pruefe('ereignis vomFuehrenden: Führender zahlt 5',fr.S.spieler[reich].taler===K.START_TALER-5&&fr.S.spieler[fu].taler===K.START_TALER+5);
 x=s('t_e_schutz');pruefe('ereignis schild + spiegel',x.r.S.spieler[x.u].schild===1&&x.r.S.spieler[x.u].spiegel===1);
 x=s('t_e_ex');pruefe('ereignis ex normal: 2 Schlucke',x.r.S.spieler[x.u].getrunken===2);
 x=s('t_e_ex',{haerte:'eskalation'});pruefe('ereignis ex eskalation: Ex (Wert 5)',x.r.S.spieler[x.u].getrunken===K.EX_WERT&&ev(x.r,'trink')[0].grund==='ex');
 x=s('t_e_ex',{haerte:'locker'});pruefe('ereignis ex locker: halbiert auf 1',x.r.S.spieler[x.u].getrunken===1);
 x=s('t_e_rad');pruefe('ereignis rad: Pechrad offen',x.r.S.offen.art==='rad'&&x.r.S.offen.quelle==='pech');
}
/* Partyinsel: Vulkan sperrt den Vulkanpfad */
{
 const S=start({n:2});const u=dran(S);
 const T=mit(S,T=>{T.spieler[u].feld='f19';T.sperren={f90:T.runde+2}});
 const r=gold(T,2);
 pruefe('Partyinsel: gesperrter Vulkanpfad → keine Kreuzung an f20',r.S.offen.art==='wuerfeln'&&r.S.spieler[u].feld==='f21');
 const r2=gold(mit(S,T=>{T.spieler[u].feld='f19'}),3);
 pruefe('Partyinsel: ohne Sperre Kreuzung an f20',r2.S.offen.art==='weg'&&r2.S.offen.optionen.join()==='f21,f90');
 const b=gold(mit(S,T=>{T.spieler[u].feld='f13'}),2);
 pruefe('Partyinsel: Hängebrücke kostet 1 Schluck Maut',einE(b.S,u,{art:'weg',nach:'f72'}).S.spieler[u].getrunken===1);
}

/* ========== Gegenstände ========== */
{
 const S0=start({brett:'t_blau',n:3});const u=dran(S0);const [o1,o2]=S0.reihenfolge.filter(x=>x!==u);
 const nutze=(g,ziel,f)=>{const T=mit(S0,T=>{T.spieler[u].beutel=[g];T.offen.optionen=[g];if(f)f(T)});return einE(T,u,ziel===undefined?{art:'wuerfeln',gegenstand:g}:{art:'wuerfeln',gegenstand:g,ziel})};
 let r=nutze('schild');pruefe('schild: aktiv nach Benutzen',r.S.spieler[u].schild===1&&r.S.spieler[u].beutel.length===0&&ev(r,'gegenstand')[0].id==='schild');
 r=nutze('spiegel');pruefe('spiegel: aktiv',r.S.spieler[u].spiegel===1);
 r=nutze('falle','f6');pruefe('falle: liegt auf f6',r.S.fallen.f6===u);
 r=nutze('magnet',o1,T=>{T.spieler[o1].taler=30});const geklaut=r.S.spieler[u].taler-K.START_TALER;
 pruefe('magnet: klaut 5–10 (+ blau)',geklaut-3>=5&&geklaut-3<=10&&r.S.spieler[o1].taler===30-(geklaut-3),geklaut);
 r=nutze('magnet',o1,T=>{T.spieler[o1].taler=2});pruefe('magnet: höchstens, was da ist',r.S.spieler[o1].taler===0);
 r=nutze('lokalrunde');pruefe('lokalrunde: alle anderen trinken 1',r.S.spieler[o1].getrunken===1&&r.S.spieler[o2].getrunken===1&&r.S.spieler[u].getrunken===0&&r.S.spieler[u].verteilt===2);
 r=nutze('schluessel',undefined,T=>{T.pokalFeld='f5';T.spieler[u].taler=30});
 pruefe('schlüssel: teleport vor Pokal, dann Pokal-Angebot',ev(r,'teleport')[0].nach==='f4'&&r.S.offen.art==='pokal');
 r=nutze('goldwuerfel',7);pruefe('goldwürfel: genau 7',r.S.spieler[u].feld==='f7');
 const eis=mit(S0,T=>{T.spieler[u].beutel=['schild'];T.offen.optionen=['schild'];T.rundenEreignis='eiszeit'});
 pruefe('eiszeit: Gegenstand → fehler',!!L.eingabe(eis,u,{art:'wuerfeln',gegenstand:'schild'}).fehler);
 pruefe('eiszeit: würfeln ohne geht',!L.eingabe(eis,u,{art:'wuerfeln'}).fehler);
 /* Falle auslösen */
 const F=mit(S0,T=>{T.fallen={f3:o1}});const fr=gold(F,3);
 pruefe('falle: Opfer trinkt 3',fr.S.spieler[u].getrunken===3&&ev(fr,'falle').length===1);
 pruefe('falle: Opfer zahlt 5 an Leger',fr.S.spieler[o1].taler===K.START_TALER+5&&fr.S.spieler[u].taler===K.START_TALER-5+3);
 pruefe('falle: danach weg',!fr.S.fallen.f3);
 pruefe('falle: Befehl vom Leger',ev(fr,'trink')[0].von===o1&&ev(fr,'trink')[0].grund==='falle');
 const eig=gold(mit(S0,T=>{T.fallen={f3:u}}),3);
 pruefe('falle: eigene Falle wirkt nicht',eig.S.spieler[u].getrunken===0&&eig.S.fallen.f3===u);
 const vorbei=gold(F,5);pruefe('falle: nur beim Landen',vorbei.S.spieler[u].getrunken===0&&vorbei.S.fallen.f3===o1);
 pruefe('falle: belegtes Feld nicht nochmal',!!L.eingabe(mit(F,T=>{T.spieler[u].beutel=['falle'];T.offen.optionen=['falle']}),u,{art:'wuerfeln',gegenstand:'falle',ziel:'f3'}).fehler);
 const lk=start({brett:'t_blau',n:3,haerte:'locker'});const lku=dran(lk);
 pruefe('locker: Falle höchstens 2 Schlucke',gold(mit(lk,T=>{T.fallen={f3:T.reihenfolge[1]}}),3).S.spieler[lku].getrunken===2);
 /* Nutzbar-Liste */
 const z=start({brett:'t_blau',n:2});
 pruefe('nutzbar: neuer Zug zeigt Beutel-Gegenstände',(()=>{const T=mit(z,T=>{T.spieler[T.reihenfolge[1]].beutel=['schild','schild','magnet']});const n=gold(T,1).S;return JSON.stringify(n.offen.optionen)==='["schild","magnet"]'})());
}

/* ========== Schild & Spiegel ========== */
{
 const S0=start({brett:'t_blau',n:3});const u=dran(S0);const [o1,o2]=S0.reihenfolge.filter(x=>x!==u);
 const lokal=f=>einE(mit(S0,T=>{T.spieler[u].beutel=['lokalrunde'];T.offen.optionen=['lokalrunde'];f(T)}),u,{art:'wuerfeln',gegenstand:'lokalrunde'});
 let r=lokal(T=>{T.spieler[o1].schild=1});
 pruefe('schild: blockt Befehl',r.S.spieler[o1].getrunken===0&&r.S.spieler[o1].schild===0&&ev(r,'schild').length===1);
 pruefe('schild: anderer trinkt trotzdem',r.S.spieler[o2].getrunken===1);
 pruefe('schild: geblockt zählt nicht als verteilt',r.S.spieler[u].verteilt===1);
 r=lokal(T=>{T.spieler[o1].spiegel=1});
 pruefe('spiegel: geht an Absender zurück',r.S.spieler[o1].getrunken===0&&r.S.spieler[u].getrunken===1&&r.S.spieler[o1].spiegel===0);
 pruefe('spiegel: Befehl markiert gespiegelt',r.S.befehle.some(b=>b.gespiegelt&&b.von===o1&&b.an===u));
 pruefe('spiegel: Spiegler zählt als Verteiler',r.S.spieler[o1].verteilt===1);
 r=lokal(T=>{T.spieler[o1].spiegel=1;T.spieler[o1].schild=1});
 pruefe('spiegel vor schild',r.S.spieler[o1].spiegel===0&&r.S.spieler[o1].schild===1&&r.S.spieler[u].getrunken===1);
 r=lokal(T=>{T.spieler[o1].spiegel=1;T.spieler[u].spiegel=1});
 pruefe('spiegel: kein Ping-Pong',r.S.spieler[u].getrunken===1&&r.S.spieler[u].spiegel===1);
 r=lokal(T=>{T.spieler[o1].spiegel=1;T.spieler[u].schild=1});
 pruefe('spiegel: Schild des Absenders blockt Rückweg',r.S.spieler[u].getrunken===0&&r.S.spieler[u].schild===0);
 const rot=gold(mit(start({brett:'t_rot'}),T=>{T.spieler[T.offen.uid].schild=1}),1);
 pruefe('schild: wirkt nicht gegen Feld-Schlucke',rot.S.spieler[rot.S.reihenfolge[0]].getrunken===1&&rot.S.spieler[rot.S.reihenfolge[0]].schild===1);
 r=lokal(T=>{T.spieler[o1].schild=3});pruefe('schild: zählt runter',r.S.spieler[o1].schild===2);
}

/* ========== Ohne Alkohol, Aussetzen, Wasserpause, Befehle-Grenzen ========== */
{
 const S=start({brett:'t_rot',ohneAlkohol:true});const r=gold(S,1);const b=r.S.befehle.slice(-1)[0];
 pruefe('ohne Alkohol: gleiche Zahl',b.anzahl===1&&r.S.spieler[dran(S)].getrunken===1);
 pruefe('ohne Alkohol: strafe + karte',b.strafe===true&&Number.isInteger(b.karte)&&b.karte>=0&&b.karte<1000);
 pruefe('ohne Alkohol: Ereignis markiert',ev(r,'trink')[0].strafe===true&&ev(r,'trink')[0].karte===b.karte);
 pruefe('ohne Alkohol: Log sagt Strafpunkt',!gold(start({brett:'t_kreuz',ohneAlkohol:true}),3).S.log.some(l=>/Schluck/.test(l.text)));
 const n=gold(start({brett:'t_rot'}),1).S.befehle.slice(-1)[0];
 pruefe('mit Alkohol: keine strafe/karte',n.strafe===undefined&&n.karte===undefined);
 const A=start({brett:'t_rot'});const au=dran(A);
 const as=ein(A,A.reihenfolge[2],{art:'aussetzen',an:true});
 pruefe('aussetzen: auch wenn nicht dran',as.spieler[A.reihenfolge[2]].aussetzer===true&&as.phase==='zug');
 const aw=gold(ein(A,au,{art:'aussetzen',an:true}),1).S;
 pruefe('aussetzen: Befehl mit wasser:true, zählt weiter',aw.befehle.slice(-1)[0].wasser===true&&aw.spieler[au].getrunken===1);
 pruefe('aussetzen: wieder an',ein(as,A.reihenfolge[2],{art:'aussetzen',an:false}).spieler[A.reihenfolge[2]].aussetzer===false);
 const wp=gold(mit(A,T=>{T.spieler[au].getrunken=19}),1);
 pruefe('wasserpause bei 20',ev(wp,'wasserpause').length===1&&ev(wp,'wasserpause')[0].uid===au);
 const wp2=gold(mit(A,T=>{T.spieler[au].getrunken=21}),1);
 pruefe('wasserpause nicht bei 22',ev(wp2,'wasserpause').length===0);
 pruefe('ohne Alkohol: keine Wasserpause',ev(gold(mit(start({brett:'t_rot',ohneAlkohol:true}),T=>{T.spieler[T.offen.uid].getrunken=19}),1),'wasserpause').length===0);
 const voll=gold(mit(A,T=>{for(let i=0;i<30;i++)T.befehle.push({n:1000+i,von:null,an:au,anzahl:1,grund:'alt'});for(let i=0;i<40;i++)T.log.push({n:i,text:'x',art:'info'})}),1).S;
 pruefe('befehle höchstens 30',voll.befehle.length===30&&voll.befehle[29].grund==='rot'&&voll.befehle[0].n===1001);
 pruefe('log höchstens 40',voll.log.length===40);
}

/* ========== Minispiele ========== */
{
 const MS=[{id:'m_hoch',arten:['alle','team','einer'],besser:'hoch'},{id:'m_niedrig',arten:['alle'],besser:'niedrig'},{id:'m_team',arten:['team'],besser:'hoch'},{id:'m_einer',arten:['einer'],besser:'hoch'}];
 /* Runde mit lauter blauen Feldern → alle gegen alle */
 let S=start({brett:'t_blau',n:5,minispiele:MS});
 for(let i=0;i<5;i++)S=gold(S,1).S;
 pruefe('minispiel: nach allen Zügen Phase minispiel',S.phase==='minispiel'&&S.offen===null);
 pruefe('minispiel: alle blau → art alle',S.minispiel.art==='alle'&&S.minispiel.teams===null);
 pruefe('minispiel: id aus der Liste',MS.some(m=>m.id===S.minispiel.id));
 pruefe('minispiel: seed gesetzt',Number.isInteger(S.minispiel.seed));
 pruefe('minispiel: wartetAuf alle 5',L.wartetAuf(S).length===5);
 pruefe('minispiel: Firestore-tauglich',fsOk(S));
 const M=mit(S,T=>{T.minispiel.besser='hoch'});const [a,b,c,d,e]=M.reihenfolge;
 pruefe('minispiel: Wert muss Zahl sein',!!L.eingabe(M,a,{art:'minispiel',wert:'viel'}).fehler&&!!L.eingabe(M,a,{art:'minispiel',wert:NaN}).fehler);
 let T=ein(M,a,{art:'minispiel',wert:50});T=ein(T,b,{art:'minispiel',wert:80});T=ein(T,c,{art:'minispiel',wert:80});T=ein(T,d,{art:'minispiel',wert:10});
 pruefe('minispiel: noch e offen',JSON.stringify(L.wartetAuf(T))===JSON.stringify([e]));
 const w=einE(T,e,{art:'minispiel',wert:null});const W=w.S;const pl=ev(w,'minispielErgebnis')[0].platzierung;const P=u=>pl.find(x=>x.uid===u).platz;
 pruefe('wertung: Gleichstand = gleicher Platz (1,1)',P(b)===1&&P(c)===1);
 pruefe('wertung: danach Platz 3',P(a)===3&&P(d)===4);
 pruefe('wertung: kein Ergebnis = Letzter',P(e)===5&&pl.find(x=>x.uid===e).wert===null);
 pruefe('wertung: Platz 1 je 10 Taler + 4 zu verteilen',W.spieler[b].taler===K.START_TALER+3+10&&W.spieler[b].zuVerteilen===4&&W.spieler[c].zuVerteilen===4);
 pruefe('wertung: Platz 3 → 3 Taler + 1',W.spieler[a].taler===K.START_TALER+3+3&&W.spieler[a].zuVerteilen===1);
 pruefe('wertung: Platz 4 nichts',W.spieler[d].taler===K.START_TALER+3&&W.spieler[d].zuVerteilen===0);
 pruefe('wertung: Letzter trinkt 1',W.spieler[e].getrunken===1&&W.befehle.slice(-1)[0].grund==='letzter');
 pruefe('wertung: Minispielsiege',W.spieler[b].statistik.minispielSiege===1&&W.spieler[c].statistik.minispielSiege===1&&W.spieler[a].statistik.minispielSiege===0);
 pruefe('wertung: Phase verteilen',W.phase==='verteilen');
 pruefe('verteilen-Phase: wartetAuf = die mit Schlucken',L.wartetAuf(W).sort().join()===[a,b,c].sort().join());
 pruefe('verteilen-Phase: ohne Schlucke → fehler',!!L.eingabe(W,d,{art:'verteilen',an:{[a]:1}}).fehler);
 pruefe('verteilen-Phase: andere Eingabe → fehler',!!L.eingabe(W,a,{art:'wuerfeln'}).fehler);
 let V=ein(W,a,{art:'verteilen',an:{[e]:1}});V=ein(V,b,L.botEingabe(V,b));
 pruefe('verteilen-Phase: noch c offen',JSON.stringify(L.wartetAuf(V))===JSON.stringify([c]));
 V=ein(V,c,L.zeitAbgelaufen(V,c));
 pruefe('verteilen-Phase: alle fertig → Runde 2',V.phase==='zug'&&V.runde===2&&V.dran===0&&dran(V)===V.reihenfolge[0]);
 pruefe('verteilen-Phase: Grund minispiel',V.befehle.filter(x=>x.grund==='minispiel').length===9);
 /* niedrig besser */
 const N=mit(S,T=>{T.minispiel.besser='niedrig'});let n=N;[5,1,9,3,7].forEach((v,i)=>{n=ein(n,N.reihenfolge[i],{art:'minispiel',wert:v})});
 pruefe('wertung niedrig: kleinster gewinnt',n.letztesMinispiel.platzierung[0].uid===N.reihenfolge[1]&&n.letztesMinispiel.platzierung[4].uid===N.reihenfolge[2]);
 /* alle gleich → alle Platz 1, keiner trinkt */
 let g=S;for(const u of S.reihenfolge)g=ein(g,u,{art:'minispiel',wert:5});
 pruefe('wertung: alle gleich → alle Platz 1, keiner trinkt',g.letztesMinispiel.platzierung.every(x=>x.platz===1)&&summe(g,p=>p.getrunken)===0);
 /* Zeit um */
 const z=L.minispielWerten(ein(S,a,{art:'minispiel',wert:1}));
 pruefe('minispielWerten: fehlende = Letzte',z.S.letztesMinispiel.platzierung[0].uid===a&&z.S.letztesMinispiel.platzierung.filter(x=>x.platz===2).length===4);
 pruefe('minispielWerten: außerhalb → fehler',!!L.minispielWerten(start({brett:'t_blau'})).fehler);
 pruefe('minispiel: botEingabe Zahl',typeof L.botEingabe(S,a).wert==='number'&&L.zeitAbgelaufen(S,a).wert===null);
 /* Happy Hour verdoppelt Minispiel-Schlucke */
 let hh=mit(S,T=>{T.rundenEreignis='happyhour'});hh.reihenfolge.forEach((u,i)=>{hh=ein(hh,u,{art:'minispiel',wert:i})});
 pruefe('happy hour: Platz 1 verteilt 8',hh.spieler[S.reihenfolge[4]].zuVerteilen===8);
 /* Ex-Runde (Eskalation) */
 let ex=mit(S,T=>{T.rundenEreignis='exrunde';T.haerte='eskalation'});ex.reihenfolge.forEach((u,i)=>{ex=ein(ex,u,{art:'minispiel',wert:i})});
 pruefe('ex-runde: Letzter trinkt ex',ex.spieler[S.reihenfolge[0]].getrunken===K.EX_WERT&&ex.befehle.slice(-1)[0].grund==='ex');
 /* Art nach Farben */
 const art=(farben,ms)=>{const X=start({brett:'t_blau',n:farben.length,minispiele:ms||MS});X.reihenfolge.forEach((u,i)=>X.spieler[u].farbe=farben[i]);return L._intern.minispielArt(X)};
 pruefe('art: 2 Spieler → alle',art(['blau','rot']).art==='alle');
 pruefe('art: alle rot → alle',art(['rot','rot','rot','rot']).art==='alle');
 const t22=art(['blau','rot','blau','rot']);pruefe('art: 2 gegen 2 → team',t22.art==='team'&&t22.teams.blau.length===2&&t22.teams.rot.length===2);
 const e13=art(['blau','rot','rot','rot']);pruefe('art: 1 gegen 3 → einer',e13.art==='einer'&&e13.einer===e13.teams.blau[0]);
 const nf=art(['blau','rot','neutral','neutral','neutral','neutral']);pruefe('art: neutrale füllen auf',nf.art==='team'&&nf.teams.blau.length===3&&nf.teams.rot.length===3);
 pruefe('art: blau + neutrale → alle',art(['blau','neutral','neutral']).art==='alle');
 pruefe('art: ohne Team-Spiele → alle',art(['blau','rot','blau','rot'],[{id:'x',arten:['alle'],besser:'hoch'}]).art==='alle');
 pruefe('art: ohne Einer-Spiele → alle',art(['blau','rot','rot','rot'],[{id:'x',arten:['alle','team'],besser:'hoch'}]).art==='alle');
 /* Team-Wertung über echte Runde: 2 blau, 2 rot */
 ring('t_br',['blau','rot','blau','rot','blau','rot']);
 let R=start({brett:'t_br',n:4,minispiele:MS});
 R=gold(R,1).S;R=gold(R,2).S;R=gold(R,1).S;R=gold(R,2).S;
 pruefe('team: Phase minispiel art team',R.phase==='minispiel'&&R.minispiel.art==='team',R.minispiel&&R.minispiel.art);
 pruefe('team: Teams nach Farbe',R.minispiel.teams.blau.every(u=>R.spieler[u].farbe==='blau')&&R.minispiel.teams.rot.every(u=>R.spieler[u].farbe==='rot'));
 pruefe('team: Spiel kann Team',['m_hoch','m_team'].includes(R.minispiel.id));
 const R2=mit(R,T=>{T.minispiel.besser='hoch'});const tb=R2.minispiel.teams.blau,tr=R2.minispiel.teams.rot;
 let t=R2;t=ein(t,tb[0],{art:'minispiel',wert:10});t=ein(t,tb[1],{art:'minispiel',wert:30});t=ein(t,tr[0],{art:'minispiel',wert:25});t=ein(t,tr[1],{art:'minispiel',wert:10});
 pruefe('team: Schnitt 20 gegen 17,5 → Blau gewinnt',tb.every(u=>t.spieler[u].zuVerteilen===K.TEAM.schlucke&&t.spieler[u].statistik.minispielSiege===1));
 pruefe('team: Rot trinkt je 1',tr.every(u=>t.spieler[u].getrunken===1+1));
 pruefe('team: Sieger 10 Taler',tb.every(u=>t.spieler[u].taler===R2.spieler[u].taler+K.TEAM.taler));
 let tg=R2;for(const u of tb.concat(tr))tg=ein(tg,u,{art:'minispiel',wert:5});
 pruefe('team: Gleichstand → nichts',Object.keys(tg.spieler).every(u=>tg.spieler[u].taler===R2.spieler[u].taler));
 let tn=R2;tn=ein(tn,tb[0],{art:'minispiel',wert:null});tn=ein(tn,tb[1],{art:'minispiel',wert:null});tn=ein(tn,tr[0],{art:'minispiel',wert:1});tn=ein(tn,tr[1],{art:'minispiel',wert:null});
 pruefe('team: Team ohne Werte verliert',tr.every(u=>tn.spieler[u].statistik.minispielSiege===1));
 /* Einer gegen alle */
 let Q=start({brett:'t_br',n:4,minispiele:MS});
 Q=gold(Q,1).S;Q=gold(Q,2).S;Q=gold(Q,2).S;Q=gold(Q,2).S;
 pruefe('einer: Phase minispiel art einer',Q.minispiel.art==='einer'&&Q.minispiel.einer===Q.reihenfolge[0]);
 const Q2=mit(Q,T=>{T.minispiel.besser='hoch'});const ei=Q2.minispiel.einer,gr=Q2.reihenfolge.filter(u=>u!==ei);
 let q=ein(Q2,ei,{art:'minispiel',wert:50});for(const u of gr)q=ein(q,u,{art:'minispiel',wert:40});
 pruefe('einer gewinnt: 10 Taler + 4',q.spieler[ei].taler===Q2.spieler[ei].taler+K.EINER.taler&&q.spieler[ei].zuVerteilen===K.EINER.schlucke);
 pruefe('einer gewinnt: Gruppe trinkt je 1',gr.every(u=>q.spieler[u].getrunken===Q2.spieler[u].getrunken+1));
 let q2=ein(Q2,ei,{art:'minispiel',wert:10});for(const u of gr)q2=ein(q2,u,{art:'minispiel',wert:40});
 pruefe('Gruppe gewinnt: je 5 Taler + 1',gr.every(u=>q2.spieler[u].taler===Q2.spieler[u].taler+K.GRUPPE.taler&&q2.spieler[u].zuVerteilen===K.GRUPPE.schlucke));
 pruefe('Gruppe gewinnt: Einzelner trinkt 1',q2.spieler[ei].getrunken===Q2.spieler[ei].getrunken+1);
 /* Minispiel-Abwechslung */
 const ids=new Set();let X=start({brett:'t_blau',n:2,minispiele:MS,runden:12});
 while(X.phase!=='ende'){const u=L.wartetAuf(X)[0];if(X.phase==='minispiel')ids.add(X.minispiel.id);X=ein(X,u,L.botEingabe(X,u))}
 pruefe('minispiele wechseln ab',ids.size>=2,[...ids]);
}

/* ========== Runden, Endspurt, Ende ========== */
{
 /* Endspurt: Letzter bekommt 10 Taler, einmal */
 let S=start({brett:'t_blau',n:3,runden:4});
 let ends=0,letzterBonus=0,runden=new Set();
 while(S.phase!=='ende'){const u=L.wartetAuf(S)[0];const r=einE(S,u,L.botEingabe(S,u));for(const e of r.ereignisse){if(e.art==='endspurt')ends++;if(e.art==='taler'&&e.grund==='endspurt')letzterBonus++;if(e.art==='runde')runden.add(e.runde)}S=r.S}
 pruefe('runden: 2–4 nach dem Start angesagt',[...runden].sort().join()==='2,3,4',[...runden]);
 pruefe('endspurt: genau einmal angesagt (Runde 2 bei 4 Runden)',ends===1);
 pruefe('endspurt: Letzter-Bonus vergeben',letzterBonus>=1);
 pruefe('ende: Phase ende, runde = runden',S.phase==='ende'&&S.runde===4);
 pruefe('ende: sieger gesetzt',S.sieger==='remis'||!!S.spieler[S.sieger]);
 pruefe('ende: kein offen/zug/minispiel',S.offen===null&&S.zug===null&&S.minispiel===null);
 pruefe('ende: Bonuspokale vergeben',S.bonus.length>=1&&S.bonus.every(b=>['minispiel','laeufer','wirt'].includes(b.bonus)&&b.uids.length>=1));
 const ohne=(()=>{let T=start({brett:'t_blau',n:3,runden:3,bonuspokale:false});while(T.phase!=='ende'){const u=L.wartetAuf(T)[0];T=ein(T,u,L.botEingabe(T,u))}return T})();
 pruefe('ende: Bonuspokale abschaltbar',ohne.bonus.length===0);
 /* Endspurt-Bonus gezielt */
 const E=mit(start({brett:'t_blau',n:3,runden:10}),T=>{});const [a,b,c]=E.reihenfolge;
 let G=mit(E,T=>{T.runde=7;T.spieler[a].pokale=2;T.spieler[b].pokale=1;T.spieler[c].taler=0;T.phase='verteilen';T.offen=null;T.zug=null;T.spieler[a].zuVerteilen=1});
 const g=einE(G,a,{art:'verteilen',an:{[b]:1}});
 pruefe('endspurt: Runde 8 startet',g.S.runde===8&&ev(g,'endspurt').length===1);
 pruefe('endspurt: nur der Letzte bekommt 10',g.S.spieler[c].taler===10&&g.S.spieler[b].taler===E.spieler[b].taler);
 /* Rangliste */
 const Rg=mit(E,T=>{T.spieler[a].pokale=1;T.spieler[a].taler=5;T.spieler[b].pokale=1;T.spieler[b].taler=5;T.spieler[c].pokale=0;T.spieler[c].taler=99});
 const rl=L.rangliste(Rg);
 pruefe('rangliste: Pokale vor Talern',rl[2].uid===c&&rl[2].platz===3);
 pruefe('rangliste: Gleichstand gleicher Platz',rl[0].platz===1&&rl[1].platz===1);
 /* Ehrungen */
 const Eh=mit(E,T=>{T.spieler[a].getrunken=9;T.spieler[b].verteilt=4;T.spieler[b].statistik.an={[a]:4}});
 const eh=L.ehrungen(Eh);
 pruefe('ehrungen: durstig, wirt, rache',eh.find(x=>x.id==='durstig').uids[0]===a&&eh.find(x=>x.id==='wirt').uids[0]===b&&eh.find(x=>x.id==='rache').wert===4);
 pruefe('ehrungen: Wert 0 → keine Ehrung',!eh.some(x=>x.id==='duellant'));
 /* Rundenereignisse */
 let gesehen=new Set();
 for(let seed=1;seed<=12;seed++){let T=start({brett:'t_blau',n:2,runden:20,seed,haerte:seed%2?'eskalation':'normal'});
  while(T.phase!=='ende'){const u=L.wartetAuf(T)[0];const r=einE(T,u,L.botEingabe(T,u));for(const e of r.ereignisse)if(e.art==='runde'&&e.ereignis)gesehen.add(e.ereignis);T=r.S}}
 pruefe('rundenereignisse: alle kommen vor',K.RUNDEN_EREIGNISSE.every(x=>gesehen.has(x)),[...gesehen]);
 let erste=99;{let T=start({brett:'t_blau',n:2,runden:10,seed:4});while(T.phase!=='ende'){const u=L.wartetAuf(T)[0];const r=einE(T,u,L.botEingabe(T,u));for(const e of r.ereignisse)if(e.art==='runde'&&e.ereignis)erste=Math.min(erste,e.runde);T=r.S}}
 pruefe('rundenereignisse: nicht in Runde 1',erste>=2);
 const tr=mit(start({brett:'t_blau',n:3}),T=>{T.phase='verteilen';T.offen=null;T.zug=null;T.naechstesEreignis=2;T.zaehler=0;T.spieler[T.reihenfolge[0]].zuVerteilen=1});
 let tregen=null;for(let z=0;z<40&&!tregen;z++){const r=einE(mit(tr,T=>{T.zaehler=z}),tr.reihenfolge[0],{art:'verteilen',an:{[tr.reihenfolge[1]]:1}});if(r.S.rundenEreignis==='talerregen')tregen=r}
 pruefe('talerregen: alle +5',tregen&&tregen.S.reihenfolge.every(u=>tregen.S.spieler[u].taler>=K.START_TALER+5));
 let ptausch=null;for(let z=0;z<40&&!ptausch;z++){const r=einE(mit(tr,T=>{T.zaehler=z;T.spieler[T.reihenfolge[2]].feld='f6'}),tr.reihenfolge[0],{art:'verteilen',an:{[tr.reihenfolge[1]]:1}});if(r.S.rundenEreignis==='platztausch')ptausch=r}
 pruefe('platztausch-Runde: zwei tauschen',ptausch&&ev(ptausch,'tausch').length===1);
}

/* ========== Ganze Partien mit Bots ========== */
function partie(o,eingabeVon){
 let S=L.neuesSpiel({spieler:SP(o.n),runden:o.runden,haerte:o.haerte,ohneAlkohol:o.ohneAlkohol,seed:o.seed,brett:o.brett});
 const f={fs:null,warte:null,bot:null,grenzen:null,summe:null,schritte:0,trink:0,pokale:0,phasen:new Set(),offenArten:new Set(),
  ereignisse:new Set(),felder:new Set(),maut:0};
 const verlauf=[];
 while(S.phase!=='ende'&&f.schritte<30000){
  f.schritte++;f.phasen.add(S.phase);if(S.offen)f.offenArten.add(S.offen.art);
  const w=L.wartetAuf(S);
  if(!w.length){f.warte=f.warte||('niemand erwartet in '+S.phase);break}
  if(S.phase==='zug'&&(w.length!==1||!S.offen||S.offen.uid!==w[0]))f.warte=f.warte||'zug: wartetAuf ≠ offen';
  const u=w[f.schritte%w.length];
  const e=eingabeVon(S,u);
  if(!e){f.bot=f.bot||('keine Eingabe für '+u+' in '+S.phase+' '+JSON.stringify(S.offen));break}
  const andererBot=S.reihenfolge.find(x=>!w.includes(x));
  if(andererBot&&L.botEingabe(S,andererBot)!==null)f.bot=f.bot||'botEingabe für Wartenden-Fremden ≠ null';
  const r=L.eingabe(S,u,e);
  if(r.fehler){f.bot=f.bot||(r.fehler+' bei '+JSON.stringify(e)+' offen='+JSON.stringify(S.offen));break}
  for(const x of r.ereignisse){if(x.art==='trink')f.trink++;if(x.art==='pokal')f.pokale++;
   if(x.art==='brettEreignis')f.ereignisse.add(x.id);if(x.art==='schritt')f.felder.add(x.feld);if(x.art==='maut')f.maut++}
  S=r.S;verlauf.push([u,e]);
  if(!f.fs&&!fsOk(S))f.fs=fsFehler(S,'S')||'JSON-Rundreise ungleich';
  const sp=Object.values(S.spieler);
  if(!f.grenzen){
   if(sp.some(p=>p.taler<0))f.grenzen='Taler < 0';
   else if(sp.some(p=>p.beutel.length>K.BEUTEL_MAX))f.grenzen='Beutel > 3';
   else if(sp.some(p=>p.schild>K.SCHUTZ_MAX||p.spiegel>K.SCHUTZ_MAX||p.schild<0||p.spiegel<0))f.grenzen='Schutz außerhalb';
   else if(S.befehle.length>K.BEFEHLE_MAX)f.grenzen='befehle > 30';
   else if(S.log.length>K.LOG_MAX)f.grenzen='log > 40';
   else if(sp.some(p=>!PCB.feld(PCB.hole(S.brett),p.feld)))f.grenzen='Feld unbekannt';
   else if(S.phase!=='ende'&&!PCB.hole(S.brett).pokalKandidaten.includes(S.pokalFeld))f.grenzen='Pokalfeld kein Kandidat';
   else if(S.runde>S.runden)f.grenzen='runde > runden';
   else if(o.haerte==='locker'&&S.befehle.some(b=>b.anzahl>2))f.grenzen='locker: Befehl > 2';
  }
  const g=summe(S,p=>p.getrunken),v=summe(S,p=>p.verteilt),s=summe(S,p=>p.statistik.selbst);
  if(!f.summe&&g!==v+s)f.summe=`getrunken ${g} ≠ verteilt ${v} + selbst ${s}`;
 }
 return{S,f,verlauf};
}
const SEEDS=[1,7,2026];
let partien=0;
for(const haerte of ['locker','normal','eskalation'])for(const n of [2,5,10])for(const seed of SEEDS){
 const T=`Partie ${haerte}/${n} Spieler/Seed ${seed}`;
 const ohneAlkohol=seed===7&&n===5;
 const {S,f}=partie({n,runden:n===10?10:12,haerte,seed,ohneAlkohol},(S,u)=>L.botEingabe(S,u));partien++;
 pruefe(T+': endet mit ende',S.phase==='ende'&&!f.bot&&!f.warte,f.bot||f.warte||S.phase);
 pruefe(T+': nach jedem Schritt Firestore-tauglich',!f.fs,f.fs);
 pruefe(T+': Grenzen eingehalten',!f.grenzen,f.grenzen);
 pruefe(T+': getrunken = verteilt + selbst',!f.summe,f.summe);
 pruefe(T+': alle Phasen durchlaufen',['reihenfolge','zug','minispiel'].every(p=>f.phasen.has(p)),[...f.phasen]);
 pruefe(T+': Schlucke und Pokale',f.trink>0&&S.reihenfolge.some(u=>S.spieler[u].pokale>0));
 pruefe(T+': Rangliste vollständig',L.rangliste(S).length===n&&L.rangliste(S)[0].platz===1);
 if(ohneAlkohol)pruefe(T+': ohne Alkohol → alle Befehle mit strafe/karte',S.befehle.every(b=>b.strafe===true&&Number.isInteger(b.karte)));
}
/* Determinismus */
{
 const a=partie({n:5,runden:10,haerte:'normal',seed:123},(S,u)=>L.botEingabe(S,u));
 const b=partie({n:5,runden:10,haerte:'normal',seed:123},(S,u)=>L.botEingabe(S,u));
 pruefe('Determinismus: gleiche Partie bei gleichem Seed',JSON.stringify(a.S)===JSON.stringify(b.S)&&a.verlauf.length===b.verlauf.length);
 const c=partie({n:5,runden:10,haerte:'normal',seed:124},(S,u)=>L.botEingabe(S,u));
 pruefe('Determinismus: anderer Seed → andere Partie',JSON.stringify(a.S)!==JSON.stringify(c.S));
 /* Eingaben einer Partie erneut abspielen → exakt gleicher Endstand */
 let S=L.neuesSpiel({spieler:SP(5),runden:10,haerte:'normal',seed:123});let gleichOk=true;
 for(const [u,e] of a.verlauf){const r=L.eingabe(S,u,e);if(r.fehler){gleichOk=false;break}S=r.S}
 pruefe('Determinismus: Eingaben nachspielen = gleicher Stand',gleichOk&&JSON.stringify(S)===JSON.stringify(a.S));
 /* eingabe verändert den alten Stand nicht */
 const S0=L.neuesSpiel({spieler:SP(3),seed:9});const vorher=JSON.stringify(S0);L.eingabe(S0,'s1',{art:'wuerfeln'});
 pruefe('eingabe: alter Stand unverändert',JSON.stringify(S0)===vorher);
 const B=start({n:3});const bv=JSON.stringify(B);L.botEingabe(B,dran(B));L.zeitAbgelaufen(B,dran(B));L.wartetAuf(B);L.rangliste(B);
 pruefe('botEingabe/zeitAbgelaufen/wartetAuf verändern S nicht',JSON.stringify(B)===bv);
 pruefe('botEingabe deterministisch',JSON.stringify(L.botEingabe(B,dran(B)))===JSON.stringify(L.botEingabe(B,dran(B))));
}
/* Nur Zeitlimit-Eingaben (alle schlafen ein) */
for(const n of [2,6]){
 const {S,f}=partie({n,runden:6,haerte:'normal',seed:55},(S,u)=>L.zeitAbgelaufen(S,u));
 pruefe(`Zeitlimit-Partie ${n}: endet`,S.phase==='ende'&&!f.bot&&!f.warte,f.bot||f.warte);
 pruefe(`Zeitlimit-Partie ${n}: Firestore + Summen`,!f.fs&&!f.summe&&!f.grenzen,[f.fs,f.summe,f.grenzen]);
}
/* Gemischt: Bot und Zeitlimit abwechselnd, mit allen Offen-Arten */
{
 const arten=new Set();let alle=0;
 for(const seed of [3,4,5,6]){const {S,f}=partie({n:4,runden:15,haerte:seed%2?'eskalation':'normal',seed},(S,u)=>((S.zaehler+seed)%3?L.botEingabe(S,u):L.zeitAbgelaufen(S,u)));
  f.offenArten.forEach(a=>arten.add(a));if(S.phase==='ende'&&!f.bot&&!f.fs&&!f.summe&&!f.grenzen)alle++}
 pruefe('gemischte Partien: alle enden sauber',alle===4);
 pruefe('gemischte Partien: alle Entscheidungsarten kamen vor',['wuerfeln','weg','laden','pokal','duellGegner','rad'].every(a=>arten.has(a)),[...arten]);
}

/* ========== Neon-Stadt: ganze Partien mit Bots + jedes Brett-Ereignis ========== */
{
 const NB=PCB.hole('neonstadt');
 pruefe('Neon-Stadt: Brett vorhanden',!!NB&&NB.stil==='stadt');
 const ereignisse=new Set(),felder=new Set();let maut=0,pokale=0,sauber=0,anzahl=0;
 for(const haerte of ['locker','normal','eskalation'])for(const n of [2,4,7,10])for(const seed of [3,11,2027]){
  const T=`Neon-Stadt ${haerte}/${n} Spieler/Seed ${seed}`;
  const ohneAlkohol=seed===11&&n===4;
  const {S,f}=partie({brett:'neonstadt',n,runden:n>=7?10:12,haerte,seed,ohneAlkohol},(S,u)=>L.botEingabe(S,u));partien++;anzahl++;
  const gut=S.phase==='ende'&&!f.bot&&!f.warte&&!f.fs&&!f.grenzen&&!f.summe;if(gut)sauber++;
  pruefe(T+': endet sauber (Firestore, Grenzen, Summen)',gut,f.bot||f.warte||f.fs||f.grenzen||f.summe||S.phase);
  pruefe(T+': Brett neonstadt',S.brett==='neonstadt');
  pruefe(T+': Rangliste vollständig',L.rangliste(S).length===n);
  if(ohneAlkohol)pruefe(T+': ohne Alkohol → alle Befehle mit strafe/karte',S.befehle.every(b=>b.strafe===true&&Number.isInteger(b.karte)));
  f.ereignisse.forEach(e=>ereignisse.add(e));f.felder.forEach(x=>felder.add(x));maut+=f.maut;
  pokale+=S.reihenfolge.reduce((a,u)=>a+S.spieler[u].pokale,0);
 }
 pruefe('Neon-Stadt: alle Bot-Partien sauber zu Ende',sauber===anzahl,[sauber,anzahl]);
 pruefe('Neon-Stadt: Pokale gekauft',pokale>=anzahl,pokale);
 pruefe('Neon-Stadt: Taxi-Maut wurde bezahlt',maut>0);
 pruefe('Neon-Stadt: alle vier Abzweige wurden benutzt',['f58','f69','f87','f99'].every(x=>felder.has(x)),['f58','f69','f87','f99'].filter(x=>!felder.has(x)));
 pruefe('Neon-Stadt: jedes Feld wurde mal betreten',felder.size===NB.felder.length,NB.felder.map(x=>x.id).filter(x=>!felder.has(x)));
 const fehlend=NB.ereignisse.filter(e=>!ereignisse.has(e));
 console.log(`  · Neon-Stadt: ${anzahl} Bot-Partien, ${ereignisse.size}/${NB.ereignisse.length} Brett-Ereignisse kamen vor, ${pokale} Pokale`);
 /* Jedes Ereignis gezielt auslösen: Spieler steht auf f4, Goldwürfel 1 → landet auf dem Ereignisfeld f5;
    der Zufallszähler wird so gewählt, dass genau dieses Ereignis gezogen wird. */
 const S0=start({brett:'neonstadt',n:4,runden:12,seed:5});const u=dran(S0);
 const andere=S0.reihenfolge.filter(x=>x!==u);
 const ausloesen=id=>{for(let z=0;z<500;z++){const r=gold(S0,1,(T,uu)=>{T.zaehler=z;T.spieler[uu].feld='f4';T.spieler[uu].taler=20;T.bank=0;
   T.spieler[andere[0]].feld='f60';T.spieler[andere[1]].feld='f101';T.spieler[andere[2]].feld='f75';T.spieler[andere[2]].taler=30});
   const e=ev(r,'brettEreignis')[0];if(e&&e.id===id)return r}return null};
 const R={};for(const id of NB.ereignisse){R[id]=ausloesen(id);pruefe(`Neon-Stadt: Ereignis ${id} kann vorkommen`,!!R[id])}
 pruefe('Neon-Stadt: in Bot-Partien oder gezielt kam jedes Ereignis vor',NB.ereignisse.every(e=>ereignisse.has(e)||R[e]),fehlend);
 const trinkAn=(r,x)=>ev(r,'trink').filter(t=>t.an===x).reduce((a,t)=>a+t.anzahl,0);
 const w=R;
 if(w.ns_tuersteher)pruefe('ns_tuersteher: Club-Meile 2 Runden gesperrt, Schlange trinkt',w.ns_tuersteher.S.sperren.f99===w.ns_tuersteher.S.runde+2&&trinkAn(w.ns_tuersteher,andere[1])===1);
 if(w.ns_polizei)pruefe('ns_polizei: Taxistand 1 Runde gesperrt, Taxi-Fahrer zahlt 3 in die Bank',w.ns_polizei.S.sperren.f69===w.ns_polizei.S.runde+1&&w.ns_polizei.S.spieler[andere[2]].taler===27&&w.ns_polizei.S.bank===3);
 if(w.ns_platzregen)pruefe('ns_platzregen: wer an der Uferpromenade steht, trinkt 2',trinkAn(w.ns_platzregen,andere[0])===2&&trinkAn(w.ns_platzregen,andere[1])===0);
 if(w.ns_happyhour)pruefe('ns_happyhour: Kneipenmeile trinkt, du verteilst',trinkAn(w.ns_happyhour,u)===1&&w.ns_happyhour.S.spieler[u].zuVerteilen>0);
 if(w.ns_taxi)pruefe('ns_taxi: 3 Taler in die Bank, dann irgendwohin',ev(w.ns_taxi,'teleport').length===1&&w.ns_taxi.S.bank===3);
 if(w.ns_letztebahn)pruefe('ns_letztebahn: landet in den Hinterhöfen',PCB.feld(NB,w.ns_letztebahn.S.spieler[u].feld).bereich==='hinterhof');
 if(w.ns_stromausfall)pruefe('ns_stromausfall: Pokal wandert',ev(w.ns_stromausfall,'pokalWandert').length===1);
 if(w.ns_karaoke)pruefe('ns_karaoke: 3 verteilen',w.ns_karaoke.S.spieler[u].zuVerteilen===3);
 if(w.ns_doener)pruefe('ns_doener: Schluckschild',w.ns_doener.S.spieler[u].schild===1);
 if(w.ns_schaufenster)pruefe('ns_schaufenster: Spiegel',w.ns_schaufenster.S.spieler[u].spiegel===1);
 if(w.ns_flohmarkt)pruefe('ns_flohmarkt: Gegenstand geschenkt',ev(w.ns_flohmarkt,'gegenstandErhalten').length===1);
 if(w.ns_rechnung)pruefe('ns_rechnung: Führender zahlt 5',w.ns_rechnung.S.spieler[u].taler>=20+5);
 if(w.ns_strassenmusik)pruefe('ns_strassenmusik: +8 Taler',w.ns_strassenmusik.S.spieler[u].taler===20+8);
 if(w.ns_aufshaus)pruefe('ns_aufshaus: alle trinken 1',S0.reihenfolge.every(x=>trinkAn(w.ns_aufshaus,x)===1));
 if(w.ns_barkeeper)pruefe('ns_barkeeper: 2 Schlucke (normal)',trinkAn(w.ns_barkeeper,u)===2);
 if(w.ns_rubbellos)pruefe('ns_rubbellos: Glücksrad',w.ns_rubbellos.S.offen&&w.ns_rubbellos.S.offen.art==='rad'&&w.ns_rubbellos.S.offen.quelle==='glueck');
 if(w.ns_scherben)pruefe('ns_scherben: Pechrad',w.ns_scherben.S.offen&&w.ns_scherben.S.offen.art==='rad'&&w.ns_scherben.S.offen.quelle==='pech');
 /* Taxi-Abkürzung: Maut 3 Taler beim Betreten; ohne 3 Taler bietet die Kreuzung das Taxi nicht an */
 {
  const r=gold(S0,1,(T,uu)=>{T.spieler[uu].feld='f13';T.spieler[uu].taler=10;T.bank=0});
  const S1=r.S;pruefe('Neon-Stadt: Kreuzung f13 bietet Altstadt und Taxi an',S1.offen&&S1.offen.art==='weg'&&S1.offen.optionen.includes('f14')&&S1.offen.optionen.includes('f69'));
  if(S1.offen&&S1.offen.art==='weg'){const r2=einE(S1,u,{art:'weg',nach:'f69'});pruefe('Neon-Stadt: Taxistand kostet 3 Taler (in die Spielhalle)',ev(r2,'maut').length===1&&r2.S.bank===3&&r2.S.spieler[u].taler===10-3+3,[r2.S.bank,r2.S.spieler[u].taler])}
  const r3=gold(S0,1,(T,uu)=>{T.spieler[uu].feld='f13';T.spieler[uu].taler=2});
  pruefe('Neon-Stadt: ohne 3 Taler kein Taxi (Kreuzung entfällt)',!(r3.S.offen&&r3.S.offen.art==='weg')&&r3.S.spieler[u].feld==='f14');
 }
}

console.log(`  · ${partien} Bot-Partien bis zum Ende gespielt`);
console.log(`${ok} Prüfungen bestanden, ${bad} fehlgeschlagen`);
process.exit(bad?1:0);
