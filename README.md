Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
# Mivo Terrain

Application mobile de collecte terrain conçue pour fonctionner sans réseau. Les fiches sont enregistrées sur l’appareil, puis envoyées vers une API lorsqu’une synchronisation est demandée.

## Fonctionnalités

- Création et modification de fiches en local avec SQLite.
- Carnet filtrable par état de synchronisation.
- Tableau de bord consolidé par domaine : santé, eau, éducation et autre.
- Envoi et récupération des fiches via une API HTTP.
- Détection des modifications concurrentes par numéro de révision.
- Comparaison des versions locale et serveur, avec choix explicite de la version à garder.
- Données d’exemple créées au premier lancement pour faciliter la démonstration.

## Technologies

- Expo SDK 58, React Native et TypeScript.
- SQLite avec expo-sqlite.
- API de démonstration Node.js sans dépendance serveur supplémentaire.
- Synchronisation optimiste : chaque fiche locale conserve la révision distante sur laquelle son édition est basée.

## Démarrage

Installer les dépendances en exécutant npm install.

Dans un premier terminal, démarrer l’API avec npm run server.

Dans un second terminal, lancer Expo avec npm start.

L’application reste utilisable si l’API est arrêtée : les nouvelles fiches sont écrites dans SQLite et gardent l’état « À synchroniser ».

### Adresse de l’API

Copier le fichier .env.example vers .env, puis adapter EXPO_PUBLIC_API_URL :

- Simulateur iOS : http://localhost:4000
- Émulateur Android : http://10.0.2.2:4000
- Téléphone avec Expo Go : l’adresse IP locale de l’ordinateur sur le port 4000

Le téléphone et l’ordinateur doivent être sur le même réseau local. Après modification de .env, redémarrer Expo.

## Démontrer un conflit

1. Démarrer le serveur et ouvrir l’onglet **Sync**.
2. Appuyer sur **Synchroniser maintenant** pour envoyer les fiches d’exemple.
3. Appuyer sur **Préparer un conflit de démonstration**.
4. Comparer les deux versions, puis choisir **Garder ma version** ou **Garder la version serveur**.

Le serveur accepte une mise à jour seulement si la révision de base correspond à sa révision actuelle. Sinon, l’application garde les deux propositions sans écraser automatiquement les données.

## API locale

| Route | Usage |
| --- | --- |
| GET /api/health | Vérifier la disponibilité du serveur |
| GET /api/records | Récupérer les fiches distantes |
| POST /api/sync/push | Envoyer des fiches et détecter les révisions concurrentes |
| POST /api/records/:id/resolve | Appliquer le choix de résolution |
| POST /api/demo/conflict | Modifier une fiche distante pour la démonstration |

Les données du serveur sont stockées dans server/data.json, ignoré par Git.

## Structure

- app/ : routes Expo Router et écrans.
- src/domain/ : types et modèle d’une fiche.
- src/storage/ : schéma SQLite et accès local.
- src/sync/ : API et orchestration de synchronisation.
- src/components/ : éléments d’interface réutilisables.
- server/ : API locale de démonstration.

## Périmètre de cette première version

Le serveur est un prototype pédagogique sans authentification ni contrôle d’accès. Il convient à une démonstration locale avec des données fictives, pas au stockage de données de santé réelles. La synchronisation se déclenche à l’ouverture de l’application, au retour au premier plan et manuellement depuis l’onglet **Sync** ; les fiches sont toujours consultables et modifiables hors ligne.
