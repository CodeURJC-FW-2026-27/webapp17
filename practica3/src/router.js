import express from 'express';
import multer from 'multer';
import {
    plates, ingredients, getMenuPage, readId, removeImage, uploadsFolder
} from './menu.js';
import { allergenFields, categories, categoryLabel } from './choices.js';
import { validSearch, validateImage, validatePlate, validateText } from './validation.js';

const router = express.Router();
const uploadImage = multer({ dest: uploadsFolder }).single('image');

export default router;

export function showError(res, message, backUrl, status) {
    res.status(status).render('error', { pageTitle: 'Error', message, backUrl });
}

function showConfirmation(res, message, backUrl, buttonLabel) {
    res.render('confirmation', { pageTitle: 'Confirmación', message, backUrl, buttonLabel });
}

function plateUrl(plate) {
    return '/plates/' + plate._id;
}

function ingredientUrl(ingredient) {
    return '/plates/' + ingredient.plateId + '/ingredients/' + ingredient._id;
}

function menuUrl(search, type, pageNumber) {
    return '/?search=' + search + '&type=' + type + '&page=' + pageNumber + '#menu-grid';
}

function menuTools(search, type) {
    const categoryLinks = [{ label: 'Todos', active: !type, url: menuUrl(search, '', 1) }];
    for (const category of categories) {
        categoryLinks.push({
            label: category.label,
            active: type === category.key,
            url: menuUrl(search, category.key, 1)
        });
    }
    return { search, type, categoryLinks };
}

router.use((req, res, next) => {
    res.locals.tools = menuTools('', '');
    next();
});

function pagination(search, type, current, pageCount) {
    const pageLinks = [];
    for (let number = 1; number <= pageCount; number++) {
        pageLinks.push({ number, active: number === current, url: menuUrl(search, type, number) });
    }
    return {
        showPages: pageCount > 1,
        pageLinks,
        previousUrl: current > 1 ? menuUrl(search, type, current - 1) : '',
        nextUrl: current < pageCount ? menuUrl(search, type, current + 1) : ''
    };
}

function plateForView(plate) {
    return {
        name: plate.name,
        typeLabel: categoryLabel(plate.type),
        description: plate.description,
        price: plate.price,
        preparationTime: plate.preparationTime,
        url: plateUrl(plate)
    };
}

async function findPlate(id) {
    const plateId = readId(id);
    if (!plateId) {
        return;
    }
    return await plates.findOne({ _id: plateId });
}

async function findIngredient(plate, id) {
    const ingredientId = readId(id);
    if (!ingredientId) {
        return;
    }
    return await ingredients.findOne({ _id: ingredientId, plateId: plate._id });
}

router.get('/', async (req, res) => {
    const search = req.query.search || '';
    const type = categoryLabel(req.query.type) ? req.query.type : '';
    const page = req.query.page;
    const pageNumber = typeof page === 'string' && /^[1-9]\d{0,7}$/.test(page) ? page * 1 : 1;

    if (!validSearch(search)) {
        return showError(res, 'Usa letras, números, espacios o signos del nombre del plato (máximo 80 caracteres).', '/', 400);
    }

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

    const result = await getMenuPage(filter, pageNumber);
    const menuPlates = [];
    for (const plate of result.menuPlates) {
        menuPlates.push(plateForView(plate));
    }
    res.render('index', {
        pageTitle: 'Carta',
        menuPlates,
        tools: menuTools(search, type),
        pages: pagination(search, type, result.pageNumber, result.pageCount)
    });
});

function showPlateForm(res, plate) {
    const editing = !!plate;
    const categoryFields = [];
    for (const category of categories) {
        categoryFields.push({
            key: category.key,
            label: category.label,
            selected: editing && plate.type === category.key
        });
    }
    res.render('plate-form', {
        pageTitle: editing ? 'Editar plato' : 'Crear un plato',
        plate,
        textFields: { key: 'plate', item: plate, namePlaceholder: 'Ej.: Tempura Uramaki', descriptionRows: 5 },
        categoryFields,
        allergens: allergenFields(editing ? plate.allergens : []),
        formAction: editing ? plateUrl(plate) + '/edit' : '/plates/new',
        cancelUrl: editing ? plateUrl(plate) : '/',
        imageUrl: editing ? plateUrl(plate) + '/image' : '',
        requireImage: !editing
    });
}

function ingredientForm(plate, ingredient) {
    const editing = !!ingredient;
    return {
        ingredient,
        textFields: { key: 'ingredient', item: ingredient, namePlaceholder: 'Ej.: Aguacate', descriptionRows: 3 },
        formAction: editing ? ingredientUrl(ingredient) + '/edit' : plateUrl(plate) + '/ingredients/new',
        cancelUrl: editing ? plateUrl(plate) : '',
        imageUrl: editing ? ingredientUrl(ingredient) + '/image' : '',
        requireImage: !editing,
        saveLabel: editing ? 'Guardar' : 'Crear'
    };
}

router.get('/plates/new', (req, res) => {
    showPlateForm(res);
});

router.get('/plates/:plateId', async (req, res) => {
    const plate = await findPlate(req.params.plateId);
    if (!plate) {
        return showError(res, 'El plato solicitado no existe.', '/', 404);
    }

    const related = await ingredients.find({ plateId: plate._id }).sort({ _id: 1 }).toArray();
    for (const ingredient of related) {
        ingredient.url = ingredientUrl(ingredient);
    }

    res.render('plate-detail', {
        pageTitle: plate.name,
        plate: plateForView(plate),
        related,
        selectedAllergens: selectedAllergens(plate.allergens),
        ingredientForm: ingredientForm(plate)
    });
});

function selectedAllergens(allergens) {
    const selected = [];
    for (const option of allergenFields(allergens)) {
        if (option.checked) {
            selected.push(option);
        }
    }
    return selected;
}

router.get('/plates/:plateId/edit', async (req, res) => {
    const plate = await findPlate(req.params.plateId);
    if (!plate) {
        return showError(res, 'El plato solicitado no existe.', '/', 404);
    }
    showPlateForm(res, plate);
});

router.get('/plates/:plateId/ingredients/:ingredientId/edit', async (req, res) => {
    const plate = await findPlate(req.params.plateId);
    const ingredient = plate && await findIngredient(plate, req.params.ingredientId);
    if (!ingredient) {
        return showError(res, 'El ingrediente solicitado no existe.', plate ? plateUrl(plate) : '/', 404);
    }
    res.render('ingredient-edit', {
        pageTitle: 'Editar ingrediente',
        plateName: plate.name,
        ingredientForm: ingredientForm(plate, ingredient)
    });
});

function sendImage(res, item) {
    if (!item || !item.imageFilename) {
        return showError(res, 'La imagen solicitada no existe.', '/', 404);
    }
    res.download(uploadsFolder + '/' + item.imageFilename);
}

router.get('/plates/:plateId/image', async (req, res) => {
    sendImage(res, await findPlate(req.params.plateId));
});

router.get('/plates/:plateId/ingredients/:ingredientId/image', async (req, res) => {
    const plate = await findPlate(req.params.plateId);
    sendImage(res, plate && await findIngredient(plate, req.params.ingredientId));
});

function receiveImage(req, res, next) {
    uploadImage(req, res, (error) => {
        if (error) {
            return showError(res, 'No se ha podido recibir la imagen del formulario.', res.locals.formBackUrl, 400);
        }
        next();
    });
}

function preparePlateForm(req, res, next) {
    const plateId = req.params.plateId;
    res.locals.formBackUrl = plateId ? '/plates/' + plateId + '/edit' : '/plates/new';
    next();
}

function prepareIngredientForm(req, res, next) {
    const detailUrl = '/plates/' + req.params.plateId;
    const ingredientId = req.params.ingredientId;
    res.locals.formBackUrl = ingredientId
        ? detailUrl + '/ingredients/' + ingredientId + '/edit'
        : detailUrl + '#ingredient-form-title';
    next();
}

async function saveItem(req, res, parent, previous, backUrl) {
    let item;
    try {
        if (!req.body) {
            throw new Error('No se han recibido los campos del formulario.');
        }
        item = validateText(req.body);

        let collection = plates;
        const nameFilter = { searchName: item.searchName };
        if (parent) {
            collection = ingredients;
            item.plateId = parent._id;
            nameFilter.plateId = parent._id;
        } else {
            validatePlate(req.body, item);
        }

        const duplicate = await collection.findOne(nameFilter);
        if (duplicate && (!previous || duplicate._id.toString() !== previous._id.toString())) {
            throw new Error('Ya existe un elemento con ese nombre.');
        }

        item.imageFilename = validateImage(req.file, previous?.imageFilename);
        if (previous) {
            const result = await collection.updateOne({ _id: previous._id }, { $set: item });
            if (result.matchedCount === 0) {
                throw new Error('El elemento ya no existe.');
            }
            item._id = previous._id;
        } else {
            await collection.insertOne(item);
        }
    } catch (error) {
        await removeImage(req.file?.filename);
        return showError(res, error.message, backUrl, 400);
    }

    if (previous && req.file) {
        await removeImage(previous.imageFilename);
    }
    const message = previous ? 'El elemento se ha actualizado.' : 'El elemento se ha creado.';
    showConfirmation(res, message, plateUrl(parent || item), 'Ver el detalle');
}

async function savePlate(req, res) {
    try {
        const editing = !!req.params.plateId;
        const plate = editing && await findPlate(req.params.plateId);
        if (editing && !plate) {
            await removeImage(req.file?.filename);
            return showError(res, 'El plato solicitado no existe.', '/', 404);
        }
        await saveItem(req, res, undefined, plate, res.locals.formBackUrl);
    } catch (error) {
        console.error(error);
        await removeImage(req.file?.filename);
        showError(res, 'No se ha podido guardar el plato.', res.locals.formBackUrl, 500);
    }
}

async function saveIngredient(req, res) {
    try {
        const plate = await findPlate(req.params.plateId);
        const editing = !!req.params.ingredientId;
        const ingredient = plate && editing && await findIngredient(plate, req.params.ingredientId);
        if (!plate || (editing && !ingredient)) {
            await removeImage(req.file?.filename);
            return showError(res, 'El plato o ingrediente solicitado no existe.', plate ? plateUrl(plate) : '/', 404);
        }
        await saveItem(req, res, plate, ingredient, res.locals.formBackUrl);
    } catch (error) {
        console.error(error);
        await removeImage(req.file?.filename);
        showError(res, 'No se ha podido guardar el ingrediente.', res.locals.formBackUrl, 500);
    }
}

router.post('/plates/new', preparePlateForm, receiveImage, savePlate);
router.post('/plates/:plateId/edit', preparePlateForm, receiveImage, savePlate);
router.post('/plates/:plateId/ingredients/:ingredientId/edit', prepareIngredientForm, receiveImage, saveIngredient);
router.post('/plates/:plateId/ingredients/new', prepareIngredientForm, receiveImage, saveIngredient);

router.post('/plates/:plateId/delete', async (req, res) => {
    try {
        const plate = await findPlate(req.params.plateId);
        if (!plate) {
            return showError(res, 'El plato solicitado no existe.', '/', 404);
        }
        const related = await ingredients.find({ plateId: plate._id }).toArray();
        await plates.deleteOne({ _id: plate._id });
        await ingredients.deleteMany({ plateId: plate._id });
        for (const ingredient of related) {
            await removeImage(ingredient.imageFilename);
        }
        await removeImage(plate.imageFilename);
    } catch (error) {
        console.error(error);
        return showError(res, 'No se ha podido completar el borrado del plato.', '/', 500);
    }

    showConfirmation(res, 'El plato se ha borrado.', '/', 'Volver a la página principal');
});

router.post('/plates/:plateId/ingredients/:ingredientId/delete', async (req, res) => {
    let backUrl = '/';
    try {
        const plate = await findPlate(req.params.plateId);
        const ingredient = plate && await findIngredient(plate, req.params.ingredientId);
        backUrl = plate ? plateUrl(plate) : '/';
        if (!ingredient) {
            return showError(res, 'El ingrediente solicitado no existe.', backUrl, 404);
        }
        await ingredients.deleteOne({ _id: ingredient._id, plateId: plate._id });
        await removeImage(ingredient.imageFilename);
    } catch (error) {
        console.error(error);
        return showError(res, 'No se ha podido completar el borrado del ingrediente.', backUrl, 500);
    }

    showConfirmation(res, 'El ingrediente se ha borrado.', backUrl, 'Ver el detalle');
});
