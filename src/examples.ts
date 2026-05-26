export interface PhilologicalExample {
  id: string;
  name: string;
  description: string;
  source1Label: string;
  source2Label: string;
  text1: string;
  text2: string;
  era: "Moyen Âge" | "Renaissance" | "Moderne" | "Antiquité";
  author: string;
  language: string;
  isUserAdded?: boolean;
}

export const PHILOLOGICAL_EXAMPLES: PhilologicalExample[] = [
  {
    id: "baudelaire",
    name: "Baudelaire — Spleen (Variante d'Auteur)",
    description: "Charles Baudelaire modifia l'arrangement rythmique de l'angoisse et du deuil spleenétique entre la première édition de 1857 et la seconde de 1861, suite à ses tourments et au procès retentissant des Fleurs du Mal.",
    source1Label: "Fleurs du Mal, Édition originale censurée (1857)",
    source2Label: "Fleurs du Mal, Édition révisée de l'Auteur (1861)",
    text1: "Quand le ciel bas et lourd pèse comme un couvercle\nSur l'esprit gémissant en proie aux longs ennuis,\nEt que de l'horizon embrassant tout le cercle\nIl nous verse un jour noir plus triste que les nuits ;\n\nQuand la terre est changée en un cachot humide,\nOù l'Espérance, ainsi qu'une chauve-souris,\nS'en va battant les murs de son aile timide\nEt se cognant la tête à des plafonds pourris ;\n\nQuand la pluie étalant ses immenses traînées\nD'une vaste prison imite les barreaux,\nEt qu'un peuple muet d'infâmes araignées\nVient tendre ses filets au fond de nos cerveaux,\n\nDes cloches tout à coup sautent avec furie\nEt lancent vers le ciel un affreux hurlement,\nAinsi que des esprits errants et sans patrie\nQui se mettent à geindre opiniâtrement.\n\n— Et de longs corbillards, sans tambours ni musique,\nDéfilent lentement dans mon âme ; l'Espoir,\nVaincu, pleure, et l'Angoisse atroce, despotique,\nSur mon crâne incliné plante son drapeau noir.",
    text2: "Quand le ciel bas et lourd pèse comme un couvercle\nSur l'esprit gémissant en proie aux longs ennuis,\nEt que de l'horizon embrassant tout le cercle\nIl nous verse un jour noir plus triste que les nuits ;\n\nQuand la terre est changée en un cachot humide,\nOù l'Espérance, ainsi qu'une chauve-souris,\nS'en va battant les murs de son aile timide\nEt se heurtant la tête à des plafonds pourris ;\n\nQuand la pluie étalant ses immenses traînées\nD'une vaste prison imite les barreaux,\nEt qu'un peuple muet d'infâmes araignées\nVient tendre ses filets au fond de nos cerveaux,\n\nDes cloches tout à coup sautent avec furie\nEt lancent vers le ciel un affreux hurlement,\nAinsi que des esprits errants et sans patrie\nQui se mettent à geindre opiniâtrement.\n\n— Et de longs corbillards, sans tambours ni musique,\nDéfilent lentement dans mon âme ; l'Espoir,\nPleure, vaincu, et l'Angoisse affreuse, despotique,\nSur mon crâne incliné plante son drapeau noir.",
    era: "Moderne",
    author: "Charles Baudelaire",
    language: "Français"
  },
  {
    id: "moliere",
    name: "Molière — Le Tartuffe (Censure Religieuse et Littéraire)",
    description: "La première version en 3 actes de 1664 (ici le grand monologue de Tartuffe) fut interdite sous la féroce pression de la Cabale des Dévots. Molière dut adoucir et séculariser les références théologiques du texte pour l'autorisation de 1669.",
    source1Label: "Version d'origine interdite (Reconstitution de 1664)",
    source2Label: "Édition finale autorisée (Paris, 1669)",
    text1: "L'amour qui nous attache aux beautés éternelles\nN'étouffe pas en nous l'amour des temporelles ;\nEt nos sens facilement peuvent être charmés\nDes œuvres parfaits que le Ciel a formés.\n\nJe sais qu'un tel discours de moi paraît étrange ;\nMais, après tout, madame, on n'est pas un ange ;\nEt si vous condamnez mon hommage dévot,\nVous devez vous en prendre à votre charmant mot.\n\nAh ! pour être dévot, je n'en suis pas moins homme ;\nEt lorsqu'on voit vos yeux, on se rend et s'assomme.\nDe vos célestes traits l'éclat m'a foudroyé,\nEt vous voir sans aimer serait un cœur noyé.\n\nMon assurance est grande auprès de votre grâce,\nQui seule peut calmer ma dévote menace\nEt purifier mes vœux sous votre saint abri.",
    text2: "L'amour qui nous attache aux beautés éternelles\nN'exclut pas l'amour des beautés temporelles ;\nEt nos sens facilement peuvent être charmés\nDes ouvrages parfaits que le Ciel a formés.\n\nJe sais qu'un tel discours de moi paraît étrange ;\nMais, après tout, madame, on n'en est pas moins ange ;\nEt si vous condamnez mon hommage secret,\nVous devez vous en prendre à votre attrait parfait.\n\nAh ! pour être dévot, je n'en suis pas moins homme ;\nEt lorsqu'on voit vos yeux, on se rend tout en somme.\nDe vos regards divins l'éclat m'a foudroyé,\nEt vous voir sans aimer serait un cœur noyé.\n\nMon espérance est grande auprès de votre grâce,\nQui seule peut calmer ma fragile menace\nEt purifier mes vœux sous votre doux abri.",
    era: "Moderne",
    author: "Molière",
    language: "Français classique"
  },
  {
    id: "flaubert",
    name: "Flaubert — Madame Bovary (Censures Préventives de l'Éditeur)",
    description: "Coupures et édulcorations morales imposées à Flaubert par la Revue de Paris en 1856 pour parer aux poursuites pénales de l'Empire de Napoléon III. Flaubert dut lier l'agonie sensuelle d'Emma Bovary à des images plus pieuses.",
    source1Label: "Manuscrit autographe d'origine d'Auteur (1856)",
    source2Label: "Édition censurée publiée dans la Revue de Paris (1857)",
    text1: "Elle tourna sa tête lentement, et parut saisie d'une joie subite à voir ce crucifix d'or suspendu sur sa couche.\n\nElle baisa le crucifix de toutes ses lèvres altérées, et l’on entendit le râle de sa poitrine s’enfuir vers le ciel dans des frissons de délices et d'extase charnelle.\n\n— Est-ce tout ? demanda à voix basse Emma en ouvrant de grands yeux égarés.\n\n— Oui, dit le prêtre, c’est tout. Oh ! sainte mère céleste, ayez pitié de son pauvre cœur pécheur d'amour terrestre, qui fut si faible et si beau sous la colère des hommes.",
    text2: "Elle tourna sa tête lentement, et parut saisie d'une joie subite à voir ce crucifix d'or suspendu sur sa couche.\n\nElle baisa le crucifix d’un long et pieux embrassement, et rendit l'âme doucement sous les yeux du prêtre, qui récitait les litanies des agonisants en invoquant la paix divine.\n\n— Est-ce tout ? demanda à voix basse Emma.\n\n— Oui, dit le prêtre, c’est tout. Oh ! sainte mère, ayez pitié de son âme repentie sous notre loi sainte, qui fut si faible et si humble devant le tribunal du Très-Haut.",
    era: "Moderne",
    author: "Gustave Flaubert",
    language: "Français"
  },
  {
    id: "lafontaine",
    name: "La Fontaine — Le Pouvoir des Fables (Subterfuge Politique)",
    description: "La Fontaine masqua sa critique acerbe des collecteurs de taxes royale (les 'gapians') sous Colbert en transposant astucieusement le lieu de l'action de 'Paris' à 'Athènes', pour protéger l'œuvre du censeur tout en délivrant son pamphlet.",
    source1Label: "Version manuscrite clandestine d'époque (1675)",
    source2Label: "Édition officielle approuvée avec privilège du Roi (1678)",
    text1: "Dans Paris, le ministre en vain s'alarme et s'écrie ;\nLe peuple rit et chante, oubliant sa patrie\nSous le joug lourd des gapians.\n\nUn jour, au carrefour des ormes, il harangue\nEt tâche d'exciter la colère des gens,\nEt s'en fâche avec peine, employant sa double langue.\n\nLe peuple ne l'écoute pas, tournant le dos sans trêve ;\nChacun s'en va courir après son vain projet,\nL'un veut forcer la gabelle et l'autre fait son rêve.",
    text2: "Dans Athènes, l'orateur en vain s'alarme et s'écrie ;\nLe peuple fuit sa gloire, oubliant sa patrie\nPour des jeux d'enfants infantiles.\n\nUn jour, au carrefour des places, il harangue\nEt tâche d'exciter la sagesse des gens,\nEt s'en lasse avec peine, employant sa noble langue.\n\nLe peuple ne l'écoute pas, tournant le dos sans trêve ;\nChacun s'en va courir après son vain projet,\nL'un veut bâtir un navire et l'autre fait son rêve.",
    era: "Moderne",
    author: "Jean de La Fontaine",
    language: "Français classique"
  },
  {
    id: "montaigne",
    name: "Montaigne — Les Essais (Le fameux 'Exemplaire de Bordeaux')",
    description: "Montaigne revit et enrichit ses Essais directement dans les marges de l'édition imprimée de 1588. Cet exemplaire unique montre l'évolution de son écriture intime vers une philosophie libre de toute barrière académique.",
    source1Label: "Édition imprimée originale de Paris (1588)",
    source2Label: "Annotations manuscrites de Montaigne ('Bordeaux', 1592)",
    text1: "Notre esprit est un instrument vagabond, dangereux et téméraire ; il est malaisé d'y joindre l'ordre et la mesure, tant il est prompt à se répandre.\n\nCeux qui l'ont bridé par des règles étroites ont fait preuve de sagesse publique, mais ils ont gâté sa force naturelle par contrainte de coutumes.\n\nJe me laisse aller comme je me trouve, aimant mieux suivre mon allure libre que de singer les doctes de l'école.",
    text2: "Notre esprit est un outil folâtre et vagabond, dangereux à soi-même et téméraire ; il est malaisé de l'apprivoiser sous un ordre exact d'autrui, tant il aime sa licence naturelle.\n\nCeux qui l'ont gourmandé par des règles étroites ont fait œuvre de police civile, mais ils ont éteint sa vigueur native par tyrannie de lois vaines.\n\nJe m'abandonne au gré de ma fortune présente, aimant mieux couronner ma propre liberté que d'apprendre des pédants de l'académie.",
    era: "Renaissance",
    author: "Michel de Montaigne",
    language: "Moyen Français"
  },
  {
    id: "rousseau",
    name: "Rousseau — Émile ou De l'éducation (La Profession de foi censurée)",
    description: "Rousseau fut forcé par ses éditeurs d'adoucir ses philippiques déistes contre la corruption de l'Église et la théologie révélée dans la Profession de foi du vicaire savoyard. Cela n'empêcha pas le Parlement de Paris de décréter sa prise de corps.",
    source1Label: "Manuscrit originel autographe de Jean-Jacques (1761)",
    source2Label: "Édition originale publiée sous étroite surveillance (Amsterdam, 1762)",
    text1: "Les religions révélées ne sont au fond que des impostures couronnées de rois et de prêtres, destinées à asservir et intimider la raison des nations ignorantes, afin de les mener au combat comme des bêtes de somme.\n\nJe regarde toutes ces lois divines particulières comme des inventions de cerveaux d'ambitieux pour régner sur l'univers, en s'attribuant l'autorité de Dieu même.",
    text2: "Les religions rituelles ne sont souvent que des institutions de police civile, destinées à guider sagement la conduite des peuples simples, et à leur donner des motifs moraux de soumission aux magistrats légitimes.\n\nJe considère ces diverses législations nationales comme des règlements d'ordre public pour pacifier les esprits, en honorant la majesté du Créateur selon les traditions.",
    era: "Moderne",
    author: "Jean-Jacques Rousseau",
    language: "Français"
  },
  {
    id: "villon",
    name: "François Villon — Ballade des Pendus (Ancien Français corrigé Marot)",
    description: "Clément Marot publia la première édition scientifique de Villon en 1533 sous Henri II, modernisant l'ancienne langue féodale de Villon (tracée un siècle plus tôt) pour la rendre intelligible à la Cour.",
    source1Label: "Manuscrit historique du Cardinal de Rohan (vers 1464)",
    source2Label: "Édition critique restaurée et francisée par Marot (1533)",
    text1: "Freres humains qui après nous vivez,\nN’ayez les cuers contre nous endurcis,\nCar se pitié de nous pauvres avez,\nDieu en aura plus tost de vous mercis.\n\nVous nous voyez cy attaschez, cinq, six :\nQuant de la chair, que trop avons nourrie,\nElle est pieça devorée et pourrie,\nEt nous, les os, devenons cendre et pouldre.\n\nDe nostre mal personne ne s'en rye ;\nMais priez Dieu que tous nous vueille absouldre !",
    text2: "Frères humains qui après nous vivez,\nN'ayez vos cœurs contre nous endurcis,\nCar, si pitié de nous pauvres avez,\nDieu aura plus tôt de vous merci.\n\nVous nous voyez ici attachés, cinq, six :\nQuant de la chair, que trop avons nourrie,\nElle est déjà dévorée et pourrie,\nEt nous, les os, devenons cendre et poudre.\n\nDe notre mal personne ne s'en rie ;\nMais priez Dieu que tous nous veuille absoudre !",
    era: "Moyen Âge",
    author: "François Villon",
    language: "Ancien Français"
  },
  {
    id: "corneille",
    name: "Corneille — Le Cid (L'épuration classique post-Querelle)",
    description: "Suite à la célèbre 'Querelle du Cid' menée par Scudéry et l'Académie française sous Richelieu, Pierre Corneille fut contraint de remanier ses alexandrins pour obéir aux notions rigides de pureté linguistique et de décence.",
    source1Label: "Édition originale d'époque du succès du théâtre (1637)",
    source2Label: "Édition corrigée classique dite d'épuration (1648)",
    text1: "Ô rage, ô désespoir, ô vieillesse ennemie !\nN'ai-je donc tant vécu que pour cette infamie,\nEt ne suis-je blanchi dans les travaux guerriers\nPour voir flétrir en un jour tant de nobles lauriers ?\n\nMon bras du sort public si souvent le soutien,\nCe bras qui tant de fois a sauvé l'empire chrétien,\nSe voit aujourd'hui flasque, impuissant, inutile,\nEt l'on me ravit ma gloire en ce combat servile !",
    text2: "Ô rage, ô désespoir, ô vieillesse ennemie !\nN'ai-je donc tant vécu que pour cette infamie,\nEt ne suis-je blanchi dans les travaux des armes\nPour voir flétrir ma gloire en de piteuses larmes ?\n\nMon bras qui de Castille a couronné le soutien,\nEt tant de fois sauvé notre État et mon bien,\nSe fatigue aujourd'hui dans l'âge qui l'accable,\nEt mon honneur est vain face au sort implacable !",
    era: "Moderne",
    author: "Pierre Corneille",
    language: "Français classique"
  },
  {
    id: "proust",
    name: "Proust — Du côté de chez Swann (Ratures des Grondes Épreuves)",
    description: "Marcel Proust travaillait sur les épreuves d'imprimerie en rajoutant des 'paperoles' collées. Cette comparaison montre l'évolution de la célèbre ouverture de la Recherche vers un raffinement poétique de sa mélancolie.",
    source1Label: "Dactylographie corrigée de la main de Proust (1913)",
    source2Label: "Édition Grasset définitive (1913)",
    text1: "Longtemps, je me suis couché de bonne heure. Parfois, à peine ma bougie éteinte, mes yeux se fermaient si vite que je n'avais pas le temps de me dire : 'Je m'endors'.\n\nAtroce angoisse de ma mère s'en retournant en bas, me laissant seul dans cette chambre triste de Combray où le vent faisait battre les volets de bois vert.\n\nEt une heure après, la pensée m'éveillait ; il était temps de chercher le sommeil.",
    text2: "Longtemps, je me suis couché de bonne heure. Parfois, à peine ma bougie éteinte, mes yeux se fermaient si vite que je n'avais pas le temps de me dire: « Je m'endors. »\n\nAngoisse amère de ma mère s'en allant, me laissant seul dans cette chambre obscure de Combray où la lanterne magique projetait ses ombres fantastiques sur le mur.\n\nEt une demi-heure après, la pensée qu'il était temps de chercher le sommeil m'éveillait.",
    era: "Moderne",
    author: "Marcel Proust",
    language: "Français"
  },
  {
    id: "chretien",
    name: "Chrétien de Troyes — Chevalier de la Charrette (Divergence de Scribes)",
    description: "Les romans médiévaux se transmettaient par copies manuscrites. Le scribe Guiot harmonisait la langue dans son atelier champenois, tandis que le scribe picard de Chantilly conservait ses traits phonétiques régionaux d'oïl.",
    source1Label: "Copie de l'atelier champenois de Guiot (XIIIe siècle)",
    source2Label: "Copie picarde alternative du Manuscrit de Chantilly (XIIIe siècle)",
    text1: "La reine qui molt estoit sage,\nli dist covertement par son message\nque d'armes feist le pis qu'il porroit\npor s'onor garder, et qu'il feist semblant de fuir.\n\nEt cil qui n'aimme n'en dit mot,\nreçut le commandement molt doucement,\net s'élança parmi la presse sans cri,\nayant grand hâte d'obéir à sa dame.",
    text2: "La roïne qui moult ere sage,\nli manda par secret message\nqu'il feist trestout le pire de sa chevalerie\npor s'onor garder, et qu'il feist mine de fuir.\n\nEt cil qui n'aimme n'en fait mot,\nreçut le command sagement et moult doucement,\net s'élança dedans la presse sans bruit,\nayant grand talent de faire le gré de sa dame.",
    era: "Moyen Âge",
    author: "Chrétien de Troyes",
    language: "Ancien Français"
  },
  {
    id: "verlaine",
    name: "Verlaine — Romance sans paroles (Corrections en Cellule)",
    description: "Emprisonné à Bruxelles en 1873 pour avoir fait feu sur Arthur Rimbaud, Paul Verlaine dut corriger les épreuves de son recueil. Il censura volontairement ses évocations homosexuelles intimes pour éviter d'aggraver son procès.",
    source1Label: "Manuscrit autographe rédigé avant le drame (1872)",
    source2Label: "Édition originale d'exil imprimée à Sens (1874)",
    text1: "Dans l'ombre morne de nos tristes amours impossibles,\nla fièvre s'éteint lente et muette sur nos corps las.\n\nÔ les baisers perdus de mon jeune ami farouche,\nque la haine a brisés sur ma rouge bouche !\n\nIl pleut doucement sur la ville comme mes pleurs coulent.",
    text2: "Dans l'interminable ennui de la plaine aride,\nla neige si belle brille comme du sable fin.\n\nÔ le vent insolent qui siffle dans la bruyère,\npour chasser des esprits la tristesse première !\n\nIl pleure dans mon cœur comme il pleut sur la ville.",
    era: "Moderne",
    author: "Paul Verlaine",
    language: "Français"
  },
  {
    id: "candide",
    name: "Voltaire — Candide (L'Ironie contre l'Inquisition)",
    description: "Voltaire apporta plusieurs retouches ironiques à Cramer, son imprimeur basque, pour accentuer la satire politique tout en floutant son identité par peur de la répression royale et de l'Inquisition catholique.",
    source1Label: "Manuscrit secret envoyé à Cramer de Genève (1758)",
    source2Label: "Édition princeps définitive anonyme (1759)",
    text1: "L'Inquisiteur fit brûler trois pauvres philosophes en grande pompe historique pour glorifier la toute-puissance de la sainte théologie romaine et des jésuites.\n\nCandide fut fessé en cadence avec de gros bâtons ferrés pendant qu'on chantait des hymnes dévots.\n\nLe jour même, la terre trembla de nouveau avec un fracas horrible qui renversa les églises des moines.",
    text2: "On fit un bel auto-da-fé de quelques pauvres bougres pour empêcher la terre de trembler, en y brûlant des sots dont l'opinion déplaisait au tribunal sacré de l'Inquisition.\n\nCandide fut fessé en cadence pendant qu'on chantait un beau cantique en faux-bourdon.\n\nLe jour même, la terre trembla de nouveau avec un fracas épouvantable qui ne laissa debout aucune maison.",
    era: "Moderne",
    author: "Voltaire",
    language: "Français"
  },
  {
    id: "ocr-errors",
    name: "Coquilles de Numérisation Gallica (Variante technologique)",
    description: "Cas de divergence purement informatique. Les numériseurs automatisés de Gallica font de fausses ligatures sur le s-long (ſ) et confondent les glyphes de l'impression du XVIe siècle avec la lettre F.",
    source1Label: "Sortie OCR brute non-corrigée automatique",
    source2Label: "Saisie philologique humaine vérifiée",
    text1: "Le roy de France deuoit fignaler fon courage pour de-ffendre les fujets de la couronne contre l'inuafion deffeynée par les forces d'Espaigne.\n\nLes fages conſeillers luy dirent d'agir de ſorte que les ennemys fuſſent confus de leur propre fureur.",
    text2: "Le roy de France devoit signaler son courage pour deffendre les sujets de la couronne contre l'invasion desseeignée par les forces d'Espaigne.\n\nLes sages conseillers luy dirent d'agir de sorte que les ennemys fussent confus de leur propre fureur.",
    era: "Renaissance",
    author: "Numériseur Robot Gallica",
    language: "Français classique"
  },
  {
    id: "homere",
    name: "Homère — L'Odyssée (Divergences de transmission et lacunes physiques)",
    description: "La transmission des œuvres antiques s'est faite par des papyrus d'Égypte (très anciens mais souvent arrachés et lacunaires) et des manuscrits byzantins médiévaux plus tardifs mais complets. Cela montre les silences de préservation physique.",
    source1Label: "Papyrus d'Oxyrhynque III, 412 (Égypte, IIIe s. av. J.-C.)",
    source2Label: "Codex Laurentianus 32.9 (Byzance, XVe siècle)",
    text1: "Dis-moi, Muse, cet homme aux mille détours, qui erra si longtemps\n[coupe: ..............................................................]\naprès avoir détruit la citadelle sacrée de Troie.\n\nIl vit les cités de nombreux hommes et connut leurs esprits,\n[coupe: ..............................................................]\net souffrit en son cœur de nombreuses douleurs sur la mer, pour sauver sa vie.",
    text2: "Dis-moi, Muse, cet homme aux mille détours, qui erra si longtemps,\net fut ballotté de rivage en rivage,\naprès avoir détruit la citadelle sacrée de Troie.\n\nIl vit les cités de nombreux hommes et connut leurs esprits,\net sur les flots écumeux et rudes,\net souffrit en son cœur de nombreuses douleurs sur la mer, pour sauver sa vie et assurer le retour de ses compagnons.",
    era: "Antiquité",
    author: "Homère",
    language: "Grec ancien traduit"
  },
  {
    id: "balzac-catherine",
    name: "Balzac — Catherine de Médicis (Variations et morale politique)",
    description: "Honoré de Balzac révisa ses textes lors du rassemblement de la Comédie Humaine. Il adoucit ici l'une de ses charges les plus cyniques contre la reine Catherine de Médicis afin de sacrifier au goût de son lectorat légitimiste.",
    source1Label: "Le Cabinet de Lecture, feuilleton préliminaire (1830)",
    source2Label: "Édition Furne corrigée de référence (Paris, 1842)",
    text1: "Catherine de Médicis sauva la couronne de France en signant le décret de mort des huguenots. Le massacre de la Saint-Barthélemy ne fut pas un crime de fanatisme religieux, mais une sanglante nécessité de salut public commandée par une femme forte.\n\nLes rois de France d'alors étaient des fantoches lâches et féroces, que les Guises manipulaient au gré de leurs pillages et de leurs hontes cléricales.",
    text2: "Catherine de Médicis protégea l'héritage de ses fils en maintenant l'unité du royaume. Le drame de la Saint-Barthélemy fut une terrible et douloureuse mesure d'État, imposée par l'anarchie des factions intestines sous l'influence des ambitions étrangères.\n\nLes souverains de cette triste époque durent s'allier de force aux chefs de la maison de Guise pour résister au déchirement complet du pouvoir légitime.",
    era: "Moderne",
    author: "Honoré de Balzac",
    language: "Français"
  },
  {
    id: "balzac-ocr",
    name: "Balzac — Illusions perdues (Altération optique par OCR)",
    description: "La conversion mécanique de textes anciens par les premiers logiciels de numérisation produit des coquilles classiques par confusion des f-longs et des ligatures. C'est l'erreur d'OCR type.",
    source1Label: "Scan OCR brut non corrigé par l'algorithme Gallica",
    source2Label: "Édition Furne originale vérifiée par relecture critique (1843)",
    text1: "Lucien de Rubempré ne put s'empêcher de fignaler fon indignation au milieu de ce diner de rnoines... l'on y parloit de l'Invention de l'imprimerie cornme d'un fléau d'Eftat.\n\nLes ſages conſeillers du preſſeur luy dirent d'agir de ſorte que les ennemys fuſſent confus de leur propre fureur fectaire.",
    text2: "Lucien de Rubempré ne put s'empêcher de signaler son indignation au milieu de ce dîner de moines... l'on y parloit de l'invention de l'imprimerie comme d'un fléau d'État.\n\nLes sages conseillers du presseur luy dirent d'agir de sorte que les ennemys fussent confus de leur propre fureur sectaire.",
    era: "Moderne",
    author: "Honoré de Balzac",
    language: "Français"
  },
  {
    id: "maupassant-boule",
    name: "Maupassant — Boule de Suif (Censure patriotique et bourgeoise)",
    description: "Guy de Maupassant dut réécrire une partie de sa célèbre nouvelle en 1880 lors de son intégration dans le collectif naturaliste des 'Soirées de Médan', afin d'atténuer la crudité de l'occupation prussienne et la trahison bourgeoise.",
    source1Label: "Manuscrit autographe originel de Maupassant (1879)",
    source2Label: "Édition originale collective imprimée Charpentier (1880)",
    text1: "L'officier prussien, avec une morgue féroce, exigea les charmes charnels de la pauvre fille pour laisser passer la diligence de ces riches lâches bourgeois qui l'imploraient de se sacrifier pour leurs écus.\n\nElle céda, le cœur plein de haine patriotique, souillée par les baisers répugnants de la brute en uniforme, tandis que les honnêtes dames priaient Dieu d'ignorer cet adultère forcé.",
    text2: "L'officier prussien, avec une exigence absolue de vainqueur, exigea le sacrifice de la pauvre fille pour accorder le sauf-conduit à la diligence de ces respectables voyageurs qui l'exhortaient au dévouement.\n\nElle céda, l'âme brisée par le devoir patriotique, subissant le caprice humiliant du vainqueur en uniforme, tandis que les grandes dames invoquaient le calme divin pour dissimuler leur soulagement.",
    era: "Moderne",
    author: "Guy de Maupassant",
    language: "Français"
  },
  {
    id: "maupassant-silence",
    name: "Maupassant — Bel-Ami (Silence de numérisation ou lacune de saut)",
    description: "Les lacunes accidentelles (saut du même au même ou page omise) suppriment des paragraphes entiers du fil de lecture pendant les opérations de transfert automatique des collections libres de droits.",
    source1Label: "Version numérique amputée (Saut de ligne accidentel)",
    source2Label: "Édition de référence de l'œuvre complète (Paris, 1885)",
    text1: "Georges Duroy descendit les boulevards extérieurs en rêvant d'or et de gloire.\n[coupe: ..............................................................]\nIl ne pensait plus à son vieil ami Forestier, mais à la fille de Mme Walter dont le regard l'avait troublé en plein salon.",
    text2: "Georges Duroy descendit les boulevards extérieurs en rêvant d'or et de gloire.\nIl entra dans le café de la Rotonde pour boire une absinthe fraîche et écouter les rumeurs de la foule parisienne qui lui semblaient des acclamations de sa grandeur future, avant de reprendre sa marche confiante.\nIl ne pensait plus à son vieil ami Forestier, mais à la fille de Mme Walter dont le regard l'avait troublé en plein salon.",
    era: "Moderne",
    author: "Guy de Maupassant",
    language: "Français"
  },
  {
    id: "hugo-miserables",
    name: "Victor Hugo — Les Misérables (L'Évolution du mythe de Gavroche)",
    description: "Victor Hugo composa Les Misérables sur près de vingt ans. Cette variante atteste de l'accentuation épique et lyrique du sacrifice héroïque du jeune gamin de Paris entre ses ébauches de 1848 et les épreuves relues en exil.",
    source1Label: "Grand Manuscrit de rédaction préparatoire (Paris, 1848)",
    source2Label: "Édition originale d'exil définitive d'Albert Lacroix (1862)",
    text1: "Gavroche entra au milieu de la fusillade pour ramasser les cartouches des soldats morts devant la barricade croulante.\n\nUne balle de fusil le frappa à la poitrine. Il tomba sur le pave, mais se redressa bien vite et entonna sa petite chanson de gamin de Paris en riant au nez de la troupe.",
    text2: "Gavroche entra dans la tempête de plomb pour ramasser les cartouches de la mort devant la barricade rouge.\n\nUne première balle le toucha au cœur. Il tomba sur le pavé gras, puis se redressa tout debout, un filet de sang sur les lèvres, et chanta son dernier couplet superbe en bravant la mort avant de s'éteindre à jamais.",
    era: "Moderne",
    author: "Victor Hugo",
    language: "Français"
  },
  {
    id: "zola-germinal",
    name: "Émile Zola — Germinal (Censure préventive de la révolte des mineurs)",
    description: "Les administrations de censure républicaines redoutaient la ferveur insurrectionnelle de Germinal. Zola dut édulcorer les passages dénonçant de façon trop crue l'action de l'armée gouvernementale face à la grève d'Anzin.",
    source1Label: "Manuscrit original autographe non expurgé d'Émile Zola (1884)",
    source2Label: "Édition Charpentier approuvée pour la diffusion publique (1885)",
    text1: "La troupe de soldats commandée par l'État tira sur la foule désannée des mineurs affamés. Ce fut une tuerie infâme où le sang ouvrier coula pour préserver les dividendes sacrés des actionnaires de la Régie.\n\nÉtienne cria sa haine de la République bourgeoise et appela à la révolution sociale mondiale contre l'ordre de la bourgeoisie assassine.",
    text2: "La troupe de soldats débordée par l'émeute fit feu sur la foule révoltée des mineurs en grève. Ce fut un drame affreux où la force publique dut s'imposer pour maintenir l'ordre et le respect des lois républicaines.\n\nÉtienne déplora cette sanglante fatalité et se prit à rêver d'un avenir plus juste où la haine des classes s'effacerait devant la concorde sociale.",
    era: "Moderne",
    author: "Émile Zola",
    language: "Français"
  }
];
