# Genshin Impact Widget — Tutoriel complet

Tutoriel complet pour créer un widget Genshin Impact auto-hébergé, basé sur les données HoYoLAB, avec une API JSON compatible widget Discord/profile.

Le but final :

```text
HoYoLAB → cURL POSIX → Debian → API Node.js → Nginx → Cloudflare Tunnel → Discord Widget
```

Ce projet permet d’afficher automatiquement des statistiques Genshin Impact comme :

```text
UID / Serveur / AR
Jours d’activité
Succès
Personnages
Affinité max
Abîme
Théâtre
Carnage chtonien
Date de dernière mise à jour
```

---

# 1. Résultat final attendu

Une API disponible en local :

```text
http://127.0.0.1:3022/api/discord-widget
```

Ou via Nginx :

```text
http://IP_DU_SERVEUR/api/discord-widget
```

Ou via Cloudflare Tunnel :

```text
https://xxxxx.trycloudflare.com/api/discord-widget
```

Exemple de retour JSON :

```json
{
  "data": {
    "dynamic": [
      {
        "type": 1,
        "name": "title",
        "value": "Pazulu"
      },
      {
        "type": 1,
        "name": "subtitle",
        "value": "UID 700000000 • Europe • AR 60"
      },
      {
        "type": 1,
        "name": "stat1_label",
        "value": "Jours activité"
      },
      {
        "type": 1,
        "name": "stat1_value",
        "value": "1332"
      },
      {
        "type": 1,
        "name": "stat2_label",
        "value": "Succès"
      },
      {
        "type": 1,
        "name": "stat2_value",
        "value": "1123"
      },
      {
        "type": 1,
        "name": "stat3_label",
        "value": "Personnages"
      },
      {
        "type": 1,
        "name": "stat3_value",
        "value": "100"
      },
      {
        "type": 1,
        "name": "stat4_label",
        "value": "Affinité max"
      },
      {
        "type": 1,
        "name": "stat4_value",
        "value": "41"
      },
      {
        "type": 1,
        "name": "stat5_label",
        "value": "Abîme"
      },
      {
        "type": 1,
        "name": "stat5_value",
        "value": "12-3"
      },
      {
        "type": 1,
        "name": "stat6_label",
        "value": "Théâtre"
      },
      {
        "type": 1,
        "name": "stat6_value",
        "value": "Acte 10"
      },
      {
        "type": 1,
        "name": "stat7_label",
        "value": "Carnage chtonien"
      },
      {
        "type": 1,
        "name": "stat7_value",
        "value": "-"
      },
      {
        "type": 1,
        "name": "footer",
        "value": "Maj 2026-07-07T12:00:00.000Z"
      }
    ]
  }
}
```

---

# 2. Architecture du projet

Structure finale du dossier :

```text
genshin-widget/
├── app.js
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
├── README.md
├── data/
│   └── .gitkeep
└── scripts/
    ├── build-widget.js
    ├── extract-curl-info.js
    └── fetch-hoyo.sh
```

Les fichiers privés ne doivent jamais aller sur GitHub :

```text
.env
hoyo.curl
discord.token
hoyolab.cookie
data/*.json
node_modules/
```

---

# 3. Fonctionnement général

Le fonctionnement est simple :

```text
1. On récupère une requête HoYoLAB valide au format cURL POSIX.
2. Debian lit cette requête depuis hoyo.curl.
3. Le script fetch-hoyo.sh extrait le cookie, le role_id et le server.
4. Le script appelle les endpoints Genshin HoYoLAB.
5. Les réponses JSON sont stockées temporairement dans data/.
6. build-widget.js transforme les données en widget propre.
7. app.js expose le résultat via une API Express.
8. Nginx expose l’API sur le port 80.
9. Cloudflare Tunnel peut rendre l’API accessible depuis Internet.
10. Discord récupère les variables dynamiques depuis /api/discord-widget.
```

---

# 4. Préparation Debian

Mettre à jour le serveur :

```bash
apt update
apt upgrade -y
```

Installer les paquets nécessaires :

```bash
apt install -y curl jq git nginx nodejs npm openssh-server
```

Vérifier Node.js :

```bash
node -v
npm -v
```

---

# 5. Créer le projet

Créer le dossier :

```bash
mkdir -p /root/genshin-widget
cd /root/genshin-widget
```

Initialiser Node.js :

```bash
npm init -y
```

Installer Express et dotenv :

```bash
npm install express dotenv
```

Créer les dossiers :

```bash
mkdir -p data scripts
touch data/.gitkeep
```

---

# 6. Fichier `.env`

Créer le fichier :

```bash
nano .env
```

Contenu :

```env
PORT=3022
CACHE_SECONDS=60

GENSHIN_UID=
GENSHIN_SERVER=
```

Créer aussi le fichier public d’exemple :

```bash
nano .env.example
```

Contenu :

```env
PORT=3022
CACHE_SECONDS=60

GENSHIN_UID=
GENSHIN_SERVER=
```

Le fichier `.env` est privé.  
Le fichier `.env.example` est public.

---

# 7. Fichier `.gitignore`

Créer :

```bash
nano .gitignore
```

Contenu :

```gitignore
node_modules/
.env
discord.token
hoyo.curl
hoyolab.cookie
*.cookie
*.token

data/*.json
data/*.try.json

npm-debug.log*
.DS_Store
```

Cela évite de publier les cookies, tokens et données HoYoLAB privées.

---

# 8. Récupérer le cURL POSIX HoYoLAB

Aller sur HoYoLAB dans le navigateur :

```text
https://act.hoyolab.com/app/community-game-records-sea/index.html?gid=2#/ys
```

Ouvrir les outils développeur :

```text
F12 → Réseau / Network
```

Recharger la page.

Chercher une requête Genshin du type :

```text
/event/game_record/genshin/api/index
/event/game_record/genshin/api/basicInfo
/event/game_record/genshin/api/dailyNote
```

Clic droit sur la requête :

```text
Copier → Copier en tant que cURL POSIX
```

Créer le fichier sur Debian :

```bash
nano /root/genshin-widget/hoyo.curl
```

Coller le cURL POSIX complet.

Sécuriser le fichier :

```bash
chmod 600 /root/genshin-widget/hoyo.curl
```

Attention : ce fichier contient des cookies privés.  
Il ne faut jamais le publier.

---

# 9. Script `extract-curl-info.js`

Ce script lit `hoyo.curl` et extrait :

```text
URL
role_id
server
cookie
taille du cookie
```

Fichier :

```bash
nano scripts/extract-curl-info.js
```

Rôle du fichier :

```text
- lire hoyo.curl
- détecter l’URL
- trouver role_id
- trouver server
- extraire le header Cookie
- créer data/curl-info.json
```

Tester :

```bash
node scripts/extract-curl-info.js
cat data/curl-info.json | jq
```

Résultat attendu :

```json
{
  "url": "https://sg-act-public-api.hoyolab.com/event/game_record/genshin/api/index?avatar_list_type=0&server=os_euro&role_id=700000000",
  "role_id": "700000000",
  "server": "os_euro",
  "cookie": "...",
  "cookie_length": 2000
}
```

Si `cookie_length` vaut `0`, le cURL copié n’est pas bon.

---

# 10. Script `fetch-hoyo.sh`

Ce script récupère les données HoYoLAB.

Fichier :

```bash
nano scripts/fetch-hoyo.sh
```

Rôle du fichier :

```text
1. lancer extract-curl-info.js
2. récupérer ROLE_ID, SERVER et COOKIE
3. appeler l’endpoint index
4. appeler l’endpoint dailyNote
5. appeler l’endpoint hard_challenge
6. lancer build-widget.js
```

Rendre le script exécutable :

```bash
chmod +x scripts/fetch-hoyo.sh
```

Lancer un refresh manuel :

```bash
cd /root/genshin-widget
bash scripts/fetch-hoyo.sh
```

Résultat attendu :

```text
OK: refresh terminé
```

Les fichiers JSON temporaires apparaissent dans :

```text
data/
```

Exemples :

```text
data/curl-info.json
data/index.json
data/dailyNote.json
data/hardChallenge.json
data/widget.json
```

Ces fichiers sont privés et ignorés par Git.

---

# 11. Script `build-widget.js`

Ce script transforme les données HoYoLAB en objet widget.

Fichier :

```bash
nano scripts/build-widget.js
```

Rôle :

```text
- lire data/index.json
- lire data/dailyNote.json
- lire data/hardChallenge.json
- extraire les statistiques importantes
- générer data/widget.json
```

Le fichier généré ressemble à ça :

```json
{
  "title": "Pazulu",
  "subtitle": "UID 700000000 • Europe • AR 60",
  "stats": [
    {
      "label": "Jours activité",
      "value": "1332"
    },
    {
      "label": "Succès",
      "value": "1123"
    }
  ],
  "updatedAt": "2026-07-07T12:00:00.000Z"
}
```

---

# 12. API Node.js `app.js`

Fichier :

```bash
nano app.js
```

Rôle :

```text
- démarrer un serveur Express
- lire data/widget.json
- exposer /api/status
- exposer /api/widget
- exposer /api/discord-widget
```

Lancer manuellement :

```bash
node app.js
```

Tester dans un autre terminal :

```bash
curl -s http://127.0.0.1:3022/api/status | jq
curl -s http://127.0.0.1:3022/api/widget | jq
curl -s http://127.0.0.1:3022/api/discord-widget | jq
```

---

# 13. Endpoints disponibles

## `/`

Infos de base :

```bash
curl -s http://127.0.0.1:3022/ | jq
```

## `/api/status`

État du widget :

```bash
curl -s http://127.0.0.1:3022/api/status | jq
```

## `/api/widget`

Données internes complètes :

```bash
curl -s http://127.0.0.1:3022/api/widget | jq
```

## `/api/discord-widget`

Format final pour le widget Discord :

```bash
curl -s http://127.0.0.1:3022/api/discord-widget | jq
```

---

# 14. Créer le service systemd API

Créer le service :

```bash
nano /etc/systemd/system/genshin-widget.service
```

Contenu :

```ini
[Unit]
Description=Genshin Impact Widget API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=/root/genshin-widget
ExecStart=/usr/bin/node /root/genshin-widget/app.js
Restart=always
RestartSec=5
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Activer :

```bash
systemctl daemon-reload
systemctl enable --now genshin-widget
```

Vérifier :

```bash
systemctl status genshin-widget --no-pager
```

Logs :

```bash
journalctl -u genshin-widget -f
```

---

# 15. Créer le timer de refresh automatique

Le but est de rafraîchir les données toutes les minutes.

Créer le service :

```bash
nano /etc/systemd/system/genshin-widget-refresh.service
```

Contenu :

```ini
[Unit]
Description=Refresh Genshin HoYoLAB data

[Service]
Type=oneshot
WorkingDirectory=/root/genshin-widget
ExecStart=/bin/bash /root/genshin-widget/scripts/fetch-hoyo.sh
```

Créer le timer :

```bash
nano /etc/systemd/system/genshin-widget-refresh.timer
```

Contenu :

```ini
[Unit]
Description=Refresh Genshin widget every minute

[Timer]
OnBootSec=20
OnUnitActiveSec=60
Unit=genshin-widget-refresh.service

[Install]
WantedBy=timers.target
```

Activer :

```bash
systemctl daemon-reload
systemctl enable --now genshin-widget-refresh.timer
```

Vérifier :

```bash
systemctl status genshin-widget-refresh.timer --no-pager
systemctl status genshin-widget-refresh.service --no-pager
systemctl list-timers --all | grep genshin
```

Voir les logs :

```bash
journalctl -u genshin-widget-refresh.service -n 50 --no-pager
```

---

# 16. Configurer Nginx

Le serveur Node.js écoute sur :

```text
127.0.0.1:3022
```

Nginx permet d’accéder à l’API sur le port 80 :

```text
http://IP_DU_SERVEUR/api/discord-widget
```

Créer la configuration :

```bash
nano /etc/nginx/sites-available/genshin-widget
```

Contenu :

```nginx
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3022;
        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Activer :

```bash
rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/genshin-widget /etc/nginx/sites-enabled/genshin-widget
```

Tester la configuration :

```bash
nginx -t
```

Recharger Nginx :

```bash
systemctl reload nginx
```

Tester :

```bash
curl -s http://127.0.0.1/api/discord-widget | jq
```

Depuis un autre PC du réseau :

```bash
curl -s http://IP_DU_SERVEUR/api/discord-widget | jq
```

---

# 17. Exposer avec Cloudflare Tunnel

Installer Cloudflared :

```bash
apt update
apt install -y curl gpg ca-certificates

mkdir -p --mode=0755 /usr/share/keyrings

curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg \
  | tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null

echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main" \
  | tee /etc/apt/sources.list.d/cloudflared.list

apt update
apt install -y cloudflared
```

Tester rapidement :

```bash
cloudflared tunnel --url http://127.0.0.1:80
```

Créer un service :

```bash
nano /etc/systemd/system/genshin-cloudflare.service
```

Contenu :

```ini
[Unit]
Description=Genshin Widget Cloudflare Quick Tunnel
After=network-online.target nginx.service genshin-widget.service
Wants=network-online.target

[Service]
Type=simple
ExecStart=/usr/bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:80
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Activer :

```bash
systemctl daemon-reload
systemctl enable --now genshin-cloudflare
```

Voir l’URL générée :

```bash
journalctl -u genshin-cloudflare -n 80 --no-pager | grep -o 'https://[^ ]*trycloudflare.com' | tail -n 1
```

Tester :

```bash
URL="$(journalctl -u genshin-cloudflare -n 80 --no-pager | grep -o 'https://[^ ]*trycloudflare.com' | tail -n 1)"
curl -s "$URL/api/discord-widget" | jq
```

Attention : une URL `trycloudflare.com` peut changer après un redémarrage.  
Pour une URL stable, il faut un tunnel Cloudflare nommé avec un domaine.

---

# 18. Utilisation dans Discord Developer Portal

Dans le design du widget, utiliser :

```text
{{title}}
{{subtitle}}

{{stat1_label}} : {{stat1_value}}
{{stat2_label}} : {{stat2_value}}
{{stat3_label}} : {{stat3_value}}
{{stat4_label}} : {{stat4_value}}
{{stat5_label}} : {{stat5_value}}
{{stat6_label}} : {{stat6_value}}
{{stat7_label}} : {{stat7_value}}

{{footer}}
```

Dans Sample Data, ne pas mettre les doubles accolades.

Correct :

```text
title
subtitle
stat1_label
stat1_value
stat2_label
stat2_value
stat3_label
stat3_value
stat4_label
stat4_value
stat5_label
stat5_value
stat6_label
stat6_value
stat7_label
stat7_value
footer
```

Incorrect :

```text
{{title}}
{{subtitle}}
{{stat1_label}}
```

---

# 19. Agent Windows automatique

Le problème du cURL HoYoLAB est qu’il peut expirer.

Pour éviter de recopier manuellement le cURL POSIX, on peut utiliser un agent Windows.

Objectif de l’agent :

```text
1. ouvrir HoYoLAB dans Chromium
2. capturer une requête Genshin valide
3. reconstruire un cURL POSIX
4. sauvegarder le fichier sur Windows
5. envoyer le fichier vers Debian avec scp
6. Debian utilise automatiquement le nouveau cURL
```

L’agent ne lance pas le refresh lui-même.  
Le timer Debian le fait déjà.

---

# 20. Préparer le dossier agent sur Windows

Dans PowerShell :

```powershell
mkdir C:\genshin-agent -Force
cd C:\genshin-agent
```

Initialiser Node.js :

```powershell
npm.cmd init -y
```

Installer Playwright :

```powershell
npm.cmd install playwright
```

Installer Chromium Playwright :

```powershell
npx.cmd playwright install chromium
```

Si PowerShell bloque `npm` ou `npx`, utiliser toujours :

```powershell
npm.cmd
npx.cmd
```

au lieu de :

```powershell
npm
npx
```

---

# 21. Créer une clé SSH pour l’agent Windows

L’agent doit pouvoir envoyer le fichier sans demander le mot de passe à chaque fois.

Créer une clé :

```powershell
ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\genshin_widget_adminweb_ed25519" -C "genshin-agent-adminweb"
```

Ne pas mettre de passphrase pour un agent automatique.

Copier la clé vers Debian :

```powershell
type "$env:USERPROFILE\.ssh\genshin_widget_adminweb_ed25519.pub" | ssh adminweb@IP_DU_SERVEUR "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys"
```

Tester :

```powershell
ssh -i "$env:USERPROFILE\.ssh\genshin_widget_adminweb_ed25519" adminweb@IP_DU_SERVEUR "hostname && whoami"
```

Résultat attendu :

```text
genshin-widget
adminweb
```

---

# 22. Préparer Debian pour recevoir le cURL depuis Windows

Si root SSH est bloqué, utiliser un utilisateur normal comme `adminweb`.

Créer le dossier :

```bash
mkdir -p /home/adminweb/genshin-agent
chown -R adminweb:adminweb /home/adminweb/genshin-agent
chmod 700 /home/adminweb/genshin-agent
```

Créer le fichier :

```bash
touch /home/adminweb/genshin-agent/hoyo.curl
chown adminweb:adminweb /home/adminweb/genshin-agent/hoyo.curl
chmod 600 /home/adminweb/genshin-agent/hoyo.curl
```

Faire pointer le projet dessus :

```bash
rm -f /root/genshin-widget/hoyo.curl
ln -s /home/adminweb/genshin-agent/hoyo.curl /root/genshin-widget/hoyo.curl
```

Vérifier :

```bash
ls -lh /home/adminweb/genshin-agent/hoyo.curl
ls -l /root/genshin-widget/hoyo.curl
```

Résultat attendu :

```text
/root/genshin-widget/hoyo.curl -> /home/adminweb/genshin-agent/hoyo.curl
```

---

# 23. Fichier agent Windows

Créer :

```powershell
notepad C:\genshin-agent\agent.js
```

L’agent doit contenir au minimum cette configuration :

```js
const VM_HOST = "IP_DU_SERVEUR";
const VM_USER = "adminweb";

const SSH_KEY = process.env.USERPROFILE + "\\.ssh\\genshin_widget_adminweb_ed25519";

const LOCAL_CURL = "C:\\genshin-agent\\hoyolab-genshin.curl";
const REMOTE_CURL = "/home/adminweb/genshin-agent/hoyo.curl";
```

Lancer :

```powershell
cd C:\genshin-agent
node agent.js
```

La première fois, une fenêtre Chromium s’ouvre.  
Il faut se connecter à HoYoLAB dans cette fenêtre.

Une fois connecté, l’agent capture la requête, écrit le cURL et l’envoie à Debian.

---

# 24. Vérifier que l’agent Windows fonctionne côté Debian

Sur Debian :

```bash
watch -n 5 'ls -lh /home/adminweb/genshin-agent/hoyo.curl && stat -c "Modifié: %y" /home/adminweb/genshin-agent/hoyo.curl'
```

Si l’heure de modification change régulièrement, l’agent upload bien le fichier.

Tester ensuite :

```bash
cd /root/genshin-widget
bash scripts/fetch-hoyo.sh
curl -s http://127.0.0.1/api/discord-widget | jq
```

---

# 25. Commande de vérification complète

Sur Debian :

```bash
cd /root/genshin-widget

echo "=== SERVICE API ==="
systemctl status genshin-widget --no-pager

echo ""
echo "=== TIMER REFRESH ==="
systemctl status genshin-widget-refresh.timer --no-pager

echo ""
echo "=== DERNIER REFRESH ==="
systemctl status genshin-widget-refresh.service --no-pager

echo ""
echo "=== CLOUDFLARE ==="
systemctl status genshin-cloudflare --no-pager

echo ""
echo "=== FICHIER CURL ==="
ls -lh /root/genshin-widget/hoyo.curl
ls -lh /home/adminweb/genshin-agent/hoyo.curl 2>/dev/null || true

echo ""
echo "=== API LOCALE NODE ==="
curl -s http://127.0.0.1:3022/api/discord-widget | jq

echo ""
echo "=== API NGINX ==="
curl -s http://127.0.0.1/api/discord-widget | jq
```

---

# 26. Mise en ligne sur GitHub public

Initialiser Git :

```bash
cd /root/genshin-widget

git init
git branch -M main
```

Vérifier les fichiers sensibles avant commit :

```bash
find . -maxdepth 3 -type f \
  \( -name ".env" -o -name "hoyo.curl" -o -name "*.cookie" -o -name "*.token" -o -name "curl-info.json" \) \
  -print
```

Vérifier que Git ignore bien les fichiers privés :

```bash
git check-ignore -v .env hoyo.curl data/curl-info.json data/widget.json 2>/dev/null || true
```

Recherche de fuite possible :

```bash
grep -RInE 'MT[A-Za-z0-9._-]{20,}|Authorization: Bot [A-Za-z0-9._-]+|ltoken_v2=|ltuid_v2=|cookie_token_v2=' \
  --exclude-dir=node_modules \
  --exclude='.env' \
  --exclude='hoyo.curl' \
  --exclude='*.json' \
  . || echo "OK: aucune vraie fuite trouvée"
```

Ajouter les fichiers :

```bash
git add .
git status --short
```

Ne doivent pas apparaître :

```text
.env
hoyo.curl
discord.token
hoyolab.cookie
data/*.json
node_modules/
```

Commit :

```bash
git commit -m "Initial public Genshin widget"
```

Ajouter le remote :

```bash
git remote add origin https://github.com/USERNAME/Genshin-Widget.git
```

Push :

```bash
git push -u origin main
```

Check final :

```bash
git ls-files | grep -E '(^|/)(\.env|hoyo\.curl|.*cookie.*|.*token.*|curl-info\.json|widget\.json|index\.json|dailyNote\.json)$' \
  && echo "DANGER: fichier sensible suivi" \
  || echo "OK: aucun fichier sensible suivi"
```

---

# 27. Erreurs rencontrées et solutions

## Erreur : `Cannot find module 'playwright'`

Cause :

```text
Playwright n’est pas installé dans le dossier C:\genshin-agent.
```

Solution :

```powershell
cd C:\genshin-agent
npm.cmd install playwright
npx.cmd playwright install chromium
```

---

## Erreur PowerShell : exécution de scripts désactivée

Erreur possible :

```text
Impossible de charger npm.ps1 ou npx.ps1
```

Solution simple :

```powershell
npm.cmd install playwright
npx.cmd playwright install chromium
```

Solution temporaire :

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
```

---

## Erreur : SSH demande le mot de passe à chaque upload

Cause :

```text
scp utilise le mot de passe au lieu d’une clé SSH.
```

Solution :

```powershell
ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\genshin_widget_adminweb_ed25519" -C "genshin-agent-adminweb"
```

Puis ajouter la clé publique à :

```text
/home/adminweb/.ssh/authorized_keys
```

---

## Erreur : root SSH bloqué

Cause :

```text
Le serveur n’autorise pas la connexion SSH directe en root.
```

Solution :

```text
Utiliser adminweb pour l’upload.
```

Puis faire un lien symbolique :

```bash
ln -s /home/adminweb/genshin-agent/hoyo.curl /root/genshin-widget/hoyo.curl
```

---

## Erreur Bash : `UID: readonly variable`

Cause :

```bash
UID="..."
```

`UID` est une variable système Bash en lecture seule.

Solution :

```bash
ROLE_ID="..."
```

---

## Erreur HoYoLAB : `param server error`

Erreur :

```json
{
  "retcode": -1,
  "message": "param server error: value length must be at least 1 runes"
}
```

Cause :

```text
SERVER est vide ou la query est mal construite.
```

Mauvais exemple :

```bash
avatar_list_type=0\&server=${SERVER}\&role_id=${ROLE_ID}
```

Bon exemple :

```bash
avatar_list_type=0&server=${SERVER}&role_id=${ROLE_ID}
```

---

## Les stats affichent `?`

Causes possibles :

```text
- cURL expiré
- mauvais endpoint capturé
- cookie manquant
- data/widget.json absent
- refresh systemd en erreur
```

Vérifier :

```bash
cd /root/genshin-widget
bash scripts/fetch-hoyo.sh
cat data/widget.json | jq
journalctl -u genshin-widget-refresh.service -n 50 --no-pager
```

---

## Cloudflare ne répond plus

Cause probable :

```text
L’URL trycloudflare a changé.
```

Retrouver la nouvelle URL :

```bash
journalctl -u genshin-cloudflare -n 80 --no-pager | grep -o 'https://[^ ]*trycloudflare.com' | tail -n 1
```

---

## Git veut ajouter des fichiers privés

Vérifier :

```bash
git status --short
```

Si un fichier privé apparaît :

```bash
git rm --cached NOM_DU_FICHIER
```

Puis ajouter au `.gitignore`.

---

# 28. Variables Discord finales

Variables à utiliser :

```text
{{title}}
{{subtitle}}
{{stat1_label}}
{{stat1_value}}
{{stat2_label}}
{{stat2_value}}
{{stat3_label}}
{{stat3_value}}
{{stat4_label}}
{{stat4_value}}
{{stat5_label}}
{{stat5_value}}
{{stat6_label}}
{{stat6_value}}
{{stat7_label}}
{{stat7_value}}
{{footer}}
```

Exemple d’affichage :

```text
Pazulu
UID 700000000 • Europe • AR 60

Jours activité : 1332
Succès : 1123
Personnages : 100
Affinité max : 41
Abîme : 12-3
Théâtre : Acte 10
Carnage chtonien : -

Maj 2026-07-07T12:00:00.000Z
```

---

# 29. Sécurité

Ne jamais publier :

```text
.env
hoyo.curl
hoyolab.cookie
discord.token
data/*.json
```

Ne jamais partager :

```text
cookie HoYoLAB
token Discord
fichier cURL complet
fichier .env privé
```

Si un token ou cookie est partagé par erreur :

```text
1. le révoquer
2. en générer un nouveau
3. vérifier l’historique Git
4. nettoyer le repo si nécessaire
```

---

# 30. Résumé final

À la fin, les services doivent être actifs :

```bash
systemctl status genshin-widget --no-pager
systemctl status genshin-widget-refresh.timer --no-pager
systemctl status genshin-cloudflare --no-pager
```

L’API doit répondre :

```bash
curl -s http://127.0.0.1/api/discord-widget | jq
```

Le widget Discord doit utiliser :

```text
{{title}}
{{subtitle}}
{{stat1_label}} : {{stat1_value}}
{{stat2_label}} : {{stat2_value}}
{{stat3_label}} : {{stat3_value}}
{{stat4_label}} : {{stat4_value}}
{{stat5_label}} : {{stat5_value}}
{{stat6_label}} : {{stat6_value}}
{{stat7_label}} : {{stat7_value}}
{{footer}}
```

Le projet est alors prêt :

```text
HoYoLAB récupéré automatiquement
Debian mis à jour toutes les minutes
API disponible en local
Nginx OK
Cloudflare OK
Discord Widget OK
GitHub public sans secret
```

---

# Disclaimer

Projet non officiel.

Ce projet n’est pas affilié à HoYoverse, HoYoLAB, Discord ou Cloudflare.

Il utilise les données de votre propre compte HoYoLAB.  
Vous êtes responsable de vos cookies, tokens et fichiers privés.

---

# Correction Carnage chtonien

HoYoLAB ne renvoie pas directement `V` comme texte pour le Carnage chtonien.

Dans les donnees HoYoLAB, la valeur est disponible sous forme de difficulte numerique :

```text
data.stats.hard_challenge.difficulty = 5
```

Le projet convertit automatiquement cette difficulte en chiffre romain :

```text
1 -> I
2 -> II
3 -> III
4 -> IV
5 -> V
```

La correction est faite par :

```text
scripts/patch-carnage.js
```

Le refresh lance maintenant :

```bash
node scripts/build-widget.js
node scripts/patch-carnage.js
```

Resultat attendu dans API :

```text
stat7_label=Carnage chtonien
stat7_value=V
```
