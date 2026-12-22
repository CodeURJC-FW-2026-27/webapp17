import express from 'express';
import multer from 'multer';
import * as menu from './menuService.js';
import * as view from './viewData.js';
import { nameError } from '../public/js/rules.js';
import { allergenFields, categories, categoryLabel } from './choices.js';
import { validSearch, validateImage, validatePlate, validateText } from './validation.js';

const router = express.Router();
const uploadImage = multer({ dest: menu.uploadsFolder }).single('image');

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

router.use((req, res, next) => {
    res.locals.tools = view.menuTools('', '');
    next();
});

async function listPlates(req, res, pageNumber) {
    const search = req.query.search || '';
    const type = categoryLabel(req.query.type) ? req.query.type : '';
    if (!validSearch(search)) {
        return showError(res, 'Usa hasta 80 caracteres para buscar un plato.', '/', 400);
    }

    const result = await menu.getMenuPage(search, type, pageNumber);
    const menuPlates = [];
    for (const plate of result.menuPlates) {
        menuPlates.push(view.plateForView(plate));
    }
    const nextPage = result.hasMore ? pageNumber + 1 : 0;
    const nextUrl = nextPage ? '/menu/' + nextPage + '?search=' + search + '&type=' + type : '';
    res.render(pageNumber === 1 ? 'index' : 'plate-list', {
        pageTitle: 'Carta',
        menuPlates,
        tools: view.menuTools(search, type),
        nextUrl
    });
}

router.get('/', async (req, res) => {
    await listPlates(req, res, 1);
});

router.get('/menu/:page', async (req, res) => {
    if (!/^[1-9]\d{0,7}$/.test(req.params.page) || req.params.page < 2) {
        return res.status(400).send('');
    }
    await listPlates(req, res, req.params.page * 1);
});

function showPlateForm(res, plate) {
    res.render('plate-form', view.plateForm(plate));
}

function ingredientForm(plate, ingredient) {
    const form = ingredient ? view.ingredientForView(plate, ingredient).editor : view.plateDetail(plate, []).ingredientForm;
    form.cancelUrl = ingredient ? plateUrl(plate) : '';
    return form;
}

router.get('/plates/new', (req, res) => {
    showPlateForm(res);
});

router.get('/plates/:plateId', async (req, res) => {
    const plate = await menu.findPlate(req.params.plateId);
    if (!plate) {
        return showError(res, 'El plato solicitado no existe.', '/', 404);
    }

    const related = await menu.getIngredients(plate);
    for (const ingredient of related) {
        ingredient.url = ingredientUrl(ingredient);
    }

    res.render('plate-detail', {
        pageTitle: plate.name,
        plate: view.plateForView(plate),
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
    const plate = await menu.findPlate(req.params.plateId);
    if (!plate) {
        return showError(res, 'El plato solicitado no existe.', '/', 404);
    }
    showPlateForm(res, plate);
});

router.get('/plates/:plateId/ingredients/:ingredientId/edit', async (req, res) => {
    const plate = await menu.findPlate(req.params.plateId);
    const ingredient = plate && await menu.findIngredient(plate, req.params.ingredientId);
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
    res.download(menu.uploadsFolder + '/' + item.imageFilename);
}

router.get('/plates/:plateId/image', async (req, res) => {
    sendImage(res, await menu.findPlate(req.params.plateId));
});

router.get('/plates/:plateId/ingredients/:ingredientId/image', async (req, res) => {
    const plate = await menu.findPlate(req.params.plateId);
    sendImage(res, plate && await menu.findIngredient(plate, req.params.ingredientId));
});

function receiveImage(req, res, next) {
    uploadImage(req, res, (error) => {
        if (error) {
            return sendProblem(res, 'No se ha podido recibir la imagen del formulario.');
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

async function saveItem(req, res, parent, previous) {
    let item;
    try {
        item = validateText(req.body || {});
        if (parent) {
            item.plateId = parent._id;
        } else {
            validatePlate(req.body, item);
        }
        const currentId = previous ? previous._id.toString() : '';
        if (await menu.isDuplicate(item.name, parent, currentId)) {
            throw new Error('Ya existe un elemento con ese nombre.');
        }
        item.imageFilename = validateImage(req.file, previous?.imageFilename);
        await menu.storeItem(item, previous);
    } catch (error) {
        await menu.removeImage(req.file?.filename);
        return sendProblem(res, error.message);
    }

    if (parent) {
        res.render('ingredient-card', view.ingredientForView(parent, item));
    } else {
        res.json({ valid: true, url: view.plateUrl(item) });
    }
}

async function savePlate(req, res) {
    try {
        const plate = req.params.plateId && await menu.findPlate(req.params.plateId);
        if (req.params.plateId && !plate) {
            await menu.removeImage(req.file?.filename);
            return sendProblem(res, 'El plato ya no existe.');
        }
        await saveItem(req, res, undefined, plate);
    } catch (error) {
        console.error(error);
        await menu.removeImage(req.file?.filename);
        sendProblem(res, 'No se ha podido guardar el plato.');
    }
}

async function saveIngredient(req, res) {
    try {
        const plate = await menu.findPlate(req.params.plateId);
        const id = req.params.ingredientId;
        const ingredient = plate && id && await menu.findIngredient(plate, id);
        if (!plate || (id && !ingredient)) {
            await menu.removeImage(req.file?.filename);
            return sendProblem(res, 'El plato o ingrediente ya no existe.');
        }
        await saveItem(req, res, plate, ingredient);
    } catch (error) {
        console.error(error);
        await menu.removeImage(req.file?.filename);
        sendProblem(res, 'No se ha podido guardar el ingrediente.');
    }
}

router.post('/plates/new', preparePlateForm, receiveImage, savePlate);
router.post('/plates/:plateId/edit', preparePlateForm, receiveImage, savePlate);
router.post('/plates/:plateId/ingredients/:ingredientId/edit', prepareIngredientForm, receiveImage, saveIngredient);
router.post('/plates/:plateId/ingredients/new', prepareIngredientForm, receiveImage, saveIngredient);

router.post('/plates/:plateId/delete', async (req, res) => {
    try {
        const plate = await menu.findPlate(req.params.plateId);
        if (!plate || !await menu.deletePlate(plate)) {
            return showError(res, 'El plato solicitado no existe.', '/', 404);
        }
        showConfirmation(res, 'El plato se ha borrado.', '/', 'Volver a la pagina principal');
    } catch (error) {
        console.error(error);
        showError(res, 'No se ha podido completar el borrado del plato.', '/', 500);
    }
});

router.post('/plates/:plateId/ingredients/:ingredientId/delete', async (req, res) => {
    let backUrl = '/';
    try {
        const plate = await menu.findPlate(req.params.plateId);
        const item = plate && await menu.findIngredient(plate, req.params.ingredientId);
        backUrl = plate ? plateUrl(plate) : '/';
        if (!item || !await menu.deleteIngredient(item)) {
            return showError(res, 'El ingrediente solicitado no existe.', backUrl, 404);
        }
        showConfirmation(res, 'El ingrediente se ha borrado.', backUrl, 'Ver el detalle');
    } catch (error) {
        console.error(error);
        showError(res, 'No se ha podido completar el borrado del ingrediente.', backUrl, 500);
    }
});

async function checkName(req, res) {
    try {
        const message = nameError(req.body?.name);
        if (message) {
            return sendProblem(res, message);
        }
        const parent = req.params.plateId && await menu.findPlate(req.params.plateId);
        if (req.params.plateId && !parent) {
            return sendProblem(res, 'El plato ya no está disponible.');
        }
        if (await menu.isDuplicate(req.body.name, parent, req.body.currentId)) {
            return res.json({ valid: false, message: 'Ya existe un elemento con ese nombre.' });
        }
        res.json({ valid: true });
    } catch (error) {
        console.error(error);
        sendProblem(res, 'No se ha podido comprobar el nombre.');
    }
}

router.post('/plates/check-name', checkName);
router.post('/plates/:plateId/ingredients/check-name', checkName);

function sendProblem(res, message) {
    res.status(400).json({ valid: false, message });
}

