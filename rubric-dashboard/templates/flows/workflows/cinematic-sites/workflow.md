# Cinematic Sites

## Overview
A 4-step automated workflow that transforms any website into a cinematic experience with AI-generated 3D hero animations, scroll-driven effects, and premium design — then deploys live.

## Steps
1. **Brand Analysis** — Scrape target website for colors, fonts, copy, and identity. Generate visual brand card for review.
2. **Scene Generation** — Use AI (Nano Banana Pro) to generate hero image, animate with Kling via WaveSpeed into 5s video, extract JPEG frames for scroll animation.
3. **Website Build** — Pick 2-4 cinematic modules from the library, adapt to brand colors, assemble single-file HTML site with GSAP scroll effects.
4. **Deploy** — Push to Vercel for free hosting with live URL.

## Input
- A website URL to transform (e.g., `https://localrestaurant.com`)
- OR a business description without URL (e.g., "luxury watch brand called Aurum")

## Output
- `cinematic-sites/{business-slug}/brand-card.html` — Visual brand analysis
- `cinematic-sites/{business-slug}/extract.json` — Structured brand data
- `cinematic-sites/{business-slug}/index.html` — Complete cinematic website
- `https://{slug}.vercel.app` — Live deployed URL

## Costs
- Brand Analysis: Free
- Image Generation (Nano Banana Pro): Free
- Video Generation (Kling via WaveSpeed): ~$0.56 per video
- Deployment (Vercel): Free
- **Total per site: ~$0.56**
