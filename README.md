# Lofi Politique · L’histoire en face B

Cette version de travail transforme le lecteur du dépôt en salon d’écoute illustré. Elle réunit 13 archives en français et les 10 morceaux de History on Vinyl. Durée totale de 54 min 06, dont 29 min 53 de musique sur les archives françaises.

## Essayer la version de travail

Lancer depuis la racine du dépôt.

```sh
python3 -m http.server 4189 --bind 127.0.0.1
```

Ouvrir http://127.0.0.1:4189/ dans un navigateur. Les modules JavaScript et les téléchargements de pistes nécessitent un serveur HTTP. L’application fonctionne sous un sous-dossier et ne charge aucune bibliothèque distante. La production GitHub Pages reste sur la branche principale. Le dossier du site de staging ne contient que les fichiers servis au navigateur.

## Écouter

- Cliquer sur l’écran ou le bouton orange. Sur téléphone, glisser horizontalement sur l’image pour changer de chaîne.
- Sélectionner une chaîne dans le guide, filtrer par collection ou retrouver ses favoris. Le tri par date permet d’explorer les deux pays ensemble.
- Utiliser la molette haute pour zapper et la seconde pour le volume. Les boutons répondent au clic, au glissement et à la roue de souris.
- Ouvrir la fiche du titre pour trouver le contexte, un lien documentaire et les repères sonore et instrumental.
- Ouvrir le tableau en grand, chercher son étincelle et utiliser la loupe pour circuler dans l’image. Les découvertes sont comptées dans l’aide.
- La lampe tamise le salon. Les disques ouvrent les favoris, les livres la fiche historique et les cassettes une chaîne au hasard.

| Touche | Fonction |
| --- | --- |
| Espace | Lecture ou pause |
| ← et → | Zapper |
| ↑ et ↓ | Volume |
| G | Guide TV |
| I | Histoire |
| F | Mode tableau |
| M | Couper ou rétablir le son |
| Échap | Fermer la vue ou revenir à la télé |

Les ancres `#fr01` à `#fr13` et `#us01` à `#us10` ouvrent directement une chaîne. Le démarrage audio attend un geste de la personne qui écoute. Réglages, découvertes et favoris sont conservés par localStorage dans le navigateur. Les pages sources et le jeu s’ouvrent dans un autre onglet.

## Fichiers

Pour préparer un aperçu statique, copier `index.html`, `salon.css`, `marque.svg`, `credits.html` et les répertoires `app/`, `fonts/`, `media/`. Les illustrations principales et les vignettes ont deux tailles. Les deux pistes audio de chaque titre partagent une horloge Web Audio. Les fenêtres de parole et l’enveloppe musicale viennent des masters. Le mixeur propose trois préréglages, une balance manuelle, un bruit de disque et une réverbération supplémentaire.

- `app/catalogue.js` contient les 23 fiches, les timings et les repères du décor.
- `app/atmosphere.js` dessine un calque de particules et de lumières.
- `app/player.js` gère les pistes séparées et le changement de titre.
- `app/salon.js` gère les interactions, le guide et l’exploration.
- `production/` documente les arrangements français et le mixage. Voir son fichier LIRE-MOI.
- `audio/` conserve les 13 fichiers originaux de la version précédente. Ils restent inchangés.

## Vérification

Les contrôles de navigateur utilisent Node et Playwright avec Chromium ou WebKit. Une fois le serveur local lancé, exécuter `node tests/parcours.cjs` ou `BROWSER=webkit node tests/parcours.cjs`. Le test reproduit du son et n’envoie rien sur un service distant. Les variables URL, PLAYWRIGHT_MODULE, CHROMIUM_PATH et WEBKIT_PATH permettent de préciser l’adresse de test et les exécutables.

## Édition documentaire

Les intitulés décrivent l’enregistrement réellement conservé. Le 10 mai 1981 s’entend à travers l’annonce et des témoignages. La première séquence du fichier nommé sarkozy_casse_toi est un échange du débat Royal–Sarkozy du 2 mai 2007. Le tableau de mars 2020 fait entendre les mesures sanitaires. Le journal télévisé introduit le discours d’Orléans, dont la fiche signale les propos stigmatisants. La date de l’événement renvoie au document représenté, indépendamment de celle des témoignages enregistrés après coup.

Les sites référencés fournissent un contexte. Voir les sources dans credits.html et confirmer les droits des bandes avant une diffusion publique.

## Partage et recherche

L’accueil et les crédits portent les directives `noindex,nofollow,noimageindex`. Toute personne qui a le lien peut les ouvrir. Les moteurs qui respectent ces consignes doivent les exclure de leurs résultats. Le dépôt GitHub reste public et les fichiers multimédias ont leurs propres URL.

La publication GitHub Pages utilise `_config.yml` pour laisser les documents de travail et le prototype hors du site. La page `credits.html` reprend les références de `credits.txt` et les rend accessibles par le lien « Sources et crédits ». Pour vérifier la signature, les directives et le JPEG de partage, lancer `node tests/partage.cjs` avec le serveur local démarré.
