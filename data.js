/* Verbgarten – Inhalte: Verb-Seeds (Sprachbäume), Startsätze, Lesetexte */
(function (G) {
'use strict';

/* Verb-Seeds nach der Baum-Methode:
   Seed = Verb in der Mitte, Äste = Vokabeln, die den Satz vervollständigen.
   Ast: [fr, de, art]  art: '' Ergänzung, 't' Zeitangabe, 'c' Infinitiv (Kette)
   q = Fragewort für Modus 3 (offene Frage). past = bevorzugte Vergangenheit. */
const Q = {
  ou: { fr: 'où', de: 'wo', dropAll: true }, ouDir: { fr: 'où', de: 'wohin', dropAll: true },
  que: { fr: 'que', de: 'was', dropAll: true }, queFaire: { fr: 'que', de: 'was', dropAll: true, chain: { fr: 'faire', de: 'tun' } },
  comment: { fr: 'comment', de: 'wie', dropAll: true }, quoi: { fr: 'de quoi', de: 'was', dropAll: true },
  aQuoi: { fr: 'à quoi', de: 'woran', dropAll: true }, avecQui: { fr: 'avec qui', de: 'mit wem', dropAll: true },
  dou: { fr: "d'où", de: 'woher', dropAll: true }, quand: { fr: 'quand', de: 'wann', dropAll: true }
};
const SEEDS = [
  { v: 'être', past: 'imp', q: Q.ou, b: [['ici', 'hier'], ['à la maison', 'zu Hause'], ['en France', 'in Frankreich'], ['au travail', 'bei der Arbeit'], ['en vacances', 'im Urlaub'], ['dans le train', 'im Zug'], ['à l\'heure', 'pünktlich']] },
  { v: 'avoir', past: 'imp', q: Q.que, b: [['faim', 'Hunger', '', 'keinen Hunger'], ['soif', 'Durst', '', 'keinen Durst'], ['le temps', 'Zeit', '', 'keine Zeit'], ['une question', 'eine Frage'], ['un chien', 'einen Hund'], ['un rendez-vous', 'einen Termin']] },
  { v: 'aller', past: 'pc', q: Q.ouDir, b: [['à la plage', 'an den Strand'], ['au cinéma', 'ins Kino'], ['en ville', 'in die Stadt'], ['à Paris', 'nach Paris'], ['au travail', 'zur Arbeit'], ['chez le médecin', 'zum Arzt']] },
  { v: 'faire', past: 'pc', q: Q.que, b: [['du sport', 'Sport', '', 'keinen Sport'], ['une pause', 'eine Pause'], ['une promenade', 'einen Spaziergang'], ['un gâteau', 'einen Kuchen'], ['la fête', 'Party', '', 'keine Party'], ['des progrès', 'Fortschritte', '', 'keine Fortschritte']] },
  { v: 'vouloir', past: 'imp', q: Q.queFaire, b: [['manger', 'essen', 'c'], ['dormir', 'schlafen', 'c'], ['voyager en France', 'nach Frankreich reisen', 'c'], ['apprendre le français', 'Französisch lernen', 'c'], ['un café', 'einen Kaffee'], ['rentrer', 'nach Hause gehen', 'c']] },
  { v: 'pouvoir', past: 'imp', q: Q.queFaire, b: [['venir demain', 'morgen kommen', 'c'], ['parler français', 'Französisch sprechen', 'c'], ['nager', 'schwimmen', 'c'], ['attendre', 'warten', 'c'], ['payer par carte', 'mit Karte zahlen', 'c']] },
  { v: 'devoir', past: 'imp', q: Q.queFaire, b: [['travailler', 'arbeiten', 'c'], ['partir', 'gehen', 'c'], ['étudier', 'lernen', 'c'], ['acheter du pain', 'Brot kaufen', 'c'], ['appeler le médecin', 'den Arzt anrufen', 'c']] },
  { v: 'aimer', past: 'imp', q: Q.que, b: [['danser', 'tanzen', 'c'], ['le chocolat', 'Schokolade', '', 'keine Schokolade'], ['la musique', 'Musik', '', 'keine Musik'], ['les chats', 'Katzen', '', 'keine Katzen'], ['voyager', 'reisen', 'c'], ['lire', 'lesen', 'c']] },
  { v: 'avoir besoin', past: 'imp', q: Q.quoi, b: [['d\'aide', 'Hilfe', '', 'keine Hilfe'], ['d\'un café', 'einen Kaffee'], ['de temps', 'Zeit', '', 'keine Zeit'], ['de vacances', 'Urlaub', '', 'keinen Urlaub'], ['d\'un médecin', 'einen Arzt']] },
  { v: 'essayer', past: 'pc', q: Q.queFaire, b: [['comprendre', 'verstehen', 'c'], ['parler français', 'Französisch sprechen', 'c'], ['dormir', 'schlafen', 'c'], ['cuisiner', 'kochen', 'c']] },
  { v: 'voir', past: 'pc', q: Q.que, b: [['la mer', 'das Meer'], ['un film', 'einen Film'], ['des amis', 'Freunde', '', 'keine Freunde'], ['la tour Eiffel', 'den Eiffelturm'], ['le problème', 'das Problem']] },
  { v: 'penser', past: 'imp', q: Q.aQuoi, b: [['à toi', 'an dich'], ['à l\'avenir', 'an die Zukunft'], ['aux vacances', 'an den Urlaub'], ['souvent', 'oft']] },
  { v: 'entendre', past: 'pc', q: Q.que, b: [['la musique', 'die Musik'], ['un bruit', 'ein Geräusch'], ['la pluie', 'den Regen'], ['les oiseaux', 'die Vögel']] },
  { v: 'se sentir', past: 'imp', q: Q.comment, b: [['bien', 'gut'], ['mal', 'schlecht'], ['en forme', 'fit'], ['mieux', 'besser'], ['à l\'aise', 'wohl']] },
  { v: 'boire', past: 'pc', q: Q.que, b: [['un café', 'einen Kaffee'], ['de l\'eau', 'Wasser', '', 'kein Wasser'], ['du vin', 'Wein', '', 'keinen Wein'], ['un thé', 'einen Tee'], ['une bière', 'ein Bier']] },
  { v: 'manger', past: 'pc', q: Q.que, b: [['une pomme', 'einen Apfel'], ['du pain', 'Brot', '', 'kein Brot'], ['au restaurant', 'im Restaurant'], ['une crêpe', 'einen Crêpe'], ['trop', 'zu viel']] },
  { v: 'apprendre', past: 'pc', q: Q.que, b: [['le français', 'Französisch', '', 'kein Französisch'], ['vite', 'schnell'], ['beaucoup', 'viel'], ['tous les jours', 'jeden Tag', 't']] },
  { v: 'habiter', past: 'imp', q: Q.ou, b: [['à Berlin', 'in Berlin'], ['en France', 'in Frankreich'], ['près d\'ici', 'in der Nähe'], ['dans un appartement', 'in einer Wohnung']] },
  { v: 'parler', past: 'pc', q: Q.avecQui, b: [['français', 'Französisch', '', 'kein Französisch'], ['avec le professeur', 'mit dem Lehrer'], ['trop vite', 'zu schnell'], ['un peu', 'ein bisschen']] },
  { v: 'travailler', past: 'imp', q: Q.ou, b: [['beaucoup', 'viel'], ['à la maison', 'zu Hause'], ['dans un café', 'in einem Café'], ['aujourd\'hui', 'heute', 't'], ['le week-end', 'am Wochenende', 't']] },
  { v: 'venir', past: 'pc', q: Q.dou, b: [['de Berlin', 'aus Berlin'], ['demain', 'morgen', 't'], ['avec nous', 'mit uns'], ['tout de suite', 'sofort', 't']] },
  { v: 'savoir', past: 'imp', q: Q.que, b: [['la réponse', 'die Antwort'], ['tout', 'alles'], ['pourquoi', 'warum']] },
  { v: 'prendre', past: 'pc', q: Q.que, b: [['le train', 'den Zug'], ['le bus', 'den Bus'], ['un café', 'einen Kaffee'], ['un taxi', 'ein Taxi']] }
];

/* Brücken zwischen zwei Bäumen */
const BRIDGES = [
  { fr: 'et', de: 'und', sub: false }, { fr: 'mais', de: 'aber', sub: false },
  { fr: 'parce que', de: 'weil', sub: true }, { fr: 'quand', de: 'wenn', sub: true },
  { fr: 'donc', de: 'deshalb', inv: true }
];

/* Startpaket für "Meine Sätze" */
const CATS = ['Smalltalk', 'Café & Essen', 'Unterwegs', 'Uni & Arbeit', 'Gefühle', 'Hilfe', 'Eigene'];
const STARTER = [
  ['Smalltalk', 'Comment tu t\'appelles ?', 'Wie heißt du?'], ['Smalltalk', 'Je m\'appelle …', 'Ich heiße …'],
  ['Smalltalk', 'D\'où est-ce que tu viens ?', 'Woher kommst du?'], ['Smalltalk', 'Je viens d\'Allemagne.', 'Ich komme aus Deutschland.'],
  ['Smalltalk', 'Pourquoi est-ce que tu apprends le français ?', 'Warum lernst du Französisch?'],
  ['Smalltalk', 'J\'apprends le français parce que je veux voyager en France.', 'Ich lerne Französisch, weil ich nach Frankreich reisen will.'],
  ['Smalltalk', 'Qu\'est-ce que tu fais dans la vie ?', 'Was machst du beruflich?'], ['Smalltalk', 'Ça fait longtemps !', 'Lange nicht gesehen!'],
  ['Café & Essen', 'Un café, s\'il vous plaît.', 'Einen Kaffee, bitte.'], ['Café & Essen', 'L\'addition, s\'il vous plaît.', 'Die Rechnung, bitte.'],
  ['Café & Essen', 'Je voudrais un croissant.', 'Ich hätte gern ein Croissant.'], ['Café & Essen', 'Est-ce que je peux payer par carte ?', 'Kann ich mit Karte zahlen?'],
  ['Café & Essen', 'C\'était délicieux.', 'Es war köstlich.'], ['Café & Essen', 'Je suis végétarien.', 'Ich bin Vegetarier.'],
  ['Unterwegs', 'Où est la gare ?', 'Wo ist der Bahnhof?'], ['Unterwegs', 'Un billet pour Paris, s\'il vous plaît.', 'Ein Ticket nach Paris, bitte.'],
  ['Unterwegs', 'À quelle heure part le train ?', 'Um wie viel Uhr fährt der Zug ab?'], ['Unterwegs', 'C\'est loin d\'ici ?', 'Ist das weit von hier?'],
  ['Unterwegs', 'Je cherche mon hôtel.', 'Ich suche mein Hotel.'], ['Unterwegs', 'Tournez à gauche.', 'Biegen Sie links ab.'],
  ['Uni & Arbeit', 'Je vais à l\'université.', 'Ich gehe in die Universität.'], ['Uni & Arbeit', 'J\'ai un examen demain.', 'Ich habe morgen eine Prüfung.'],
  ['Uni & Arbeit', 'Je travaille dans un bureau.', 'Ich arbeite in einem Büro.'], ['Uni & Arbeit', 'Je n\'ai pas le temps aujourd\'hui.', 'Ich habe heute keine Zeit.'],
  ['Uni & Arbeit', 'On se voit à la bibliothèque ?', 'Sehen wir uns in der Bibliothek?'],
  ['Gefühle', 'Je suis content de te voir.', 'Ich freue mich, dich zu sehen.'], ['Gefühle', 'Je suis fatigué.', 'Ich bin müde.'],
  ['Gefühle', 'Ça me plaît beaucoup.', 'Das gefällt mir sehr.'], ['Gefühle', 'Je me sens bien ici.', 'Ich fühle mich hier wohl.'],
  ['Gefühle', 'Ne t\'inquiète pas.', 'Mach dir keine Sorgen.'],
  ['Hilfe', 'Pouvez-vous répéter, s\'il vous plaît ?', 'Können Sie das bitte wiederholen?'], ['Hilfe', 'Je ne comprends pas.', 'Ich verstehe nicht.'],
  ['Hilfe', 'Parlez plus lentement, s\'il vous plaît.', 'Sprechen Sie bitte langsamer.'], ['Hilfe', 'Comment dit-on … en français ?', 'Wie sagt man … auf Französisch?'],
  ['Hilfe', 'Qu\'est-ce que ça veut dire ?', 'Was bedeutet das?'], ['Hilfe', 'J\'ai besoin d\'aide.', 'Ich brauche Hilfe.']
];

/* Lesetexte. Wörter mit gleicher {Nummer} gehören in beiden Sprachen zusammen. */
const TEXTS = [
  { id: 'journee', lvl: 'leicht', title: 'Ma journée', sub: 'Eigener Lerntext · Alltag', s: [
    ['Le{1} matin{1}, je{2} me{3} lève{3} à{4} sept{4} heures{4}.', 'Am{1} Morgen{1} stehe{3} ich{2} um{4} sieben{4} Uhr{4} auf{3}.'],
    ['Je{1} bois{2} un{3} café{3} et{4} je{5} mange{6} un{7} croissant{7}.', 'Ich{1} trinke{2} einen{3} Kaffee{3} und{4} ich{5} esse{6} ein{7} Croissant{7}.'],
    ['Ensuite{1}, je{2} vais{3} à{4} l\'université{4} en{5} vélo{5}.', 'Danach{1} fahre{3} ich{2} mit{5} dem{5} Fahrrad{5} zur{4} Uni{4}.'],
    ['Les{1} cours{1} commencent{2} à{3} neuf{3} heures{3}.', 'Die{1} Kurse{1} beginnen{2} um{3} neun{3} Uhr{3}.'],
    ['À{1} midi{1}, je{2} mange{3} avec{4} mes{5} amis{5}.', 'Mittags{1} esse{3} ich{2} mit{4} meinen{5} Freunden{5}.'],
    ['Le{1} soir{1}, je{2} lis{3} un{4} livre{4} ou{5} je{6} regarde{7} un{8} film{8}.', 'Abends{1} lese{3} ich{2} ein{4} Buch{4} oder{5} ich{6} schaue{7} einen{8} Film{8}.'],
    ['Je{1} me{2} couche{2} vers{3} onze{3} heures{3}.', 'Ich{1} gehe{2} gegen{3} elf{3} Uhr{3} ins{2} Bett{2}.']
  ] },
  { id: 'cafe', lvl: 'leicht', title: 'Au café', sub: 'Eigener Lerntext · Dialog', s: [
    ['— Bonjour{1} ! Qu\'est-ce{2} que{2} vous{3} désirez{2} ?', '– Guten{1} Tag{1}! Was{2} möchten{2} Sie{3}?'],
    ['— Bonjour{1}. Je{2} voudrais{3} un{4} café{4} au{4} lait{4}, s\'il{5} vous{5} plaît{5}.', '– Guten{1} Tag{1}. Ich{2} hätte{3} gern{3} einen{4} Milchkaffee{4}, bitte{5}.'],
    ['— Avec{1} un{2} croissant{2} ?', '– Mit{1} einem{2} Croissant{2}?'],
    ['— Oui{1}, bonne{2} idée{2} !', '– Ja{1}, gute{2} Idee{2}!'],
    ['— Ça{1} fait{1} quatre{2} euros{2} cinquante{2}.', '– Das{1} macht{1} vier{2} Euro{2} fünfzig{2}.'],
    ['— Est-ce{1} que{1} je{2} peux{3} payer{4} par{5} carte{5} ?', '– Kann{3} ich{2} mit{5} Karte{5} zahlen{4}?'],
    ['— Bien{1} sûr{1}. Bonne{2} journée{2} !', '– Natürlich{1}. Schönen{2} Tag{2} noch{2}!']
  ] },
  { id: 'chat', lvl: 'leicht', title: 'Le petit chat gris', sub: 'Eigene Kindergeschichte', s: [
    ['Il{1} était{1} une{1} fois{1} un{2} petit{3} chat{2} gris{4}.', 'Es{1} war{1} einmal{1} eine{2} kleine{3} graue{4} Katze{2}.'],
    ['Il{1} habitait{2} dans{3} une{4} grande{5} maison{4} bleue{6}.', 'Sie{1} wohnte{2} in{3} einem{4} großen{5} blauen{6} Haus{4}.'],
    ['Chaque{1} matin{1}, il{2} regardait{3} les{4} oiseaux{4} par{5} la{6} fenêtre{6}.', 'Jeden{1} Morgen{1} schaute{3} sie{2} durch{5} das{6} Fenster{6} den{4} Vögeln{4} zu{3}.'],
    ['Un{1} jour{1}, la{2} fenêtre{2} était{3} ouverte{4}.', 'Eines{1} Tages{1} war{3} das{2} Fenster{2} offen{4}.'],
    ['Le{1} petit{2} chat{1} a{3} sauté{3} dans{4} le{5} jardin{5}.', 'Die{1} kleine{2} Katze{1} sprang{3} in{4} den{5} Garten{5}.'],
    ['Les{1} oiseaux{1} ont{2} chanté{2}, et{3} le{4} chat{4} a{5} dansé{5} avec{6} eux{6}.', 'Die{1} Vögel{1} sangen{2}, und{3} die{4} Katze{4} tanzte{5} mit{6} ihnen{6}.'],
    ['Le{1} soir{1}, il{2} est{3} rentré{3}, très{4} content{5}.', 'Am{1} Abend{1} kam{3} sie{2} sehr{4} glücklich{5} nach{3} Hause{3}.']
  ] },
  { id: 'chaperon', lvl: 'mittel', title: 'Le Petit Chaperon rouge', sub: 'Frei nacherzählt nach Charles Perrault (1697)', s: [
    ['Il{1} était{1} une{1} fois{1} une{2} petite{3} fille{2} que{4} tout{5} le{5} monde{5} appelait{6} le{7} Petit{7} Chaperon{7} rouge{7}.', 'Es{1} war{1} einmal{1} ein{2} kleines{3} Mädchen{2}, das{4} alle{5} Rotkäppchen{7} nannten{6}.'],
    ['Un{1} jour{1}, sa{2} mère{2} lui{3} dit{3} : « Va{4} voir{4} ta{5} grand-mère{5}, elle{6} est{7} malade{7}. »', 'Eines{1} Tages{1} sagte{3} ihre{2} Mutter{2} zu{3} ihr{3}: „Geh{4} deine{5} Großmutter{5} besuchen{4}, sie{6} ist{7} krank{7}.“'],
    ['La{1} petite{1} fille{1} partit{2} avec{3} un{4} panier{4} plein{5} de{5} galettes{6}.', 'Das{1} Mädchen{1} machte{2} sich{2} mit{3} einem{4} Korb{4} voller{5} Kuchen{6} auf{2} den{2} Weg{2}.'],
    ['Dans{1} la{1} forêt{1}, elle{2} rencontra{3} le{4} loup{4}.', 'Im{1} Wald{1} begegnete{3} sie{2} dem{4} Wolf{4}.'],
    ['« Où{1} vas-tu{2} ? » demanda{3} le{4} loup{4}.', '„Wohin{1} gehst{2} du{2}?“, fragte{3} der{4} Wolf{4}.'],
    ['Le{1} loup{1} courut{2} plus{3} vite{3} jusqu\'à{4} la{5} maison{5} de{6} la{6} grand-mère{6}.', 'Der{1} Wolf{1} rannte{2} schneller{3} zum{4} Haus{5} der{6} Großmutter{6}.'],
    ['« Grand-mère{1}, que{2} vous{3} avez{3} de{4} grandes{4} dents{4} ! »', '„Großmutter{1}, was{2} hast{3} du{3} für{4} große{4} Zähne{4}!“'],
    ['« C\'est{1} pour{1} te{2} manger{2} ! »', '„Damit{1} ich{2} dich{2} fressen{2} kann{1}!“']
  ] },
  { id: 'paris', lvl: 'mittel', title: 'Un week-end à Paris', sub: 'Eigener Lerntext · Reisen', s: [
    ['Le{1} week-end{1} dernier{2}, nous{3} sommes{4} allés{4} à{5} Paris{5} en{6} train{6}.', 'Letztes{2} Wochenende{1} sind{4} wir{3} mit{6} dem{6} Zug{6} nach{5} Paris{5} gefahren{4}.'],
    ['Le{1} voyage{1} a{2} duré{2} seulement{3} trois{4} heures{4}.', 'Die{1} Reise{1} hat{2} nur{3} drei{4} Stunden{4} gedauert{2}.'],
    ['Samedi{1}, nous{2} avons{3} visité{3} le{4} Louvre{4}, mais{5} il{6} y{6} avait{6} beaucoup{7} de{7} monde{7}.', 'Am{1} Samstag{1} haben{3} wir{2} den{4} Louvre{4} besichtigt{3}, aber{5} es{6} waren{6} sehr{7} viele{7} Leute{7} da{6}.'],
    ['Le{1} soir{1}, nous{2} avons{3} mangé{3} dans{4} un{5} petit{6} restaurant{5} près{7} de{7} la{8} Seine{8}.', 'Abends{1} haben{3} wir{2} in{4} einem{5} kleinen{6} Restaurant{5} nahe{7} der{8} Seine{8} gegessen{3}.'],
    ['Dimanche{1}, il{2} pleuvait{2}, alors{3} nous{4} sommes{5} restés{5} dans{6} un{7} café{7}.', 'Am{1} Sonntag{1} regnete{2} es{2}, also{3} sind{5} wir{4} in{6} einem{7} Café{7} geblieben{5}.'],
    ['J\'aimerais{1} y{2} retourner{3} au{4} printemps{4}.', 'Ich{1} würde{1} gern{1} im{4} Frühling{4} dorthin{2} zurückkehren{3}.']
  ] },
  { id: 'corbeau', lvl: 'fortgeschritten', title: 'Le Corbeau et le Renard', sub: 'Jean de La Fontaine (1668) · Originaltext', s: [
    ['Maître{1} Corbeau{1}, sur{2} un{3} arbre{3} perché{4}, tenait{5} en{6} son{6} bec{6} un{7} fromage{7}.', 'Meister{1} Rabe{1}, auf{2} einem{3} Baum{3} sitzend{4}, hielt{5} in{6} seinem{6} Schnabel{6} einen{7} Käse{7}.'],
    ['Maître{1} Renard{1}, par{2} l\'odeur{3} alléché{4}, lui{5} tint{6} à{7} peu{7} près{7} ce{8} langage{8} :', 'Meister{1} Fuchs{1}, vom{2} Duft{3} angelockt{4}, sprach{6} ungefähr{7} so{8} zu{5} ihm{5}:'],
    ['« Hé{1} ! bonjour{2}, Monsieur{3} du{3} Corbeau{3}. Que{4} vous{5} êtes{5} joli{6} ! que{7} vous{8} me{8} semblez{8} beau{9} !', '„He{1}! Guten{2} Tag{2}, Herr{3} Rabe{3}. Wie{4} hübsch{6} Sie{5} sind{5}! Wie{7} schön{9} Sie{8} mir{8} erscheinen{8}!'],
    ['Sans{1} mentir{1}, si{2} votre{3} ramage{3} se{4} rapporte{4} à{5} votre{5} plumage{5}, vous{6} êtes{6} le{7} Phénix{7} des{8} hôtes{8} de{9} ces{9} bois{9}. »', 'Ohne{1} zu{1} lügen{1}: Wenn{2} Ihr{3} Gesang{3} Ihrem{5} Gefieder{5} entspricht{4}, sind{6} Sie{6} der{7} Phönix{7} unter{8} den{8} Bewohnern{8} dieser{9} Wälder{9}.“'],
    ['À{1} ces{1} mots{1}, le{2} Corbeau{2} ne{3} se{3} sent{3} pas{3} de{3} joie{3} ;', 'Bei{1} diesen{1} Worten{1} ist{3} der{2} Rabe{2} außer{3} sich{3} vor{3} Freude{3};'],
    ['et{1} pour{2} montrer{3} sa{4} belle{5} voix{4}, il{6} ouvre{7} un{8} large{9} bec{8}, laisse{10} tomber{10} sa{11} proie{11}.', 'und{1} um{2} seine{4} schöne{5} Stimme{4} zu{2} zeigen{3}, öffnet{7} er{6} weit{9} den{8} Schnabel{8} und{10} lässt{10} seine{11} Beute{11} fallen{10}.'],
    ['Le{1} Renard{1} s\'en{2} saisit{2}, et{3} dit{4} : « Mon{5} bon{5} Monsieur{5}, apprenez{6} que{7} tout{8} flatteur{8} vit{9} aux{10} dépens{10} de{11} celui{11} qui{11} l\'écoute{12} :', 'Der{1} Fuchs{1} schnappt{2} ihn{2} sich{2} und{3} sagt{4}: „Mein{5} guter{5} Herr{5}, lernen{6} Sie{6}, dass{7} jeder{8} Schmeichler{8} auf{10} Kosten{10} dessen{11} lebt{9}, der{11} ihm{12} zuhört{12}:'],
    ['Cette{1} leçon{1} vaut{2} bien{3} un{4} fromage{4}, sans{5} doute{5}. »', 'Diese{1} Lektion{1} ist{2} einen{4} Käse{4} sicher{5} wert{2}.“'],
    ['Le{1} Corbeau{1}, honteux{2} et{3} confus{4}, jura{5}, mais{6} un{7} peu{7} tard{7}, qu\'on{8} ne{9} l\'y{10} prendrait{10} plus{9}.', 'Der{1} Rabe{1}, beschämt{2} und{3} verlegen{4}, schwor{5}, wenn{6} auch{6} etwas{7} spät{7}, dass{8} man{8} ihn{10} nicht{9} mehr{9} dabei{10} erwischen{10} würde{10}.']
  ] },
  { id: 'cigale', lvl: 'fortgeschritten', title: 'La Cigale et la Fourmi', sub: 'Jean de La Fontaine (1668) · Originaltext', s: [
    ['La{1} Cigale{1}, ayant{2} chanté{2} tout{3} l\'été{3}, se{4} trouva{4} fort{5} dépourvue{6} quand{7} la{8} bise{8} fut{9} venue{9} :', 'Die{1} Grille{1}, die{2} den{3} ganzen{3} Sommer{3} gesungen{2} hatte{2}, fand{4} sich{4} sehr{5} mittellos{6}, als{7} der{8} Nordwind{8} kam{9}:'],
    ['pas{1} un{1} seul{2} petit{3} morceau{3} de{4} mouche{4} ou{5} de{6} vermisseau{6}.', 'kein{1} einziges{2} kleines{3} Stückchen{3} Fliege{4} oder{5} Würmchen{6}.'],
    ['Elle{1} alla{2} crier{3} famine{3} chez{4} la{5} Fourmi{5} sa{6} voisine{6},', 'Sie{1} ging{2} hungerklagend{3} zu{4} ihrer{6} Nachbarin{6}, der{5} Ameise{5},'],
    ['la{1} priant{2} de{3} lui{4} prêter{3} quelque{5} grain{5} pour{6} subsister{6} jusqu\'à{7} la{8} saison{8} nouvelle{9}.', 'und{2} bat{2} sie{1}, ihr{4} etwas{5} Korn{5} zu{3} leihen{3}, um{6} bis{7} zur{8} neuen{9} Jahreszeit{8} zu{6} überleben{6}.'],
    ['« Je{1} vous{2} paierai{3}, lui{4} dit-elle{4}, avant{5} l\'Oût{5}, foi{6} d\'animal{6}, intérêt{7} et{8} principal{9}. »', '„Ich{1} werde{3} Sie{2} bezahlen{3}“, sagte{4} sie{4}, „vor{5} der{5} Ernte{5}, Ehrenwort{6} eines{6} Tieres{6}, Zinsen{7} und{8} Kapital{9}.“'],
    ['La{1} Fourmi{1} n\'est{2} pas{2} prêteuse{3} : c\'est{4} là{4} son{5} moindre{6} défaut{7}.', 'Die{1} Ameise{1} verleiht{3} nicht{2} gern{3}: Das{4} ist{4} ihr{5} kleinster{6} Fehler{7}.'],
    ['« Que{1} faisiez-vous{2} au{3} temps{3} chaud{4} ? » dit-elle{5} à{6} cette{6} emprunteuse{6}.', '„Was{1} taten{2} Sie{2} in{3} der{3} warmen{4} Zeit{3}?“, sagte{5} sie{5} zu{6} dieser{6} Bittstellerin{6}.'],
    ['« Nuit{1} et{1} jour{1} à{2} tout{2} venant{2} je{3} chantais{4}, ne{5} vous{5} déplaise{5}. »', '„Tag{1} und{1} Nacht{1} sang{4} ich{3} für{2} jeden{2}, der{2} vorbeikam{2}, mit{5} Verlaub{5}.“'],
    ['« Vous{1} chantiez{2} ? j\'en{3} suis{3} fort{4} aise{5}. Eh{6} bien{6} ! dansez{7} maintenant{8}. »', '„Sie{1} sangen{2}? Das{3} freut{5} mich{3} sehr{4}. Nun{6} gut{6}! Dann{8} tanzen{7} Sie{7} jetzt{8}.“']
  ] }
];

G.VGDATA = { SEEDS, BRIDGES, CATS, STARTER, TEXTS };
})(typeof window !== 'undefined' ? window : globalThis);
