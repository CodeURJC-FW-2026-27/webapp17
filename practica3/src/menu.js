import fs from 'node:fs/promises';
import { MongoClient, ObjectId } from 'mongodb';

const client = new MongoClient('mongodb://127.0.0.1:27017');
const db = client.db('sakura_buffet_p2');
export const plates = db.collection('plates');
export const ingredients = db.collection('ingredients');
export const uploadsFolder = './uploads';
export const pageSize = 6;

export async function loadDemoData() {
    await fs.cp('./data/images', uploadsFolder, { recursive: true });

    if (await plates.findOne()) {
        return;
    }

    const data = await fs.readFile('./data/menu.json', 'utf8');
    const demoPlates = JSON.parse(data);

    for (const plate of demoPlates) {
        const demoIngredients = plate.ingredients;
        delete plate.ingredients;
        plate.searchName = plate.name.toUpperCase();
        await plates.insertOne(plate);

        for (const ingredient of demoIngredients) {
            ingredient.plateId = plate._id;
            ingredient.searchName = ingredient.name.toUpperCase();
            await ingredients.insertOne(ingredient);
        }
    }
}

export function readId(value) {
    if (/^[0-9a-fA-F]{24}$/.test(value)) {
        return new ObjectId(value);
    }
}

export async function getMenuPage(filter, pageNumber) {
    // Count only matching IDs, then ask MongoDB for the six full documents.
    let total = 0;
    for await (const plateId of plates.find(filter).project({ _id: 1 })) {
        total++;
    }

    let pageCount = 0;
    for (let offset = 0; offset < total; offset += pageSize) {
        pageCount++;
    }

    if (pageNumber > pageCount) {
        pageNumber = pageCount || 1;
    }

    const menuPlates = await plates.find(filter)
        .sort({ _id: 1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize)
        .toArray();

    return { menuPlates, pageNumber, pageCount };
}

export async function removeImage(filename) {
    if (filename) {
        try {
            await fs.rm(uploadsFolder + '/' + filename, { force: true });
        } catch (error) {
            console.error(error);
        }
    }
}
