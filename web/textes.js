/* Relations, rythmes proposés et messages de départ. m : matin, soir, ou vide pour toute heure. {nom} est remplacé par le prénom. */
const RELS = {
  amour: { n: 'Mon amoureuse', g: 'amour', nom: 'Mon amour' },
  maman: { n: 'Maman', g: 'parents', nom: 'Maman' },
  papa: { n: 'Papa', g: 'parents', nom: 'Papa' },
  frere: { n: 'Frère', g: 'fratrie', nom: '' },
  soeur: { n: 'Sœur', g: 'fratrie', nom: '' },
  enfant: { n: 'Enfant', g: 'proches', nom: '' },
  famille: { n: 'Famille', g: 'proches', nom: '' },
  ami: { n: 'Ami(e)', g: 'proches', nom: '' },
};
const GROUPES = { amour: 'Mon amoureuse', parents: 'Parents', fratrie: 'Frères et sœurs', proches: 'Autres proches' };

/* Plages où l'application choisit une heure différente chaque jour. */
const MOMENTS = [
  ['Matin', '06:15', '07:15'], ['Midi', '12:15', '13:15'], ['Fin de journée', '17:30', '18:45'], ['Soir', '19:30', '20:45'],
];
/* Heures fixes proposées, avec la raison. */
const HEURES = {
  ecrire: [['06:30', 'au réveil'], ['12:30', 'à la pause'], ['17:30', 'fin du travail'], ['21:00', 'avant de dormir']],
  appeler: [['06:45', 'avant la journée'], ['12:45', 'à la pause'], ['18:30', 'fin du travail'], ['20:00', 'soirée calme']],
  repos: [['08:30', 'matin tranquille'], ['15:00', 'après le repas'], ['18:00', 'fin d\'après-midi'], ['20:00', 'soirée calme']],
};

const MESSAGES = {
  amour: [
    ['Bonjour mon amour. Ma première pensée de la journée est pour toi.', 'matin'],
    ['Bien dormi ? Je te souhaite une journée aussi belle que ton sourire.', 'matin'],
    ['Coucou toi. Avant de commencer ma journée, je voulais te dire que je t\'aime.', 'matin'],
    ['Bonjour ma chérie. Qu\'est-ce qui t\'attend aujourd\'hui ? Je veux tout savoir.', 'matin'],
    ['Debout, ma belle ! Je crois en toi pour tout ce que tu as à faire aujourd\'hui.', 'matin'],
    ['Un petit mot du matin pour te dire que j\'ai de la chance de t\'avoir.', 'matin'],
    ['Bonjour mon cœur. Prends le temps de manger, et garde-moi un moment ce soir.', 'matin'],
    ['Je me réveille et tu me manques déjà. Belle journée à toi.', 'matin'],
    ['Je pense à toi, là, maintenant, sans raison particulière.', ''],
    ['Comment se passe ta journée ? Raconte-moi un bon moment.', ''],
    ['Merci d\'être là. Tu rends mes journées plus légères.', ''],
    ['Dis-moi une chose qui te ferait plaisir cette semaine.', ''],
    ['J\'ai souri en repensant à notre dernière conversation.', ''],
    ['Bonne nuit mon amour. Repose-toi bien, demain on se raconte tout.', 'soir'],
    ['La journée est finie et c\'est à toi que je pense. Dors bien.', 'soir'],
    ['Avant de dormir : je suis fier de toi. Bonne nuit.', 'soir'],
  ],
  parents: [
    ['Bonjour {nom}. As-tu bien dormi ? Je te souhaite une bonne journée.', 'matin'],
    ['Bonjour {nom}. Je pense à toi ce matin. Comment va la santé ?', 'matin'],
    ['Que Dieu te garde aujourd\'hui, {nom}. Je t\'appelle bientôt.', 'matin'],
    ['{nom}, comment vas-tu ? As-tu besoin de quelque chose ?', ''],
    ['Merci pour tout ce que tu as fait pour moi, {nom}. Je ne l\'oublie pas.', ''],
    ['{nom}, je voulais juste prendre de tes nouvelles. Tout va bien à la maison ?', ''],
    ['Je pensais à tes conseils aujourd\'hui, {nom}. Ils me servent encore.', ''],
    ['Bonsoir {nom}. Comment s\'est passée ta journée ?', 'soir'],
    ['Bonne nuit {nom}. Repose-toi bien.', 'soir'],
  ],
  fratrie: [
    ['Bonjour {nom} ! Bonne journée à toi, et courage pour tout.', 'matin'],
    ['Salut {nom} ! Quoi de neuf de ton côté ?', ''],
    ['{nom}, ça fait un moment. Comment tu vas, vraiment ?', ''],
    ['Hé {nom}, on se parle ce week-end ?', ''],
    ['{nom}, si tu as besoin de quoi que ce soit, je suis là.', ''],
    ['Je viens de repenser à nos bêtises d\'enfants, {nom}. Ça m\'a fait rire.', ''],
    ['Bonsoir {nom}. Ta journée s\'est bien passée ?', 'soir'],
  ],
  proches: [
    ['Bonjour {nom}, je te souhaite une belle journée.', 'matin'],
    ['Bonjour {nom}, comment vas-tu ?', ''],
    ['{nom}, je pensais à toi. Donne-moi de tes nouvelles.', ''],
    ['Salut {nom}, on prend un moment pour se parler cette semaine ?', ''],
    ['Bonsoir {nom}, j\'espère que tout va bien chez toi.', 'soir'],
  ],
};
