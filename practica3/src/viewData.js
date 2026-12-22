import { allergenFields, categories, categoryLabel } from './choices.js';

// URLs and data for the Mustache templates
export function plateUrl(plate) {
    return '/plates/' + plate._id;
}

function ingredientUrl(ingredient) {
    return '/plates/' + ingredient.plateId + '/ingredients/' + ingredient._id;
}

function menuUrl(search, type) {
    return '/?search=' + search + '&type=' + type + '#menu-grid';
}

export function menuTools(search, type) {
    const categoryLinks = [{ label: 'Todos', active: !type, url: menuUrl(search, '') }];
    for (const category of categories) {
        categoryLinks.push({
            label: category.label,
            active: type === category.key,
            url: menuUrl(search, category.key)
        });
    }
    return { search, type, categoryLinks };
}

export function plateForView(plate) {
    return {
        hasImage: !!plate.imageFilename,
        name: plate.name,
        typeLabel: categoryLabel(plate.type),
        description: plate.description,
        price: plate.price,
        preparationTime: plate.preparationTime,
        url: plateUrl(plate)
    };
}

export function plateForm(plate) {
    const editing = !!plate;
    const categoryFields = [];
    for (const category of categories) {
        categoryFields.push({
            key: category.key,
            label: category.label,
            selected: editing && plate.type === category.key
        });
    }
    return {
        pageTitle: editing ? 'Editar plato' : 'Crear un plato',
        item: plate,
        key: 'plate',
        categoryFields,
        allergens: allergenFields(editing ? plate.allergens : []),
        formAction: editing ? plateUrl(plate) + '/edit' : '/plates/new',
        cancelUrl: editing ? plateUrl(plate) : '/',
        imageUrl: editing && plate.imageFilename ? plateUrl(plate) + '/image' : '',
        requireImage: !editing
    };
}

function ingredientForm(plate, ingredient) {
    const editing = !!ingredient;
    return {
        item: ingredient,
        key: editing ? ingredient._id.toString() : 'ingredient',
        formAction: editing ? ingredientUrl(ingredient) + '/edit' : plateUrl(plate) + '/ingredients/new',
        imageUrl: editing && ingredient.imageFilename ? ingredientUrl(ingredient) + '/image' : '',
        requireImage: !editing,
        saveLabel: editing ? 'Guardar' : 'Añadir'
    };
}

export function ingredientForView(plate, ingredient) {
    return {
        ingredient,
        url: ingredientUrl(ingredient),
        editor: ingredientForm(plate, ingredient)
    };
}

function selectedAllergens(allergens) {
    const selected = [];
    for (const option of allergenFields(allergens)) {
        if (option.checked) {
            selected.push(option);
        }
    }
    return selected;
}

export function plateDetail(plate, related) {
    const cards = [];
    for (const ingredient of related) {
        cards.push(ingredientForView(plate, ingredient));
    }

    return {
        pageTitle: plate.name,
        plate: plateForView(plate),
        cards,
        hasIngredients: cards.length > 0,
        selectedAllergens: selectedAllergens(plate.allergens),
        ingredientForm: ingredientForm(plate)
    };
}
