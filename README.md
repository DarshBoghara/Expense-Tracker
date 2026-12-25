# FriendExpense – Smart Expense Splitting

Split group expenses with friends, see who owes whom, and settle up — on your **phone or laptop**.

- **Frontend:** React + Vite + Tailwind (`frontend/`)
- **Backend:** Node.js + Express + Socket.IO + MongoDB (`backend/`)

The UI is fully responsive: on phones you get a slide-in group drawer, a bottom bar with a big **＋ Add expense** button and bottom-sheet forms; on laptops you get the sidebar + dashboard layout. It can also be **installed like an app** (Add to Home Screen).

---

## Run locally

```bash
# 1. Backend
cd backend
cp .env.example .env        # then fill in MONGO_URI, JWT_SECRET, GOOGLE_CLIENT_ID
npm install
npm start                   # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env.local  # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

To open it on your phone while developing (same Wi‑Fi): run `npm run dev -- --host` and open the "Network" URL it prints.

---

## Deploy so everyone can use it (free tiers)

You need three things: a **database** (MongoDB Atlas), a **backend host** (Render) and a **frontend host** (Vercel).

### 1. Database — MongoDB Atlas
1. Create a free cluster at <https://www.mongodb.com/atlas>.
2. *Database Access* → add a user with a password.
3. *Network Access* → allow `0.0.0.0/0` (so Render can connect).
4. *Connect → Drivers* → copy the connection string. This is your `MONGO_URI`.

### 2. Backend — Render
1. Push this repo to GitHub.
2. On <https://render.com> → **New → Blueprint** → pick the repo. It reads `render.yaml` automatically.
   (Or **New → Web Service** with *Root Directory* `backend`, build `npm install`, start `npm start`.)
3. Set the environment variables:
   | Key | Value |
   |---|---|
   | `MONGO_URI` | from Atlas |
   | `JWT_SECRET` | any long random string (Blueprint generates one) |
   | `GOOGLE_CLIENT_ID` | your Google OAuth client ID |
   | `CLIENT_URL` | your Vercel URL, e.g. `https://friendexpense.vercel.app` |
4. Deploy, then open `https://<your-service>.onrender.com/health` — you should see `{"status":"ok"}`.

> Free Render services sleep after ~15 min idle; the first request after that takes ~30–50 s.

### 3. Frontend — Vercel
1. On <https://vercel.com> → **Add New → Project** → import the repo.
2. **Root Directory:** `frontend` (framework preset: Vite).
3. Environment variables:
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | your Render URL, e.g. `https://friendexpense-api.onrender.com` (no trailing `/`) |
   | `VITE_GOOGLE_CLIENT_ID` | your Google OAuth client ID |
4. Deploy. `vercel.json` already handles page refreshes on routes like `/profile`.
5. Copy the Vercel URL into the backend's `CLIENT_URL` on Render and redeploy the backend.

### 4. Google Sign‑In
In <https://console.cloud.google.com/apis/credentials> → your OAuth client → **Authorized JavaScript origins**, add your Vercel URL (and `http://localhost:5173` for local dev).

---

## Install on your phone
Open the site in Chrome (Android) or Safari (iPhone):
- **Android:** menu ⋮ → *Install app* / *Add to Home screen*
- **iPhone:** Share ⬆ → *Add to Home Screen*

It opens full‑screen with its own icon, like a native app.

## Security notes
- Never commit `.env` files — use `.env.example` as the template.
- If a real secret was ever committed in the past, rotate it (new MongoDB password, new `JWT_SECRET`).

## Features
- Groups, invitations and real-time updates
- Equal expense splitting and settle-up requests with proof
- Smart insights and analytics charts
- Voice expense entry ("Add 500 for food")
- Export & reports: download expenses as **PDF** or **CSV**
- Light / dark mode (remembers your choice)
