# Écris-leur

Application Android pour ne jamais oublier d'écrire ou de téléphoner aux personnes qui comptent : son amoureuse, ses parents, ses frères et sœurs, ses amis.

- **Heures au choix** : on fixe l'heure soi-même, ou l'application en choisit une différente chaque jour dans une plage (matin, midi, fin de journée, soir).
- **Heures proposées** : selon le type de contact, les jours, les autres rappels et les heures où la personne est habituellement jointe.
- **Depuis la notification** : Écrire (message proposé, prêt pour WhatsApp ou SMS), Appeler, C'est fait, Dans 30 min.
- **Insister** : nouveau rappel après 30 min, puis 1 h, tant que ce n'est pas fait.
- **Messages** : une réserve modifiable, un message différent chaque jour.

Android 8 ou plus. Les proches, numéros, messages et historique restent dans le téléphone.

## Organisation

| Dossier | Contenu |
|---|---|
| `web/` | Interface : `app.js`, `style.css`, `textes.js` (messages et heures proposées) |
| `src/` | Android : `Planner.java` (calcul des rappels), `Scheduler.java` (alarmes), `Notifs.java` |
| `tests/` | `PlannerTest.java` (calcul), `interface.py` et `Banc.java` (parcours complet dans Chrome) |
| `outils/` | Fabrication des sons |

## Compiler

`./build.sh` produit `build/Ecris-leur.apk`. GitHub Actions fait de même à chaque envoi sur `main`.

La clé de signature n'est pas dans ce dépôt public. Sans elle, l'APK est signé avec une clé temporaire et ne peut pas mettre à jour l'application déjà installée. Pour l'utiliser sur GitHub, ajouter le secret `CLE_BASE64` (le fichier `.p12` en base64).

Polices : Young Serif et Instrument Sans (licence SIL OFL, voir `web/fonts/`).
