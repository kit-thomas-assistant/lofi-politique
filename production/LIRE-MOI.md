# Atelier des treize morceaux français

Les scripts et leurs rapports accompagnent le lecteur. Le dossier autonome Atelier/Studio livré avec cette version contient aussi les banques instrumentales, les prises en FLAC et les masters. Les chemins ci-dessous sont relatifs à ce dossier.

Les sources des treize prises sont les MP3 du dépôt. Pour Alger et mars 2020, deux extraits complémentaires du premier atelier sont placés à la seconde 70 dans les fichiers de travail. Cette seconde est un repère de montage. Les fichiers d’origine de ces extraits s’appellent degaulle_compris.mp3 et macron_guerre.mp3. Leurs empreintes et celles des autres fichiers sont enregistrées dans empreintes.json. Les voix sont montées au tempo d’origine, sans imitation ni changement de hauteur.

- arrangements.py contient les accords, le tempo, les sections, les mélodies, les arrêts rythmiques et les positions des prises. Chaque triplet donne la mesure à partir de zéro, le début et la fin en secondes dans la bande.
- responses.py décrit les réponses instrumentales. Pour chaque note, on lit la position dans la mesure, la hauteur, la durée en doubles croches et la vélocité.
- instruments.py, players.py et mixdown.py se chargent du jeu, du traitement des prises et du rendu. Le master stéréo FLAC 24 bits à 32 kHz accompagne les deux stems MP3 dans des fichiers distincts.
- checks.py contrôle l’alignement, la sonie intégrée et les crêtes après suréchantillonnage ×3. Les écarts de niveau sont calculés séparément sur chaque fenêtre parlée. La voix mono est comptée une fois dans chaque canal stéréo. Les estimations ne remplacent pas une écoute de validation.

Les fichiers FLAC présents dans archives/ permettent de refaire le mix directement. Python 3.12, FFmpeg et les dépendances de requirements.txt ont servi au rendu.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python mixdown.py 1
.venv/bin/python checks.py
```

Un nouveau rendu remplace les fichiers du numéro choisi. Le répertoire mix/ contient une piste musicale stéréo et une piste de voix mono par chaîne, alignées dès la première seconde. La piste voix comporte des silences intentionnels. Le répertoire masters/ contient le mix complet, en MP3 et en FLAC. Les contrôles individuels se trouvent dans analysis/.

Pour recalculer le catalogue depuis les deux ateliers, utiliser `python catalogue.py CHEMIN_DU_DEPOT CHEMIN_DU_STUDIO_HISTORY_ON_VINYL`. Cette commande utilise les données du livret Album/Pistes-et-sources.txt voisin du second studio. Elle remplace app/catalogue.js et recopie les pistes plus récentes. Le site lui-même est autonome, sans dépendance de production.
