# Deploy

## Purpose
Push the completed cinematic site to Vercel for free hosting with a live URL.

## Input
- `index.html` from the Website Build step

## Process
1. Create a minimal Vercel project structure with the single HTML file
2. Deploy using Vercel CLI with `--yes` for instant deploy
3. Capture the live Vercel URL
4. Log the deploy URL alongside the original website URL

## Output
- `https://{slug}.vercel.app` — Live deployed URL
- Deploy logged to build log
