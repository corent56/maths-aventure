# Maths Aventure — CP & CE2

Jeu de maths bienveillant : carte d'aventure, voix off, œuf mystère qui éclot, album de créatures.
Chaque étape se joue en **3 difficultés** (🌱 Facile, 🔥 Moyen, 🏆 Expert) qui font évoluer la créature.
Aucune dépendance, aucun build.

## Flammèche — modes CP++ et CE2

Sur l'accueil, **Jouer avec Flammèche** ouvre deux cartes, **CP++** et **CE2**. Chaque carte comporte quatre étapes, avec trois difficultés et une progression indépendante. Les étapes se déverrouillent en réussissant la difficulté Facile de l'étape précédente.

- **CP++** propose les défis mixtes, le sentier des additions, le pont des soustractions et les nombres cachés.
- **CE2** propose les défis mixtes, la tour des retenues, la forge des tables et la grotte des partages.

Les défis mixtes suivent cette progression.

| Mode | Facile | Moyen | Expert |
| --- | --- | --- | --- |
| **CP++** | Additions, soustractions et nombres manquants jusqu'à 20 | Calculs jusqu'à 50, au clavier | Calculs et nombres manquants jusqu'à 100 |
| **CE2** | Retenues jusqu'à 100, tables de 2 à 5 et partages | Calculs jusqu'à 1000, tables et divisions de 2 à 9 | Retenues, divisions et calculs en deux étapes |

Les deux modes partagent un total de **144 questions** entre leurs défis mixtes et leurs étapes thématiques.
Les défis mixtes alternent les familles de calculs. En CE2, les additions et les soustractions alternent aussi. Les étoiles CP++ et CE2 sont séparées,
enregistrées automatiquement et conservées après rechargement. Elles ne modifient pas les parcours CP et CE2 historiques.
Le bouton **Une astuce avec Flammèche** affiche une explication du calcul en étapes et la raconte avec la voix du dragon.
Cette aide apparaît aussi après une erreur.

Le lien **Premiers pas : les petites additions du CP** conserve le pilote initial en essai libre, sans enregistrer
d'étoile ni de déblocage. Le même niveau, ouvert depuis la carte CP, conserve la progression et les anciennes sauvegardes.

- Clairière illustrée et dragon SVG : regards, clignements, respiration, ailes, expressions, salut et bouche animée pendant les répliques.
- Pommes rouges et jaunes qui arrivent par groupes, se réunissent et se comptent avec la voix. Le bouton
  **Comptons ensemble** propose l'aide ; elle démarre aussi après une erreur. En Expert, les pommes apparaissent seulement à ce moment-là.
- Éclosion avec suspense, petite patte sous la coquille et apparition du dragon. Trois formes : bébé,
  ailes bleues plus grandes, puis ailes dorées et médaille. Ces formes se retrouvent dans l'album.
- **605 fichiers MP3 de synthèse en français pour les aventures** dans `media/audio/`. Les compagnons ont des voix Piper distinctes.
  Les questions et les explications enregistrées auparavant utilisent Denise (Microsoft Edge). Les clips sont
  disponibles hors ligne et le volume des bruitages baisse automatiquement pendant les dialogues.
  Le fichier `js/recorded-audio.js` associe chaque son à son texte exact : modifier une réplique réactive la voix du navigateur
  pour cette réplique jusqu'à sa régénération. Les autres étapes des parcours historiques gardent la voix du navigateur.
- La question suivante attend la fin de l'encouragement. Une sortie de l'écran arrête les dialogues et les aides en cours.
  Bouton de coupure du son, affichage mobile, zoom et préférence système de réduction des animations pris en charge.

Le jeu reste utilisable en double-clic. Aucun outil de développement n'est nécessaire pour jouer.

### Les amis de Flammèche

Chaque étape des modes CP++ et CE2 cache un compagnon différent dans son œuf. Il accompagne l'enfant dans son
propre décor, l'encourage avec ses répliques, puis sort de l'œuf et évolue en Moyen et en Expert :

| Compagnon | Décor | Étapes | Évolutions (Moyen → Expert) |
| --- | --- | --- | --- |
| 🐲 Flammèche le dragon | La clairière magique | Les défis CP++, Les défis CE2 | ailes bleues → ailes dorées et médaille |
| 🦉 Comète la chouette | La forêt étoilée | Le sentier des additions, La grotte des partages | ailes bleu nuit et écharpe → ailes dorées et médaille |
| 🦦 Plouf la loutre | La rivière chantante | Le pont des soustractions, La tour des retenues | lunettes de plongée et queue bleue → queue dorée et médaille |
| 🦊 Brindille le renard | Le bois d'automne | Les nombres cachés, La forge des tables | couronne de fleurs → pelage doré et médaille |

Sur l'écran des aventures, toucher un compagnon le fait sauter de joie et se présenter. L'album de chaque mode
montre les compagnons déjà éclos et un œuf mystère pour les autres. Les étapes « défis » gardent Flammèche,
donc les sauvegardes existantes ne changent pas.

- **Dessins** (`js/companions.js`) : les SVG reprennent les classes du dragon (`dragon-body`, `dragon-eyes`,
  `dragon-mouth`…), donc ils ont les mêmes animations (respiration, clignement, regard, parole, joie). Les couleurs
  par forme et les décors sont dans `css/companions.css`.
- **Attribution** : la table `LEVEL_COMPANIONS` en bas de `js/companions.js` associe un identifiant d'étape à un
  compagnon. Une étape absente de la table garde Flammèche.
- **Voix.** Les présentations, les encouragements et les dialogues de Flammèche, Comète, Plouf et Brindille
  ont leurs propres enregistrements français. Si une phrase est générée en cours de jeu, la synthèse du navigateur
  prend le relais.
- **Ajouter un compagnon** : appeler `FlameAdventure.register("id", { name, fullName, emoji, rewardId, eggColor,
  paw, sceneClass, sceneTitle, sceneTagline, greeting, evolution, draw, lines, modeLines })` sur le modèle de
  Comète, puis l'ajouter dans `LEVEL_COMPANIONS`.

### L'accueil

Chaque joueur a une **classe** (CP ou CE2), choisie à la création du profil et modifiable dans **Mon profil**
(toucher son avatar ✏️, ou le badge 🎒 à côté de « Choisis ton aventure »). L'accueil montre les mondes de sa classe,
tous avec la même carte :

| Classe | Mondes affichés |
| --- | --- |
| CP | Parcours CP · Aventure CP++ (Flammèche et ses amis) · Défis CP |
| CE2 | Parcours CE2 · Aventure CE2 (Flammèche et ses amis) · Défis CE2 |

Le lien **Voir aussi les mondes des autres classes** affiche les autres mondes (pour réviser ou aller plus loin).
Un joueur créé avant l'arrivée des classes la choisit une seule fois, à sa prochaine connexion.

Chaque carte montre son type, ses œufs éclos, ses étoiles et une barre de progression. Le bouton 🏠 de chaque carte
de parcours ramène à l'accueil. **Mes compagnons** ouvre l'écran de Flammèche et ses amis (les toucher pour les
entendre, premiers pas du CP). La classe d'un monde est son champ `classe` (`"cp"` ou `"ce2"`) ; pour les profils
`cp` / `ce2` et les modes d'aventure, elle est déduite automatiquement.

### Les défis

Deux parcours, **Défis CP** et **Défis CE2**, où toutes les épreuves sont ouvertes et rapportent plus de pièces
(`js/challenges.js`). Les étoiles de l'ancien parcours unique « Défis » sont reprises dans le bon parcours.

**Défis CP**

| Défi | Type | Gains |
| --- | --- | --- |
| ⏱️ Sprint du CP | 60 s : additions, soustractions, compléments | 2 🪙 par bonne réponse, +10 si record battu |
| ⏱️ Sprint des nombres | 60 s : avant / après / entre, doubles, le plus grand | 2 🪙 par bonne réponse, +10 si record battu |
| 🛒 Le petit marché | monnaie jusqu'à 10 €, 20 €, puis en deux étapes | 25 / 40 / 60 🪙 (Facile / Moyen / Expert), puis 8 |
| 🔮 Les devinettes | avant / après, « je pense à un nombre », dizaines et unités | 25 / 40 / 60 🪙, puis 8 |
| 🐮 Les problèmes de la ferme | ajouter, enlever, pattes, moitiés, paniers | 25 / 40 / 60 🪙, puis 8 |
| 🎯 À peu près combien ? | ordres de grandeur : 29 + 41, 19 × 3… sans calculer exactement | 25 / 40 / 60 🪙, puis 8 |
| ⏱️ Sprint des doubles | 60 s : doubles, moitiés, compléments à 10, +10 | 2 🪙 par bonne réponse, +10 si record battu |
| ⏱️ Sprint de l'horloge | 60 s : heures pile et demies, jours de la semaine | 2 🪙 par bonne réponse, +10 si record battu |
| 📐 Le petit géomètre | côtés, formes, solides, quadrillage, faces du cube | 25 / 40 / 60 🪙, puis 8 |
| 🧩 Les casse-têtes | pattes de poules et de lapins, escargot, manège, moitiés | 25 / 40 / 60 🪙, puis 8 |

**Défis CE2**

| Défi | Type | Gains |
| --- | --- | --- |
| ⏱️ Sprint des tables | 60 s : tables de 2 à 9 | 3 🪙 par bonne réponse, +15 si record battu |
| ⏱️ Marathon du calcul | 90 s : calculs jusqu'à 100, nombres manquants, tables, au clavier | 4 🪙 par bonne réponse, +20 si record battu |
| 🛒 Les problèmes du marché | problèmes d'argent en plusieurs étapes | 30 / 50 / 80 🪙 (Facile / Moyen / Expert), puis 10 |
| 🔮 Les énigmes de nombres | « Je pense à un nombre… », pattes, roues | 30 / 50 / 80 🪙, puis 10 |
| 🦓 Le grand défi du zoo | multiplications, partages, demi-tarifs, tiers | 30 / 50 / 80 🪙, puis 10 |
| ⌛ Les problèmes du temps | heures, minutes, durées | 30 / 50 / 80 🪙, puis 10 |
| 🎯 Les ordres de grandeur | 398 + 512, 48 × 21, 1 302 ÷ 7… sans calculer exactement | 30 / 50 / 80 🪙, puis 10 |
| ⏱️ Sprint du calcul malin | 60 s : +9, +19, ×10, ×100, ÷10, 47 + 30 | 3 🪙 par bonne réponse, +15 si record battu |
| 📐 Le grand géomètre | angles droits, figures, symétrie, périmètre, solides, quadrillage | 30 / 50 / 80 🪙, puis 10 |
| 🧩 Les casse-têtes | têtes et pattes, âges, escargot dans le puits, train, achats | 30 / 50 / 80 🪙, puis 10 |
| 🧪 Le labo des mesures | conversions, 2 m 35 cm = ? cm, durées, côté manquant | 30 / 50 / 80 🪙, puis 10 |

**Défis chronométrés** : une fenêtre explique la règle et rappelle le record, puis compte à rebours « 3, 2, 1, partez ! ».
L'anneau du chrono se vide et passe au rouge dans les 10 dernières secondes. Les questions s'enchaînent sans phrase de
félicitations pour ne pas perdre de temps. À la fin : nombre de bonnes réponses, record (enregistré dans la sauvegarde
du joueur), médaille gagnée, pièces gagnées, et « Rejouer ». Réglages par défi : `timer`, `coinPerAnswer`, `recordBonus`,
`medals` (bonnes réponses pour 🥉 🥈 🥇 💎 ; par défaut 4 / 8 / 12 / 16 par minute de chrono).

**Défis difficiles** : 5 problèmes à résoudre au clavier pour faire éclore un trophée. Réglages : `coins` (gain de la
première réussite par difficulté) et `replayCoins` (gain en rejouant). Les problèmes utilisent le type `problem`
(formules avec `a`, `b`, `c`) ; le type `mix` mélange plusieurs types d'exercices.

**Ordres de grandeur** (🎯) : le calcul est trop difficile pour être fait de tête (398 + 512, 48 × 21, 1 302 ÷ 7…).
Parmi les 4 réponses, une seule a le bon ordre de grandeur : les autres sont 10 fois trop grandes, 10 fois trop petites
ou environ 3 fois trop loin. L'enfant arrondit les nombres (398 ≈ 400, 512 ≈ 500) et choisit la réponse proche de son
estimation. Type d'exercice `estimate`.
Les propositions se rapprochent avec la difficulté (`close`) :
- **Facile** (`close: 0`) : pièges ×10, ÷10 ou environ ×3 ; arrondir au premier chiffre suffit.
- **Moyen** (`close: 1`) : un piège ×10 et deux réponses à 40-70 % du résultat ; il faut éliminer.
- **Expert** (`close: 2`) : quatre réponses à 10-25 % les unes des autres, avec les mêmes derniers chiffres
  (2 889, 3 389, 3 889, 1 889) ; il faut arrondir finement (4 832 ≈ 4 800).

Le jeu vérifie qu'une seule réponse est nettement la plus proche de l'estimation.
En CE2, l'élan va ensuite jusqu'aux dizaines de milliers (`beyond`).

### Animations et interactions

Le module `js/fx.js` (styles dans `css/fx.css`) rend le jeu plus vivant, sans changer les écrans :

- **Compagnons expressifs** : ils suivent le doigt ou la souris des yeux, font des mimiques tout seuls (coucou,
  saut, clin d'œil, regard autour, dandinement), prennent une **mine triste** après une erreur puis encouragent, et
  sautent de joie après une bonne réponse. Les toucher (compagnon de route, scène d'aventure, boutique) les fait
  rire, avec des cœurs et une petite phrase.
- **Bulles de dialogue** : le compagnon de route affiche ses encouragements (« Bravo ! », « Pas grave, on réessaie ! »).
- **Récompenses visibles** : « +1 ⭐ » (ou « +2 🪙 » en chrono) s'envole de la bonne réponse ; la bonne réponse
  brille, la mauvaise rebondit ; le compteur de pièces de l'accueil défile quand on en a gagné.
- **Écrans** : transition glissée entre les écrans ; ciel animé (nuages, étincelles) sur l'accueil et « Qui es-tu ? » ;
  sur la carte, le chemin avance et une flèche 👇 montre l'étape à jouer.
- **Toucher** : chaque bouton s'écrase légèrement ; à la souris, les cartes s'inclinent en 3D avec un reflet.
- **Bruitages** (synthétisés, sans fichier) : boing doux pour une erreur, whoosh entre les écrans, rire, tic-tac
  des pièces, fanfare… Un bouton **🔊/🔇** en bas à gauche coupe ou remet le son ; le choix est mémorisé.

Toutes ces animations respectent la préférence système « réduire les animations ».

### Question bonus en fin d'étape

Sur chaque carte de victoire (sauf les chronos), un bouton doré **🎁 Question bonus !** propose un problème en plusieurs
étapes, plus difficile, qui rapporte plus de pièces : CP 12 / 18 / 25 🪙 et CE2 15 / 25 / 35 🪙 selon la difficulté
(la moitié quand on l'a déjà réussi sur cette étape).

- **Mise en scène** : un coffre tombe, tremble et s'ouvre dans des rayons dorés ; « QUESTION BONUS » arrive lettre par
  lettre ; un crayon écrit tout seul à côté du conseil « Prends un papier et un crayon : il y a plusieurs étapes. Prends
  ton temps ! ». En cas de réussite, la carte s'illumine, des pièces jaillissent et le compagnon danse.
- **Le problème** est choisi dans le même domaine que l'étape (calcul, nombres, monnaie, temps, mesures, géométrie,
  fractions…) et selon la classe. Il y en a 21 pour le CP et 22 pour le CE2 (`js/bonus.js`), avec des nombres tirés au hasard.
- **Outils** : 🔊 réécouter, ✏️ un **brouillon** où l'on écrit avec le doigt ou la souris, 💡 **un coup de pouce** qui
  montre une étape (jamais la dernière ; chaque coup de pouce retire un peu de gain), et « Plus tard ».
- **Après 3 erreurs**, toutes les étapes s'affichent **sauf le résultat final** (« 72 − 18 − 24 = ? ») : l'enfant fait
  le dernier calcul lui-même, pour un gain réduit.

### Quand on se trompe : les étapes, jamais la réponse

Dans les étapes au clavier, après 3 erreurs sur une même question, le jeu ne donne plus la réponse. Il montre **les
étapes du calcul, la dernière restant à finir** (« Les dizaines : 4 + 3 + 1 de retenue = ? »), et le compagnon les lit.
Les étapes existent pour le calcul posé (colonne par colonne, avec retenues et dizaines cassées), le calcul malin, la
multiplication d'un grand nombre, les conversions, le périmètre et la division avec reste ; sinon, l'indice s'affiche.
Après 2 nouvelles erreurs, le jeu garde la question « pour plus tard » et en propose une autre, toujours sans dévoiler
la réponse. Un type d'exercice peut fournir `steps` : une liste d'étapes dont la dernière se termine par « ? ».

### Séries, danses de victoire et trophées

Le module `js/celebrations.js` (styles dans `css/celebrations.css`) :

- **Séries de bonnes réponses du premier coup** : un compteur 🔥 ×n apparaît dès 2 d'affilée et la mélodie de la
  bonne réponse monte d'une note à chaque réponse de la série. Les fêtes grandissent :
  - **2** : bandeau « Doublé ! » et petit carillon ;
  - **5** : grand bandeau, pluie de flammes, lueur sur l'écran ; le compagnon le dit à voix haute ;
  - **10** : « INCROYABLE ! » arc-en-ciel, l'écran tremble, le compagnon fait sa danse.

  Ensuite, il y a une fête tous les 5. Une erreur éteint doucement la série (« 💨 Nouvelle série ! »), sans gronder.
  Les séries marchent aussi pendant les chronos.
- **Danse de la victoire** : quand tous les œufs d'un monde (parcours, aventure ou défis) sont éclos, une grande fête
  « Monde terminé ! » arrive après la carte de récompense. Projecteurs, musique et tous les compagnons éclos qui
  dansent, chacun la sienne :
  - Flammèche : la danse du feu (saut, pirouette, ailes, flammes) ;
  - Comète : le ballet des étoiles (elle flotte, tourne la tête) ;
  - Plouf : la danse des vagues (roulis, bulles, gouttes) ;
  - Brindille : la gigue d'automne (petits sauts, queue qui fouette, feuilles).

  Le compagnon de route danse au milieu, avec sa tenue, et sa musique mène la fête. Les mondes terminés portent un
  badge « 🏆 Terminé ! » sur l'accueil. On peut revoir la danse quand on veut avec le bouton « 💃 La danse de la
  victoire » de « Mes compagnons ».
- **Album des trophées** (bouton « 🏆 Mes trophées » sur l'accueil et à la fin d'un chrono) : une vitrine par monde de
  défis (sa classe d'abord).
  - Chaque défi chronométré montre sa médaille (🥉 bronze, 🥈 argent, 🥇 or, 💎 diamant), le record et sa date, le
    nombre de parties, les paliers, combien il manque pour la médaille suivante et les barres des dernières parties.
  - Toucher un trophée le fait tourner et annonce le record ; « ⏱️ Jouer » lance le défi.
  - Une nouvelle médaille est fêtée à la fin du chrono.
  - L'historique est enregistré dans la sauvegarde du joueur (`trophies`).

### Chansons

Le bouton **🎵 Chansons** sur l'accueil ouvre deux comptines originales d'une trentaine de secondes.

- **La ronde du dix**, avec Flammèche, chante les paires de nombres qui font dix.
- **La rivière des deux**, avec Plouf, chante la table de 2 et les nombres pairs jusqu'à vingt.

Les paroles et les calculs défilent avec la musique. Le bouton **Paroles** donne le texte en entier. La lecture
démarre sur demande et se met en pause quand on coupe le son. Elle s'arrête quand on revient à l'accueil.
Les MP3 sont fournis pour le double-clic, le lanceur local et l'appli installable.

### Joueurs et sauvegardes

Au lancement, l'écran **« Qui es-tu ? »** affiche les joueurs. Chaque enfant crée son profil : prénom, avatar et,
s'il le souhaite, un **code secret** de 3 images à toucher dans l'ordre. Chacun a sa propre partie : niveaux et étoiles,
pièces, accessoires achetés, tenues des compagnons et compagnon de route. Sur l'accueil, **Changer de joueur** revient
à cet écran et **Ma sauvegarde** télécharge le fichier du joueur. Toucher son avatar (le petit ✏️) permet
d'en changer à tout moment ; le nouvel avatar est enregistré dans le fichier du joueur.
L'avatar peut aussi être **sa propre photo** : 📸 *Prendre une photo* (webcam ou caméra de la tablette) ou
🖼️ *Choisir une photo*. Elle est recadrée en rond, réduite (environ 5 Ko) et enregistrée dans le fichier du joueur ;
elle ne quitte jamais l'ordinateur.

Chaque joueur a son fichier `sauvegardes/<prénom>.json` (par exemple `sauvegardes/lea.json`) : progression,
étoiles, records, pièces, accessoires, tenues, avatar ou photo. L'accueil affiche « 💾 Enregistré dans
sauvegardes/lea.json » avec l'heure.

**Sauvegarde automatique (recommandé) : double-cliquer sur `Lancer Maths Aventure.bat`.**
Une petite fenêtre PowerShell (déjà installé sur Windows, rien à ajouter) démarre `serveur.ps1`, qui ouvre le jeu dans
le navigateur à l'adresse `http://localhost:8765/` et écrit lui-même les fichiers du dossier `sauvegardes` :

- aucun dossier à choisir, aucune autorisation à donner, n'importe quel navigateur ;
- enregistrement à chaque bonne réponse, épreuve réussie, achat ou changement de tenue (et à la fermeture de l'onglet) ;
- **sur un autre PC** : il suffit que le dossier du jeu y soit aussi (synchronisé par OneDrive, ou copié sur une clé
  USB). Au lancement, au choix du joueur et en revenant à « Qui es-tu ? », le jeu relit les fichiers et garde toujours
  la version la plus récente de chaque joueur ;
- le serveur n'écoute que l'ordinateur lui-même (`localhost`) : rien ne part sur Internet. Laisser la petite fenêtre
  ouverte pendant le jeu (elle peut être réduite) ; la fermer arrête le jeu.

Si deux PC jouent avec **le même joueur en même temps**, la dernière partie enregistrée l'emporte : jouer chacun son
tour avec un même profil.

**En double-cliquant directement sur `index.html`** (sans le lanceur), Chrome et Edge peuvent aussi écrire dans le
dossier, mais il faut le choisir une fois (**Choisir le dossier** sur « Qui es-tu ? »), puis autoriser l'accès d'un clic
à chaque session : l'enfant touche son prénom, puis **Autoriser**. Une copie reste toujours dans le navigateur.

**Autres navigateurs** (Safari, Firefox, tablette) : ils ne peuvent pas écrire dans un dossier. La partie reste dans le
navigateur ; **Ma sauvegarde** télécharge le fichier et **Charger un fichier de sauvegarde** (écran « Qui es-tu ? »)
le recharge.

**Ancienne partie** : la partie commencée avant l'arrivée des profils est reprise automatiquement dans le premier
joueur créé. Le code est dans `js/players.js`.

### Pièces et boutique

Chaque épreuve réussie rapporte des pièces 🪙, sur tous les parcours (CP, CE2, CP++, CE2 aventures) :
**10** en Facile, **20** en Moyen, **30** en Expert la première fois, puis **5** à chaque fois qu'on la rejoue.
La carte de récompense affiche le gain. Le total est visible sur l'accueil et sur l'écran des aventures.

La **boutique** (accueil, écran des aventures ou carte de récompense) vend **150 objets** répartis en **10 emplacements**
(de 15 à 130 pièces). Beaucoup sont animés : la flamme de la bougie vacille, les antennes font boing, les baskets
clignotent, les ailes battent, le jetpack crache des flammes, l'oisillon sort la tête du nid…

| Emplacement | Exemples |
| --- | --- |
| Chapeaux | casquette à hélice, casque de viking, chapeau de pirate, cow-boy, couronne de fleurs, bonnet grenouille, antennes de martien, chapeau gâteau (bougie allumée), sapin de Noël (guirlande qui clignote), corne de licorne, nid avec un oisillon, auréole, couronne arc-en-ciel… |
| Lunettes et visage | lunettes 3D, de star, arc-en-ciel, de savant fou (spirales qui tournent), monocle, masque de ski, masque de super-héros, nez de clown, moustache, lunettes-nez-moustache… |
| Oreilles | boucles fraises, poissons, éclairs, notes de musique, plumes, lunes, diamants… |
| Cou | cravate, bandana, collier hawaïen, collier de bonbons, cloche de vache, sifflet, chronomètre, pendentif cœur, médaille du roi du calcul… |
| Tenues | tee-shirt « J'aime les maths », maillot de foot, pyjama étoilé, tutu, kimono de judo, blouse de scientifique, pull de Noël, costume de super-héros, smoking, robe de princesse, armure, combinaison d'astronaute… |
| Chaussures | tongs, chaussures de clown, crampons, chaussons lapin, bottes de cow-boy, baskets lumineuses, patins à roulettes, bottes de sept lieues (ailées)… |
| Dans la main | crayon géant, ballon qui flotte, chocolat chaud (qui fume), sucette, barbe à papa, parapluie, drapeau pirate, lampe torche, livre de maths, baguette magique, trophée… |
| Dos | sac à dos, carapace de tortue, cape de vampire, hotte de cadeaux, ailes de papillon, de chauve-souris, d'ange, de dragon dorées, bouquet de ballons, jetpack… |
| 🐾 Petits amis | coccinelle, escargot, poussin, tortue, hamster, chaton, pingouin, poisson rouge en bocal, petit fantôme, mini-robot, bébé dragon, mini-licorne : ils se tiennent à côté du compagnon et bougent tout seuls |
| ✨ Effets magiques | paillettes, cœurs, bulles, notes de musique, flocons, feuilles, confettis, lucioles, éclairs, arc-en-ciel, halo doré, étoiles filantes |

Chaque objet a un **niveau**, visible sur sa carte : **Commun** (moins de 35 pièces), **Rare ★** (cadre violet),
**Légendaire ★★** (cadre doré avec un reflet qui passe) et **Mythique ★★★** (100 pièces et plus, cadre arc-en-ciel qui
tourne).

- **🔥 Promos du jour** : 3 objets à −40 %, différents chaque jour (les mêmes pour tous les joueurs ce jour-là).
- **🧺 Ma collection** : le nombre d'objets possédés et une barre de progression.
- **🎲 Tenue surprise** : mélange au hasard les objets qu'on possède.
- **💃 Défilé** : projecteur, flashs d'appareil photo, et le compagnon fait sa danse avec sa tenue.

On choisit un compagnon, on touche un objet pour l'essayer, puis on l'achète. Il est alors porté tout de suite. Un objet
acheté appartient à l'enfant : tous ses compagnons peuvent le porter, et on peut l'enlever ou changer de tenue à tout
moment, gratuitement. Flammèche est toujours disponible ; les autres compagnons peuvent être habillés une fois sortis
de leur œuf.

**Les tenues se voient à chaque niveau.** Dans les aventures, le compagnon de l'étape apparaît habillé dans la scène,
à l'éclosion et sur la carte de récompense. Dans les parcours CP et CE2 classiques, le **compagnon de route** (le
dernier choisi dans la boutique) se tient à côté de l'œuf avec sa tenue, saute de joie à chaque bonne réponse et fête
la victoire sur la carte de récompense. Il apparaît aussi sur l'écran des aventures et dans l'album. Les accessoires
sont placés dans les groupes du dessin (tête, corps, bras), donc ils suivent les animations : la raquette bouge quand
le compagnon fait coucou.

- **Catalogue, prix et gains** : `js/wardrobe.js` (`ITEMS`, `REWARDS`). La grande collection est dans `js/wardrobe-items.js` (ajoutée avec `Wardrobe.add`), les animations des objets dans `css/shop-plus.css` (classes `w-float`, `w-flap`, `w-twinkle`…). Ajouter un objet = une ligne dans `ITEMS`, avec
  son dessin SVG autour du point d'accroche.
- **Placement** : `ANCHORS` dans `js/wardrobe.js` donne, pour chaque compagnon, où poser chaque emplacement
  (chapeau, lunettes, oreilles, cou, tenue, pieds, patte droite, dos). Un objet de la main se tient dans la patte
  (`hold: "arm"`, il bouge avec le bras) ou sous le bras (`hold: "side"`). Un nouveau compagnon doit y avoir une entrée, et son dessin doit contenir le marqueur
  `<!--outfit-head-->` juste avant la fin de son groupe `dragon-head`.
- **Sauvegarde** : `coins` et `wardrobe` font partie de la partie du joueur (voir « Joueurs et sauvegardes »).
  « Réinitialiser la progression » efface la partie du joueur connecté seulement, pièces et achats compris.

**⏳ Temps de boutique limité : 15 minutes par heure.** La fenêtre d'une heure démarre à la première visite. Le
temps ne compte que quand la boutique est à l'écran (pas quand l'onglet est caché). Un sablier en haut de la boutique
montre le temps restant ; il devient orange sous 5 minutes et rouge clignotant pendant la dernière minute. Le
compagnon explique tout à voix haute :
- à l'entrée : « Tu as 15 minutes pour faire tes achats… » ;
- à 5 minutes, puis à 1 minute de la fin : un rappel ;
- à la fin : « Ding dong ! La boutique ferme ses portes… », suivi d'un écran « FERMÉ » avec le compte à rebours
  avant la réouverture et un bouton « Allons gagner des pièces ! » ;
- en revenant trop tôt : « Chut… la boutique fait la sieste ! ».

Sur l'accueil, le bouton de la boutique affiche le temps restant (⏳ 12 min) ou l'attente (😴 40 min). Le compteur
(`state.shopClock`) est enregistré dans la partie de chaque enfant : recharger la page ne le remet pas à zéro.
Réglages dans `config.js` → `gameplay.shopMinutes` (15 ; 0 = pas de limite) et `gameplay.shopWindowMinutes` (60).

### 🦁 Méga défis et enclos des animaux

Un grand bouton de l'accueil ouvre les **méga défis** : des notions **de la classe du dessus** (CE1 pour le CP,
CM1 pour le CE2). Chaque méga défi se déroule en quatre temps :

1. **📖 La leçon** de Professeure Chouette : 3 cartes illustrées (points, blocs de numération, addition posée,
   horloge, règle, quadrillage, tableau de proportionnalité, division posée…), lues avec sa voix.
2. **🎯 L'entraînement** : 3 bonnes réponses à trouver. Une erreur affiche une astuce (jamais la réponse). Après
   deux erreurs, on passe à une autre question. On peut revoir la leçon à tout moment.
3. **🧩 Les étapes** : la préparation au problème final.
   - **Exemple résolu** : Professeure Chouette résout un problème du même modèle (avec d'autres nombres). Elle rappelle
     la méthode (je lis, je cherche ce qu'on demande, je calcule étape par étape, je vérifie), surligne la question,
     puis dévoile une étape à la fois en expliquant **pourquoi** on fait ce calcul. Tout est lu à voix haute.
   - **À toi !** : l'enfant résout un autre problème du même modèle, une étape à la fois, en choisissant le résultat
     de chaque calcul. Après une erreur, il revoit l'explication et le calcul à poser. À partir de la deuxième
     erreur, il reçoit **une méthode** adaptée à l'opération (addition répétée pour une multiplication, avancer
     jusqu'à la dizaine pour une soustraction, chercher dans la table pour une division…) et il réessaie avec les
     réponses restantes. Aucun résultat n'est jamais donné.
   - Les explications de chaque étape sont dans `EXPLAIN` (`js/mega.js`) ou dans `problem.explain`.
4. **🏆 Le méga problème** en plusieurs étapes, dans l'écran de la question bonus (brouillon, coups de pouce).
   Il rapporte 50 🪙 (même récompense en CP et en CE2), puis la moitié quand on le rejoue.
   **Le découpage, pas les résultats.** Le bouton **🧭 Comment découper ?** montre d'abord le plan : combien
   d'étapes et ce qu'on cherche à chacune (pourquoi on fait ce calcul). Les appuis suivants donnent, étape par
   étape, **l'opération à poser** (« Les bananes : résultat de l'étape 1 × 3 = ? »), sans jamais écrire le
   résultat d'un calcul intermédiaire. Après 3 essais faux, tout le découpage s'affiche de la même façon, et
   l'enfant fait lui-même tous les calculs. Chaque coup de pouce retire un peu de gain. Dans `bonus.js`, `build()`
   prépare `plan` / `planSay` et `open({ plan: true })` active ce mode (les questions bonus gardent l'ancien).

La première victoire ouvre une caisse : **un nouvel animal** en sort sous les confettis, pousse son cri, fait son
numéro (tour sur lui-même, saut, danse) et **se présente à voix haute** avec sa **fiche d'identité** : son nom,
son espèce, d'où il vient, ce qu'il mange et un « Le savais-tu ? ». Il rejoint ensuite l'**enclos**, fixé en bas
à droite de l'écran (accueil, méga défis, cartes, trophées, compagnons), qu'on peut replier.

Dans l'enclos, chaque animal **vit sa vie** et bouge à sa façon. Le kangourou fait des bonds, le zèbre galope, le
panda et le hérisson roulent, le flamant marche dans l'eau en levant les pattes, le paresseux avance tout doucement
près de l'arbre, le perroquet vole et les animaux marins nagent dans la mare. Entre deux promenades, il mange son
repas (🌿 🎋 🐟 🍯…), fait la sieste 💤, une figure, une danse, un câlin ❤️ à son voisin, ou pousse son cri. Le
soleil tourne, le nuage passe, l'arbre se balance et un papillon vole. Toucher un animal le fait sauter, ouvre sa fiche
et il se présente. Les fiches sont dans `FACTS` et `EXTRA_FACTS` (`js/mega.js`).

**Plus vivant et plus joli.** Le décor comprend des collines, un chemin, une hutte, deux arbres qui se balancent, des
fleurs, deux papillons, des nuages et une mare avec un nénuphar. Après 20 h, la lune, les étoiles et une luciole
apparaissent, et les animaux dorment plus souvent. Les animaux ont une ombre et sont plus grands quand ils sont plus
bas (effet de profondeur). Ils laissent des traces en bougeant : poussière, bulles, gouttes, flocons pour le manchot.
**🔍** agrandit l'enclos en grand écran.

**🏗️ Les espaces du parc.** Sous la liste des méga défis, la section **« Les espaces de ton parc »** propose six
espaces à construire en plus de la ferme : 🪷 la mare, 🌲 la forêt et la montagne, 🦁 la savane, 🌴 la jungle,
❄️ la banquise et 🌊 l'océan. Chaque animal appartient à un espace (`HABITATS` dans `js/mega.js`). Un **chantier**
s'ouvre dès qu'on a accueilli un animal de cet espace. Il faut répondre juste à **8 questions** tirées des
entraînements des méga défis déjà réussis (une révision). Chaque bonne réponse pose un morceau du décor, et le
chantier réussi rapporte 30 🪙. Tant que son espace n'est pas construit, un animal vit à la ferme. Ensuite, il
déménage. Dans l'enclos, des **onglets** (🌾 🦁 ❄️…) passent d'un espace construit à l'autre, chacun avec son
décor : sable et point d'eau pour la savane, glace pour la banquise, pleine mer pour l'océan… Sauvegarde :
`state.megas.habitats = { savane: true, … }`.

**🌍 Mon parc en 3D.** Le bouton 🌍 de l'enclos (ou « Visiter mon parc en 3D ») ouvre une **visite en 3D** de tout
le parc (`js/zoo3d.js`, `css/zoo3d.css`), en CSS 3D, sans bibliothèque. Elle marche hors ligne et sur tablette.
Le parc est une île : la ferme au centre, les six espaces autour (les chantiers 🚧 tant qu'ils ne sont pas
construits) et l'entrée « Le parc de <prénom> ». Les animaux, arbres et panneaux sont debout et font toujours face
à la caméra. Les animaux se promènent dans leur espace, nagent dans l'eau, volent, mangent, dorment la nuit.
**Glisser** fait tourner le parc et change l'inclinaison. **Pincer à deux doigts** ou la molette zooment. Les
boutons ⟲ ⟳ ⤒ ⤓ ➕ ➖ font la même chose, 🎥 lance une visite automatique et 🏠 recadre tout le parc. **Toucher
un espace** zoome dessus et dit qui y vit. **Toucher un animal** ouvre sa fiche et il se présente. Un chantier
touché propose « 🔨 Aller au chantier ». Au clavier : flèches, + et −, Échap.

**Voix disponibles hors ligne.** Les 156 cartes de leçon des 52 méga défis sont lues par la voix Vivienne de Microsoft Edge. Les
52 animaux ont chacun quatre répliques préenregistrées, avec une voix et un débit adaptés. Les chantiers ont
aussi leur accueil et leur bravo enregistrés. Ces 376 MP3 se trouvent dans `media/audio/`. Les phrases des animaux s'affichent dans une bulle pendant qu'ils parlent.
Les énoncés et les explications construits en cours de jeu utilisent la voix du navigateur.

Chaque animal peut aussi émettre un cri synthétisé (`CRIES`) et bouger la tête pendant sa présentation.
Dans l'enclos, un animal pousse son cri au plus une fois toutes les 12 secondes, jamais par-dessus une voix.

**🔊 Vrais cris d'animaux.** Quand c'est possible, le cri joué est un **vrai enregistrement** : des sons libres de
droits venant de Wikimedia Commons (domaine public, CC0, CC BY, CC BY-SA), rangés dans `media/animaux/` et listés
dans `js/animal-sounds.js`. Le jeu en joue un extrait de quelques secondes, avec un fondu. Les auteurs et les
licences sont dans `media/animaux/CREDITS.md`, à garder avec les sons. Sept cris sont déjà là : éléphant, flamant,
grenouille, lion, panda, phoque, zèbre. Les autres (girafe, kangourou, manchot, écureuil, guépard, hippopotame,
ours) sont prévus, mais Wikimedia limitait les téléchargements. Pour les récupérer, lancer
`powershell -ExecutionPolicy Bypass -File tools\telecharger-cris.ps1`. Si un fichier manque, l'animal garde son
cri synthétisé, sans erreur.

**❓ Animal mystère.** On ne sait pas à l'avance quel animal on va gagner. La carte du méga défi affiche
« ❓ Animal mystère », et la caisse du méga problème « Qui est-ce ? ». À la victoire, l'animal est **tiré au hasard
parmi ceux qu'on n'a pas encore**. La carte affiche ensuite l'animal obtenu. Sauvegarde :
`state.megas = { done, zoo, won }`, où `won` = quel animal chaque méga défi a donné. Les anciennes parties sont
reprises automatiquement.

| Classe | Méga défis (26 par classe, 52 animaux à découvrir) |
|---|---|
| CP (notions de CE1) | fractions en parts égales · grammes et kilogrammes · angles droits · lecture de tableaux · multiplication · nombres jusqu'à 1 000 · partage · heures et minutes · addition posée avec retenue · mètre et centimètre · pair ou impair · soustraction posée · tables de 2, 5 et 10 · euros et monnaie · compléments à 100 · astuces +9, +19, −9 · doubles et moitiés · figures planes · compter de 2 en 2, de 5 en 5… · jours, semaines et mois · tables de 3 et de 4 · calculer avec les centaines · combien de plus, combien de moins · cubes et pavés · additionner trois nombres · faire des paquets : le reste |
| CE2 (notions de CM1) | fractions au-delà de 1 · périmètre · litres, centilitres et millilitres · tirages au hasard · nombres à virgule · grands nombres · aire · multiples et diviseurs · proportionnalité · division posée · fractions · kilomètres et mètres · multiplier par 10, 100, 1 000 · calculer une durée · prix à virgule · multiplication à 2 chiffres · arrondir et estimer · calculs avec parenthèses · fraction d'une quantité · dixièmes et centièmes · chiffres romains · tonnes et kilogrammes · programmes de calcul · multiplier par 20, 30, 200… · diagramme en barres · cercle : rayon et diamètre |

Les animaux : girafe, panda, kangourou, paresseux, zèbre, flamant rose, dauphin, baleine, hérisson, perroquet,
ours, chameau, manchot, koala, écureuil, pieuvre, guépard, éléphante, tortue, grenouille, phoque, lion,
hippopotame, tigre, raton laveur, castor, chien, coccinelle, blaireau, loup, canard, chauve-souris, lapine,
cochon, escargot, poule, vache, brebis, cheval, souris, abeille, chat, rhinocéros, gorille, lama, paon, aigle,
bison, requin-baleine, cerf, ourse polaire et crocodile.

Les dessins des 20 derniers méga défis (figures, cube et
pavé, cercle, diagramme en barres) sont en SVG ou en CSS, sans image à télécharger. Dans un énoncé de problème,
`{R:a}` écrit le nombre `a` en chiffres romains (`js/bonus.js`).

Tout est dans `js/mega.js` (leçons, générateurs de questions, problèmes au format de `bonus.js`, enclos) et
`css/mega.css`. Pour ajouter un méga défi, il suffit d'ajouter une entrée dans `MEGAS` : son animal s'ajoute au
tirage.

### Régénérer les voix et les chansons (facultatif)

Avec Node.js et Python 3.10 ou plus récent, télécharger les modèles Piper dans un dossier de travail. La synthèse fonctionne
ensuite localement, avec Piper et Praat. Les paroles, la mélodie et l'accompagnement sont dans `tools/generate-songs.py`.

```sh
node tools/export-voice.cjs
python -m pip install piper-tts==1.8.0 numpy praat-parselmouth imageio-ffmpeg
python -m piper.download_voices --data-dir chemin/vers/modeles fr_FR-siwis-medium fr_FR-upmc-medium fr_FR-mls-medium
python -B tools/generate-voice.py --models chemin/vers/modeles
python -B tools/generate-songs.py --models chemin/vers/modeles
```

Les modèles restent dans le dossier de travail. Les MP3, leurs index et les paroles synchronisées font partie du
jeu. Les anciens MP3 dont le texte correspond sont réutilisés pour la narration.

Pour régénérer les voix des méga défis, la synthèse Microsoft Edge reçoit les textes fixes des leçons et des fiches
d'animaux. Le jeu lit ensuite les MP3 fournis.

```sh
node tools/export-voice.cjs
python -m pip install edge-tts==7.3.1 imageio-ffmpeg
python -B tools/generate-voice.py --mega-edge
```

Sans Python, `tools/generate-voice-edge.cjs` fait la même chose avec Node. Il produit les mêmes MP3 et les mêmes
index, et ne génère que les répliques nouvelles ou modifiées. Installer ses deux paquets dans un dossier de travail
en dehors du jeu :

```sh
node tools/export-voice.cjs
npm install --prefix chemin/vers/travail msedge-tts@2.1.1 ffmpeg-static@5.3.0
NODE_PATH=chemin/vers/travail/node_modules node tools/generate-voice-edge.cjs
```

### Vérification navigateur

```sh
node tools/check-game.cjs
node tools/check-flame-modes.cjs
```

Ce contrôle utilise Chrome sous Windows (chemin personnalisable en premier argument), un profil temporaire et le jeu
en `file://`. Il joue les trois difficultés du pilote et des deux nouveaux modes, vérifie les aides, les annulations,
les transformations, les sauvegardes indépendantes, les fichiers audio, le lecteur de chansons et l'absence de débordement horizontal
à plusieurs tailles d'écran. Le second contrôle vérifie les réponses et les étapes des 144 questions.
Les captures restent dans le dossier temporaire indiqué.

## Lancer

Double-cliquer sur **`Lancer Maths Aventure.bat`** : le jeu s'ouvre dans le navigateur et les parties sont
enregistrées automatiquement dans `sauvegardes/` (voir « Joueurs et sauvegardes »). Le jeu s'ouvre aussi en
double-cliquant sur `index.html`, avec une sauvegarde moins automatique.

### 📱 Sur une tablette Android : le jeu en ligne (GitHub Pages)

Le jeu est publié sur GitHub Pages et s'installe sur la tablette comme une appli.
- **Installer** : sur la tablette, ouvrir l'adresse du jeu dans **Chrome**, puis menu ⋮ › **Ajouter à l'écran
  d'accueil** (ou « Installer l'application »). Le jeu a son icône, s'ouvre en plein écran et **marche sans
  Internet** après la première ouverture. Le jeu et les sons sont gardés sur la tablette (`sw.js`).
- **Sauvegardes partagées (tablette + ordinateurs)**, chiffrées, dans un petit dépôt GitHub **à part** :
  [`corent56/maths-aventure-parties`](https://github.com/corent56/maths-aventure-parties) (réglage :
  `js/cloud-config.js`). Ce dépôt ne contient que les parties : la clé d'accès est limitée à lui et **ne peut
  pas modifier le jeu**. Tout y est **chiffré** avec le **mot de passe de la famille** (PBKDF2 600 000 tours →
  AES-GCM 256, dans le navigateur) : `cle.json` = la clé d'accès chiffrée ; `parties/<empreinte>.json` = une
  partie chiffrée par joueur (aucun prénom visible, messages de commit neutres).
  Chaque appareil demande le mot de passe **une fois**, lit les parties à l'ouverture et à chaque connexion d'un
  joueur, et envoie la partie pendant le jeu (toutes les 20 s au plus, et dès que l'appli est fermée).
  Sans Internet, on joue normalement : l'envoi se fait au retour de la connexion. Deux appareils en même temps :
  la partie la plus récente gagne, sauf celle qu'un enfant est en train de jouer sur l'appareil.
  **Mise en place (une fois, sur le PC)** : lancer « Lancer Maths Aventure » (pour que les parties du dossier
  `sauvegardes/` soient chargées), puis sur l'écran des joueurs **☁️ Partager les parties…** : le lien ouvre
  la création de la clé d'accès GitHub (choisir *Only select repositories* › `maths-aventure-parties`, droit
  **Contents : Read and write**), la coller, choisir le mot de passe (4 caractères minimum). Les parties
  partent aussitôt ; sur la tablette, il suffit de taper le mot de passe.
  Un mot de passe court se devine facilement : il ne protège que la progression des enfants (pas le jeu).
  Appareil perdu ou mot de passe à changer : supprimer la clé sur github.com (Settings › Developer settings ›
  Fine-grained tokens), effacer `cle.json` du dépôt des parties, et refaire la mise en place.
  Le dossier `sauvegardes/` du PC n'est jamais publié (`.gitignore`).
- **Voix.** Sur Android, le jeu utilise les voix enregistrées (`media/audio/`) lorsqu'elles correspondent aux
  répliques. La voix française de la tablette lit les phrases générées en cours de jeu. Une astuce à l'accueil
  indique comment choisir le moteur Google en français.
- **Mettre à jour la version en ligne** après une modification :
  `powershell -ExecutionPolicy Bypass -File tools\publier.ps1`. Le script met à jour la liste du mode hors ligne
  (et son numéro de version, pour que les tablettes récupèrent la nouvelle version), enregistre les changements
  dans git et les envoie sur GitHub. La tablette prend la nouvelle version à la prochaine ouverture avec Internet.
- **Crédits** : l'écran « ℹ️ Crédits » (bas de l'accueil) cite les auteurs des cris d'animaux, comme le
  demandent les licences CC BY / CC BY-SA.

Première mise en ligne (une seule fois) : créer un dépôt **public** vide `maths-aventure` sur github.com,
puis dans ce dossier `git remote add origin https://github.com/<compte>/maths-aventure.git`,
`tools\publier.ps1`, et sur GitHub : Settings › Pages › *Deploy from a branch* › `main` / `(root)`.
L'adresse du jeu est alors `https://<compte>.github.io/maths-aventure/`.

## Structure

```
index.html
css/style.css        apparence et animations
js/config.js         ← TOUT LE CONTENU : profils, niveaux, difficultés, textes, récompenses, audio
js/exercises.js      types d'exercices (générateurs de questions)
js/exercises-plus.js types ajoutés pour tout le programme (fractions, solides, mesures, géométrie…)
js/bonus.js         question bonus de fin d'étape (problèmes en plusieurs étapes, coffre, brouillon)
js/mega.js          méga défis (leçon, entraînement, méga problème), chantiers des espaces et enclos des animaux
js/zoo3d.js         visite du parc en 3D (CSS 3D)
js/animal-sounds.js  catalogue des vrais cris d'animaux (media/animaux/, crédits dans CREDITS.md)
js/audio.js          voix off (Web Speech / fichiers / API) + bruitages
js/engine.js         moteur (ne pas toucher pour ajouter du contenu)
js/adventure.js      personnage de Flammèche, scène et aides animées
js/flame-modes.js    modes CP++/CE2, banques de questions et explications
js/fx.js            animations, bulles, mimiques, bouton son
js/celebrations.js  séries de bonnes réponses, danses de victoire
js/recorded-audio.js catalogue des voix locales
media/               sons (audio/, animaux/), icônes de l'appli (icones/)
manifest.webmanifest appli installable (nom, icône, plein écran)
sw.js                mode hors ligne du jeu en ligne (liste réécrite par tools/publier.ps1)
tools/publier.ps1    met à jour la version en ligne (GitHub Pages)
js/cloud-saves.js    sauvegardes partagées chiffrées (dépôt maths-aventure-parties, mot de passe de la famille)
js/cloud-config.js   dépôt et branche des sauvegardes partagées
```

`config.js` est un fichier JS et non `.json` pour que le jeu fonctionne en `file://`
(le navigateur bloque le chargement d'un JSON local).

## Parcours

Les deux parcours couvrent tout le programme de maths du CP et du CE2 : nombres, calcul, grandeurs et mesures,
espace et géométrie, données. Entre parenthèses, la notion qui va « au-delà » quand l'élan est au maximum (voir plus bas).

| CP (26 étapes) | CE2 (26 étapes) |
|---|---|
| Je compte (→ jusqu'à 30) | Nombres jusqu'à 1000 (→ 10 000) |
| Nombres dictés, en lettres (→ jusqu'à 199) | Nombres jusqu'à 10 000 (→ 99 999) |
| Avant, après (→ jusqu'à 200) | Les nombres en lettres (→ 99 999) |
| Plus grand, plus petit (→ jusqu'à 500) | Comparer les nombres (→ 10 000) |
| **Ranger et encadrer** (→ arrondir) | **Ranger, encadrer, arrondir** (→ milliers) |
| La droite des nombres (→ jusqu'à 1000) | **La droite graduée** (→ de 2 en 2, de 5 en 5) |
| Petites additions (avec Flammèche) | Calculs à retenue (→ milliers) |
| Les algorithmes (→ motifs à 4 dessins) | **Calcul malin** : +9, ×10, ×100 (→ ×20, ×50) |
| Petites soustractions (→ jusqu'à 50) | Le nombre manquant (→ jusqu'à 1000) |
| Les formes (→ tous les polygones) | Tables ×2 à ×5 (→ ×12) |
| **Les solides** (→ faces du cube) | Doubles et moitiés (→ jusqu'à 500) |
| Compléments à 10 et 20 (→ à 100) | Lire l'heure (→ à la minute près) |
| Les jours de la semaine (→ dans 6 jours) | **Les durées** (→ h, min, s dans tous les sens) |
| **Lire l'heure** (→ quarts d'heure) | Tables ×6 à ×9 (→ ×12) |
| Doubles et moitiés (→ jusqu'à 50) | **Multiplier un grand nombre** (→ milliers) |
| Dizaines et unités (→ centaines) | Partages (→ plus grands) |
| **Calculer jusqu'à 100** (→ 38 + 27) | **Division et reste** (→ plus grands) |
| La monnaie (→ jusqu'à 100 €) | **Les fractions** (→ plus grand que 1) |
| **Groupes et partages** (→ le signe ×) | Suites de nombres (→ de 1000 en 1000) |
| **Moitié et quart** (→ écrire 3/4) | **Mesures et unités** (→ 3000 g = ? kg) |
| Les suites de nombres (→ de 100 en 100) | **Le périmètre** (→ retrouver un côté) |
| Mesurer (→ grande règle) | **Angles et symétrie** (→ axes de symétrie) |
| **Lourd et léger** (→ 1 m = 100 cm) | **Les solides** (→ tout compter) |
| **Se repérer** (→ suivre un chemin) | **Le quadrillage** (→ grands déplacements) |
| **Tableaux et graphiques** (→ barres) | **Tableaux et graphiques** (→ de 25 en 25) |
| Petits problèmes (→ jusqu'à 50, ×) | Petits problèmes (→ 3 étapes) |

En gras : les étapes ajoutées pour couvrir tout le programme. Elles s'intercalent dans le chemin à leur place logique.
Les étapes déjà réussies par un enfant restent réussies, et chaque nouvelle étape est ouverte dès que la précédente l'est.

## L'élan : chaque fois, un peu plus loin

Le jeu ne pose pas toujours les mêmes questions : il **pousse un peu au-delà à chaque fois**.

- **Pendant une partie**, les questions deviennent peu à peu plus difficiles. Elles glissent vers la difficulté
  suivante (Facile → Moyen → Expert), et après Expert vers le niveau « au-delà » de l'étape (`beyond`), souvent une
  notion de la classe d'après (CE1 pour le CP, CM1 pour le CE2). Une étiquette **🔥 Plus dur !** ou **🚀 Au-delà !**
  signale ces questions.
- **D'une partie à l'autre**, chaque étape gagnée avec 0 ou 1 erreur fait monter l'**élan** de cette étape (🚀 de 1 à 4,
  affiché dans le titre). La partie suivante commence donc plus loin. Avec beaucoup d'erreurs, l'élan redescend d'un cran :
  l'enfant n'est jamais bloqué.
- La carte de récompense annonce « 🚀 Ton élan monte (2/4) : la prochaine fois, ce sera un peu plus dur ! ».
- L'élan est enregistré dans la sauvegarde du joueur (`push`), par étape et par difficulté.
- Il ne s'applique pas aux défis chronométrés (les records restent comparables) ni aux aventures de Flammèche.

Dans `config.js`, chaque étape peut avoir `beyond: { desc, params }`. `params` complète ceux de la difficulté Expert.
Sans `beyond`, le jeu agrandit simplement les nombres (×1,5). Les paramètres numériques (`min`, `max`, `maxSum`…)
glissent en douceur ; les autres (`modes`, `tables`, `step`…) basculent de temps en temps vers ceux de la cible.

## Récompenses et animations

- **Éclosion :** l'œuf tremble de plus en plus fort, des rayons de lumière sortent des fissures, puis un éclair : la coquille saute
  et la créature sort de l'œuf sous une pluie de confettis (dorés en Expert).
- **Carte de récompense :** soleil tournant derrière la créature, qui arrive en bondissant. Les étoiles de difficulté apparaissent
  une à une avec un son, et le nom de la créature brille.
- **Évolution (Moyen, Expert) :** la créature clignote en silhouette blanche avant de se révéler avec son aura. En Expert, une
  couronne lui tombe sur la tête.
- **Retour sur la carte :** l'étape réussie saute de joie et l'étape suivante se déverrouille avec une animation.
- **Album :** badge « Nouveau ! » ou « Plus fort ! » sur les créatures pas encore vues. Toucher une créature la fait sauter
  et dire son nom.
- Si l'appareil demande moins d'animations (réglage d'accessibilité), elles sont quasi instantanées.

## Difficultés

Toucher une étape sur la carte ouvre le choix de difficulté.

- **Facile** débloque l'étape suivante sur la carte.
- Chaque difficulté réussie débloque la suivante pour la même étape.
- L'œuf est blanc argenté en Moyen, doré en Expert. La créature gagne une aura dans l'album, plus une couronne 👑 en Expert.
- Sur la carte, les ⭐ sous chaque étape montrent les difficultés réussies. Sur l'accueil : œufs éclos et étoiles totales.
- Mode parent : `gameplay.unlockAll: true` ouvre tout.

Les noms, icônes et couleurs des difficultés se règlent dans `difficulties` (`config.js`).

## Régler un niveau

Chaque niveau a un tableau `tiers` (une entrée par difficulté). **Chaque palier hérite du précédent** :
on n'écrit que ce qui change, et `params` est fusionné clé par clé.

```js
{
  id: "cp-additions", title: "Petites additions", icon: "➕", type: "addition",
  reward: { id: "dragon", name: "Flammèche le dragon", type: "emoji", src: "🐲", eggColor: "#a8e6a3" },
  tiers: [
    { desc: "Jusqu'à 10, avec des points", goal: 6, input: "choices", choices: 4,
      params: { maxSum: 10, minTerm: 1, showDots: true } },
    { desc: "Jusqu'à 20, avec des points", goal: 6, params: { maxSum: 20, minTerm: 2 } },
    { desc: "Jusqu'à 20, sans aide, au clavier", goal: 8, input: "numpad", params: { showDots: false } }
  ]
}
```

- `goal` : bonnes réponses pour faire éclore l'œuf.
- `input` : `"choices"` (boutons, `choices: 4`) ou `"numpad"` (clavier numérique).
- `desc` : texte affiché sous la difficulté.
- Un niveau sans `tiers` (avec `params`/`goal`/`input` directement) reste valide, avec une seule difficulté.

`id` doit être unique et ne doit pas changer, car il sert de clé de sauvegarde. Ajouter un niveau = ajouter un objet
dans `profiles[n].levels`. Ajouter un profil = ajouter un objet dans `profiles`.

## Types d'exercices et paramètres

| type | params |
|---|---|
| `count` | `min`, `max`, `items: [{emoji, name}]`, `mixed` (intrus à ne pas compter) |
| `addition` | `maxSum`, `minTerm`, `showDots` |
| `subtraction` | `maxStart`, `minTerm`, `showDots` (points barrés) |
| `complement` | `target` (10, 20, 100…), `step` (ex. 10 pour compléter à 100 par dizaines) |
| `compare` | `min`, `max`, `mode` (`"biggest"`, `"smallest"`, `"signs"` < = >, `"mix"` ou une liste), `count` (2 à 4), `close` (nombres proches) |
| `sequence` | `steps: [1,2]`, `min`, `max`, `length`, `direction` (`"up"`, `"down"`, `"both"`), `missingAnywhere` |
| `double` | `mode` (`"double"`, `"half"`, `"both"`), `max` |
| `placevalue` | `min`, `max` (99, 999, 9999…), `modes: ["compose","tens","units","hundreds","thousands"]`, `showBlocks`, `shuffle` |
| `addsub` | `ops: ["+","-"]`, `min`, `max`, `maxResult`, `forceCarry` |
| `missing` | `max`, `ops` (`7 + ? = 15`, `? − 4 = 9`…) |
| `multiplication` | `tables: [2,3,5]`, `minFactor`, `maxFactor` |
| `division` | `divisors: [2,5,10]`, `minQuotient`, `maxQuotient`, `story` (part d'énoncés de partage, 0 à 1) |
| `clock` | `step` (60 = heures pile, 30, 15, 5, 1), `afternoon` (heures de l'après-midi), `later: [30, 60]` (« quelle heure sera-t-il dans… »), `laterOnly` |
| `dictation` | `min`, `max` (jusqu'à 99 999), `written` (lire le nombre en lettres au lieu de l'écouter) |
| `neighbor` | `min`, `max`, `modes: ["after","before","between"]`, `tensCross` (passages de dizaine : 29 → 30) |
| `numberline` | `min`, `max`, `tick` (écart entre les traits), `labelEvery` (écart entre les nombres écrits), `slide` + `slideStep` (la portion se décale au hasard) |
| `pattern` | `patterns: ["AB","ABC","AAB"…]`, `sets` (listes d'emojis), `shown` (longueur), `missingAnywhere` |
| `shapes` | `modes: ["name","count","sides"]`, `shapes` (carré, rectangle, triangle, rond, losange, pentagone, hexagone) |
| `calendar` | `modes: ["after","before","inDays","ago"]`, `showWeek`, `maxDays` |
| `money` | `values: [1,2,5,10,20]`, `min`, `max`, `maxItems`, `sorted` (false = pièces et billets mélangés) |
| `measure` | `cells` (taille de la grille), `maxLen`, `offset` (l'objet ne commence pas au bord), `compare` (différence entre 2 objets) |
| `problem` | `templates: [{text, a:[min,max], b:[min,max], c?:[min,max], op \| formula, hint}]` |
| `frame` | `min`, `max`, `unit` (10, 100, 1000) ou `units: [10, 100]`, `modes: ["order","frame","round"]` (ranger, encadrer, arrondir) |
| `mental` | `max`, `maxX`, `modes`: `tens` (30 + 20), `plus10`, `tensU` (47 + 30), `bridge` (8 + 5), `add2`, `add2c`, `sub2`, `x10`, `x100`, `div10`, `near` (+9, +19), `x20` |
| `groups` | `modes: ["groups","share","count","times"]`, `maxGroups`, `maxPer`, `visual` |
| `fraction` | `modes: ["name","equal","read","of","compare","unit","line"]`, `dens: [2,3,4]`, `notation`, `nonUnit`, `maxQ` |
| `solids` | `modes: ["name","rolls","count","face"]`, `solids` (cube, pavé, pyramide, cylindre, cône, boule) |
| `grid` | `modes: ["side","find","locate","move"]`, `size` (3 à 6), `dirs` (droite, gauche, haut, bas), `maxStep` |
| `chart` | `kind` (`"table"`, `"picto"`, `"bars"`), `scale` (1 dessin = …, graduations), `maxSteps`, `modes: ["read","most","least","diff","total"]` |
| `bigmul` | `minA`, `maxA`, `bs: [2,3,4]`, `decomp` (false = sans la décomposition affichée) |
| `divrest` | `divisors`, `minQuotient`, `maxQuotient`, `ask: ["q","r"]` (quotient ou reste), `story` (0 à 1) |
| `units` | `modes: ["choose","convert","compare","balance","balanceCount"]`, `families` (long, mass, vol, time, money), `only`, `max`, `compound` (2 m 35 cm), `reverse` (300 cm = ? m), `maxCount` |
| `perimeter` | `modes: ["grid","sides","rect","missing"]`, `lshape` (0 à 1 : figures en L), `max` |
| `geometry` | `modes: ["right","draw","riddle","axes","symmetric","mirror"]` |
| `mix` | `items: [{type, params}]` (mélange plusieurs types dans une même étape) |
| `estimate` | `ops: ["+","−","×","÷"]`, `min`, `max` (termes de + et −), `minA`, `maxA`, `minB`, `maxB` (×), `minQ`, `maxQ` (÷), `story`, `close` (0, 1, 2 : propositions de plus en plus proches) : ordres de grandeur |

Pour `problem` : `op` vaut `"+"`, `"-"`, `"*"` ou `"/"`. Pour les problèmes en plusieurs étapes, `formula` utilise
`a`, `b` et `c` (ex. `"a-b-c"`, `"a*b+c"`). Le jeu retire des nombres jusqu'à obtenir un résultat entier et positif.

`compare`, `clock`, `pattern`, `calendar` et `shapes` (mode `name`) affichent toujours des boutons (pas de clavier), car leurs réponses ne sont pas des nombres simples.

Règles globales dans `gameplay` : `maxWrongBeforeReveal`, `nextDelayMs`, `comboSteps` (séries fêtées, par défaut `[2, 5, 10]`,
puis une fête tous les 5), `unlockAll`.

## Changer les récompenses

```js
reward: { id: "dragon", name: "Flammèche", type: "image", src: "media/rewards/dragon.png" }
reward: { id: "dragon", name: "Flammèche", type: "video", src: "media/rewards/dragon.mp4", thumb: "🐲" }
```

- `emoji` : placeholder ; `image` : png/svg/gif/webp ; `video` : mp4 joué à l'éclosion (`thumb` = vignette d'album).
- `eggColor` : couleur de l'œuf en Facile (Moyen et Expert utilisent la couleur de `difficulties`).
- Autre format (Lottie, Canvas…) : enregistrer un rendu, sans toucher au moteur :
  `REWARD_RENDERERS.lottie = (r, full) => '<lottie-player src="' + r.src + '" autoplay loop></lottie-player>';`

## Voix off

### La troupe

Les dialogues enregistrés des compagnons sont reconnus par leur texte et leur personnage. Les timbres viennent
des modèles vocaux suivants.

| Personnage | Modèle des enregistrements | Caractère |
|---|---|---|
| La conteuse | Denise (Microsoft Edge) | claire et chaleureuse |
| Flammèche, le dragon | Piper SIWIS | pétillante |
| Comète, la chouette | Piper UPMC Jessica | posée |
| Plouf, la loutre | Piper Multilingual LibriSpeech | enjouée |
| Brindille, le renard | Piper UPMC Pierre | farceur |

- **Qui parle ?** Le compagnon de route (choisi en boutique) félicite, encourage et donne les indices. La conteuse lit les
  questions. Dans les aventures, c'est le compagnon de l'aventure qui parle.
- **Des phrases rigolotes** : en plus des « Bravo ! », chaque compagnon a ses répliques (`texts.quips` dans
  `config.js`) : « Bravo ! Ça chauffe dans ma tête de dragon ! », « Plouf ! En plein dans le mille ! »… Quand on le
  chatouille, il répond à voix haute avec ses blagues, sans couper une consigne en cours.
- Les voix naturelles du navigateur peuvent lire les phrases générées pendant le jeu. Si elles sont indisponibles,
  le jeu utilise l'enregistrement correspondant s'il existe, puis la synthèse de l'appareil.
- Les noms, débits et hauteurs des voix générées pendant le jeu se règlent dans `audio.cast` de `js/config.js`.
  Les modèles et réglages des voix enregistrées sont dans `tools/audio_render.py`.

### Fournisseurs

`audio.provider` dans `config.js` (quand il n'y a pas de voix naturelle) :

- `"webspeech"` (défaut) : voix du navigateur. Qualité variable ; `preferredVoices`, `rate`, `pitch` réglables.
- `"files"` : lit `media/audio/<audioKey>.mp3`. Clés : `add_3_4`, `sub_52_17`, `mul_3_5`, `div_24_4`, `comp_4_10`,
  `dbl_7`, `half_14`, `count_pommes`, `cmp_biggest`, `cmp_smallest`, `clock`, `clock_pm`, `praise_0…`, `retry_0…`,
  `num_<n>` (nombres dictés), `money`, `numberline`, `pattern_next`, `pattern_missing`, `shapes_name`, `shapes_sides`,
  `name_<id récompense>` (album), `map_intro`, `tiers_<id du niveau>`, `done_<id du niveau>` (Facile), `done_<id du niveau>_1` / `_2` (Moyen / Expert).
  Si un fichier manque, le jeu utilise Web Speech à la place : on peut donc enregistrer les fichiers petit à petit.
- `"api"` : `apiEndpoint` reçoit `POST {text, lang}` et renvoie l'audio (mp3/wav). Mettre un petit proxy
  devant ElevenLabs / OpenAI TTS pour ne pas exposer la clé API dans le navigateur. Les réponses sont mises en cache.

Bruitages : synthétiques par défaut ; `audio.sfxFiles = { correct, wrong, crack, hatch, tap }` pour vos fichiers.

## Ajouter un type d'exercice

Dans `exercises.js` :

```js
EXERCISE_TYPES.triple = function (p) {
  const n = GAME_UTILS.ri(1, p.max || 10);
  return { prompt: "Le triple de " + n + " ?", speech: "Quel est le triple de " + n + " ?",
           answer: 3 * n, hint: "C'est " + n + " plus " + n + " plus " + n + ".", key: "tpl:" + n };
};
```

Puis `type: "triple"` dans un niveau. Pour une réponse non numérique, renvoyer `options: [...]` (la liste exacte
des boutons, avec la bonne réponse dedans) et éventuellement `keepOrder: true`.

## Textes et progression

- Tous les textes (félicitations, encouragements, boutons, difficultés) : `texts` dans `config.js`.
- Progression : une partie par joueur, dans `sauvegardes/<prénom>.json` et dans le navigateur (voir « Joueurs et
  sauvegardes »). Les anciennes sauvegardes sont reprises (une étape déjà terminée compte comme Facile réussi).
  Remise à zéro de la partie du joueur : lien en bas de l'accueil (deux appuis).
