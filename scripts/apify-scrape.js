import { ApifyClient } from 'apify-client';
import dotenv from 'dotenv';
import fs from 'fs';
import { rubric, toNicheSlug } from './rubric-events.js';

dotenv.config({ path: './rubric-dashboard/.env' });

const client = new ApifyClient({
    token: process.env.APIFY_TOKEN,
});

const isBlacklisted = (url) => {
    if (!url) return true;
    const lower = url.toLowerCase();
    const blacklist = ['facebook.com', 'yelp.com', 'instagram.com', 'twitter.com', 'x.com', 'yellowpages', 'bbb.org', 'mapquest.com', 'autozone', 'pepboys', 'firestone', 'jiffy', 'o-reilly', 'advanceauto'];
    return blacklist.some(b => lower.includes(b));
};

async function run() {
    try {
        await rubric.workflowStart();
        await rubric.stepStart(0, 'apify-scrape');
        console.log("Starting Apify Scrape...");
        // use apify/google-maps-scraper
        const input = {
            searchStringsArray: [
                "tutoring in Brentwood, CA"
            ],
            maxCrawledPlacesPerSearch: 10,
            language: "en",
            maxImages: 1,
            maxReviews: 0,
        };

        await rubric.stepAction(0, 'Launching Apify Google Places crawler...');

        // Derive niche slug from search queries for downstream scripts
        const nicheSlug = toNicheSlug(input.searchStringsArray);
        console.log(`Niche slug: ${nicheSlug}`);

        const actorRun = await client.actor("compass/crawler-google-places").call(input);

        await rubric.stepAction(0, `Run finished. Fetching dataset ID: ${actorRun.defaultDatasetId}...`);
        console.log(`Run finished.`);
        console.log(`Fetching dataset ID: ${actorRun.defaultDatasetId}...`);

        const { items } = await client.dataset(actorRun.defaultDatasetId).listItems();
        console.log(`Raw Results: ${items.length} places found.`);
        await rubric.stepAction(0, `Found ${items.length} raw places, filtering leads...`);

        const leads = [];

        for (const item of items) {
            let website = item.website;
            if (!website && item.additionalInfo && item.additionalInfo.Website) {
                website = item.additionalInfo.Website;
            }
            if (isBlacklisted(website)) continue;

            // Check emails
            let emails = [];
            if (item.emails && Array.isArray(item.emails)) emails = item.emails;

            leads.push({
                name: item.title,
                website: website || null,
                address: item.address,
                phone: item.phone,
                rating: item.totalScore,
                reviewCount: item.reviewsCount,
                category: item.categoryName,
                emails: emails,
                email: emails.length > 0 ? emails[0] : null
            });
        }

        console.log(`Filtered down to ${leads.length} viable leads (non-chain/social URLs).`);
        const withEmails = leads.filter(l => l.email);
        console.log(`Leads with an email address: ${withEmails.length}`);

        const finalLeads = leads;

        fs.writeFileSync('./scrape_results.json', JSON.stringify(finalLeads, null, 2));
        fs.writeFileSync('./pipeline_config.json', JSON.stringify({ nicheSlug }, null, 2));
        await rubric.stepAction(0, `Saved ${leads.length} leads to scrape_results.json`);
        await rubric.stepComplete(0);
        console.log('Saved to scrape_results.json');
        console.log(`Saved pipeline config with niche: ${nicheSlug}`);

    } catch (e) {
        await rubric.stepError(0, `Scrape failed: ${e.message.split('\n')[0]}`);
        console.error(e);
    }
}
run();
