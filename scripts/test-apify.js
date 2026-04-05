import { ApifyClient } from 'apify-client';
import dotenv from 'dotenv';
dotenv.config({ path: './rubric-dashboard/.env' });

const client = new ApifyClient({
    token: process.env.APIFY_TOKEN,
});

async function run() {
    try {
        console.log("Starting Apify task...");
        // try compass/crawler-google-places
        const input = {
            searchStringsArray: [
                "mechanics in Brentwood, CA"
            ],
            maxCrawledPlacesPerSearch: 2,
            language: "en",
        };

        const run = await client.actor("compass/crawler-google-places").call(input);
        console.log(`Run finished, fetching dataset: ${run.defaultDatasetId}`);
        
        const { items } = await client.dataset(run.defaultDatasetId).listItems();
        console.log(`Fetched ${items.length} items`);
        console.log("Sample:", items[0] ? items[0].title : "no items");
    } catch (e) {
        console.error(e.message);
    }
}
run();
