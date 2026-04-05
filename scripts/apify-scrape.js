import { ApifyClient } from 'apify-client';
import dotenv from 'dotenv';
import fs from 'fs';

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
        console.log("Starting Apify Scrape...");
        // use apify/google-maps-scraper
        const input = {
            searchStringsArray: [
                "mechanics in Oakley, CA",
                "mechanics in Antioch, CA",
                "mechanics in Brentwood, CA"
            ],
            maxCrawledPlacesPerSearch: 333,
            language: "en",
            maxImages: 1,
            maxReviews: 0,
        };

        const actorRun = await client.actor("compass/crawler-google-places").call(input);
        
        console.log(`Run finished.`);
        console.log(`Fetching dataset ID: ${actorRun.defaultDatasetId}...`);
        
        const { items } = await client.dataset(actorRun.defaultDatasetId).listItems();
        console.log(`Raw Results: ${items.length} places found.`);
        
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
            // Many basic mappings won't get emails out of the box unless we do a deep crawl, 
            // but Apify google maps scraper often returns them if contact details actor is used,
            // or we just save what we have.
            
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
        
        const finalLeads = leads; // We will save all viable ones, we can filter later if needed or display the emails stat.
        
        fs.writeFileSync('./scrape_results.json', JSON.stringify(finalLeads, null, 2));
        console.log('Saved to scrape_results.json');
        
    } catch (e) {
        console.error(e);
    }
}
run();
