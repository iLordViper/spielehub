/* Prüft die Spielregeln von Schätzclash.  Start:  node schaetzclash/logik.test.js
   Ohne Browser, ohne Datenbank. Eine komplette Partie wird mit drei Testspielern
   nachgespielt (Abschnitt „Ablauf“).
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
const L=require('./logik.js');
const K=L.K;
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info):''))}};
const gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* fester Zufall, damit die Prüfungen immer gleich laufen */
const zufall=(s=>()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648})(42);

/* ---------- Zahlenformat ---------- */
pruefe('Tausenderpunkte',L.formatZahl(1234567)==='1.234.567',L.formatZahl(1234567));
pruefe('Komma für Dezimal',L.formatZahl(1234.5)==='1.234,5',L.formatZahl(1234.5));
pruefe('Nachkommastellen gekürzt',L.formatZahl(3.78541)==='3,7854'&&L.formatZahl(2.5)==='2,5'&&L.formatZahl(7)==='7');
pruefe('Riesenzahl ohne Exponent',L.formatZahl(4.3e19)==='43.000.000.000.000.000.000',L.formatZahl(4.3e19));
pruefe('Jahreszahl ohne Punkt',L.formatZahl(1492,{jahr:true})==='1492');
pruefe('Keine Zahl → Strich',L.formatZahl(NaN)==='–'&&L.formatZahl(null)==='–');
pruefe('zahlWort Mio.',L.zahlWort(1390000)==='1,39 Mio.',L.zahlWort(1390000));
pruefe('zahlWort Mrd.',L.zahlWort(86e9)==='86 Mrd.',L.zahlWort(86e9));
pruefe('zahlWort Billionen',L.zahlWort(3e12)==='3 Billionen',L.zahlWort(3e12));
pruefe('zahlWort unter 1 Mio. leer',L.zahlWort(999999)==='');

/* ---------- Eingabe-Parser ---------- */
const parse=[['1.234,5',1234.5],['1234,5',1234.5],['1234.5',1234.5],['1.234',1234],['1.234.567',1234567],['12,5 Mio',12.5e6],['3 Mrd.',3e9],['12 Tsd',12000],
 ['2k',2000],[' 42 ',42],['0,5',.5],['7,',7],['abc',null],['',null],['1,2,3',null],['-5',null],['Mio',null],['1.23.4',null]];
parse.forEach(([t,w])=>pruefe('parseZahl „'+t+'“',L.parseZahl(t)===w,L.parseZahl(t)));

/* ---------- Ziffernblock ---------- */
const tipp=(...t)=>t.reduce((r,x)=>L.tippe(r,x),'');
pruefe('Ziffern hängen an',tipp('1','2','3')==='123');
pruefe('Keine führende Null',tipp('0','5')==='5');
pruefe('Komma nur einmal',tipp('1',',',',','5')==='1,5');
pruefe('Komma am Anfang wird 0,',tipp(',','5')==='0,5');
pruefe('Löschen',tipp('1','2','⌫')==='1');
pruefe('Alles löschen',tipp('1','2','C')==='');
pruefe('Tsd. multipliziert',tipp('1','2','tsd')==='12000');
pruefe('Mio. mit Komma',tipp('1',',','5','mio')==='1500000',tipp('1',',','5','mio'));
pruefe('Mrd. ohne Eingabe = 1 Mrd.',tipp('mrd')==='1000000000');
pruefe('Mrd. zweimal = Trillion',tipp('4','3','mrd','mrd')==='43000000000000000000');
pruefe('Kurzwahl über Höchstwert bleibt stehen',tipp('9','mrd','mrd','mrd')==='9000000000000000000',tipp('9','mrd','mrd','mrd'));
pruefe('Kommazahl × Tsd. ohne Rundungsfehler',tipp('0',',','3','tsd')==='300');
pruefe('Höchstens 4 Nachkommastellen',tipp('1',',','2','3','4','5','6')==='1,2345');
pruefe('Anzeige mit Punkten',L.formatEingabe('1234567,5')==='1.234.567,5');
pruefe('Anzeige Jahreszahl ohne Punkt',L.formatEingabe('1492',{jahr:true})==='1492');
pruefe('Anzeige leer',L.formatEingabe('')==='');
pruefe('Roh → Zahl → Roh',L.parseZahl(L.zahlZuRoh(1234.25))===1234.25);

/* ---------- Volltreffer-Grenze ---------- */
pruefe('genau 2 % = Volltreffer',L.istVolltreffer(102,100));
pruefe('2,1 % = kein Volltreffer',!L.istVolltreffer(102.1,100));
pruefe('2 % drunter = Volltreffer',L.istVolltreffer(98,100));
pruefe('genau getroffen',L.istVolltreffer(206,206));
pruefe('keine Zahl = kein Volltreffer',!L.istVolltreffer(null,206));
pruefe('Jahr: 2 % der Zeit bis heute',L.istVolltreffer(1500,1492,{jahr:true,bezugsjahr:2026})&&!L.istVolltreffer(1470,1492,{jahr:true,bezugsjahr:2026}));
pruefe('Jahr: junges Ereignis nur exakt',L.istVolltreffer(2007,2007,{jahr:true,bezugsjahr:2026})&&!L.istVolltreffer(2008,2007,{jahr:true,bezugsjahr:2026}));

/* ---------- Rangfolge & Gleichstände ---------- */
{
 const r=L.rangfolge({a:202,b:210,c:300,d:null,e:'x'},206);
 pruefe('Ohne Zahl kein Platz',r.length===3);
 pruefe('Gleich weit weg = gleicher Platz',r[0].platz===1&&r[1].platz===1&&r[2].platz===3,r.map(x=>x.platz));
 pruefe('Volltreffer markiert',r[0].volltreffer&&r[1].volltreffer&&!r[2].volltreffer);
 const r2=L.rangfolge({a:1,b:5,c:9,d:9},10);
 pruefe('Platz 1, 1, 3, 4',gleich(r2.map(x=>x.platz),[1,1,3,4]),r2.map(x=>[x.uid,x.platz]));
 const r3=L.rangfolge({a:.1+.2,b:.3},.4);
 pruefe('Gleichstand trotz Kommazahl-Rundung',r3[0].platz===1&&r3[1].platz===1);
}

/* ---------- Wettquoten ---------- */
{
 const q=L.wettQuoten({a:100,b:200});
 pruefe('Zwei Schätzungen: beide ×2',q.a===2&&q.b===2,q);
 const q3=L.wettQuoten({a:10,b:100,c:1e5});
 pruefe('Mitte ist Favorit, Außenseiter höher',q3.b===2&&q3.a>q3.b&&q3.c===K.QUOTE_MAX,q3);
 const q4=L.wettQuoten({a:50,b:50,c:60,d:5000});
 pruefe('Gleiche Schätzung = gleiche Quote',q4.a===q4.b,q4);
 pruefe('Quoten in 0,5er-Schritten zwischen 2 und 5',Object.values(q4).every(x=>x>=2&&x<=5&&x*2===Math.round(x*2)),q4);
 pruefe('Weniger als 2 verschiedene → keine Wettrunde',!L.wettrundeMoeglich({a:5,b:5})&&L.wettrundeMoeglich({a:5,b:6})&&!L.wettrundeMoeglich({a:5}));
 pruefe('Wette nur auf vorhandene Schätzung',L.pruefeWette({auf:'x',chips:2},{a:1})===null&&L.pruefeWette({auf:'a',chips:9},{a:1}).chips===3&&L.pruefeWette({auf:'a',chips:0},{a:1}).chips===1);
}

/* ---------- Wertung einer Frage ---------- */
{
 const w=L.wertung({schaetzungen:{a:200,b:210,c:100},wetten:{a:{auf:'b',chips:3},c:{auf:'c',chips:2},x:{auf:'b',chips:1}},antwort:206});
 const e=u=>w.liste.find(z=>z.uid===u);
 pruefe('Platz 1 bekommt 100 + Volltreffer 50',e('b').platzPunkte===100&&e('b').bonus===50,e('b'));
 pruefe('Platz 2 bekommt 70',e('a').platzPunkte===70);
 pruefe('Richtige Wette = Chips × Quote × 10',e('a').wette.richtig&&e('a').wette.gewinn===Math.round(3*w.quoten.b*10),e('a').wette);
 pruefe('Falsche Wette kostet Chips × 10',e('c').wette.gewinn===-20,e('c').wette);
 pruefe('Auch ohne eigene Schätzung wetten',e('x')&&e('x').wert===null&&e('x').wette.gewinn===Math.round(w.quoten.b*10),e('x'));
 pruefe('Gesamt = Platz + Bonus + Wette',w.liste.every(z=>z.gesamt===z.platzPunkte+z.bonus+(z.wette?z.wette.gewinn:0)));
 pruefe('Keine undefined-Werte (Firestore)',!JSON.stringify(w,(k,v)=>v===undefined?'__U__':v).includes('__U__'));
 const fin=L.wertung({schaetzungen:{a:200,b:210,c:100},wetten:{a:{auf:'b',chips:3},c:{auf:'c',chips:2}},antwort:206,finale:true});
 const f=u=>fin.liste.find(z=>z.uid===u);
 pruefe('Finale: alles doppelt',f('b').gesamt===2*e('b').gesamt&&f('a').gesamt===2*e('a').gesamt&&f('c').gesamt===2*e('c').gesamt,[f('a').gesamt,e('a').gesamt]);
 const ohne=L.wertung({schaetzungen:{a:5,b:5},wetten:{a:{auf:'b',chips:3}},antwort:6});
 pruefe('Ohne Wettrunde zählen Wetten nicht',ohne.liste.every(z=>!z.wette));
 const viele={};for(let i=0;i<9;i++)viele['s'+i]=100+i*10;
 const wv=L.wertung({schaetzungen:viele,antwort:100});
 pruefe('Platz 7+ bekommt Restpunkte',wv.liste.find(z=>z.platz===8).platzPunkte===K.REST_PUNKTE);
 const p=L.punkteAddieren({a:10,c:5},[{uid:'a',gesamt:30},{uid:'c',gesamt:-40}],['a','b','c']);
 pruefe('Punkte addieren, nie unter 0, alle Spieler da',p.a===40&&p.b===0&&p.c===0,p);
 const st=L.statsAddieren({},w.liste);
 pruefe('Statistik: abgegeben und Volltreffer',st.b.abgegeben===1&&st.b.volltreffer===1&&st.a.volltreffer===0&&!st.x,st);
}

/* ---------- Rangliste & Sieger ---------- */
pruefe('Sieger',L.sieger({a:5,b:9,c:1})==='b');
pruefe('Gleichstand oben = remis',L.sieger({a:9,b:9,c:1})==='remis');
pruefe('Rangliste mit Gleichstand',gleich(L.rangliste({a:9,b:9,c:1}).map(x=>x.platz),[1,1,3]));

/* ---------- Zahlenstrahl ---------- */
{
 const s=L.skala([10,20,30]);pruefe('Strahl linear bei engen Werten',!s.log&&s.pos(10)<s.pos(20)&&s.pos(30)<=1&&s.pos(10)>=0);
 const g=L.skala([1,1e6]);pruefe('Strahl logarithmisch bei großen Unterschieden',g.log&&Math.abs(g.pos(1000)-.5)<.01,g.pos(1000));
 const e=L.skala([5,5]);pruefe('Strahl bei gleichen Werten',Math.abs(e.pos(5)-.5)<1e-9);
 const n=L.skala([0,10]);pruefe('Strahl mit 0',!n.log&&n.pos(0)===0);
 const sp=L.spuren([.5,.52,.9,.51]);pruefe('Nahe Avatare in eigene Reihen',sp[0]!==sp[1]&&sp[2]===0,sp);
}

/* ---------- Solo-Wertung ---------- */
pruefe('Solo: Volltreffer = 100',L.soloPunkte(206,206)===100&&L.soloPunkte(210,206)===100);
pruefe('Solo: knapp daneben 95–99',L.soloPunkte(215,206)>=95&&L.soloPunkte(215,206)<=99,L.soloPunkte(215,206));
pruefe('Solo: doppelt ≈ 70',L.soloPunkte(412,206)===70,L.soloPunkte(412,206));
pruefe('Solo: halb so viel = gleich wie doppelt',L.soloPunkte(103,206)===L.soloPunkte(412,206));
pruefe('Solo: Faktor 10 = 0',L.soloPunkte(2060,206)===0&&L.soloPunkte(1,206)===0);
pruefe('Solo: 0 als Schätzung = 0 Punkte',L.soloPunkte(0,206)===0);
pruefe('Solo: Jahr in der Zukunft = 0',L.soloPunkte(2030,1900,{jahr:true,bezugsjahr:2026})===0);
pruefe('Solo: Jahr knapp',L.soloPunkte(1910,1900,{jahr:true,bezugsjahr:2026})>90);
{
 const r=L.soloVerbuchen({rekord:500,fragen:3},[{punkte:100,volltreffer:true},{punkte:450,volltreffer:false}]);
 pruefe('Solo: neuer Rekord',r.neuerRekord&&r.stand.rekord===550&&r.stand.fragen===5&&r.stand.volltreffer===1);
 pruefe('Solo: keine Münzen, keine Hub-Punkte',r.stand.muenzen===0&&r.stand.punkte===0);
 const r2=L.soloVerbuchen(r.stand,[{punkte:10}]);
 pruefe('Solo: schlechter = Rekord bleibt',!r2.neuerRekord&&r2.stand.rekord===550);
}

/* ---------- Verbuchen nur einmal ---------- */
{
 const R={id:'p1',status:'fertig',players:['a','b'],punkte:{a:900,b:300},winner:'a',stats:{a:{abgegeben:7,volltreffer:2},b:{abgegeben:6,volltreffer:0}}};
 const v1=L.verbuchen({},R,'a');
 pruefe('Sieger: 5 Münzen, 1 Sieg',v1.erg.coins===5&&v1.stand.siege===1&&v1.stand.spiele===1,v1.erg);
 pruefe('Hub-Punkte 30 + Punkte/20',v1.erg.hub===30+45&&v1.stand.punkte===75);
 pruefe('Volltreffer und Fragen gezählt',v1.stand.volltreffer===2&&v1.stand.fragen===7);
 pruefe('Zweites Mal wird nicht gezählt',L.verbuchen(v1.stand,R,'a')===null);
 const vb=L.verbuchen({},R,'b');pruefe('Verlierer: 1 Münze',vb.erg.coins===1&&vb.stand.siege===0);
 pruefe('Remis: alle 1 Münze',L.verbuchen({},{...R,winner:'remis'},'a').erg.coins===1);
 pruefe('Nicht fertig = nichts',L.verbuchen({},{...R,status:'laeuft'},'a')===null);
 pruefe('Allein = nichts',L.verbuchen({},{...R,players:['a']},'a')===null);
 pruefe('Fremde Partie = nichts',L.verbuchen({},R,'z')===null);
 pruefe('Hub-Punkte höchstens 120, mindestens 30',L.hubPunkte(99999)===120&&L.hubPunkte(0)===30&&L.hubPunkte(-50)===30);
 let st={gezaehlt:Array.from({length:60},(_,i)=>'alt'+i)};st=L.verbuchen(st,R,'a').stand;
 pruefe('gezaehlt auf 50 gekürzt',st.gezaehlt.length===50&&st.gezaehlt[49]==='p1');
}

/* ---------- Leiterwechsel ---------- */
{
 const R={host:'a',leiter:'a',players:['a','b','c'],weg:[],status:'laeuft',phaseBis:1000};
 pruefe('Leitung bleibt, solange pünktlich',L.leiterSoll(R,15000)==='a');
 pruefe('Leitung 20 s überfällig → nächster',L.leiterSoll(R,21001+1000)==='b');
 pruefe('Leitung weg → erster aktiver',L.leiterSoll({...R,weg:['a']},500)==='b');
 pruefe('Ohne leiter-Feld zählt host',L.leiterSoll({...R,leiter:undefined},500)==='a');
 pruefe('Übernahme nur für den Richtigen',L.leiterUebernahme({...R,weg:['a']},'c',500)===null);
 const u=L.leiterUebernahme({...R,weg:['a']},'b',500);
 pruefe('Übernahme setzt leiter',u&&u.leiter==='b',u);
 const u2=L.leiterUebernahme(R,'b',30000);
 pruefe('Übernahme zieht phaseBis auf jetzt',u2&&u2.phaseBis===1000);
 const nach={...R,...u2};
 pruefe('Nach Übernahme kein Hin und Her',L.leiterSoll(nach,30000)==='b'||L.leiterSoll(nach,30000)==='a'?L.leiterSoll({...nach,phaseBis:30000},30500)==='b':false);
 pruefe('Allein übrig: keine Übernahme durch sich selbst',L.leiterSoll({...R,players:['a'],phaseBis:0},99999)==='a');
}

/* ---------- Ablauf einer Partie (Spielleitung) ---------- */
{
 const frage={antwort:206,jahr:false};const fragen=['f1','f2'];
 let R={id:'x',host:'a',leiter:'a',players:['a','b','c'],weg:[],status:'lobby',einst:{zeit:30}};
 let t=0;const auf=p=>{R={...R,...p}};
 auf(L.startPatch(R,fragen,t));
 pruefe('Start: Phase frage, Punkte 0',R.phase==='frage'&&R.nr===0&&R.punkte.b===0&&R.phaseBis===2500+30000);
 pruefe('Nicht fällig vor Ablauf',!L.phaseFaellig(R,1000));
 R.abgabe={a:'0-s',b:'0-s'};pruefe('Nicht fällig, solange einer fehlt',!L.phaseFaellig(R,1000));
 R.abgabe.c='0-s';pruefe('Fällig, wenn alle abgegeben',L.phaseFaellig(R,1000));
 const akt={a:{nr:0,wert:200},b:{nr:0,wert:250},c:{nr:0,wert:100},z:{nr:0,wert:206}};
 auf(L.regieSchritt(R,t=2000,{aktionen:akt,frage}));
 pruefe('Weiter zur Wettrunde mit offenen Schätzungen',R.phase==='wetten'&&R.schaetzungen.a===200&&!('z' in R.schaetzungen)&&R.quoten.a===2,R);
 pruefe('Wettrunde fällig nach Ablauf',L.phaseFaellig(R,R.phaseBis+1));
 const akt2={...akt,a:{...akt.a,wnr:0,auf:'a',chips:3},b:{...akt.b,wnr:0,auf:'c',chips:2},c:{...akt.c,wnr:-1,auf:'a',chips:3}};
 auf(L.regieSchritt(R,t=30000,{aktionen:akt2,frage}));
 const e=u=>R.ergebnis.liste.find(x=>x.uid===u);
 pruefe('Auflösung mit Ergebnis',R.phase==='aufloesung'&&R.ergebnis.nr===0&&R.ergebnis.sieger[0]==='a');
 pruefe('Alte Wette (andere Frage) zählt nicht',!e('c').wette);
 pruefe('Punkte im Raum',R.punkte.a===e('a').gesamt&&R.punkte.b===Math.max(0,e('b').gesamt));
 pruefe('Weiter-Knopf nur in Auflösung/Zwischenstand',L.phaseFaellig(R,30001,true)&&!L.phaseFaellig({...R,phase:'frage',abgabe:{}},30001,true));
 auf(L.regieSchritt(R,t=42000,{}));pruefe('Dann Zwischenstand',R.phase==='stand');
 auf(L.regieSchritt(R,t=48000,{}));pruefe('Dann nächste Frage',R.phase==='frage'&&R.nr===1&&!R.ergebnis&&gleich(R.schaetzungen,{}));
 /* Finale: nur eine Schätzung → keine Wettrunde, doppelte Punkte */
 const vorher={...R.punkte};
 auf(L.regieSchritt(R,t=90000,{aktionen:{a:{nr:1,wert:206}},frage}));
 pruefe('Eine Schätzung → direkt Auflösung',R.phase==='aufloesung');
 pruefe('Finale doppelt',R.ergebnis.faktor===2&&R.punkte.a-vorher.a===2*(100+50),[R.punkte.a,vorher.a]);
 pruefe('Ohne Schätzung keine Punkte',R.punkte.b===vorher.b);
 auf(L.regieSchritt(R,t=91000,{}));auf(L.regieSchritt(R,t=97000,{}));
 pruefe('Partie fertig mit Sieger',R.status==='fertig'&&R.winner==='a',R.winner);
 pruefe('Statistik über die Partie',R.stats.a.abgegeben===2&&R.stats.a.volltreffer===1&&R.stats.b.abgegeben===1,R.stats);
 pruefe('Nach Ende nichts mehr fällig',!L.phaseFaellig(R,999999));
 pruefe('Weggegangene müssen nicht abgeben',L.alleAbgegeben({players:['a','b'],weg:['b'],nr:0,abgabe:{a:'0-s'}},'s'));
}

/* ---------- Raum-Code & Fragenauswahl ---------- */
{
 const codes=Array.from({length:500},()=>L.neuerCode(zufall));
 pruefe('Code: 4 Großbuchstaben ohne I, O, 0, 1',codes.every(c=>/^[A-HJ-NP-Z]{4}$/.test(c)),codes.find(c=>!/^[A-HJ-NP-Z]{4}$/.test(c)));
 const alle=[];['k1','k2','k3'].forEach(k=>{for(let i=0;i<10;i++)alle.push({id:k+'-'+i,kat:k})});
 const w=L.waehleFragen(alle,['k1','k2'],7,zufall);
 pruefe('Fragenauswahl: Anzahl',w.length===7);
 pruefe('Fragenauswahl: nur gewählte Kategorien',w.every(id=>!id.startsWith('k3')));
 pruefe('Fragenauswahl: keine doppelt',new Set(w).size===7);
 pruefe('Fragenauswahl: Kategorien wechseln sich ab',w.every((id,i)=>i===0||id.slice(0,2)!==w[i-1].slice(0,2)),w);
 const verm=alle.filter(f=>f.kat==='k1').slice(0,8).map(f=>f.id);
 const w2=L.waehleFragen(alle,['k1'],5,zufall,verm);
 pruefe('Kürzlich gespielte erst zuletzt',w2.slice(0,2).every(id=>!verm.includes(id))&&w2.length===5,w2);
 pruefe('Leere Kategorienliste = alle',L.waehleFragen(alle,[],30,zufall).length===30);
 pruefe('Mischen behält alle',L.mischen([1,2,3,4],zufall).sort().join()==='1,2,3,4');
 pruefe('Namenszahl fest',L.namensZahl('Kai')===L.namensZahl('Kai')&&L.namensZahl('Kai')!==L.namensZahl('Max'));
}

console.log(`\nlogik.test.js: ${ok} Prüfungen ok, ${bad} Fehler`);
process.exit(bad?1:0);
