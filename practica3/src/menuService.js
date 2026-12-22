import fs from 'node:fs/promises';
import { MongoClient, ObjectId } from 'mongodb';

const client = new MongoClient('mongodb://127.0.0.1:27017');
const db = client.db('sakura_buffet_p3');
const plates = db.collection('plates');
const ingredients = db.collection('ingredients');
export const uploadsFolder = './uploads';
const pageSize = 6;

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

// Lookups and filters
function readId(value) {
    if (/^[0-9a-fA-F]{24}$/.test(value)) {
        return new ObjectId(value);
    }
}

export async function findPlate(id) {
    const plateId = readId(id);
    if (!plateId) {
        return;
    }
    return await plates.findOne({ _id: plateId });
}

export async function findIngredient(plate, id) {
    const ingredientId = readId(id);
    if (!ingredientId) {
        return;
    }
    return await ingredients.findOne({ _id: ingredientId, plateId: plate._id });
}

function menuFilter(search, type) {
    const filter = {};
    if (search) {
        // Treat punctuation in a dish name as literal search text.
        const upperSearch = search.toUpperCase();
        let pattern = '';
        for (let index = 0; index < upperSearch.length; index++) {
            const character = upperSearch[index];
            if (character === '(' || character === ')' || character === '.') {
                pattern += '\\';
            }
            pattern += character;
        }
        filter.searchName = { $regex: pattern };
    }
    if (type) {
        filter.type = type;
    }

    return filter;
}

export async function getIngredients(plate) {
    return await ingredients.find({ plateId: plate._id }).sort({ _id: 1 }).toArray();
}

export async function getMenuPage(search, type, pageNumber) {
    const filter = menuFilter(search, type);
    const menuPlates = await plates.find(filter)
        .sort({ _id: 1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize + 1)
        .toArray();

    // The extra dish tells us whether another batch is available.
    return { menuPlates: menuPlates.slice(0, pageSize), hasMore: menuPlates.length > pageSize };
}

// A dish name is unique in the menu. Ingredient names are unique within one dish.
export async function isDuplicate(name, parent, currentId) {
    const filter = { searchName: name.toUpperCase() };
    if (parent) {
        filter.plateId = parent._id;
    }
    const collection = parent ? ingredients : plates;
    const match = await collection.findOne(filter);
    return match && match._id.toString() !== currentId;
}

// Writes and file cleanup
export async function storeItem(item, previous) {
    const collection = item.plateId ? ingredients : plates;
    if (previous) {
        const result = await collection.updateOne({ _id: previous._id }, { $set: item });
        if (result.matchedCount === 0) {
            throw new Error('El elemento ya no existe.');
        }
        item._id = previous._id;
        if (item.imageFilename !== previous.imageFilename) {
            await removeImage(previous.imageFilename);
        }
    } else {
        await collection.insertOne(item);
    }
}

export async function deletePlate(plate) {
    const related = await getIngredients(plate);
    const result = await plates.deleteOne({ _id: plate._id });
    if (!result.deletedCount) {
        return false;
    }
    await ingredients.deleteMany({ plateId: plate._id });
    for (const ingredient of related) {
        await removeImage(ingredient.imageFilename);
    }
    await removeImage(plate.imageFilename);
    return true;
}

export async function deleteIngredient(ingredient) {
    const result = await ingredients.deleteOne({ _id: ingredient._id, plateId: ingredient.plateId });
    if (!result.deletedCount) {
        return false;
    }
    await removeImage(ingredient.imageFilename);
    return true;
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

export async function getPaginatedMenu(filter, pageNumber) {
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

