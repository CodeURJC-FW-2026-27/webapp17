import { allergenOptions, categoryLabel } from './choices.js';

import { nameError, descriptionError, timeError, priceError } from '../public/js/rules.js';

export function validateItem(body, parent) {
    const message = nameError(body.name) || descriptionError(body.description);
    if (message) {
        throw new Error(message);
    }

    const item = {
        name: body.name,
        searchName: body.name.toUpperCase(),
        description: body.description
    };
    if (parent) {
        item.plateId = parent._id;
    } else {
        validatePlate(body, item);
    }
    return item;
}

function validatePlate(body, plate) {
    if (!categoryLabel(body.type)) {
        throw new Error('Selecciona un tipo de plato válido.');
    }
    const message = priceError(body.price) || timeError(body.preparationTime);
    if (message) {
        throw new Error(message);
    }

    plate.type = body.type;
    plate.price = body.price * 1;
    plate.preparationTime = body.preparationTime * 1;
    plate.allergens = validateAllergens(body.allergens);
}

function validateAllergens(values) {
    if (values === undefined) {
        return [];
    }
    if (typeof values === 'string') {
        values = [values];
    }
    if (!(values instanceof Array)) {
        throw new Error('La selección de alérgenos no es válida.');
    }

    const result = [];
    for (const key of values) {
        let known = false;
        for (const option of allergenOptions) {
            if (key === option.key) {
                known = true;
            }
        }
        if (!known) {
            throw new Error('La selección de alérgenos no es válida.');
        }
        result.push(key);
    }
    return result;
}

export function validateImage(file, previous, removeImage) {
    if (!file) {
        if (previous) {
            return removeImage === 'yes' ? '' : previous.imageFilename;
        }
        throw new Error('Selecciona una imagen del elemento.');
    }

    if (!/\.(jpg|jpeg|png|webp)$/i.test(file.originalname)) {
        throw new Error('El archivo debe ser una imagen JPG, PNG o WebP.');
    }
    return file.filename;
}

