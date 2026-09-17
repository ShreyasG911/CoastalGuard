<div align="center">

# 🌊 CoastalGuard

**Real-Time Coastal Hazard Reporting, AI Social Intelligence & Oceanographic Research Platform**

[![Next.js](https://img.shields.io/badge/Next.js-15.3-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.0-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-v22-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express.js-5.2-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-8.0_2dsphere-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.0-38bdf8?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p align="center">
  <a href="#-key-features">Key Features</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-core-algorithms">Algorithms</a> •
  <a href="#-user-roles">User Roles</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-api-documentation">API Reference</a> •
  <a href="#-demo-credentials">Demo Access</a>
</p>

</div>

---

## 📌 Overview

**CoastalGuard** is an incident management and early warning platform designed to safeguard coastlines against extreme oceanographic hazards such as **Tsunamis, Storm Surges, Cyclones, Oil Spills, and Coastal Flooding**.

Traditional disaster alerting often experiences delays between on-ground citizen observations and institutional response. CoastalGuard closes this critical gap through a **Trigger-Based Social Intelligence** loop:
1. **Citizens** report coastal incidents in real time with GPS coordinates and photographic evidence.
2. The platform evaluates incident severity, physical keyword matches, and reporter trust to compute an instantaneous **Priority Score**.
3. High-priority observations automatically trigger an asynchronous **AI Microservice** that scans localized social media sentiment in a 5 km radius using **VADER NLP**, corroborating physical hazard events with community panic signals.
4. **Emergency Officials** triage, verify, and resolve events via a command dashboard.
5. Curated hazard data feeds directly to **INCOIS** (*Indian National Centre for Ocean Information Services*, Ministry of Earth Sciences, Govt. of India) scientists for oceanographic modeling, GIS analysis, and disaster prevention.

---

## 🚀 Key Features

### 👤 Citizen Field Reporting
- **Automated GPS Capture**: Seamless one-tap geolocation via the HTML5 Geolocation API with manual latitude/longitude fallback.
- **Dynamic Hazard Keyword Assistance**: Real-time domain hints tailored to specific hazards (e.g., *"loud roar"*, *"water receding"* for Tsunamis, *"dark slick"* for Oil Spills) to improve text accuracy.
- **Evidence Uploads**: Photographic proof handled via multi-part form storage.
- **Progressive Web App (PWA)**: Service worker caching and web app manifest for offline accessibility in remote shoreline areas.

### 🤖 Trigger-Based Social Intelligence
- **Asynchronous AI Microservice**: When a report's computed Priority Score exceeds $0.70$, the Node.js backend automatically triggers a Python Flask microservice (`POST /analyze`).
- **Sentiment Polarity Analysis**: Scrapes/simulates social feeds within a 5 km coordinate radius and evaluates text polarity via VADER.
- **Automated Corroboration**: Observations with compound sentiment score $< -0.30$ are marked with an **AI Social Verified** badge and stored with historical sentiment telemetry.

### 🛡️ Dynamic Trust Score Engine
- **Self-Regulating Community Model**: Users start with a baseline trust index ($0.50$).
- **Positive Reinforcement**: Reports verified and marked as `Resolved` by administrators increase the citizen's score by $+0.10$ (capped at $1.0$).
- **Penalty for Bad Actors**: False alarms marked as `Fake` penalize trust by $-0.20$ (floored at $0.0$).
- Trust scores directly influence the priority calculation of all future reports from that user.

### 🗺️ Live Geospatial Hazard Map
- **Interactive OpenStreetMap**: Rendered with **React-Leaflet**, featuring real-time cluster visualization across Indian territorial waters.
- **Dynamic Heat Markers**:
  - 🔴 **Red**: Critical Incident ($\text{Priority} \ge 0.70$ + AI Social Corroborated)
  - 🟠 **Orange**: High Priority ($\text{Priority} \ge 0.70$)
  - 🟡 **Yellow**: Moderate Priority ($\text{Priority} \ge 0.50$)
  - 🟢 **Green**: Normal / Low Severity
- **Dynamic Circle Radii**: Marker radius dynamically scales based on severity ($6 + \text{severity} \times 2$).
- **2dsphere Indexing**: MongoDB geospatial `$nearSphere` queries for fast proximity lookups within custom radius bounds (e.g., 50 km).

### 🔬 INCOIS Scientific Research Portal (`/analyst`)
- **Dedicated Oceanographic Workspace**: Built specifically for scientists at INCOIS and research institutions.
- **Maritime Basin Classification**: Automatic geospatial categorisation between the **Arabian Sea (West Coast)** and the **Bay of Bengal (East Coast)** based on territorial coordinates.
- **Visual Telemetry & Trend Visualizations**: Multi-dimensional charts comparing hazard frequencies, incident velocity over time, and severity histograms.
- **Scientific Data Export**: Direct one-click export of filtered incident telemetry to **CSV** (formatted for GIS tools such as QGIS, ArcGIS, Pandas, R) and structured **JSON**.

### 📊 Crisis Command & Admin Panel (`/admin`)
- **Triage Queue**: Filterable incident feed by status (`Pending`, `Verified`, `Resolved`, `Fake`) and hazard category.
- **Analytics & Trends**: 30-day incident velocity charts powered by Recharts.
- **One-Click Resolution**: Direct status toggling that automatically triggers user trust adjustments.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend Layer (Next.js 15 / React 19)"]
        UI["Citizen Portal & PWA (/report, /map, /profile)"]
        AdminUI["Admin Command Dashboard (/admin)"]
        IncoisUI["INCOIS Research Portal (/analyst)"]
    end

    subgraph Backend["Core API Layer (Node.js / Express 5)"]
        API["REST API Router (Port 5000)"]
        AuthMiddleware["JWT & Role Authorization"]
        PriorityEngine["Priority Scoring Engine"]
        GeoService["Geospatial 2dsphere Query Engine"]
        Storage["Multer File Storage (/uploads)"]
    end

    subgraph Database["Data Layer (MongoDB 8.0)"]
        MongoUsers["User Collection (Bcrypt, TrustScore)"]
        MongoReports["Report Collection (2dsphere GeoJSON)"]
    end

    subgraph AI["AI Microservice (Python / Flask)"]
        FlaskAPI["Flask Service (Port 5001)"]
        Scraper["Social Intelligence Scraper (5km Radius)"]
        VADER["VADER Sentiment Polarity Engine"]
    end

    UI <-->|HTTPS / REST + JWT| API
    AdminUI <-->|HTTPS / REST + JWT| API
    IncoisUI <-->|HTTPS / REST + JWT| API

    API --> AuthMiddleware
    API --> PriorityEngine
    API --> GeoService
    API --> Storage
    
    API <--> MongoUsers
    API <--> MongoReports

    PriorityEngine -.->|"Priority Score > 0.70"| FlaskAPI
    FlaskAPI --> Scraper --> VADER
    VADER -.->|"Corroborated Status + Sentiment Score"| API
```

---

## 📐 Core Algorithms

### 1. Priority Score Formula

When an incident is reported, the backend executes an algorithmic triage score between $0.0$ and $1.0$:

$$\text{PriorityScore} = \left(\frac{\text{Severity}}{5} \times 0.40\right) + (\text{TextMatch} \times 0.40) + (\text{UserTrust} \times 0.20)$$

- **Severity ($1 - 5$)**: Contributes up to $40\%$ of the score.
- **TextMatch ($0$ or $1$)**: Contributes up to $40\%$. Evaluates whether the user's description contains recognized physical hazard indicators:
  - *Tsunami*: `loud roar`, `water receding`, `earthquake`
  - *Storm Surge*: `high tide`, `strong winds`, `rising water`
  - *Cyclone*: `heavy rain`, `extreme wind`, `storm eye`
  - *Oil Spill*: `dark slick`, `rainbow sheen`, `smell of oil`
  - *Flooding*: `rising water`, `overflowing`, `submerged roads`, `waterlogged`
- **UserTrust ($0.0 - 1.0$)**: Contributes up to $20\%$ based on the reporter's historical credibility.

### 2. Social Corroboration Trigger

$$\text{Trigger Condition}: \quad \text{PriorityScore} > 0.70$$

If triggered, the Python AI microservice samples geotagged social media posts within a $5\text{ km}$ radius and computes the average compound sentiment score $\bar{S} \in [-1.0, 1.0]$:

$$\text{Corroborated} = \begin{cases} \text{true}, & \text{if } \bar{S} < -0.30 \\ \text{false}, & \text{otherwise} \end{cases}$$

---

## 👥 User Roles & Permissions

| Role | Access Permissions | Landing Route |
| :--- | :--- | :--- |
| **Citizen** | Report hazards, capture GPS, view live map, track personal reports and Trust Index. | `/report` or `/profile` |
| **Admin** | Full system oversight, review/verify/resolve/fake reports, view administrative charts. | `/admin` |
| **Analyst** | Access INCOIS scientific dashboard, oceanographic telemetry, basin classification, and export datasets. | `/analyst` |

---

## 📂 Project Structure

```
CoastalGuard/
├── src/                          # Next.js 15 Frontend
│   ├── app/
│   │   ├── admin/                # Admin analytics and triage management
│   │   ├── analyst/              # INCOIS Scientific Research Dashboard
│   │   ├── login/ & register/    # Authentication & role onboarding
│   │   ├── map/                  # Fullscreen interactive Leaflet hazard map
│   │   ├── profile/              # User profile & Trust Index visualizer
│   │   ├── report/               # Incident submission form with GPS capture
│   │   ├── reports/[id]/         # Detailed observation inspection view
│   │   ├── icon.svg & favicon.ico# Multi-resolution CoastalGuard brand icons
│   │   ├── layout.tsx            # Global layout, theme provider, and metadata
│   │   └── page.tsx              # Modern landing page
│   ├── components/               # Reusable UI components (Navbar, Map, Forms, Recharts)
│   └── lib/                      # Axios API instance and AuthContext state provider
│
├── server/                       # Node.js Express REST API
│   ├── middleware/
│   │   └── auth.js               # JWT verification & role authorization (Admin, Analyst)
│   ├── models/
│   │   ├── User.js               # User schema with Bcrypt and trustScore
│   │   └── Report.js             # Incident schema with GeoJSON 2dsphere index
│   ├── data/                     # Local MongoDB data storage directory
│   ├── uploads/                  # Multer media storage for uploaded evidence
│   ├── seed.js                   # Pre-populates demo accounts and research dataset
│   └── server.js                 # API routes, priority scoring & AI trigger logic
│
├── ai-service/                   # Python AI Microservice
│   ├── app/
│   │   └── main.py               # Flask app with VADER Sentiment Analysis
│   ├── requirements.txt          # Python dependencies (Flask, VADER, Pandas, Tweepy)
│   └── Dockerfile                # Container definition for AI microservice
│
├── public/                       # Static web assets, PWA icons, service worker
│   ├── icon-192.png & 512.png    # PWA application icons
│   └── manifest.json             # Web App Manifest specification
│
├── docker-compose.yml            # Multi-container service orchestration
└── package.json                  # Root Next.js dependencies and scripts
```

---

## 🛠️ Getting Started

### Prerequisites
- **Node.js**: v20.x or v22.x LTS
- **npm** or **bun**: v10+ (npm) or v1.3+ (bun)
- **Python**: v3.10+ (with pip)
- **MongoDB**: v7.0+ or v8.0+ (or use Docker)

---

### Option 1: Quickstart with Docker Compose (Recommended)

To spin up MongoDB, the Express Backend, and the Python AI Microservice together:

```bash
# Clone the repository
git clone https://github.com/rushikesh-bobade/CoastalGuard.git
cd CoastalGuard

# Launch backend services in containers
docker-compose up --build -d

# Start the frontend development server
npm install
npm run dev
```

---

### Option 2: Local Development Setup

#### 1. Start MongoDB
Ensure MongoDB is listening on `mongodb://127.0.0.1:27017`.
```powershell
# Using the local server/data directory
mongod --dbpath "./server/data" --bind_ip 127.0.0.1
```

#### 2. Start the AI Microservice
```bash
cd ai-service
pip install -r requirements.txt
python app/main.py
```
*The AI service will run on `http://localhost:5001`.*

#### 3. Setup and Seed the Express Backend
```bash
cd server
npm install
# Seed initial demo accounts and coastal research reports
node seed.js
# Start the backend server
node server.js
```
*The Express API will run on `http://localhost:5000`.*

#### 4. Start the Next.js Frontend
```bash
# In the root CoastalGuard directory
npm install
npm run dev
```
*The web app will run on [http://localhost:3000](http://localhost:3000).*

---

## ⚙️ Environment Variables

### Backend (`server/.env`)
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/coastalguard
JWT_SECRET=coastalguard_dev_secret_key_2026
AI_SERVICE_URL=http://localhost:5001
```

### Frontend (`.env.local` - Optional)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## 📡 API Reference

### Authentication
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user (`Citizen` or `Analyst`) | Public |
| `POST` | `/api/auth/login` | Authenticate and obtain JWT token | Public |
| `GET` | `/api/auth/me` | Fetch authenticated user profile & trust metrics | `Bearer Token` |

### Hazard Reporting & GIS
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/reports` | Submit incident (multipart with photo & coordinates) | User |
| `GET` | `/api/reports` | Fetch all historical reports | Public |
| `GET` | `/api/reports/nearby` | Proximity query (`?lat=..&lng=..&radius=50000`) | Public |
| `GET` | `/api/reports/me` | Fetch reports submitted by current user | User |
| `GET` | `/api/reports/:id` | Fetch single report details | Public |
| `PATCH`| `/api/reports/:id/status`| Update status (`Verified`/`Resolved`/`Fake`) | Admin |
| `GET` | `/api/reports/stats` | Aggregated dashboard metrics | Public |

### INCOIS Oceanographic Research
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/incois` | Comprehensive ocean research & basin analytics | Public / Analyst |
| `GET` | `/api/analytics/export` | Download filtered dataset (`?format=csv` or `?format=json`) | Public / Analyst |

### AI Microservice
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `http://localhost:5001/analyze` | Evaluates sentiment and corroborates hazard |

---

## 🔑 Demo Credentials

The database seeder (`server/seed.js`) automatically initializes three demo accounts:

| Portal | Email | Password | Role | Access Route |
| :--- | :--- | :--- | :--- | :--- |
| **Emergency Admin** | `admin@coastalguard.com` | `password123` | `Admin` | `/admin` |
| **INCOIS Scientist** | `analyst@incois.gov.in` | `password123` | `Analyst` | `/analyst` |
| **Citizen Observer**| `citizen@coastalguard.com` | `password123` | `Citizen` | `/report` |

*(Quick-fill buttons for each role are available directly on the `/login` page).*

---

## 🛡️ License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <sub>Built with dedication to coastal safety, civic intelligence, and oceanographic research.</sub>
</div>
