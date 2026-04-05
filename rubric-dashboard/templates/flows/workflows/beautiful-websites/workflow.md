# Beautiful Websites

## Overview

Four-step automated workflow that finds local businesses with outdated websites, redesigns them for free, deploys them instantly, and hands back a list of live URLs ready for outreach.

```
/apify-scrape → /site-qualify → /site-redesign → /vercel-deploy
```

## Steps

1. **Apify Scrape** — Query Google Maps via Apify for businesses with both email and website. Filters out national chains and marketplace listings.
2. **Site Qualify** — Screenshot each business website with Playwright, then visually assess to return YES/NO. High bar: only sites lacking premium design proceed.
3. **Site Redesign** — For each YES lead, scrape current content, pick a unique design combo (palette + font + layout), generate a premium single-file HTML site with GSAP effects. Never repeats a combo.
4. **Vercel Deploy** — Deploy each site folder to Vercel with live URL. 10-second delay between deploys to avoid rate limits.

## Input

- Niche (e.g. "nail salons") and City/State (e.g. "Austin TX")
- Optional: `--max N` to control result count, `--country XX` for geo-targeting

## Output

- `scrape_results.json` — filtered leads with email, website, phone, rating
- `qualify_results.json` — YES/NO per lead with screenshot and reason
- `sites/{business-slug}/index.html` — one cinematic site per YES lead
- `sites/build-log.md` — design combos and deploy URLs logged
- `https://{slug}.vercel.app` — live deployed URLs

## Costs

- Apify Scrape: ~$4.00 per 1,000 places
- Site Qualify: Free (Playwright, local)
- Site Redesign: Free (local generation)
- Vercel Deploy: Free (Hobby plan)

## Pause Behavior

Default: pause after each step for review.
With `--auto`: skip all pauses, print summary at end only.
