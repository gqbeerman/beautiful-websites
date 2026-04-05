import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config({ path: './rubric-dashboard/.env' });

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_STUDIO_KEY);
async function run() {
    // There is a getModel or we can just hit the REST API directly
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GOOGLE_AI_STUDIO_KEY}`);
    const data = await res.json();
    console.log(data.models.map(m => m.name));
}
run();
