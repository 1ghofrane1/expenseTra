# 💰 Expense Tracker – Microservices Web App

A beginner-friendly **microservices** application to track personal expenses.
Built with **React**, **Node.js/Express**, and **PostgreSQL**, with full
**Docker**, **Kubernetes (Helm)**, **Jenkins CI/CD**, and **Prometheus/Grafana** observability support.

> 📘 **Premier déploiement ?** Consultez le [Guide de Déploiement Complet](GUIDE_DEPLOIEMENT.md) pour des instructions pas à pas sur VirtualBox.

---

## 📂 Project Structure

```
expense-tracker/
├── backend/                    # Node.js + Express REST API
│   ├── src/
│   │   ├── index.js            # Express server entry point
│   │   ├── db.js               # PostgreSQL connection pool
│   │   ├── metrics.js          # Prometheus metrics (prom-client)
│   │   └── routes/
│   │       └── expenses.js     # CRUD + summary routes
│   ├── Dockerfile              # Multi-stage Docker build
│   ├── .dockerignore
│   ├── .env.example
│   └── package.json
├── frontend/                   # React + Vite dashboard
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx             # Root component
│   │   ├── api.js              # API helper (uses VITE_API_BASE_URL)
│   │   ├── index.css           # Global styles (dark theme)
│   │   └── components/
│   │       ├── SummaryCards.jsx
│   │       ├── CategoryBreakdown.jsx
│   │       ├── Filters.jsx
│   │       ├── ExpenseForm.jsx
│   │       ├── ExpenseTable.jsx
│   │       └── Toast.jsx
│   ├── Dockerfile              # Multi-stage (build + nginx)
│   ├── nginx.conf
│   ├── .dockerignore
│   ├── index.html
│   └── package.json
├── db/
│   └── init.sql                # Database schema + seed data
├── helm/
│   └── expense-tracker/        # Helm chart
│       ├── Chart.yaml
│       ├── values.yaml
│       └── templates/
│           ├── backend-deployment.yaml
│           ├── backend-service.yaml
│           ├── frontend-deployment.yaml
│           ├── frontend-service.yaml
│           ├── postgres-deployment.yaml
│           ├── postgres-service.yaml
│           ├── postgres-pvc.yaml
│           ├── init-sql-configmap.yaml
│           └── servicemonitor.yaml
├── docker-compose.yml          # Local development (one command)
└── README.md                   # You are here!
```

---

## 🚀 Quick Start – Run Locally with Docker Compose

### Prerequisites
- [Docker Desktop](https://docs.docker.com/get-docker/) installed and running.

### Steps

```bash
# 1. Clone or navigate to this directory
cd expense-tracker

# 2. Build and start all services
docker-compose up --build

# 3. Open the app in your browser
#    Frontend: http://localhost:8080
#    Backend:  http://localhost:3001/health
#    Metrics:  http://localhost:3001/metrics
```

### Stopping
```bash
docker-compose down         # Stop containers
docker-compose down -v      # Stop AND delete database volume (fresh start)
```

---

## 🛠 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check → `{ "status": "ok" }` |
| GET | `/api/expenses` | List expenses (optional: `?from=&to=&category=`) |
| GET | `/api/expenses/:id` | Get single expense |
| POST | `/api/expenses` | Create expense |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |
| GET | `/api/summary` | Category totals (optional: `?from=&to=`) |
| GET | `/metrics` | Prometheus metrics |

### Example: Create an expense
```bash
curl -X POST http://localhost:3001/api/expenses \
  -H "Content-Type: application/json" \
  -d '{"title":"Coffee","amount":4.50,"category":"Food","date":"2025-12-15"}'
```

---

## 🐳 Build & Push Docker Images

Replace `DOCKERHUB_USERNAME` with your actual Docker Hub username.

```bash
# Build
docker build -t DOCKERHUB_USERNAME/expense-tracker-backend:latest  ./backend
docker build -t DOCKERHUB_USERNAME/expense-tracker-frontend:latest \
  --build-arg VITE_API_BASE_URL=http://<YOUR_NODE_IP>:3001 ./frontend

# Push
docker push DOCKERHUB_USERNAME/expense-tracker-backend:latest
docker push DOCKERHUB_USERNAME/expense-tracker-frontend:latest
```

> **Note:** For Kubernetes, rebuild the frontend with the correct `VITE_API_BASE_URL`
> pointing to the backend's NodePort or Ingress URL.

---

## ☸️ Deploy to Kubernetes with Helm

### Prerequisites
- A Kubernetes cluster (minikube, kind, EKS, GKE, etc.)
- [Helm 3](https://helm.sh/docs/intro/install/) installed
- Docker images pushed to a registry (or use local images with minikube)

### 1. Update `values.yaml`
Edit `helm/expense-tracker/values.yaml`:
```yaml
backend:
  image:
    repository: DOCKERHUB_USERNAME/expense-tracker-backend
    tag: latest

frontend:
  image:
    repository: DOCKERHUB_USERNAME/expense-tracker-frontend
    tag: latest
```

### 2. Install the chart
```bash
helm install expense-tracker ./helm/expense-tracker
```

### 3. Check the pods
```bash
kubectl get pods
kubectl get services
```

### 4. Access the app
The frontend is exposed as a **NodePort** on port **30080**:
```bash
# If using minikube:
minikube service expense-tracker-frontend --url

# Otherwise:
# http://<NodeIP>:30080
```

### Uninstall
```bash
helm uninstall expense-tracker
```

---

## 📊 Observability – Prometheus & Grafana

### Prometheus Metrics Exposed

The backend exposes these metrics at `GET /metrics`:

| Metric | Type | Description |
|--------|------|-------------|
| `http_requests_total` | Counter | HTTP requests by method, route, status_code |
| `http_request_duration_seconds` | Histogram | Request duration in seconds |
| `expense_created_total` | Counter | Total expenses created |
| `expense_total_amount` | Gauge | Sum of all expense amounts |
| Node.js defaults | Various | CPU, memory, event loop, GC, etc. |

### Install kube-prometheus-stack (if not already)
```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install prometheus prometheus-community/kube-prometheus-stack
```

### Verify Prometheus scraping
```bash
# Port-forward Prometheus
kubectl port-forward svc/prometheus-kube-prometheus-prometheus 9090:9090

# Open http://localhost:9090 and try these queries:
```

### Example PromQL Queries

**Request rate (per second):**
```promql
rate(http_requests_total[5m])
```

**Latency p95:**
```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

**Expenses created total:**
```promql
expense_created_total
```

**Request rate by route:**
```promql
sum(rate(http_requests_total[5m])) by (route)
```

**Error rate:**
```promql
sum(rate(http_requests_total{status_code=~"5.."}[5m]))
```

### Access Grafana
```bash
# Port-forward Grafana
kubectl port-forward svc/prometheus-grafana 3000:80

# Open http://localhost:3000
# Default credentials: admin / prom-operator
```

**Import a dashboard:**
1. Go to **Dashboards → Import**
2. Enter dashboard ID **11159** (Node.js Application Dashboard) or create a custom one
3. Select the Prometheus data source
4. Use the PromQL queries above to build custom panels

---

## 🔧 Development (without Docker)

### Backend
```bash
cd backend
cp .env.example .env     # Edit with your DB credentials
npm install
npm run dev              # Starts with nodemon (auto-restart)
```

### Frontend
```bash
cd frontend
npm install
npm run dev              # Starts Vite dev server on http://localhost:5173
```

> Make sure PostgreSQL is running locally and the `init.sql` has been applied.

---

## 🌍 Environment Variables

### Backend
| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `expense_user` | Database user |
| `DB_PASSWORD` | `expense_pass` | Database password |
| `DB_NAME` | `expense_db` | Database name |

### Frontend
| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:3001` | Backend API URL |

---

## 📝 License

This project is open-source and available for learning purposes.
