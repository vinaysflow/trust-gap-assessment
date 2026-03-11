# Trust Gap Assessment — Deployment Guide

## Quick Deploy to Vercel (5 minutes)

### Step 1: Push to GitHub
```bash
cd trust-gaps-app
git init
git add .
git commit -m "Trust Gap Assessment interactive"
gh repo create trust-gap-assessment --public --push
```

### Step 2: Deploy to Vercel
1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click "Add New Project"
3. Import your `trust-gap-assessment` repo
4. Framework preset: **Vite**
5. Click Deploy

Your app will be live at `trust-gap-assessment.vercel.app` (or a custom domain).

### Step 3: Custom Domain (optional)
In Vercel dashboard → Settings → Domains → Add `trustgaps.yourdomain.com`

## For Substack

Substack doesn't support embedded interactive content. Use this approach:

1. Include the 3 preview images (in `/substack-previews/`) in your article
2. Add a prominent link: **"Take the Trust Gap Assessment →"** pointing to your Vercel URL
3. The preview images show:
   - `preview_1_explorer.png` — The role explorer with a gap revealed
   - `preview_2_assessment.png` — The assessment questions
   - `preview_3_result.png` — A sample result card (screenshot-ready for LinkedIn)

## For LinkedIn

When sharing, use `preview_3_result.png` as the post image — the exposure score card is designed to be screenshot-friendly and drives engagement ("What's your score?").

## File Structure
```
trust-gaps-app/
├── index.html           # Entry point with OG meta tags
├── package.json         # Dependencies
├── vite.config.js       # Vite config
└── src/
    ├── main.jsx         # React mount
    └── TrustGapAssessment.jsx  # The full interactive component
```

## Customization

- Update OG meta tags in `index.html` with your actual domain and a screenshot for social preview
- Replace `trustgaps.yourdomain.com` references in the component with your actual URL
- Add your Substack URL to the "Go deeper →" links in the component
