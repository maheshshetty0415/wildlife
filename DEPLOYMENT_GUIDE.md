# Deployment Guide — Wildlife Conservation Data Analytics

## Quick Summary for GitHub + Vercel
- **Vercel** hosts your **React + Vite frontend** cleanly from GitHub (configured with [vercel.json](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/vercel.json) and [frontend/vercel.json](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/frontend/vercel.json)).
- Because **Vercel is a static/serverless frontend host**, it cannot run your stateful **Python FastAPI + Pandas/NumPy + SQLite + Apache HBase 2.5.8** backend natively in the same serverless container.
- Pair **GitHub + Vercel (Frontend)** with either:
  - **Render Free Web Service** ([render.yaml](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/render.yaml)) for the FastAPI backend in **Demo Mode** (easiest free public setup, no credit card/VM needed), OR
  - **Cloud VM + Docker Compose** ([docker-compose.yml](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/docker-compose.yml)) for **live Apache HBase 2.5.8 + FastAPI** backend.

---

## Step 1: Push Project to GitHub

Open PowerShell in `c:\Users\MaheshNew\OneDrive\Documents\final bdt`:

```powershell
git init
git add .
git commit -m "Wildlife Conservation Analytics ready for GitHub + Vercel deployment"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO_NAME>.git
git push -u origin main
```

*(Note: A [.gitignore](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/.gitignore) is already included so `node_modules/`, `.venv/`, `.env`, `frontend/dist/`, and local runtime databases are skipped.)*

---

## Step 2: Deploy FastAPI Backend on Render (Free Tier — Connects to Vercel)

1. Go to **https://render.com** and sign in with GitHub.
2. Click **New → Blueprint**, select your GitHub repository, and approve [render.yaml](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/render.yaml).
3. Wait ~3–4 minutes for the Docker build ([Dockerfile.render](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/Dockerfile.render)) to finish.
4. Copy your live Render URL, for example:
   `https://wildlife-conservation-analytics.onrender.com`
5. Verify `/api/health` in your browser:
   `https://wildlife-conservation-analytics.onrender.com/api/health`

*(Your backend runs in **Demo Mode** with all 192 wildlife records, Pandas/NumPy analytics, Z-score anomalies, CSV uploads, printable reports, and SQLite notifications enabled, with CORS configured for Vercel.)*

---

## Step 3: Deploy React Frontend on Vercel (GitHub Integration)

1. Go to **https://vercel.com** and sign in with **GitHub**.
2. Click **Add New → Project** and import your GitHub repository.
3. Keep the default **Root Directory** (`.`) — [vercel.json](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/vercel.json) automatically builds `frontend/` into `frontend/dist` and handles all 10 React Router routes (`/` through `/about`).
   *(If you instead set Root Directory to `frontend`, [frontend/vercel.json](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/frontend/vercel.json) applies automatically.)*
4. Under **Environment Variables**, add:
   - **Name:** `VITE_API_BASE_URL`
   - **Value:** `https://wildlife-conservation-analytics.onrender.com/api` *(replace with your actual Render backend URL + `/api`)*
5. Click **Deploy**!
   - Every future `git push` to GitHub automatically redeploys Vercel.
   - *(Remember: when Render free tier sleeps after 15 min idle, the first page load takes ~30–50s to wake the backend container.)*

---

## Alternative A: Full-Stack Cloud VM with Live Apache HBase 2.5.8

If you want your deployed website connected to a **real running Apache HBase 2.5.8 Thrift server** in the cloud (Oracle Cloud Always Free Ubuntu VM, AWS EC2, Azure, DigitalOcean):

1. SSH into your Ubuntu VM (`>= 4 GB RAM`, ports `80` and `8000` open) and install Docker:
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER
   newgrp docker
   git clone https://github.com/<YOUR_USERNAME>/<YOUR_REPO_NAME>.git
   cd <YOUR_REPO_NAME>
   docker compose up -d --build
   ```
2. Open `http://<VM_PUBLIC_IP>` (Nginx serves React + live HBase backend), **or** point Vercel's `VITE_API_BASE_URL` to your VM's HTTPS backend API (`https://<your-api-domain>/api`).

---

## Alternative B: Local Windows Unified Production Server (For Viva Demo)

Run [start_production.ps1](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/start_production.ps1) to start local Apache HBase `2.5.8` + build React + serve the entire app from `http://localhost:8000`:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\start_production.ps1
```
