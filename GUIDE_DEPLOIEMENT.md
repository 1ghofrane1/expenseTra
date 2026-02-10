# 📘 Guide de Déploiement Complet — Projet CaaS Expense Tracker

> Guide **pas à pas** pour déployer l'application sur une VM Ubuntu (VirtualBox).
> Chaque commande est expliquée. Suivez dans l'ordre.

---

## Table des matières

1. [Préparer la VM VirtualBox](#1--préparer-la-vm-virtualbox)
2. [Installer les outils nécessaires](#2--installer-les-outils-nécessaires)
3. [Récupérer le code source](#3--récupérer-le-code-source)
4. [Tester avec Docker Compose](#4--tester-avec-docker-compose)
5. [Pousser les images sur Docker Hub](#5--pousser-les-images-sur-docker-hub)
6. [Déployer sur Kubernetes avec Helm](#6--déployer-sur-kubernetes-avec-helm)
7. [Installer Jenkins et configurer la pipeline CI/CD](#7--installer-jenkins-et-configurer-la-pipeline-cicd)
8. [Monitoring avec Prometheus + Grafana](#8--monitoring-avec-prometheus--grafana)
9. [Préparer la remise finale](#9--préparer-la-remise-finale)

---

## 1 — Préparer la VM VirtualBox

### 1.1 Créer la VM

1. Ouvrir **VirtualBox** → cliquer **Nouvelle**
2. Paramètres recommandés :
   - **Nom** : `CaaS-Project`
   - **Type** : Linux
   - **Version** : Ubuntu (64-bit)
   - **RAM** : **4096 Mo minimum** (6144 Mo recommandé)
   - **Disque dur** : **40 Go minimum** (dynamiquement alloué)
   - **Processeurs** : **2 CPU minimum**
3. Monter l'ISO Ubuntu (22.04 ou 24.04 LTS)
4. Installer Ubuntu (installation normale)

### 1.2 Configurer le réseau

Pour accéder à la VM depuis votre navigateur Windows :

1. Dans VirtualBox → **Configuration** de la VM → **Réseau**
2. Adaptateur 1 : **NAT** (déjà par défaut)
3. Cliquer **Avancé** → **Redirection de ports** → ajouter :

| Nom | Protocole | Port hôte | Port invité | Utilisation |
|-----|-----------|-----------|-------------|-------------|
| SSH | TCP | 2222 | 22 | Accès SSH |
| Jenkins | TCP | 8081 | 8080 | Jenkins UI |
| Frontend | TCP | 30080 | 30080 | App Expense Tracker |
| Grafana | TCP | 3000 | 3000 | Grafana |
| Prometheus | TCP | 9090 | 9090 | Prometheus |

> **Alternative** : Utiliser le mode réseau **Accès par pont (Bridged)** au lieu de NAT. La VM aura sa propre IP sur votre réseau local et aucune redirection de port ne sera nécessaire.

### 1.3 Mettre à jour le système

```bash
sudo apt update && sudo apt upgrade -y
```

---

## 2 — Installer les outils nécessaires

> **Copiez-collez chaque bloc.** Attendez que chaque commande termine avant de passer à la suivante.

### 2.1 Installer Git

```bash
sudo apt install -y git
git --version
```

### 2.2 Installer Docker

```bash
# Installer les dépendances
sudo apt install -y ca-certificates curl gnupg

# Ajouter la clé GPG officielle de Docker
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

# Ajouter le dépôt Docker
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Installer Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

```bash
# Permettre à votre utilisateur d'utiliser Docker sans sudo
sudo usermod -aG docker $USER

# ⚠️ IMPORTANT : Déconnectez-vous et reconnectez-vous pour que ça prenne effet
# Ou exécutez :
newgrp docker
```

```bash
# Vérifier que Docker fonctionne
docker run hello-world
```

✅ Vous devez voir « Hello from Docker! »

### 2.3 Installer kubectl

```bash
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl
rm kubectl
kubectl version --client
```

### 2.4 Installer Minikube

```bash
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube
rm minikube-linux-amd64
```

```bash
# Démarrer Minikube avec le driver Docker
minikube start --driver=docker --cpus=2 --memory=4096

# Vérifier
kubectl get nodes
```

✅ Vous devez voir un nœud avec le statut `Ready`

### 2.5 Installer Helm

```bash
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
helm version
```

---

## 3 — Récupérer le code source

### 3.1 Créer un dépôt GitHub

1. Aller sur [github.com](https://github.com) → **Sign in** (ou créer un compte)
2. Cliquer **+** → **New repository**
3. Paramètres :
   - **Repository name** : `expense-tracker`
   - **Visibility** : **Public** ⚠️ (obligatoire pour l'évaluation)
   - **Ne PAS** cocher « Initialize with README »
4. Cliquer **Create repository**

### 3.2 Pousser le code existant vers GitHub

```bash
# Se placer dans le dossier du projet (ajuster le chemin si nécessaire)
cd ~/expense-tracker

# Initialiser Git (si pas déjà fait)
git init

# Ajouter tous les fichiers
git add .

# Premier commit
git commit -m "Initial commit: expense-tracker microservices app"

# Connecter au dépôt GitHub (remplacer par VOTRE URL)
git remote add origin https://github.com/VOTRE_USERNAME/expense-tracker.git

# Pousser le code
git branch -M main
git push -u origin main
```

> **Note** : GitHub demandera votre nom d'utilisateur et un **Personal Access Token** (pas votre mot de passe). Pour créer un token : GitHub → Settings → Developer Settings → Personal Access Tokens → Generate new token (cochez `repo`).

---

## 4 — Tester avec Docker Compose

Avant de passer à Kubernetes, vérifions que l'application fonctionne.

```bash
cd ~/expense-tracker

# Construire et lancer tous les services
docker compose up --build
```

Attendez de voir les messages :
```
expense-backend  | ✅ Connected to PostgreSQL
expense-backend  | 🚀 Backend server running on http://0.0.0.0:3001
```

### Vérifier

Ouvrez un **nouveau terminal** (ou depuis votre navigateur Windows si redirection de ports configurée) :

```bash
# Test du backend
curl http://localhost:3001/health
# Réponse attendue : {"status":"ok"}

# Test des métriques Prometheus
curl http://localhost:3001/metrics
# Réponse : liste de métriques (http_requests_total, etc.)
```

Navigateur : **http://localhost:8080** → Vous devez voir l'interface Expense Tracker

### Arrêter

```bash
# Ctrl+C dans le terminal docker compose, puis :
docker compose down
```

✅ **Checkpoint** : L'application fonctionne localement avec Docker Compose

---

## 5 — Pousser les images sur Docker Hub

### 5.1 Créer un compte Docker Hub

1. Aller sur [hub.docker.com](https://hub.docker.com)
2. S'inscrire / Se connecter
3. Retenir votre **nom d'utilisateur Docker Hub**

### 5.2 Se connecter à Docker Hub depuis la VM

```bash
docker login
# Entrer votre nom d'utilisateur et mot de passe Docker Hub
```

### 5.3 Construire et pousser les images

```bash
# Remplacez VOTRE_DOCKERHUB_USERNAME par votre vrai nom d'utilisateur !

# Construire les images
docker build -t VOTRE_DOCKERHUB_USERNAME/expense-tracker-backend:latest ./backend
docker build -t VOTRE_DOCKERHUB_USERNAME/expense-tracker-frontend:latest \
    --build-arg VITE_API_BASE_URL=http://localhost:3001 \
    ./frontend

# Pousser sur Docker Hub
docker push VOTRE_DOCKERHUB_USERNAME/expense-tracker-backend:latest
docker push VOTRE_DOCKERHUB_USERNAME/expense-tracker-frontend:latest
```

### Vérifier

Aller sur [hub.docker.com](https://hub.docker.com) → vos repositories → vous devez voir les 2 images.

✅ **Checkpoint** : Images Docker sur Docker Hub

---

## 6 — Déployer sur Kubernetes avec Helm

### 6.1 S'assurer que Minikube tourne

```bash
minikube status
# Si pas démarré :
minikube start --driver=docker --cpus=2 --memory=4096
```

### 6.2 Mettre à jour les images dans le Helm chart

Éditez le fichier `helm/expense-tracker/values.yaml` :

```bash
nano helm/expense-tracker/values.yaml
```

Remplacez `DOCKERHUB_USERNAME` par votre **vrai nom d'utilisateur Docker Hub** dans les lignes :

```yaml
backend:
  image:
    repository: VOTRE_DOCKERHUB_USERNAME/expense-tracker-backend   # ← ICI
    tag: latest

frontend:
  image:
    repository: VOTRE_DOCKERHUB_USERNAME/expense-tracker-frontend  # ← ICI
    tag: latest
```

Sauvegardez : `Ctrl+O` → `Entrée` → `Ctrl+X`

### 6.3 Installer avec Helm

```bash
# Installer le chart
helm install expense-tracker ./helm/expense-tracker

# Attendre que tous les pods soient Running (peut prendre 1-2 min)
kubectl get pods -w
```

✅ Attendez que **tous les pods** soient `Running` et `READY 1/1` :

```
NAME                                          READY   STATUS    
expense-tracker-backend-xxxxx                 1/1     Running
expense-tracker-frontend-xxxxx                1/1     Running
expense-tracker-postgres-xxxxx                1/1     Running
```

### 6.4 Accéder à l'application

```bash
# Voir les services et leurs ports
kubectl get services

# Accès via Minikube (ouvre automatiquement le navigateur)
minikube service expense-tracker-frontend --url
```

Ou avec port-forward :

```bash
kubectl port-forward svc/expense-tracker-frontend 30080:80
```

Navigateur : **http://localhost:30080**

### Commandes utiles

```bash
# Voir les logs d'un pod
kubectl logs -f deployment/expense-tracker-backend

# Voir tous les objets déployés
kubectl get all

# Désinstaller
helm uninstall expense-tracker
```

✅ **Checkpoint** : Application déployée sur Kubernetes via Helm

---

## 7 — Installer Jenkins et configurer la pipeline CI/CD

### 7.1 Installer Jenkins

```bash
# Installer Java (Jenkins en a besoin)
sudo apt install -y fontconfig openjdk-17-jre

# Ajouter le dépôt Jenkins
sudo wget -O /usr/share/keyrings/jenkins-keyring.asc \
  https://pkg.jenkins.io/debian-stable/jenkins.io-2023.key

echo "deb [signed-by=/usr/share/keyrings/jenkins-keyring.asc]" \
  https://pkg.jenkins.io/debian-stable binary/ | sudo tee \
  /etc/apt/sources.list.d/jenkins.list > /dev/null

# Installer Jenkins
sudo apt update
sudo apt install -y jenkins

# Démarrer Jenkins
sudo systemctl start jenkins
sudo systemctl enable jenkins
```

### 7.2 Accéder à Jenkins

1. Navigateur : **http://localhost:8080** (ou `http://localhost:8081` depuis Windows si NAT)
2. Récupérer le mot de passe initial :

```bash
sudo cat /var/lib/jenkins/secrets/initialAdminPassword
```

3. Coller le mot de passe dans la page Jenkins
4. Choisir **Install suggested plugins** → attendre l'installation
5. Créer un utilisateur admin → **Save and Continue**
6. Accepter l'URL Jenkins → **Save and Finish** → **Start using Jenkins**

### 7.3 Installer les plugins nécessaires

1. Jenkins → **Manage Jenkins** → **Plugins** → onglet **Available plugins**
2. Chercher et installer :
   - **Docker Pipeline**
   - **Pipeline**
   - **Git**
3. Redémarrer Jenkins si demandé

### 7.4 Ajouter les credentials Docker Hub

1. Jenkins → **Manage Jenkins** → **Credentials**
2. Cliquer sur **(global)** → **Add Credentials**
3. Remplir :
   - **Kind** : Username with password
   - **Username** : votre nom d'utilisateur Docker Hub
   - **Password** : votre mot de passe Docker Hub
   - **ID** : `dockerhub-creds` ⚠️ (doit correspondre exactement au Jenkinsfile)
   - **Description** : Docker Hub credentials
4. Cliquer **Create**

### 7.5 Donner l'accès Docker à Jenkins

```bash
# Ajouter l'utilisateur jenkins au groupe docker
sudo usermod -aG docker jenkins

# Redémarrer Jenkins
sudo systemctl restart jenkins
```

### 7.6 Mettre à jour le Jenkinsfile

Avant de créer la pipeline, éditez le `Jenkinsfile` pour y mettre votre nom d'utilisateur Docker Hub :

```bash
nano Jenkinsfile
```

Changez cette ligne :

```groovy
DOCKERHUB_USER = 'YOUR_DOCKERHUB_USERNAME'   // ← Mettre VOTRE username ici
```

Puis committez et poussez :

```bash
git add Jenkinsfile
git commit -m "Add Jenkinsfile for CI/CD pipeline"
git push
```

### 7.7 Créer la pipeline dans Jenkins

1. Jenkins → **New Item**
2. **Nom** : `expense-tracker-pipeline`
3. **Type** : **Pipeline** → **OK**
4. Dans la configuration :
   - Section **Pipeline** :
     - **Definition** : `Pipeline script from SCM`
     - **SCM** : Git
     - **Repository URL** : `https://github.com/VOTRE_USERNAME/expense-tracker.git`
     - **Branch** : `*/main`
     - **Script Path** : `Jenkinsfile`
5. Cliquer **Save**

### 7.8 Lancer la pipeline

1. Cliquer **Build Now**
2. Cliquer sur le numéro de build (ex: `#1`)
3. Cliquer **Console Output** pour voir les logs en direct

✅ La pipeline doit passer par les 4 stages :

```
✔ Checkout
✔ Build Docker Images
✔ Push to Docker Hub
✔ Deploy to Kubernetes
```

> **Note** : Si le stage « Deploy to Kubernetes » échoue, c'est normal — il nécessite que Jenkins ait accès au cluster K8s. Vous pouvez le faire manuellement avec `helm upgrade`. L'important pour l'évaluation est que les stages Build + Push fonctionnent.

✅ **Checkpoint** : Pipeline CI/CD Jenkins opérationnelle

---

## 8 — Monitoring avec Prometheus + Grafana

### 8.1 Installer kube-prometheus-stack

```bash
# Créer le namespace
kubectl create namespace monitoring

# Ajouter le repo Helm
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Installer la stack (cela prend quelques minutes)
helm install kube-prom-stack prometheus-community/kube-prometheus-stack \
    -n monitoring \
    --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false
```

> L'option `serviceMonitorSelectorNilUsesHelmValues=false` permet à Prometheus de détecter **tous les ServiceMonitors**, y compris celui de notre application.

```bash
# Attendre que tout soit Running
kubectl get pods -n monitoring -w
```

### 8.2 Accéder à Grafana

```bash
# Port-forward Grafana
kubectl port-forward -n monitoring svc/kube-prom-stack-grafana 3000:80
```

```bash
# Dans un AUTRE terminal, récupérer le mot de passe admin
kubectl get secret -n monitoring kube-prom-stack-grafana \
    -o jsonpath="{.data.admin-password}" | base64 -d; echo
```

Navigateur : **http://localhost:3000**
- **User** : `admin`
- **Password** : le mot de passe récupéré ci-dessus (souvent `prom-operator`)

### 8.3 Vérifier que Prometheus collecte les métriques

```bash
# Port-forward Prometheus
kubectl port-forward -n monitoring svc/kube-prom-stack-kube-prome-prometheus 9090:9090
```

Navigateur : **http://localhost:9090**
1. Aller dans **Status** → **Targets**
2. Vérifier que les cibles sont **UP** :
   - `node-exporter`
   - `kube-state-metrics`
   - `apiserver`
   - Et aussi le target de notre backend (`expense-tracker-backend-monitor`)

### 8.4 Tester les requêtes PromQL

Dans Prometheus (http://localhost:9090), tester ces requêtes :

```promql
# Requêtes de notre application
http_requests_total
expense_created_total
expense_total_amount

# Requêtes cluster
up
node_memory_MemAvailable_bytes
```

### 8.5 Importer un dashboard Grafana

1. Ouvrir Grafana → **Dashboards** → **Import**
2. Entrer l'ID de dashboard : **15661** (Kubernetes Cluster Monitoring)
3. Cliquer **Load** → sélectionner la source de données **Prometheus** → **Import**
4. Vous verrez un dashboard avec les métriques du cluster (CPU, mémoire, pods, etc.)

Pour un dashboard Node.js applicatif :
1. **Dashboards** → **Import** → ID : **11159** (Node.js Application Dashboard)
2. Sélectionner **Prometheus** → **Import**

### 8.6 Créer un dashboard personnalisé (optionnel mais recommandé)

1. Grafana → **Dashboards** → **New** → **New Dashboard** → **Add visualization**
2. Sélectionner la source **Prometheus**
3. Ajouter des panels avec ces requêtes :

**Panel 1 — Taux de requêtes HTTP :**
```promql
rate(http_requests_total[5m])
```

**Panel 2 — Latence P95 :**
```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

**Panel 3 — Nombre d'expenses créées :**
```promql
expense_created_total
```

**Panel 4 — Montant total des dépenses :**
```promql
expense_total_amount
```

4. Cliquer **Save dashboard** → donner un nom : « Expense Tracker Dashboard »

### Générer du trafic pour voir des métriques

```bash
# Faire quelques appels API pour générer des données
for i in $(seq 1 50); do
    curl -s http://localhost:3001/api/expenses > /dev/null
    curl -s http://localhost:3001/health > /dev/null
done

# Créer quelques dépenses
curl -X POST http://localhost:3001/api/expenses \
    -H "Content-Type: application/json" \
    -d '{"title":"Café","amount":3.50,"category":"Food","date":"2026-02-10"}'

curl -X POST http://localhost:3001/api/expenses \
    -H "Content-Type: application/json" \
    -d '{"title":"Bus","amount":1.50,"category":"Transport","date":"2026-02-10"}'
```

Retournez dans Grafana → les graphiques doivent commencer à montrer des données.

✅ **Checkpoint** : Monitoring Prometheus + Grafana opérationnel

---

## 9 — Préparer la remise finale

### 9.1 Vérification du cahier des charges

Cochez chaque point avant de remettre :

| # | Exigence | Comment vérifier |
|---|----------|------------------|
| 1 | Référentiel GitHub/GitLab **public** | Ouvrir le lien en navigation privée |
| 2 | Dockerfile fonctionnel | `docker build` + `docker run` du backend → `/health` répond |
| 3 | Pipeline Jenkins | Captures d'écran de Jenkins avec les stages verts |
| 4 | Déploiement Kubernetes | `kubectl get pods` montre 3 pods Running |
| 5 | Service Kubernetes | `kubectl get services` montre le service frontend |
| 6 | Monitoring Prometheus | http://localhost:9090 → Targets UP |
| 7 | Dashboard Grafana | http://localhost:3000 → dashboard avec métriques |
| 8 | README clair | Lire le README et vérifier qu'il est complet |

### 9.2 Prendre des captures d'écran

Prenez des screenshots de :

1. ✅ L'application qui tourne dans le navigateur
2. ✅ La pipeline Jenkins avec tous les stages verts
3. ✅ `kubectl get pods` montrant les pods Running
4. ✅ `kubectl get services` montrant les services
5. ✅ Grafana avec le dashboard
6. ✅ Prometheus Targets
7. ✅ Docker Hub avec les images poussées

### 9.3 Commit final et push

```bash
cd ~/expense-tracker

# S'assurer que tout est commité
git add .
git commit -m "Final version: complete CaaS project"
git push
```

### 9.4 Vérifier le repo public

1. Ouvrir **une fenêtre de navigation privée**
2. Aller sur `https://github.com/VOTRE_USERNAME/expense-tracker`
3. Vérifier que le code, le README, le Jenkinsfile et le Helm chart sont visibles

### 9.5 Remettre sur Moodle

> ⚠️ **IMPORTANT** : Le cahier des charges dit que la remise doit se faire **sur Moodle**, pas par email !

Remettre :
- Le **lien GitHub** du dépôt public
- Les **captures d'écran** (Jenkins pipeline, Kubernetes pods, Grafana, etc.)
- Tout **document explicatif** supplémentaire

---

## 🆘 Résolution de problèmes courants

### « Cannot connect to the Docker daemon »
```bash
sudo systemctl start docker
sudo usermod -aG docker $USER
newgrp docker
```

### Minikube ne démarre pas
```bash
minikube delete
minikube start --driver=docker --cpus=2 --memory=4096
```

### Les pods restent en « Pending »
```bash
# Voir pourquoi
kubectl describe pod <nom-du-pod>
# Souvent un problème de ressources → augmenter la RAM de la VM
```

### Les pods restent en « ImagePullBackOff »
```bash
# L'image n'existe pas sur Docker Hub
# Vérifier le nom dans values.yaml
# Re-push l'image : docker push VOTRE_USERNAME/expense-tracker-backend:latest
```

### Jenkins ne trouve pas Docker
```bash
sudo usermod -aG docker jenkins
sudo systemctl restart jenkins
```

### Port-forward ne fonctionne pas
```bash
# Tuer tous les port-forwards existants
pkill -f "kubectl port-forward"
# Relancer
kubectl port-forward svc/kube-prom-stack-grafana 3000:80 -n monitoring
```

---

**Bon courage !** 🚀 Si vous suivez chaque étape dans l'ordre, tout devrait fonctionner. N'hésitez pas à revenir en cas de problème sur une étape spécifique.
