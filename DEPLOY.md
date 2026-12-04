# Deploying PERLA Online (GitHub Pages or Vercel)

PERLA supports **both** 1-click static deployment on **GitHub Pages** *and* full server-side Gemini deployment on **Vercel / Netlify**.

---

## Option 1: Deploy Directly to GitHub Pages (Free Static Site)

A ready-to-run GitHub Actions workflow is already included at `.github/workflows/deploy-pages.yml`.

### 1. Create a GitHub Repository
Go to [github.com/new](https://github.com/new) and create a new repository (for example, `perla`). Do **not** initialize it with a README.

### 2. Push PERLA from Your Mac
```bash
cd /Users/ymm/Documents/PERLA
git remote add origin https://github.com/<YOUR_USERNAME>/perla.git
git push -u origin main
```

### 3. Enable GitHub Pages
1. Open your new repository on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Wait ~1 minute for the **Deploy PERLA to GitHub Pages** workflow to finish under the **Actions** tab.
4. Your live site is ready at:
   `https://<YOUR_USERNAME>.github.io/perla/`

> **Note on AI routes on GitHub Pages:** Because GitHub Pages is static-only (no Node.js server), PERLA automatically switches to its built-in browser engine so every feature — Travel Folders, Shuck a Spot, Drag-and-Drop Itinerary, Timely Events, Along the Way, Hotel Base, Hovering Agent, and Google Maps / KML / Notion / PDF Export — works smoothly with zero broken buttons. To also run live server-side Gemini AI, deploy this exact same GitHub repo to Vercel (below).

---

## Option 2: Deploy to Vercel (Free + Live Server-Side Gemini AI)

1. Push to GitHub (same steps 1–2 above).
2. Go to [vercel.com/new](https://vercel.com/new) and import your `perla` repo.
3. Add `GEMINI_API_KEY` in **Environment Variables** and click **Deploy**.
4. *(Optional)* Add `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` (after running `supabase/schema.sql`) for multi-device cloud sync.

---

## Moving Your Local Trips Over (1 Click)
- On `http://localhost:3000`, click **Online & Share → Export `.perla.json`**.
- Open your new GitHub Pages or Vercel URL, click **Online & Share → Import Backup**, and pick that file — all your Travel Folders, Pearls, Hotel Base, and itineraries transfer immediately.
