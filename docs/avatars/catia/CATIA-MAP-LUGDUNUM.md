# Catia et les miniatures dans Explorer

Cet incrément conserve les [208 rendus Blender de Catia](CATIA-MAP-V1.md), les trois jeux de miniatures existants et le choix d’avatar enregistré. Il ne demande aucun modèle supplémentaire ni aucune nouvelle autorisation.

## Comportement

- À pied, plusieurs petits déplacements peuvent maintenant confirmer ensemble un pas. Par exemple, avec une précision de 3 m et une vitesse de 1,2 m/s, trois secondes de marche régulière à un relevé par seconde dépassent le seuil de 3 m. Les relevés incohérents, les grands sauts et les positions marquées comme fictives interrompent la détection. Les contrôles de découverte continuent à lire le GPS brut.
- La course commence à 2,2 m/s et reste active jusqu’à ce que l’allure repasse sous 1,9 m/s lors d’un déplacement confirmé. Un arrêt explicite remet Catia au repos. Les pas ralentissent aux faibles vitesses. Le rythme maximal des sprites demeure de 10 images par seconde et le repos de 2 images par seconde. Ces cadences concernent les poses de Catia, pas le rafraîchissement global de la carte.
- Un losange turquoise sur la boussole aux pieds suit l’orientation relative à l’écran, par secteurs de 45°. Une marge de 5° limite les changements rapides à la frontière entre deux poses. En cas de cap inconnu, Catia est de face et le losange disparaît.
- À la fermeture de la fiche après une nouvelle inscription au carnet, un éclat doré dure environ une seconde. L’effet est décoratif et n’écrit rien. Le chargement initial, le GPS simulé et la réduction des animations ne le déclenchent pas.
- À zoom rapproché, les miniatures conservent les positions, les sources et les statuts de vérification des lieux. Le socle reçoit une ombre, un cercle turquoise à proximité et un cercle or lors de la sélection. Aucun cycle d’animation permanent ne tourne sur les monuments.
- Les images du joueur demandent un rafraîchissement du marqueur au chargement du PNG et aux changements de la surimpression. Le suivi continu des vues du marqueur est désactivé. Les clips ne sont préchargés que lorsque l’animation est active. Un relevé GPS intermédiaire sous le seuil de déplacement n’interrompt plus une interpolation iOS en cours.

## Contrôles

Sous Node 24, exécuter `node --experimental-strip-types --test tests/catia-motion.test.ts tests/catia-map.test.ts tests/monument-miniature.test.ts tests/native-poi-map.test.ts`. Ceci couvre les calculs, les ressources et les composants avec doubles de test. L’affichage natif et la consommation restent à mesurer sur téléphone.

1. Sans GPS, toucher « Catia · aperçu sans position GPS » sous le personnage pour ouvrir les commandes, puis vérifier les huit orientations, le repos, la marche, la course et la pause dans l’aperçu. Vérifier également l’option de retour à l’avatar sauvegardé.
2. En simulation, passer du joystick au trajet accéléré, puis s’arrêter. Aucune inscription au carnet et aucun éclat de découverte ne doivent se produire.
3. En GPS réel, observer l’orientation en tournant la carte. Ouvrir puis refermer la fiche d’un lieu après une découverte. Vérifier l’éclat unique, puis rouvrir cette même fiche et contrôler l’absence de second éclat.
4. Sur iOS et Android, tester le premier affichage à froid, le retour d’arrière-plan, le changement d’onglet et une carte déplacée hors du champ de Catia. Vérifier la réduction des animations, notamment sur Android où la carte capture le marqueur sous forme d’image.
5. Contrôler le socle des théâtres de Lyon, de Fourvière et du temple d’Auguste et de Livie à Vienne. Vérifier le retour aux repères ordinaires quand on dézoome.
