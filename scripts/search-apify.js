import { ApifyClient } from 'apify-client';
import dotenv from 'dotenv';
dotenv.config({ path: './rubric-dashboard/.env' });

const client = new ApifyClient({
    token: process.env.APIFY_TOKEN,
});

async function run() {
    try {
        const { items } = await client.store().listItems({ search: 'google maps' });
        items.slice(0, 5).forEach(i => console.log(i.name, '=>', i.id || i.name));
    } catch (e) {
        console.error(e);
    }
}
run();
