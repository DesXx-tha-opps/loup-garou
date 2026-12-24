# Loup-garou, chacun son téléphone

Un téléphone mène la partie à voix haute, les autres joueurs rejoignent avec un QR code et jouent sur le leur.

- `index.html` : le jeu complet, en un seul fichier.
- `source/` : les morceaux du code. `build.py` les assemble (il faut `npm i qrcode-generator` et un dossier `dist`).

Synchronisation par relais MQTT publics, messages chiffrés avec le code de la partie.
Voix : Piper, corpus SIWIS (CC BY 4.0).
