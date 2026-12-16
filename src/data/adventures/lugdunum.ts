/** Objects are game illustrations. Only the accompanying notes describe documented facts. */
export const LUGDUNUM = "lyon-lugdunum";
export const title = "Les voix de Fourvière";
export const badge = "Mémoire de Fourvière";
export const prologue =
  "Un galop, un éclat de rire, une note de musique. Catia a retrouvé trois indices pour son exposition. À quel spectacle appartient chacun d’eux ?";
export const theatreSource =
  "https://lugdunum.grandlyon.com/un-musee-de-sites/theatres-romains";
export const mosaicSource =
  "https://lugdunum.grandlyon.com/Oeuvre/14016-Mosaique-des-Jeux-du-cirque";
export type Chapter = {
  id: string;
  poiId: string;
  panel: 0 | 1 | 2;
  scene: string;
  clue: string;
  question: string;
  choices: readonly [string, string, string];
  correct: 0 | 1 | 2;
  hint: string;
  reveal: string;
  name: string;
  period: string;
  rarity: "Singulier" | "Rare" | "Exceptionnel";
  note: string;
  source: string;
};
export const chapters: readonly Chapter[] = [
  {
    id: "lugdunum-dauphin-v1",
    poiId: "osm-way-88526510",
    panel: 0,
    scene: "Le galop",
    clue: "Sur une mosaïque du musée, des chars se poursuivent. Au milieu de la piste, une rangée de dauphins sert à compter les tours. Catia a une question de détective pour toi.",
    question:
      "La mosaïque a été trouvée à Lyon. Que prouve-t-elle à elle seule ?",
    choices: [
      "Elle situe la piste à Fourvière",
      "Elle montre une course de chars",
      "Elle donne le plan du cirque de Lyon",
    ],
    correct: 1,
    hint: "Distingue le lieu de découverte de l’image et le lieu que l’artiste a choisi de représenter.",
    reveal:
      "Tu as identifié le spectacle. La ville représentée reste une énigme. Passons maintenant du bruit des roues aux rires du public.",
    name: "Dauphin des jeux",
    period: "Gaule romaine · IIᵉ siècle",
    rarity: "Singulier",
    note: "La mosaïque des Jeux du cirque, découverte rue Jarente en 1806, montre plusieurs moments d’une course. Les dauphins font partie du compte-tours. Le musée précise que rien ne permet d’identifier la piste représentée comme celle de Lyon.",
    source: mosaicSource,
  },
  {
    id: "lugdunum-maquette-v1",
    poiId: "theatre-lyon",
    panel: 1,
    scene: "Le rire",
    clue: "Observe la pente depuis un espace autorisé. Le grand théâtre en épouse la forme. Deux volées de gradins accueillaient environ 5 000 personnes. Avec la troisième, elles étaient près de 10 000. On y jouait notamment des comédies.",
    question:
      "Catia classe les plans du théâtre. Que change la troisième volée ?",
    choices: [
      "La capacité double environ",
      "Il y a trois fois plus de places",
      "Le théâtre devient un cirque",
    ],
    correct: 0,
    hint: "Combien de groupes de 5 000 personnes peuvent s’asseoir dans 10 000 places ?",
    reveal:
      "Deux fois plus de spectateurs pour entendre les répliques. Et si l’on cherchait maintenant une scène plus intime ?",
    name: "Théâtre de poche",
    period: "Antiquité romaine",
    rarity: "Rare",
    note: "Le théâtre s’appuie sur la colline. Il a été agrandi et sa scène a été reconstruite. Les ruines visibles de nos jours ont aussi fait l’objet de reconstructions partielles au XXᵉ siècle.",
    source: theatreSource,
  },
  {
    id: "lugdunum-marbre-v1",
    poiId: "osm-way-88526506",
    panel: 2,
    scene: "La note",
    clue: "Voici le petit voisin du grand théâtre. L’odéon accueillait musique et déclamations. Au pied de ses gradins, le dallage associe des pierres venues de plusieurs régions, dont le porphyre vert de Grèce et le rouge d’Égypte.",
    question:
      "Un musicien a perdu son chemin. Son indice associe musique et pierres colorées. Où se produit-il ?",
    choices: [
      "Sur la piste du cirque",
      "Dans le grand théâtre aux 10 000 places",
      "À l’odéon",
    ],
    correct: 2,
    hint: "Le plus petit des deux édifices de spectacle était particulièrement adapté à la musique.",
    reveal:
      "La musique retrouve sa scène. La pierre conserve aussi la trace des échanges entre les régions de l’Empire.",
    name: "Rosace de l’odéon",
    period: "Antiquité romaine",
    rarity: "Exceptionnel",
    note: "L’odéon pouvait accueillir jusqu’à 3 000 spectateurs. Le pavement de son orchestra réunit des pierres de plusieurs couleurs et provenances. Le motif de cette rosace est une création de Vestige.",
    source: theatreSource,
  },
];
export const collectedCount = (owned: readonly string[]) =>
  chapters.filter((chapter) => owned.includes(chapter.id)).length;
export const hasBadge = (owned: readonly string[]) =>
  collectedCount(owned) === chapters.length;
