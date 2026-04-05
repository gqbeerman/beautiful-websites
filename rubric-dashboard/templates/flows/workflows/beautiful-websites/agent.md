# Beautiful Websites Agent

An autonomous agent that finds local businesses with outdated websites, redesigns them for free, deploys them instantly, and hands back a list of live URLs ready for outreach.

## Capabilities

- Google Maps scraping via Apify (contact-validated leads)
- Playwright screenshot and visual qualification
- Premium single-file HTML redesign with unique design combos
- GSAP scroll-driven animations
- Unsplash photo integration with verification
- One-click Vercel deployment with rate-limit handling

## How to Use

Run the pipeline for any niche and location:
"Run the beautiful websites pipeline for {niche} in {city, state}"

Requires: `APIFY_TOKEN` and `VERCEL_TOKEN` in `.env`. Playwright and Vercel CLI installed.
