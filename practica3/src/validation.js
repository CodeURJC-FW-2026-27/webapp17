import { allergenOptions, categoryLabel } from './choices.js';
import { validSearch, nameError, descriptionError, priceError, timeError } from '../public/js/rules.js';

export { validSearch };

export function validateText(body) {
    const message = nameError(body.name) || descriptionError(body.description);
    if (message) {
        throw new Error(message);
    }

    return {
        name: body.name,
        searchName: body.name.toUpperCase(),
        description: body.description
    };
}

export function validatePlate(body, plate) {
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

export function validateImage(file, previousImage) {
    if (!file) {
        if (previousImage) {
            return previousImage;
        }
        throw new Error('Selecciona una imagen del elemento.');
    }

    if (!/\.(jpg|jpeg|png|webp)$/i.test(file.originalname)) {
        throw new Error('El archivo debe ser una imagen JPG, PNG o WebP.');
    }
    return file.filename;
}

