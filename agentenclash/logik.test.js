/* Prüft die Spielregeln von Agentenclash.  Start:  node agentenclash/logik.test.js
   Geprüft: Rollenverteilung, Anklage & Abstimmung, Ort raten, Schlussabstimmung,
   Punkte, Phasen der Spielleitung (takt), Leiterwechsel, Verbuchen genau einmal,
   und eine komplette simulierte Partie mit 5 Runden.
   So fügst du eine Prüfung hinzu: pruefe('Name', bedingung, 'Zusatzinfo bei Fehler'). */
const L=require('./logik.js');
const I=require('./inhalte.js');
let ok=0,bad=0;
const pruefe=(name,bed,info)=>{if(bed)ok++;else{bad++;console.log('FEHLER '+name+(info!==undefined?': '+JSON.stringify(info):''))}};
/* Fester Zufall, damit die Tests immer gleich laufen. */
const zufall=seed=>()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296};
const SP=n=>Array.from({length:n},(_,i)=>'s'+(i+1));
const ORT=I.ort('raumstation');
const raum=(n,extra)=>({id:'r1',host:'s1',leiter:'s1',players:SP(n),weg:[],status:'laeuft',einst:{runden:5,minuten:7,agenten:1,pakete:['alltag']},runde:1,punkte:{},verlauf:[],benutzt:[],...extra});

/* ---------- Allgemein ---------- */
{
 const z=zufall(1);const codes=Array.from({length:300},()=>L.neuerCode(z));
 pruefe('Code 4 Großbuchstaben',codes.every(c=>/^[A-Z]{4}$/.test(c)),codes[0]);
 pruefe('Code ohne I und O',codes.every(c=>!/[IO]/.test(c)));
 pruefe('Agenten: 7 Spieler, Wunsch 2 → 1',L.agentenAnzahl(7,2)===1);
 pruefe('Agenten: 8 Spieler, Wunsch 2 → 2',L.agentenAnzahl(8,2)===2);
 pruefe('Agenten: 12 Spieler, Wunsch 1 → 1',L.agentenAnzahl(12,1)===1);
 pruefe('aktive ohne weg',JSON.stringify(L.aktive({players:['a','b','c'],weg:['b']}))==='["a","c"]');
}

/* ---------- Rollenverteilung ---------- */
{
 const z=zufall(7);
 for(const n of [3,5,8,10,16]){
  for(const anz of [1,2]){
   const sp=SP(n);const v=L.verteilen(sp,ORT,L.agentenAnzahl(n,anz),z);
   const soll=L.agentenAnzahl(n,anz);
   pruefe(`${n} Spieler/${anz}: Anzahl Agenten`,v.agenten.length===soll,v.agenten);
   pruefe(`${n} Spieler/${anz}: jeder hat Eintrag`,sp.every(p=>p in v.rollen));
   pruefe(`${n} Spieler/${anz}: Agenten ohne Rolle`,v.agenten.every(a=>v.rollen[a]===null));
   const andere=sp.filter(p=>!v.agenten.includes(p));
   pruefe(`${n} Spieler/${anz}: alle anderen mit Rolle vom Ort`,andere.every(p=>ORT.rollen.includes(v.rollen[p])));
   const r=andere.map(p=>v.rollen[p]);
   if(andere.length<=ORT.rollen.length)pruefe(`${n} Spieler/${anz}: Rollen verschieden`,new Set(r).size===r.length,r);
  }
 }
 /* Agent wechselt zufällig: über viele Runden ist jeder mal dran, nie zweimal hintereinander derselbe (bei 1 Agent) */
 const sp=SP(5);const zaehl={};let letzte=null,gleich=0;
 for(let i=0;i<300;i++){const v=L.verteilen(sp,ORT,1,z,letzte);const a=v.agenten[0];zaehl[a]=(zaehl[a]||0)+1;if(letzte&&letzte[0]===a)gleich++;letzte=v.agenten}
 pruefe('jeder war mal Agent',sp.every(p=>zaehl[p]>20),zaehl);
 pruefe('nie zweimal hintereinander derselbe Agent',gleich===0,gleich);
 /* neueRunde: Geheimakten und öffentliches Patch */
 const R=raum(6,{runde:0,benutzt:['supermarkt']});const orte=I.orteVon(['alltag']);
 const nr=L.neueRunde(R,{orte,codewoerter:I.CODEWOERTER},zufall(3),1000);
 pruefe('neueRunde: Runde 1',nr.patch.runde===1&&nr.wissen.runde===1);
 pruefe('neueRunde: Phase karten',nr.patch.phase==='karten'&&nr.patch.phaseBis===1000+L.ZEITEN.karten);
 pruefe('neueRunde: Ort aus Paket, nicht benutzt',nr.wissen.ortId!=='supermarkt'&&orte.some(o=>o.id===nr.wissen.ortId));
 pruefe('neueRunde: Geheimakte für jeden',R.players.every(p=>nr.geheim[p]&&nr.geheim[p].runde===1));
 pruefe('neueRunde: Agent kennt Ort nicht',nr.wissen.agenten.every(a=>nr.geheim[a].agent&&nr.geheim[a].ort===null&&nr.geheim[a].rolle===null));
 pruefe('neueRunde: Dorf kennt Ort + Rolle',R.players.filter(p=>!nr.wissen.agenten.includes(p)).every(p=>nr.geheim[p].ort.id===nr.wissen.ortId&&nr.geheim[p].rolle));
 pruefe('neueRunde: Starter ist Mitspieler',R.players.includes(nr.patch.starter));
 const oeffentlich=JSON.stringify(nr.patch);
 pruefe('neueRunde: Ort NICHT im Raum-Patch',!oeffentlich.includes(nr.wissen.ortId)&&!oeffentlich.includes(nr.wissen.ortName));
 pruefe('neueRunde: Agenten NICHT im Raum-Patch',!('agenten' in nr.patch)&&!oeffentlich.includes('"agent"'));
 pruefe('neueRunde: agentenZahl öffentlich',nr.patch.agentenZahl===1);
 const R8=raum(9,{runde:0,einst:{runden:5,minuten:7,agenten:2,pakete:['alltag']}});
 pruefe('neueRunde: ab 8 mit Wunsch 2 → 2 Agenten',L.neueRunde(R8,{orte},zufall(5),0).wissen.agenten.length===2);
 /* Alle Orte benutzt → trotzdem ein Ort */
 const Ralle=raum(4,{runde:3,benutzt:orte.map(o=>o.id)});
 pruefe('neueRunde: alle benutzt → nimmt trotzdem einen',!!L.neueRunde(Ralle,{orte},zufall(9),0).wissen.ortId);
}

/* ---------- Anklage ---------- */
{
 const R=raum(5,{phase:'fragen',phaseBis:100000,angeklagt:[]});
 pruefe('Anklage nur in Fragerunde',L.anklageStarten({...R,phase:'karten'},'s1','s2',0).fehler==='phase');
 pruefe('Anklage nicht gegen sich selbst',L.anklageStarten(R,'s1','s1',0).fehler==='selbst');
 pruefe('Anklage nicht gegen Abwesende',L.anklageStarten({...R,weg:['s3']},'s1','s3',0).fehler==='spieler');
 pruefe('Anklage nur einmal pro Runde',L.anklageStarten({...R,angeklagt:['s1']},'s1','s2',0).fehler==='verbraucht');
 pruefe('Anklage nicht wenn Zeit um',L.anklageStarten(R,'s1','s2',200000).fehler==='zeit');
 const a=L.anklageStarten(R,'s1','s2',40000);
 pruefe('Anklage startet',a.patch&&a.patch.phase==='anklage'&&a.patch.anklage.gegen==='s2');
 pruefe('Anklage: Uhr angehalten (rest)',a.patch.rest===60000);
 pruefe('Anklage: Ankläger stimmt automatisch Ja',a.patch.anklage.stimmen.s1===true);
 pruefe('Anklage: verbraucht vermerkt',a.patch.angeklagt.includes('s1'));
 const akt=SP(5);
 let st=L.anklageStand({gegen:'s2',stimmen:{s1:true,s3:true}},akt);
 pruefe('Stand: Angeklagter stimmt nicht mit',!st.waehler.includes('s2')&&st.waehler.length===4);
 pruefe('Stand: offen',!st.fertig&&st.offen.length===2);
 st=L.anklageStand({gegen:'s2',stimmen:{s1:true,s3:true,s4:true,s5:true}},akt);
 pruefe('Stand: einstimmig',st.einstimmig&&st.fertig);
 st=L.anklageStand({gegen:'s2',stimmen:{s1:true,s3:true,s4:false}},akt);
 pruefe('Stand: ein Nein = abgelehnt',st.abgelehnt&&!st.einstimmig&&st.fertig);
 st=L.anklageStand({gegen:'s2',stimmen:{s1:true,s3:true,s4:true}},['s1','s2','s3','s4']);
 pruefe('Stand: Abwesende zählen nicht',st.einstimmig);
 pruefe('darfStimmen: Angeklagter nicht',!L.darfStimmen({...R,phase:'anklage',anklage:{gegen:'s2'}},'s2'));
 pruefe('darfStimmen: andere ja',L.darfStimmen({...R,phase:'anklage',anklage:{gegen:'s2'}},'s3'));
}

/* ---------- Ergebnisse & Punkte ---------- */
{
 const akt=SP(5),ag=['s2'];const P=L.PUNKTE;
 let e=L.rundenErgebnis({grund:'anklage',agenten:ag,aktive:akt,anklaeger:'s1',angeklagter:'s2'});
 pruefe('Anklage trifft Agent → Dorf',e.sieger==='dorf'&&e.grund==='enttarnt');
 pruefe('Punkte: Ankläger dorf+anklaeger',e.punkte.s1===P.dorf+P.anklaeger,e.punkte);
 pruefe('Punkte: anderes Dorf +dorf',e.punkte.s3===P.dorf&&e.punkte.s4===P.dorf);
 pruefe('Punkte: Agent 0',e.punkte.s2===0);
 pruefe('Helfer: alle aus dem Dorf',e.helfer.length===4&&!e.helfer.includes('s2'));
 e=L.rundenErgebnis({grund:'anklage',agenten:ag,aktive:akt,anklaeger:'s1',angeklagter:'s3'});
 pruefe('Fehlanklage → Agent',e.sieger==='agent'&&e.grund==='fehlanklage'&&e.punkte.s2===P.agentGewinnt&&e.punkte.s1===0);
 e=L.rundenErgebnis({grund:'ort',agenten:ag,aktive:akt,tippOrt:'raumstation',ortId:'raumstation',tippVon:'s2'});
 pruefe('Ort richtig → Agent +4',e.sieger==='agent'&&e.grund==='ortRichtig'&&e.punkte.s2===P.agentGewinnt);
 e=L.rundenErgebnis({grund:'ort',agenten:ag,aktive:akt,tippOrt:'zoo',ortId:'raumstation',tippVon:'s2'});
 pruefe('Ort falsch → Dorf',e.sieger==='dorf'&&e.grund==='ortFalsch'&&e.punkte.s2===0&&e.punkte.s1===P.dorf&&e.helfer.length===0);
 /* Schlussabstimmung */
 const m=L.schlussMehrheit({s1:'s2',s3:'s2',s4:'s1',s2:'s1',s5:'s2'},akt);
 pruefe('Mehrheit eindeutig',m.verdacht==='s2'&&m.zahl.s2===3);
 pruefe('Gleichstand → keiner',L.schlussMehrheit({s1:'s2',s3:'s4',s2:'s1',s4:'s1',s5:'s2'},akt).verdacht===null);
 pruefe('Stimme für sich selbst zählt nicht',L.schlussMehrheit({s1:'s1'},akt).verdacht===null);
 pruefe('Stimme von Abwesenden zählt nicht',L.schlussMehrheit({x9:'s3'},akt).verdacht===null);
 e=L.rundenErgebnis({grund:'schluss',agenten:ag,aktive:akt,stimmen:{s1:'s2',s3:'s2',s4:'s1',s2:'s1',s5:'s2'}});
 pruefe('Schluss trifft Agent → Dorf',e.sieger==='dorf'&&e.grund==='entdeckt');
 pruefe('Schluss: Treffer +1 extra',e.punkte.s1===P.dorf+P.treffer&&e.punkte.s4===P.dorf,e.punkte);
 pruefe('Schluss: Helfer = richtig getippt',JSON.stringify(e.helfer.sort())==='["s1","s3","s5"]',e.helfer);
 e=L.rundenErgebnis({grund:'schluss',agenten:ag,aktive:akt,stimmen:{s1:'s3',s2:'s3',s4:'s3'}});
 pruefe('Schluss daneben → Agent unentdeckt',e.sieger==='agent'&&e.grund==='unentdeckt'&&e.punkte.s2===P.agentGewinnt);
 e=L.rundenErgebnis({grund:'schluss',agenten:ag,aktive:akt,stimmen:{}});
 pruefe('Keine Stimmen → Agent',e.sieger==='agent');
 /* Zwei Agenten */
 e=L.rundenErgebnis({grund:'ort',agenten:['s2','s4'],aktive:akt,tippOrt:'raumstation',ortId:'raumstation'});
 pruefe('2 Agenten: beide bekommen Punkte',e.punkte.s2===P.agentGewinnt&&e.punkte.s4===P.agentGewinnt);
 e=L.rundenErgebnis({grund:'anklage',agenten:['s2','s4'],aktive:akt,anklaeger:'s4',angeklagter:'s2'});
 pruefe('2 Agenten: Agent klagt Agent an → Dorf, kein Bonus',e.sieger==='dorf'&&e.punkte.s4===0&&e.punkte.s1===P.dorf);
 /* Partiesieger */
 pruefe('Sieger eindeutig',L.partieSieger({a:5,b:3,c:1},['a','b','c'])==='a');
 pruefe('Sieger Gleichstand → remis',L.partieSieger({a:5,b:5,c:1},['a','b','c'])==='remis');
 pruefe('Sieger: Abwesende zählen nicht',L.partieSieger({a:9,b:5,c:1},['b','c'])==='b');
 /* aufloesungPatch */
 const R=raum(5,{runde:2,punkte:{s1:3,s2:1},verlauf:[{runde:1}],benutzt:['zoo']});
 const w={runde:2,ortId:'raumstation',ortName:'Raumstation',ortEmoji:'🛰️',agenten:['s2'],rollen:{s1:'Funkerin',s2:null}};
 const pa=L.aufloesungPatch(R,w,L.rundenErgebnis({grund:'anklage',agenten:['s2'],aktive:akt,anklaeger:'s1',angeklagter:'s2'}),5000);
 pruefe('Auflösung: Punkte addiert',pa.punkte.s1===3+P.dorf+P.anklaeger&&pa.punkte.s2===1,pa.punkte);
 pruefe('Auflösung: Ort jetzt öffentlich',pa.ergebnis.ort.name==='Raumstation'&&pa.ergebnis.rollen.s1==='Funkerin');
 pruefe('Auflösung: Verlauf + benutzt',pa.verlauf.length===2&&pa.benutzt.join()==='zoo,raumstation');
 pruefe('Auflösung: Anklage weg',pa.anklage===null&&pa.phase==='aufloesung');
}

/* ---------- Spielleitung (takt) ---------- */
{
 const w={runde:1,ortId:'zoo',ortName:'Zoo',ortEmoji:'🦁',agenten:['s3'],rollen:{}};
 const R=raum(5,{phase:'karten',phaseBis:30000,bereit:[]});
 pruefe('takt: ohne Lösung → wissenFehlt',L.takt(R,null,0).art==='wissenFehlt');
 pruefe('takt: karten läuft',L.takt(R,w,1000)===null);
 let t=L.takt({...R,bereit:SP(5)},w,1000);
 pruefe('takt: alle bereit → fragen',t.art==='patch'&&t.patch.phase==='fragen'&&t.patch.phaseBis===1000+7*60000);
 t=L.takt(R,w,30001);pruefe('takt: Kartenzeit um → fragen',t.patch.phase==='fragen');
 const F={...R,phase:'fragen',phaseBis:500000};
 pruefe('takt: Fragerunde läuft',L.takt(F,w,1000)===null);
 t=L.takt(F,w,500000);pruefe('takt: Zeit um → abstimmung',t.patch.phase==='abstimmung'&&t.patch.phaseBis===500000+L.ZEITEN.abstimmung);
 t=L.takt({...F,ortTipp:{von:'s3',ort:'zoo',ts:1}},w,2000);
 pruefe('takt: Agent rät richtig → Auflösung, Agent gewinnt',t.patch.phase==='aufloesung'&&t.patch.ergebnis.grund==='ortRichtig');
 t=L.takt({...F,ortTipp:{von:'s1',ort:'zoo',ts:1}},w,2000);
 pruefe('takt: Ort-Tipp von Nicht-Agent wird verworfen',t.patch.ortTipp===null&&!t.patch.phase);
 /* Anklage */
 const A0={...F,phase:'anklage',phaseBis:40000,rest:90000,anklage:{von:'s1',gegen:'s3',stimmen:{s1:true}}};
 pruefe('takt: Anklage offen',L.takt(A0,w,1000)===null);
 t=L.takt({...A0,anklage:{...A0.anklage,stimmen:{s1:true,s2:true,s4:true,s5:true}}},w,1000);
 pruefe('takt: einstimmig gegen Agent → Dorf',t.patch.phase==='aufloesung'&&t.patch.ergebnis.sieger==='dorf'&&t.patch.ergebnis.grund==='enttarnt');
 t=L.takt({...A0,anklage:{von:'s1',gegen:'s2',stimmen:{s1:true,s3:true,s4:true,s5:true}}},w,1000);
 pruefe('takt: einstimmig gegen Unschuldigen → Agent',t.patch.ergebnis.sieger==='agent'&&t.patch.ergebnis.grund==='fehlanklage');
 t=L.takt({...A0,anklage:{...A0.anklage,stimmen:{s1:true,s2:false}}},w,1000);
 pruefe('takt: Nein → zurück zur Fragerunde mit Restzeit',t.patch.phase==='fragen'&&t.patch.phaseBis===1000+90000&&t.patch.abgelehnt.gegen==='s3'&&t.patch.anklage===null);
 t=L.takt({...A0,rest:1000},w,40000);
 pruefe('takt: Abstimmzeit um → abgelehnt, mindestens 8 s Rest',t.patch.phase==='fragen'&&t.patch.phaseBis===40000+L.ZEITEN.minRest);
 /* Schlussabstimmung */
 const S={...F,phase:'abstimmung',phaseBis:60000,gewaehlt:['s1','s2']};
 pruefe('takt: Abstimmung offen',L.takt(S,w,1000)===null);
 pruefe('takt: alle gewählt → stimmenHolen',L.takt({...S,gewaehlt:SP(5)},w,1000).art==='stimmenHolen');
 pruefe('takt: Abstimmzeit um → stimmenHolen',L.takt(S,w,60000).art==='stimmenHolen');
 const sp=L.schlussPatch(S,w,{s1:'s3',s2:'s3',s4:'s3'},1000);
 pruefe('schlussPatch: Mehrheit trifft Agent',sp.ergebnis.sieger==='dorf'&&sp.ergebnis.verdacht==='s3');
 /* Agent geht → Runde ohne Punkte */
 t=L.takt({...F,weg:['s3']},w,1000);
 pruefe('takt: Agent weg → Auflösung ohne Punkte',t.patch.phase==='aufloesung'&&t.patch.ergebnis.grund==='agentWeg'&&Object.values(t.patch.ergebnis.punkte).every(n=>n===0));
 /* Zu wenige Spieler */
 t=L.takt({...F,weg:['s1','s2','s4']},w,1000);
 pruefe('takt: unter 3 Spieler → fertig',t.patch.status==='fertig');
 /* Auflösung → nächste Runde / Ende */
 const U={...F,phase:'aufloesung',phaseBis:5000,runde:2,punkte:{s1:4}};
 pruefe('takt: Auflösung läuft',L.takt(U,w,1000)===null);
 pruefe('takt: Auflösung vorbei → neueRunde',L.takt(U,w,5000).art==='neueRunde');
 t=L.takt({...U,runde:5},w,5000);
 pruefe('takt: letzte Runde → fertig mit Sieger',t.patch.status==='fertig'&&t.patch.winner==='s1');
 pruefe('takt: nicht laufend → null',L.takt({...F,status:'lobby'},w,0)===null);
}

/* ---------- Leiterwechsel ---------- */
{
 const R=raum(5,{phase:'fragen',phaseBis:100000,leiter:'s1'});
 pruefe('Leitung da → keiner übernimmt',SP(5).every(p=>!L.sollUebernehmen(R,p,50000)));
 pruefe('Leiter selbst übernimmt nie',!L.sollUebernehmen({...R,weg:[]},'s1',999999));
 const W={...R,weg:['s1']};
 pruefe('Leiter weg → erster Aktiver übernimmt',L.sollUebernehmen(W,'s2',50000)&&!L.sollUebernehmen(W,'s3',50000));
 pruefe('Leiter weg → Abwesender übernimmt nie',!L.sollUebernehmen({...W,weg:['s1','s2']},'s2',50000)&&L.sollUebernehmen({...W,weg:['s1','s2']},'s3',50000));
 pruefe('Leiter hängt, noch nicht 20 s → keiner',SP(5).every(p=>!L.sollUebernehmen(R,p,100000+19999)));
 pruefe('Leiter hängt 20 s → nächster nach ihm',L.sollUebernehmen(R,'s2',120000)&&!L.sollUebernehmen(R,'s3',120000));
 pruefe('Leiter hängt 40 s → übernächster',L.sollUebernehmen(R,'s3',140000)&&!L.sollUebernehmen(R,'s2',140000));
 const R4={...R,leiter:'s4'};
 pruefe('Reihe ab Leiter rundherum',L.sollUebernehmen(R4,'s5',120000)&&L.sollUebernehmen(R4,'s1',140000));
 pruefe('Ort-Tipp unbeantwortet 20 s → Übernahme',L.sollUebernehmen({...R,ortTipp:{von:'s3',ort:'zoo',ts:10000}},'s2',30000));
 pruefe('Lobby → keine Übernahme',!L.sollUebernehmen({...R,status:'lobby',weg:['s1']},'s2',50000));
 pruefe('ohne leiter-Feld gilt host',L.sollUebernehmen({...R,leiter:undefined,weg:['s1']},'s2',0));
}

/* ---------- Verbuchen ---------- */
{
 const R={id:'p1',status:'fertig',players:['a','b','c'],weg:[],winner:'a',punkte:{a:9,b:4,c:1},
  verlauf:[{runde:1,agenten:['a'],sieger:'agent',grund:'unentdeckt',helfer:[]},{runde:2,agenten:['b'],sieger:'dorf',grund:'enttarnt',helfer:['a','c']},{runde:3,agenten:['a'],sieger:'dorf',grund:'entdeckt',helfer:['c']}]};
 let v=L.verbuche(null,R,'a');
 pruefe('Verbuchen: Sieger 5 Münzen',v.erg.coins===L.MUENZEN.sieg&&v.stand.muenzen===5&&v.stand.siege===1);
 pruefe('Verbuchen: Hub-Punkte 30..120',v.erg.pts===L.hubPunkte(9)&&v.erg.pts>=30&&v.erg.pts<=120);
 pruefe('Verbuchen: alsAgent / agentSiege / enttarnt',v.stand.alsAgent===2&&v.stand.agentSiege===1&&v.stand.enttarnt===1,v.stand);
 pruefe('Verbuchen: spiele + gezaehlt',v.stand.spiele===1&&v.stand.gezaehlt.includes('p1'));
 pruefe('Verbuchen: nur einmal',L.verbuche(v.stand,R,'a')===null);
 const vb=L.verbuche({punkte:100,muenzen:7,gezaehlt:['x']},R,'b');
 pruefe('Verbuchen: Verlierer 1 Münze, alter Stand bleibt',vb.erg.coins===1&&vb.stand.muenzen===8&&vb.stand.punkte===100+L.hubPunkte(4)&&vb.stand.siege===0);
 pruefe('Verbuchen: Pflichtfelder vorhanden',['punkte','muenzen','siege','spiele','alsAgent','agentSiege','enttarnt'].every(k=>typeof vb.stand[k]==='number'));
 pruefe('Verbuchen: nicht fertig → nichts',L.verbuche(null,{...R,status:'laeuft'},'a')===null);
 pruefe('Verbuchen: fremde Partie → nichts',L.verbuche(null,R,'zz')===null);
 pruefe('Verbuchen: gegangen → nichts',L.verbuche(null,{...R,weg:['c']},'c')===null);
 pruefe('Verbuchen: remis → kein Sieg',L.verbuche(null,{...R,winner:'remis'},'a').erg.sieg===false);
 pruefe('Verbuchen: ohne gespielte Runde → nichts',L.verbuche(null,{...R,verlauf:[{grund:'agentWeg',agenten:['a']}]},'a')===null);
 let st=null;for(let i=0;i<60;i++){const r=L.verbuche(st,{...R,id:'p'+i},'a');st=r.stand}
 pruefe('Verbuchen: gezaehlt höchstens 50',st.gezaehlt.length===50&&st.spiele===60);
 pruefe('hubPunkte Grenzen',L.hubPunkte(0)===30&&L.hubPunkte(100)===120);
}

/* ---------- Komplette Partie (simuliert wie die Spielleitung) ---------- */
{
 const z=zufall(42);const orte=I.orteVon(I.standardPakete());
 let R={id:'sim',host:'s1',leiter:'s1',players:SP(6),weg:[],status:'lobby',einst:{runden:5,minuten:7,agenten:1,pakete:I.standardPakete()}};
 let jetzt=0,wissen=null,schritte=0;const geheimAlle={};
 R={...R,...L.startFelder(R,jetzt)};
 const nr=L.neueRunde(R,{orte,codewoerter:I.CODEWOERTER},z,jetzt);R={...R,...nr.patch};wissen=nr.wissen;geheimAlle[1]=nr.geheim;
 while(R.status==='laeuft'&&schritte<500){
  schritte++;jetzt+=1000;
  /* Spieler handeln je nach Phase */
  if(R.phase==='karten')R={...R,bereit:L.aktive(R)};
  if(R.phase==='fragen'&&R.runde===2&&!R.angeklagt.length){const a=L.anklageStarten(R,L.aktive(R).find(p=>!wissen.agenten.includes(p)),wissen.agenten[0],jetzt);if(a.patch)R={...R,...a.patch}}
  if(R.phase==='anklage'){const st={...R.anklage.stimmen};L.aktive(R).forEach(p=>{if(p!==R.anklage.gegen)st[p]=true});R={...R,anklage:{...R.anklage,stimmen:st}}}
  if(R.phase==='fragen'&&R.runde===3&&!R.ortTipp)R={...R,ortTipp:{von:wissen.agenten[0],ort:wissen.ortId,ts:jetzt}};
  if(R.phase==='fragen'&&(R.runde===1||R.runde>=4))jetzt=R.phaseBis;
  const t=L.takt(R,wissen,jetzt);if(!t)continue;
  if(t.art==='patch')R={...R,...t.patch};
  else if(t.art==='stimmenHolen'){const st={};L.aktive(R).forEach(p=>{st[p]=R.runde===1?wissen.agenten[0]:L.aktive(R).find(q=>q!==p&&!wissen.agenten.includes(q))});R={...R,...L.schlussPatch(R,wissen,st,jetzt)}}
  else if(t.art==='neueRunde'){const n=L.neueRunde(R,{orte,codewoerter:I.CODEWOERTER},z,jetzt);R={...R,...n.patch};wissen=n.wissen;geheimAlle[R.runde]=n.geheim}
 }
 pruefe("Simulation: Partie endet",R.status==="fertig",[R.status,R.phase,R.runde,R.angeklagt,R.anklage]);
 pruefe('Simulation: 5 Runden im Verlauf',R.verlauf.length===5,R.verlauf.length);
 pruefe('Simulation: Runde 1 entdeckt (Schluss)',R.verlauf[0].grund==='entdeckt',R.verlauf[0]);
 pruefe('Simulation: Runde 2 enttarnt (Anklage)',R.verlauf[1].grund==='enttarnt',R.verlauf[1]);
 pruefe('Simulation: Runde 3 Ort richtig',R.verlauf[2].grund==='ortRichtig',R.verlauf[2]);
 pruefe('Simulation: Runde 4/5 unentdeckt',R.verlauf[3].grund==='unentdeckt'&&R.verlauf[4].grund==='unentdeckt');
 pruefe('Simulation: 5 verschiedene Orte',new Set(R.benutzt).size===5);
 pruefe('Simulation: Sieger gesetzt',R.winner==='remis'||R.players.includes(R.winner),R.winner);
 const summe=Object.values(R.punkte).reduce((a,b)=>a+b,0);
 pruefe('Simulation: Punkte vergeben',summe>0,R.punkte);
 const alle=R.players.map(p=>L.verbuche(null,R,p));
 pruefe('Simulation: jeder kann verbuchen',alle.every(Boolean));
 pruefe('Simulation: genau ein Sieger mit 5 Münzen (oder remis)',alle.filter(v=>v.erg.coins===5).length===(R.winner==='remis'?0:1));
 console.log('  · Simulation: '+schritte+' Takte, Punkte '+JSON.stringify(R.punkte)+', Sieger '+R.winner);
}

console.log(`${ok} Prüfungen bestanden, ${bad} fehlgeschlagen`);
process.exit(bad?1:0);
