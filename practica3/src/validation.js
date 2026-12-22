import { allergenOptions, categoryLabel } from './choices.js';

export function validSearch(text) {
    return typeof text === 'string' && /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ().,'-]{0,80}$/.test(text);
}

export function validateText(body) {
    if (!validSearch(body.name) || !/^[A-ZÁÉÍÓÚÜÑ](.*\S)?$/.test(body.name)) {
        throw new Error('El nombre debe empezar por mayúscula y tener hasta 80 caracteres. Usa letras, números, espacios o signos como guiones y paréntesis.');
    }

    if (typeof body.description !== 'string' || !/\S/.test(body.description) ||
        body.description.length < 10 || body.description.length > 500) {
        throw new Error('La descripción debe contener texto y tener entre 10 y 500 caracteres.');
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

    if (typeof body.price !== 'string' || !/^\d{1,3}(\.\d{1,2})?$/.test(body.price) ||
        body.price < 1 || body.price > 100) {
        throw new Error('Escribe un precio entre 1 y 100 € con un máximo de dos decimales.');
    }
    if (typeof body.preparationTime !== 'string' ||
        !/^\d{1,3}$/.test(body.preparationTime) || body.preparationTime > 60) {
        throw new Error('Indica un tiempo entre 0 y 60 minutos enteros.');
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

