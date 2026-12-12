# Quant-AI : Plateforme de Prédiction Haute Fréquence BTC/USDT

[![PySpark Tests](https://github.com/khadija199904/quantai-btc-price-prediction-platform/actions/workflows/test.yaml/badge.svg)](https://github.com/khadija199904/quantai-btc-price-prediction-platform/actions/workflows/test.yaml)
[![Python](https://img.shields.io/badge/Python-3.11-yellow?style=for-the-badge&logo=python)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Apache Spark](https://img.shields.io/badge/Apache_Spark-E25A1C?style=for-the-badge&logo=apachespark&logoColor=white)](https://spark.apache.org/)
[![Apache Airflow](https://img.shields.io/badge/Apache_Airflow-017CEE?style=for-the-badge&logo=apacheairflow&logoColor=white)](https://airflow.apache.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

## 1. Présentation du Projet

Ce projet consiste à développer une plateforme **end-to-end** capable de transformer des flux de données financières brutes en prédictions et signaux de trading actionnables. La plateforme collecte les bougies (OHLCV, intervalle 1 minute) sur l'API publique Binance, les traite via **PySpark** orchestré par **Apache Airflow**, entraîne et évalue plusieurs modèles de Machine Learning pour prédire le prix du Bitcoin à **T+10 minutes**, puis expose les prédictions et les analyses de marché via une **API FastAPI sécurisée (JWT)** et un **tableau de bord React**.

### Contexte Métier
Dans le secteur de la Fintech et du trading quantitatif, la capacité à ingérer, nettoyer et exploiter des séries temporelles à haute fréquence est un avantage clé. **Quant-AI** vise à valider un prototype complet reliant pipeline de données distribué, inférence ML, API sécurisée et interface temps réel dans une infrastructure conteneurisée.

---

## 2. Fonctionnalités Clés

- **Ingestion automatisée** : Collecte des Klines BTC/USDT (1 min) via l'API REST Binance.
- **Architecture Medallion** : Pipeline structuré en zones **Bronze** (Parquet brut), **Silver** (features + cible en Parquet & PostgreSQL) et **Service Layer**.
- **Feature Engineering distribué** : Calcul des rendements, moyennes mobiles et intensité acheteuse avec **PySpark**.
- **Sélection automatique du meilleur modèle** : Entraînement comparatif et sauvegarde du meilleur `PipelineModel` selon le RMSE.
- **Orchestration** : Automatisation du workflow complet (`data_injection_task` → `FE_Cleaning_task` → `training_task`) via **Apache Airflow**.
- **API REST sécurisée** : Authentification Argon2 + **JWT**, prédiction enrichie (prix actuel, prix prédit, variation en `$` et `%`, signal `BUY`/`SELL`/`NEUTRAL`) et endpoints analytiques.
- **Dashboard Web React** : Interface sombre moderne (React + TypeScript + Tailwind CSS + Recharts) servie par **Nginx** avec reverse proxy `/api` et graphique zoomable interactif.

---

## 3. Stack Technologique

| Domaine | Technologies |
| :--- | :--- |
| **Data & ML** | Python 3.11, Apache Spark (PySpark 3.5.1 / MLlib), Parquet, Pandas |
| **Orchestration** | Apache Airflow 2.7 (LocalExecutor) |
| **Base de données** | PostgreSQL 16, SQLAlchemy 2 |
| **Backend & Sécurité** | FastAPI, Uvicorn, Pydantic, Passlib (Argon2), JWT (`python-jose`) |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Nginx |
| **DevOps & Qualité** | Docker, Docker Compose, Pytest, GitHub Actions (CI) |

---

## 4. Architecture de la Donnée & Feature Engineering

1. **Zone Bronze** (`data/bronze/binance_gold.parquet`) : Données Klines brutes typées et horodatées depuis l'API Binance.
2. **Zone Silver** (`data/silver/binance_silver.parquet` + table PostgreSQL `btc_silver`) : Données nettoyées et enrichies.
3. **Service Layer** : Inférence en direct via FastAPI (`POST /predict/predict`) et analytique SQL (`GET /analytics/*`).

### Features calculées (PySpark Window)
Pour chaque bougie d'une minute $t$ :
- **Target ($y$)** : Prix de clôture à $t+10$ minutes (`F.lead("close_price", 10)`).
- **`returns`** : Variation relative par rapport à la minute précédente `(close(t) - close(t-1)) / close(t-1)`.
- **`MA_5` et `MA_10`** : Moyennes mobiles glissantes sur les 5 et 10 minutes précédentes (`rowsBetween(-5, -1)` et `rowsBetween(-10, -1)`).
- **`taker_ratio`** : Pression acheteuse (`taker_buy_base_volume / volume`).

---

## 5. Résultats & Évaluation des Modèles (Benchmark ML)

### Protocole d'évaluation
- **Séparation temporelle stricte (80 % train / 20 % test)** : découpage séquentiel basé sur `open_time_ts` (sans mélange aléatoire) afin d'éviter toute fuite de données futures (*data leakage*).
- **Pipeline MLlib** : `VectorAssembler` → `StandardScaler` (`withMean=True`, `withStd=True`) → Régresseur.
- **Critère de sélection** : minimisation du **RMSE** sur le jeu de test.

### Benchmark comparatif (fenêtre BTC/USDT 1 min, ~$89\,500\$$ — `ml/nootbooks/eda.ipynb`)

| Modèle | Hyperparamètres clés | $R^2$ | MAE ($) | RMSE ($) | Erreur relative (MAE / prix) | Statut |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Linear Regression ElasticNet** | `regParam=0.1`, `elasticNetParam=0.5` | **0.4721** | **59.57 $** | **74.49 $** | **~0.067 %** | **Modèle retenu** |
| **Linear Regression** | Défaut (OLS) | 0.4716 | 59.63 $ | 74.53 $ | ~0.067 % | Baseline |
| **Random Forest Regressor** | `numTrees=100`, `maxDepth=10`, `seed=42` | 0.1125 | 75.60 $ | 96.59 $ | ~0.084 % | Écarté |

### Analyse technique & limites observées
- **Supériorité d'ElasticNet sur les arbres (`Random Forest`, `GBTRegressor`)** :
  - Les modèles linéaires régularisés (pénalisation L1 + L2) gèrent efficacement la forte colinéarité entre `MA_5` et `MA_10` et extrapolent naturellement lorsque le prix sort de la plage d'entraînement.
  - Les modèles à base d'arbres (`Random Forest`, `GBTRegressor` testé en benchmark complémentaire avec $R^2 < 0$) sont structurellement limités en extrapolation sur des séries de prix non stationnaires.
- **Écart RMSE vs MAE ($74.49\$$ vs $59.57\$$)** : la différence reflète la sensibilité aux pics ponctuels de volatilité sur les bougies 1 minute.
- **Expérience sur le rendement relatif** : une formulation alternative prédisant directement le rendement $(P_{t+10} - P_t)/P_t$ a donné $R^2 \approx -0.026$ (MAE $\approx 0.25\%$), confirmant le caractère fortement bruité (*random walk*) des rendements 1 min avec seulement 4 indicateurs.
- **Pistes d'amélioration** : enrichissement des features (RSI, MACD, bandes de Bollinger, volatilité réalisée), validation croisée glissante (*walk-forward validation*) et formulation en classification directionnelle (hausse / baisse / neutre).

---

## 6. Endpoints de l'API

Documentation interactive Swagger disponible sur `http://localhost:8000/docs`.

| Méthode | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/auth/auth/register` | Non | Création d'un compte utilisateur (hash Argon2) |
| `POST` | `/auth/auth/login` | Non | Authentification et génération du token JWT |
| `POST` | `/predict/predict` | JWT | Prédiction $P_{t+10}$, variation (`$` / `%`) et signal (`BUY` / `SELL` / `NEUTRAL`) |
| `GET` | `/analytics/summary` | Non | Dernier prix, variation 24h et volume 24h |
| `GET` | `/analytics/trends?limit=100` | Non | Série chronologique des prix de clôture |
| `GET` | `/analytics/volume?hours=24` | Non | Statistiques de volume (total, moyenne, pic) |
| `GET` | `/analytics/full` | Non | Agrégation complète (summary + trends + volume) |

---

## 7. Installation, Lancement & Tests

### Prérequis
- **Docker** & **Docker Compose**
- (Optionnel pour le dev local) **Python 3.11**, **Java 17** (requis par PySpark 3.5.1) et **Node.js 22+**

### Lancement avec Docker Compose
1. **Cloner le dépôt** :
   ```bash
   git clone https://github.com/khadija199904/quantai-btc-price-prediction-platform.git
   cd quantai-btc-price-prediction-platform
   ```
2. **Configurer l'environnement** :
   ```bash
   cp .env.example .env
   ```
   Puis renseigner les variables PostgreSQL (`postgres`, `airflow`, `airflow`) et `SECRET_KEY` dans `.env`.
3. **Démarrer tous les services** :
   ```bash
   docker compose up -d --build
   ```
4. **Accéder aux interfaces** :
   - **Frontend React** : `http://localhost:3000`
   - **API FastAPI (Swagger)** : `http://localhost:8000/docs`
   - **Airflow UI** : `http://localhost:8080` (`admin` / `admin`)

### Exécution des tests en local
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r api/requirements.txt pytest httpx

# Lancer toute la suite de tests (PySpark + API FastAPI + Sécurité)
JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64 PYTHONPATH=. pytest -v tests/

# Vérifier le build du frontend React
cd frontend && npm ci && npm run build
```

---

## 8. Organisation de l'Équipe

- **Data Engineer (Lead Pipeline)** : Ingestion Binance, stockage Medallion, PySpark ETL et orchestration Airflow.
- **Machine Learning Engineer (Lead Modèle)** : Feature engineering, entraînement, benchmark ($R^2$/RMSE/MAE) et sérialisation du pipeline.
- **Backend, Security & Frontend Engineer** : API FastAPI, sécurisation JWT, dashboard React/TypeScript et conteneurisation Docker.

---

## 9. Certification

Ce projet s'inscrit dans le cadre de la **Certification RNCP Développeur.se en intelligence artificielle (2023)** et valide les compétences en :
- Algorithmique, SQL et bases de données relationnelles
- Big Data distribué (Apache Spark)
- Machine Learning sur séries temporelles
- DevOps, CI/CD (GitHub Actions) et orchestration (Airflow / Docker)
- Développement d'API sécurisées et d'interfaces web modernes

---
**Période initiale du projet :** 19/01/2026 - 23/01/2026  
**Société :** Quant-AI
