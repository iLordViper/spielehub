/* ==========================================================================
   AGENTENCLASH · INHALTE (inhalte.js)
   --------------------------------------------------------------------------
   Alle Orte (in Paketen), Rollen, Beispielfragen und Codewörter.
   Nur Daten plus ein paar Helfer – kein Bildschirm, keine Datenbank.
   Prüfen:  node agentenclash/inhalte.test.js

   Bereitgestellt (global INHALTE bzw. module.exports):
     INHALTE.PAKETE          [{id, name, emoji, farbe, orte:[{id, name, emoji, rollen, paket}]}]
     INHALTE.ORTE            alle Orte aller Pakete in einer Liste
     INHALTE.ort(id)         ein Ort, z. B. INHALTE.ort('raumstation') (sonst null)
     INHALTE.orteVon(ids)    alle Orte der Pakete mit diesen ids
     INHALTE.FRAGEN          Beispielfragen für die Fragerunde
     INHALTE.CODEWOERTER     Codewörter für die Geheimakte (nur Deko)
     INHALTE.slug(name)      macht aus einem Namen die Ort-Id (klein, ohne Umlaute)

   Ein Ort: {name:'Raumstation', emoji:'🛰️', rollen:['Kommandantin', …]}
   Die id (z. B. 'raumstation') wird automatisch aus dem Namen gebaut und muss
   über ALLE Pakete eindeutig sein (der Test prüft das). Sie steht später im
   Raum-Dokument (benutzt, verlauf) – einen Ort deshalb nicht umbenennen,
   sondern lieber einen neuen anlegen.

   Regeln für Inhalte:
     - jeder Ort hat ein Emoji und 7–10 Rollen, keine Rolle doppelt im Ort
     - Orte so wählen, dass man Fragen dazu stellen kann („Was riecht man hier?“)
     - Rollen sind kurze Personenbezeichnungen, gemischt weiblich/männlich
     - alles selbst ausgedacht, keine Listen aus anderen Spielen übernehmen

   So fügst du einen Ort hinzu:
     1. Im passenden Paket unten eine Zeile anlegen: {name, emoji, rollen:[7–10]}.
     2. node agentenclash/inhalte.test.js – prüft Anzahl, Doppelte, Emoji.
   So fügst du ein Paket hinzu:
     1. Unten in PAKETE einen Block {id, name, emoji, farbe, orte:[…]} anhängen
        (id: klein, ohne Umlaute, eindeutig; mindestens 8 Orte).
     2. Test laufen lassen. Im Warteraum erscheint das Paket automatisch zum
        An-/Abwählen. Neu angelegte Räume haben alle Pakete außer denen in
        STANDARD_AUS (unten) eingeschaltet.
   ========================================================================== */
(function(root){
 const O=(name,emoji,rollen)=>({name,emoji,rollen});

 const PAKETE=[
 {id:'alltag',name:'Alltag',emoji:'🏠',farbe:['#5BC0FF','#2753C9'],orte:[
  O('Supermarkt','🛒',['Kassiererin','Filialleiter','Regalauffüller','Kundin mit Einkaufszettel','Kind im Einkaufswagen','Metzgerin an der Theke','Ladendetektiv','Pfandautomat-Techniker','Rentner mit Coupons']),
  O('Baumarkt','🔨',['Fachberater Holz','Kassierer','Heimwerkerin','Gabelstaplerfahrer','Gärtnerin in der Pflanzenabteilung','Schlüsseldienst-Mann','Farbmischerin','Paar mit Renovierungsplan']),
  O('Waschsalon','🧺',['Studentin mit Wäschesack','Besitzer','Mann, der auf den Trockner wartet','Techniker','Nachbarin mit Klatsch','Fahrradkurier','Großmutter mit Bügelwäsche']),
  O('Bäckerei','🥐',['Bäckermeister','Verkäuferin','Azubi','Frühaufsteher-Kunde','Lieferfahrer','Konditorin','Schulkind mit Kleingeld','Rentnerin mit Stammplatz']),
  O('Friseursalon','💇',['Friseurmeisterin','Azubi am Waschbecken','Kunde mit Glatze','Braut vor der Hochzeit','Kind mit Lolli','Coloristin','Mann, der „nur die Spitzen“ will','Vertreter für Haarspray']),
  O('Arztpraxis','🩺',['Hausärztin','Arzthelfer am Empfang','Patient mit Schnupfen','Mutter mit Baby','Pharmavertreterin','Rentner mit Krankenkassenkarte','Laborantin','Simulant']),
  O('Kiosk','🗞️',['Kioskbesitzer','Schüler mit Süßigkeiten','Lottospielerin','Paketabholer','Taxifahrer','Zeitungslieferant','Nachtschwärmer']),
  O('Fitnessstudio','🏋️',['Trainerin','Bodybuilder','Neukundin mit Gutschein','Mann am Laufband','Thekenkraft mit Shakes','Yoga-Lehrerin','Hausmeister','Selfie-Fan vor dem Spiegel']),
  O('Bibliothek','📚',['Bibliothekarin','Student in der Prüfungsphase','Rentner mit Zeitung','Kind in der Vorleseecke','Hausmeister','Autorin bei der Lesung','Schüler, der WLAN sucht','Ehrenamtliche Helferin']),
  O('Wochenmarkt','🥕',['Gemüsehändlerin','Käsehändler','Blumenverkäuferin','Imker','Fischhändler','Kundin mit Stoffbeutel','Straßenmusiker','Marktmeister','Hund an der Leine']),
  O('Schrebergarten','🌻',['Vereinsvorsitzender','Hobbygärtnerin','Nachbar mit Rasenmäher','Enkelkind','Gartenzwerg-Sammlerin','Kassenwart','Neue Pächterin','Imkerin']),
  O('Tankstelle','⛽',['Kassierer','Lkw-Fahrer','Motorradfahrerin','Waschstraßen-Mitarbeiter','Familie auf Urlaubsfahrt','Nachtschicht-Aushilfe','Polizistin auf Kaffeepause']),
  O('Postfiliale','📮',['Schalterbeamtin','Paketbote','Kunde mit Briefmarkensammlung','Frau mit Rücksendung','Rentner mit Überweisung','Filialleiter','Schüler mit Bewerbungsmappe']),
  O('Zahnarztpraxis','🦷',['Zahnärztin','Zahnarzthelfer','Kind mit Milchzahn','Angsthase im Wartezimmer','Kieferorthopäde','Zahntechnikerin','Mann mit Zahnspange','Empfangskraft']),
  O('Tierarztpraxis','🐶',['Tierärztin','Tiermedizinische Fachangestellte','Herrchen mit Dackel','Kind mit Hamster','Bäuerin mit Ziege','Katzenbesitzerin','Pferdewirt','Praktikant']),
  O('Kino','🎬',['Kartenabreißerin','Popcornverkäufer','Filmvorführer','Pärchen beim ersten Date','Filmkritikerin','Teenager in der letzten Reihe','Putzkraft','Mann, der laut kommentiert']),
  O('Autowerkstatt','🔧',['Kfz-Meister','Azubi','Kundin mit Klappergeräusch','Lackiererin','TÜV-Prüfer','Ersatzteillieferant','Oldtimer-Besitzer','Werkstatthund']),
  O('Hallenbad','🏊',['Bademeister','Schwimmlehrerin','Kind mit Schwimmflügeln','Rentner beim Frühschwimmen','Kassiererin','Turmspringerin','Saunagast','Schulklasse']),
 ]},

 {id:'reisen',name:'Urlaub & Reisen',emoji:'✈️',farbe:['#3DDC97','#178A5A'],orte:[
  O('Flugzeug','✈️',['Pilotin','Co-Pilot','Flugbegleiterin','Passagier mit Flugangst','Baby in Reihe 12','Geschäftsmann in der Business Class','Luftmarschall','Rucksacktouristin','Mann mit zu großem Handgepäck']),
  O('Kreuzfahrtschiff','🛳️',['Kapitänin','Animateur','Bordköchin','Rentnerpaar','Zimmermädchen','Schiffsarzt','Barkeeper','Sängerin der Bordshow','Maschinist']),
  O('Campingplatz','🏕️',['Platzwart','Dauercamperin','Familie mit Zelt','Wohnmobil-Rentner','Kioskbesitzerin','Pfadfinder','Musiker mit Gitarre','Mann, der den Grill anwirft']),
  O('Skihütte','⛷️',['Hüttenwirtin','Skilehrer','Snowboarderin','Bergretter','Kellner mit Glühwein','Anfänger mit blauen Flecken','DJ beim Après-Ski','Liftwart']),
  O('Strand','🏖️',['Rettungsschwimmerin','Eisverkäufer','Surflehrer','Familie mit Sandburg','Liegestuhlvermieterin','Sonnenanbeter','Volleyballspielerin','Muschelsammler']),
  O('Hotel','🏨',['Rezeptionistin','Page','Zimmermädchen','Hoteldirektor','Hochzeitspaar','Geschäftsreisende','Concierge','Koch im Frühstücksraum','Gast, der sich beschwert']),
  O('Jugendherberge','🛏️',['Herbergsvater','Lehrerin auf Klassenfahrt','Schüler mit Heimweh','Rucksackreisender','Köchin','Busfahrer','Fahrradtouristin','Hausmeister']),
  O('Autobahnraststätte','🛣️',['Lkw-Fahrerin','Kassierer','Reisebusfahrer','Familie mit Wohnwagen','Toilettenaufsicht','Tramper','Koch an der Fritteuse','Motorradclub-Mitglied']),
  O('Nachtzug','🚆',['Schaffnerin','Lokführer','Rucksacktourist','Paar im Schlafabteil','Geschäftsfrau','Speisewagenkellner','Mann, der laut schnarcht','Grenzbeamtin']),
  O('Flughafen','🛫',['Sicherheitskontrolleurin','Gepäckabfertiger','Pilot auf dem Weg zum Gate','Zollbeamter','Reisende mit Verspätung','Taxifahrer','Duty-Free-Verkäuferin','Fluglotse','Familie mit zu viel Gepäck']),
  O('Freizeitpark','🎢',['Achterbahn-Mitarbeiterin','Maskottchen im Kostüm','Zuckerwatteverkäufer','Kind, das zu klein ist','Teenager-Clique','Parkdirektorin','Sanitäter','Fotograf an der Achterbahn']),
  O('Zoo','🦁',['Tierpflegerin','Zoodirektor','Schulklasse','Tierärztin','Eisverkäufer','Fotograf','Kind am Streichelgehege','Gärtner']),
  O('Therme','♨️',['Saunameisterin','Bademeister','Massagetherapeut','Pärchen im Wellnessurlaub','Rentnerin im Bademantel','Kassierer','Kosmetikerin','Mann, der Aufguss liebt']),
  O('Fähre','⛴️',['Kapitän','Matrosin','Autofahrer auf dem Autodeck','Kioskverkäuferin','Möwenfütterer','Fahrkartenkontrolleurin','Radfahrer','Seekranker Tourist']),
  O('Reisebus','🚌',['Busfahrer','Reiseleiterin','Rentnergruppe','Schülerin mit Kopfhörern','Mann, der ständig zur Toilette muss','Fotografin','Ehepaar in der ersten Reihe','Zweiter Fahrer']),
  O('Berghütte','⛰️',['Hüttenwirt','Bergführerin','Wanderer mit Blasen','Kletterin','Hubschrauberpilot','Kuhhirtin','Fotograf beim Sonnenaufgang','Familie mit Kinderrucksack']),
 ]},

 {id:'arbeit',name:'Arbeit',emoji:'💼',farbe:['#FFC53D','#E0851A'],orte:[
  O('Großraumbüro','🖥️',['Chefin','Praktikant','IT-Admin','Buchhalter','Kollegin mit Kuchen','Putzkraft','Vertriebler am Telefon','Neue Kollegin','Betriebsrat']),
  O('Krankenhaus','🏥',['Chirurgin','Pfleger','Patientin mit Gips','Notarzt','Besucher mit Blumen','Hebamme','Reinigungskraft','Krankenhausclown','Oberarzt auf Visite']),
  O('Grundschule','🏫',['Klassenlehrerin','Hausmeister','Erstklässler','Schulleiter','Sekretärin','Elternsprecherin','Kantinenkraft','Referendar','Kind, das zu spät kommt']),
  O('Polizeirevier','🚓',['Kommissarin','Streifenpolizist','Taschendieb','Anwältin','Bürger mit Anzeige','Diensthundeführer','Praktikant','Pressesprecherin']),
  O('Feuerwache','🚒',['Wehrführerin','Feuerwehrmann','Maschinist','Rettungssanitäterin','Leitstellendisponent','Jugendfeuerwehr-Kind','Koch der Wache','Schlauchwart']),
  O('Fernsehstudio','📺',['Moderatorin','Kameramann','Maskenbildnerin','Regisseur','Talkshowgast','Studiopublikum','Kabelträger','Aufnahmeleiterin','Wetterfee']),
  O('Bauernhof','🚜',['Bäuerin','Altbauer','Erntehelfer','Tierärztin','Hofhund','Kind auf Ferien','Landmaschinen-Mechaniker','Hofladen-Verkäuferin']),
  O('Baustelle','🏗️',['Polier','Kranführerin','Maurer','Architektin','Bauherr','Elektriker','Azubi','Baggerfahrer','Bauaufsicht']),
  O('Gerichtssaal','⚖️',['Richterin','Angeklagter','Staatsanwalt','Verteidigerin','Zeuge','Schöffin','Justizwachtmeister','Gerichtszeichner','Reporterin']),
  O('Zeitungsredaktion','📰',['Chefredakteurin','Volontär','Fotografin','Sportreporter','Lektorin','Karikaturist','Praktikantin','Leserbriefschreiber']),
  O('Callcenter','🎧',['Teamleiterin','Agent im Kundenservice','Neuer Mitarbeiter','Qualitätsprüferin','IT-Techniker','Verärgerter Anrufer','Schichtplanerin','Kollege auf Kaffeepause']),
  O('Paketzentrum','📦',['Schichtleiter','Paketsortiererin','Gabelstaplerfahrer','Paketbotin','Aushilfe im Weihnachtsstress','Zollprüfer','Lagerroboter-Techniker','Disponentin']),
  O('Forschungslabor','🧪',['Professorin','Doktorand','Laborassistentin','Sicherheitsbeauftragter','Versuchsperson','Praktikantin','Geldgeber auf Besuch','Reinigungskraft']),
  O('Rathaus','🏛️',['Bürgermeisterin','Standesbeamter','Brautpaar','Sachbearbeiterin','Bürger mit Ausweisantrag','Stadtrat','Hausmeister','Pressesprecherin']),
  O('Radiosender','📻',['Moderator der Morgenshow','Tontechnikerin','Nachrichtensprecher','Musikredakteurin','Anrufer beim Gewinnspiel','Praktikant','Studiogast','Verkehrsreporterin']),
  O('Restaurantküche','🍳',['Küchenchefin','Souschef','Tellerwäscher','Konditorin','Kellner','Lebensmittelkontrolleur','Azubi','Lieferant','Restaurantkritikerin']),
 ]},

 {id:'fantasy',name:'Fantasy & Sci-Fi',emoji:'🐉',farbe:['#B38CFF','#5A2BD7'],orte:[
  O('Raumstation','🛰️',['Kommandantin','Bordköchin','Astronaut','Bordärztin','Ingenieur','Weltraumtourist','Botanikerin im Gewächsmodul','Funkerin','Roboter-Assistent']),
  O('Zauberschule','🪄',['Schulleiterin','Zaubertrank-Lehrer','Erstklässlerin','Hausgeist','Bibliothekar der verbotenen Bücher','Wildhüterin','Besenflug-Trainer','Schülersprecher','Eule']),
  O('Drachenhort','🐲',['Drache','Schatzzähler','Ritter mit Fluchtplan','Drachenforscherin','Gefangene Prinzessin','Schmied','Höhlenführerin','Goldgieriger Zwerg']),
  O('Mondbasis','🌕',['Stationsleiter','Geologin','Rover-Fahrer','Ärztin','Koch','Wissenschaftlerin','Funktechniker','Erste Mondtouristin']),
  O('Zwergenmine','⛏️',['Minenmeister','Edelsteinschleiferin','Grubenpony','Lorenschieber','Sprengmeisterin','Laternenträger','Gnom auf Besuch','Schatzmeisterin']),
  O('Unterwasserstadt','🐠',['Meerjungfrau','Bürgermeister','Taucherin','Wal-Postbote','Muschelhändlerin','Tiefseeforscher','Krake als Türsteher','Korallengärtnerin']),
  O('Geisterschloss','👻',['Schlossgespenst','Butler','Geisterjägerin','Erbin','Mutiger Tourist','Hausmeister','Medium','Vampir im Keller']),
  O('Roboterfabrik','🤖',['Chefingenieurin','Montageroboter','Programmierer','Testpilotin','Wartungstechniker','Roboter mit Bewusstsein','Lagerverwalterin','Investor']),
  O('Ufo','🛸',['Außerirdischer Kapitän','Entführter Bauer','Alien-Wissenschaftlerin','Navigationsroboter','Kantinen-Alien','Blinder Passagier','Übersetzerin','Pilot mit Antennen']),
  O('Hexenmarkt','🧙',['Kräuterhexe','Krötenhändler','Zauberstabmacherin','Wahrsagerin','Kesselflicker','Lehrling','Kunde mit Fluch','Rabe']),
  O('Märchenschloss','🏰',['Königin','Hofnarr','Prinzessin','Koch','Wache am Tor','Hofzauberer','Kammerzofe','Frosch, der geküsst werden will','Stallbursche']),
  O('Marskolonie','🔴',['Kolonieleiterin','Gewächshaus-Bäuerin','Wasseringenieur','Ärztin','Kind, das auf dem Mars geboren wurde','Staubsturm-Beobachter','Raumfrachter-Pilotin','Mechaniker']),
  O('Vampirball','🧛',['Graf','Vampirdame','Butler','Werwolf als Gast','Geigenspieler','Mensch, der sich verirrt hat','Fledermaus','Gastgeberin','Mundschenk']),
  O('Elfenwald','🧝',['Elfenkönigin','Bogenschütze','Baumhirte','Fee','Wanderer, der sich verlaufen hat','Heilerin','Einhorn','Barde']),
  O('Zeitreisebüro','⏳',['Reiseberaterin','Zeitreisender aus der Zukunft','Ritter auf Besuch','Mechanikerin der Zeitmaschine','Historiker','Dinosaurier-Fan','Zeitpolizistin','Verwirrter Kunde']),
 ]},

 {id:'abenteuer',name:'Abenteuer',emoji:'🧭',farbe:['#FF6B57','#B43A28'],orte:[
  O('Piratenschiff','🏴‍☠️',['Kapitän','Steuerfrau','Schiffskoch','Matrose im Ausguck','Gefangener','Papagei','Schatzkartenleser','Kanonier','Schiffsjunge']),
  O('Dschungelexpedition','🌴',['Expeditionsleiterin','Fotograf','Botanikerin','Einheimischer Führer','Träger','Schlangenforscherin','Ärztin','Abenteuerlustiger Millionär']),
  O('Polarstation','🧊',['Stationsleiterin','Klimaforscher','Koch','Hundeschlittenführerin','Funker','Pinguinzählerin','Arzt','Mechaniker für Schneemobile']),
  O('U-Boot','🚢',['Kapitänin','Sonar-Offizier','Smutje','Torpedomechaniker','Funkerin','Taucher','Navigator','Matrosin mit Heimweh']),
  O('Wüstenkarawane','🐪',['Karawanenführer','Kameltreiberin','Händler','Wasserträgerin','Geschichtenerzähler','Sternenkundige','Tourist mit Sonnenbrand','Kamel']),
  O('Tropfsteinhöhle','🦇',['Höhlenführerin','Forscher','Fotografin','Schulklasse','Fledermausexpertin','Mann mit Platzangst','Seilsicherer','Kassierer am Eingang']),
  O('Leuchtturm','🗼',['Leuchtturmwärter','Seenotretterin','Fischer','Malerin','Möwe','Hochzeitspaar beim Fotoshooting','Inselpostbote','Meteorologin']),
  O('Ritterburg','🛡️',['Burgherr','Burgfräulein','Knappe','Schmied','Bogenschützin','Mundschenk','Wache auf der Mauer','Hofnarr','Kerkermeister']),
  O('Safari','🦓',['Rangerin','Jeepfahrer','Tierfotografin','Touristin mit Fernglas','Wildhüter','Tierärztin','Koch im Camp','Elefant']),
  O('Basislager am Berg','🏔️',['Bergführerin','Expeditionsarzt','Kletterer','Träger','Köchin','Wetterbeobachter','Kamerafrau für eine Doku','Bergsteiger, der umkehrt']),
  O('Schatzinsel','🏝️',['Schatzsucherin','Gestrandeter Seemann','Papagei','Pirat mit Holzbein','Archäologe','Eingeborene Fischerin','Kapitän mit Karte','Affe']),
  O('Goldgräberstadt','🤠',['Sheriff','Goldgräberin','Saloonwirt','Kutscher','Bankier','Pianist im Saloon','Revolverheld','Totengräber','Schmiedin']),
  O('Ausgrabungsstätte','🏺',['Archäologin','Student mit Pinsel','Grabungsleiter','Zeichnerin','Museumsdirektor','Baggerfahrer','Mumienexpertin','Wachmann']),
  O('Heißluftballon','🎈',['Ballonpilotin','Verfolgerfahrer am Boden','Hochzeitspaar','Fotograf','Mann mit Höhenangst','Geburtstagskind','Wetterberater','Bauer auf dem Landefeld']),
  O('Wildwasser-Rafting','🛶',['Raftingführer','Touristin vorne im Boot','Fotografin am Ufer','Mann, der ins Wasser fällt','Rettungsschwimmerin','Junggesellenabschied','Bootsverleiher','Kajakfahrerin']),
 ]},

 {id:'party',name:'Party & Feiern',emoji:'🎉',farbe:['#FF7AC0','#9B3BD1'],orte:[
  O('Hochzeit','💒',['Braut','Bräutigam','Trauzeugin','Pfarrer','Hochzeitsfotograf','Blumenkind','Onkel mit Rede','Tortenbäckerin','DJ','Ex-Freundin']),
  O('Kindergeburtstag','🎂',['Geburtstagskind','Mutter mit Kamera','Zauberer','Oma mit Kuchen','Kind, das weint','Nachbarskind','Vater am Grill','Clown']),
  O('Silvesterparty','🎆',['Gastgeberin','Raketenzünder','Gast mit Bleigießen','Nachbar, der sich beschwert','DJ','Pärchen um Mitternacht','Mann, der Vorsätze verkündet','Hund unter dem Sofa']),
  O('Schützenfest','🎯',['Schützenkönigin','Oberst','Spielmannszug-Trommler','Bierzeltwirt','Kind am Karussell','Losverkäuferin','Fahnenträger','Festredner']),
  O('Weihnachtsmarkt','🎄',['Glühweinverkäuferin','Weihnachtsmann','Maronenverkäufer','Kind auf dem Karussell','Kunsthandwerkerin','Taschendieb','Chor-Sängerin','Marktaufsicht']),
  O('Karnevalsumzug','🎭',['Prinz Karneval','Funkenmariechen','Kamelle-Werfer','Zuschauer im Kostüm','Polizistin','Wagenbauer','Tambourmajor','Kind mit Tüte']),
  O('Abiball','🎓',['Abiturientin','Schulleiter','Stolze Mutter','Festrednerin','Band-Sänger','Fotograf','Lehrer, der tanzt','Kellnerin']),
  O('Musikfestival','🎸',['Headliner','Bühnentechnikerin','Fan in der ersten Reihe','Security','Foodtruck-Koch','Sanitäterin','Camper mit Matschstiefeln','Tontechniker']),
  O('Bierzelt','🍺',['Festwirt','Bedienung mit zehn Krügen','Blaskapellen-Trompeter','Tourist in Tracht','Stammtischbruder','Ordner','Brezelverkäuferin','Bürgermeister beim Anstich']),
  O('Junggesellenabschied','🥳',['Bräutigam in Verkleidung','Trauzeuge','Freund mit Bauchladen','Taxifahrer','Barkeeperin','Fremde, die mitfeiert','Planer der Schnitzeljagd','Freund, der früh schlappmacht']),
  O('Firmenfeier','🥂',['Chef mit Rede','Praktikantin','Buchhalter auf der Tanzfläche','Caterer','Kollegin, die Fotos macht','IT-Mann am Beamer','Partnerin eines Mitarbeiters','DJ']),
  O('Grillparty','🍖',['Grillmeister','Gastgeberin','Vegetarierin','Nachbar über dem Zaun','Kind mit Ketchup','Bierholer','Gast, der Salat mitbringt','Hund, der Würstchen klaut']),
  O('Karaoke-Bar','🎤',['Barkeeper','Sängerin mit Schlager','Schüchterner Gast','Moderator','Gruppe beim Junggesellinnenabschied','Techniker','Profi, der alles trifft','Gast, der falsch singt']),
  O('Diskothek','🪩',['DJ','Türsteher','Barkeeperin','Tänzer auf der Bühne','Garderobenfrau','Gast im Glitzerhemd','Lichttechniker','Paar beim Langsamtanz']),
  O('Dorffest','🎪',['Bürgermeisterin','Feuerwehrkapelle','Kuchenbäckerin','Kind beim Sackhüpfen','Würstchenverkäufer','Tombola-Losverkäuferin','Traktorfahrer','Ortsvorsteher']),
  O('Halloween-Party','🎃',['Gastgeber als Vampir','Gast als Mumie','Kürbisschnitzerin','Kind beim Süßes-oder-Saures','Nachbar ohne Kostüm','DJ mit Gruselmusik','Gast als Hexe','Skelett']),
 ]},

 {id:'sport',name:'Sport & Freizeit',emoji:'⚽',farbe:['#2EC4D6','#0E7C9A'],orte:[
  O('Fußballstadion','🏟️',['Schiedsrichterin','Torwart','Trainer','Stadionsprecher','Ultra mit Trommel','Würstchenverkäufer','Balljunge','Sportreporterin','Platzwart']),
  O('Bowlingbahn','🎳',['Bahnaufsicht','Schuhverleiher','Kegelclub-Vorsitzende','Kind mit Bande','Profispieler','Barkeeper','Geburtstagsgruppe','Techniker an der Maschine']),
  O('Kletterhalle','🧗',['Trainerin','Sicherer','Kletterkind','Routenschrauber','Profikletterin','Anfänger mit Angst','Thekenkraft','Fotograf']),
  O('Reitstall','🐴',['Reitlehrerin','Stallbursche','Pferd','Hufschmied','Mädchen mit Reitkappe','Tierarzt','Stallbesitzerin','Turnierrichter']),
  O('Eishalle','⛸️',['Eismeister','Eiskunstläuferin','Eishockeyspieler','Kind mit Laufhilfe','Schlittschuhverleiher','DJ','Paar beim Händchenhalten','Trainerin']),
  O('Golfplatz','⛳',['Golflehrer','Caddie','Clubpräsidentin','Greenkeeper','Anfängerin mit Leihschlägern','Geschäftsmann','Barkeeper im Clubhaus','Mann, der Bälle im Teich sucht']),
  O('Minigolfanlage','🏌️',['Platzbetreiberin','Familie mit Kindern','Rentnerpaar','Schläger-Verleiher','Pärchen beim Date','Kind, das schummelt','Eisverkäuferin','Profi mit eigenem Ball']),
  O('Tennisclub','🎾',['Tennistrainerin','Balljunge','Clubwirt','Seniorenmannschaft','Schiedsrichter auf dem Hochstuhl','Talentiertes Kind','Platzwart','Mitglied, das immer verliert']),
  O('Boxhalle','🥊',['Boxtrainer','Boxerin','Ringrichter','Sparringspartner','Hausmeister','Kampfsportfan','Ringärztin','Manager']),
  O('Marathon','🏃',['Läuferin','Streckenposten','Sanitäter','Zuschauer mit Schild','Zeitnehmerin','Wasserreicher','Läufer im Kostüm','Siegerin','Fotograf im Ziel']),
  O('Freibad','🛟',['Bademeisterin','Kassierer','Kind auf dem Sprungturm','Pommesverkäuferin','Sonnenanbeterin','Schwimmlehrer','Rentner mit Bahnen','Teenager-Clique']),
 ]}
 ];

 /* Pakete, die in neuen Räumen anfangs AUS sind (leer = alle an). */
 const STANDARD_AUS=[];

 /* Beispielfragen: passen (fast) zu jedem Ort. Die App schlägt eine zufällige vor. */
 const FRAGEN=[
  'Was hast du hier normalerweise an?','Wie bist du heute hierhergekommen?','Wie lange bleibst du hier meistens?','Was riecht man hier?',
  'Ist es hier eher laut oder leise?','Würdest du dein Kind hierher mitnehmen?','Kostet es Geld, hier zu sein?','Zu welcher Uhrzeit bist du meistens hier?',
  'Was ist das Gefährlichste hier?','Braucht man für deinen Job hier eine Ausbildung?','Was isst man hier?','Wie viele Leute sind hier ungefähr?',
  'Bist du gern hier?','Was würdest du hier niemals anfassen?','Welches Geräusch hörst du gerade?','Ist es hier warm oder kalt?',
  'Wie oft warst du schon hier?','Was hast du in der Tasche dabei?','Mit wem redest du hier am meisten?','Was ist hier verboten?',
  'Kann man hier gut schlafen?','Welche Farbe siehst du hier am häufigsten?','Was passiert, wenn hier der Strom ausfällt?','Würdest du hier Urlaub machen?',
  'Brauchst du hier eine Uniform?','Wer hat hier das Sagen?','Was ist das Erste, was du hier machst?','Was trinkt man hier?',
  'Ist es hier sauber?','Wovor haben hier viele Angst?','Was macht man hier am Wochenende?','Gibt es hier Tiere?',
  'Was würdest du hier fotografieren?','Wie würdest du die Stimmung hier beschreiben?','Muss man hier leise sein?','Wo ist hier der beste Platz?',
  'Was ist hier schon mal schiefgegangen?','Gibt es hier Fenster?','Würde deine Oma hierherkommen?','Was ist hier teurer als anderswo?',
  'Was hörst du hier für Musik?','Wie kommt man hier schnell wieder raus?','Ist hier gerade viel los?','Was ist dein Lieblingsgegenstand hier?',
  'Brauchst du hier Werkzeug?','Wie würdest du diesen Ort einem Kind erklären?','Was machst du hier, wenn dir langweilig ist?','Wo wäscht man sich hier die Hände?',
 ];

 /* Codewörter: stehen nur als Deko auf der Geheimakte („Codewort: NEBELKRÄHE“). */
 const CODEWOERTER=['NEBELKRÄHE','SCHWARZER KAFFEE','MONDSCHEIN','SILBERFUCHS','ROTE LATERNE','STILLE POST','KIRSCHKERN','EISBÄR','PAPIERTIGER','GOLDFISCH',
  'NACHTFALTER','STURMVOGEL','PFEFFERMINZ','ZINNSOLDAT','KAKTUSBLÜTE','LAKRITZ','BLAUER MONTAG','WALNUSS','SCHNEEKUGEL','FLIEGENPILZ',
  'TINTENFISCH','GLÜHWÜRMCHEN','KOMPASSNADEL','SANDUHR','ELSTER','HONIGTOPF','REGENSCHIRM','DOMINOSTEIN','KUCKUCKSUHR','WINDROSE',
  'BRAUSEPULVER','MARZIPAN','ZEITUNGSENTE','PINGUIN','LEUCHTKÄFER','FEDERKIEL','PUSTEBLUME','SCHACHMATT','KOFFERRAUM','TRÜFFEL'];

 /* ---------- Helfer ---------- */
 const slug=s=>String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 PAKETE.forEach(p=>p.orte.forEach(o=>{o.id=slug(o.name);o.paket=p.id}));
 const ORTE=PAKETE.flatMap(p=>p.orte);
 const NACH_ID=Object.fromEntries(ORTE.map(o=>[o.id,o]));
 const INHALTE={
  PAKETE,ORTE,FRAGEN,CODEWOERTER,STANDARD_AUS,slug,
  ort:id=>NACH_ID[id]||null,
  paket:id=>PAKETE.find(p=>p.id===id)||null,
  orteVon:ids=>PAKETE.filter(p=>(ids||[]).includes(p.id)).flatMap(p=>p.orte),
  standardPakete:()=>PAKETE.map(p=>p.id).filter(id=>!STANDARD_AUS.includes(id))
 };
 if(typeof module!=='undefined'&&module.exports)module.exports=INHALTE;else root.INHALTE=INHALTE;
})(this);
