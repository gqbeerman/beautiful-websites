# Apify Scrape

## Purpose
Query Google Maps via Apify for local business leads, filtering to those with both an email address and a website URL.

## Input
- Search query: business type only (e.g. "nail salons")
- Location: city/region (e.g. "Austin TX")
- Optional: country code, max results

## Process
1. Call Apify API with the search query and location split into correct fields
2. Poll for run completion every 8 seconds
3. Download filtered dataset results
4. Exclude national chains, Facebook/Yelp/Instagram listings
5. Normalize email (from emails array), phone (from phones array), website fields
6. Save filtered leads to `scrape_results.json`

## Output
- `scrape_results.json` — array of leads with name, email, website, phone, address, rating, review count, category
