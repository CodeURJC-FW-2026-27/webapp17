import { dialog, request, showMessage } from './requests.js';
import { field, prepareFields, validateForm } from './fields.js';

const plateUrl = document.getElementById('plate-url');
const list = document.getElementById('ingredient-list');

function showEditor(id, editing) {
    const card = document.getElementById('card-' + id);
    const summary = document.getElementById('summary-' + id);
    const editor = document.getElementById('editor-' + id);
    if (editing) {
        card.classList.remove('col-sm-6', 'col-lg-3');
        summary.classList.add('hidden');
        editor.classList.remove('hidden');
    } else {
        card.classList.add('col-sm-6', 'col-lg-3');
        summary.classList.remove('hidden');
        editor.classList.add('hidden');
    }
}

// The new HTML needs its own listeners, including the edit and delete buttons.
function updateIngredient(key, html) {
    let card = document.getElementById('card-' + key);
    if (key === 'ingredient') {
        card = document.createElement('div');
        card.classList.add('col-12');
        list.appendChild(card);
        document.getElementById('empty-list').classList.add('hidden');
    }
    field(key, 'form').reset();
    card.innerHTML = html;
    const id = card.getElementsByClassName('form-key')[0].value;
    card.id = 'card-' + id;
    showEditor(id, false);
    prepareForm(id);
}

async function deleteItem(key) {
    const url = key === 'plate' ? plateUrl.value : plateUrl.value + '/ingredients/' + key;
    try {
        await request(url + '/delete', { method: 'POST' });
        if (key === 'plate') {
            window.location.href = '/';
        } else {
            document.getElementById('card-' + key).remove();
            if (document.getElementsByClassName('ingredient-card').length === 0) {
                document.getElementById('empty-list').classList.remove('hidden');
            }
        }
    } catch (error) {
        showMessage(error.message);
    }
}

// The server sends a URL for a plate and a rendered card for an ingredient.
async function saveForm(key, form) {
    if (!await validateForm(key)) {
        return;
    }
    const data = new FormData(form);
    const result = await request(form.action, { method: 'POST', body: data }, key !== 'plate');
    if (key === 'plate') {
        window.location.href = result.url;
    } else {
        updateIngredient(key, result);
    }
}

function prepareForm(key) {
    prepareFields(key);
    const form = field(key, 'form');
    let saving = false;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (saving) {
            return;
        }
        saving = true;
        try {
            await saveForm(key, form);
        } catch (error) {
            showMessage(error.message);
        } finally {
            saving = false;
        }
    });

    if (key !== 'plate' && key !== 'ingredient') {
        document.getElementById('edit-' + key).addEventListener('click', () => showEditor(key, true));
        document.getElementById('cancel-' + key).addEventListener('click', () => {
            if (!saving) {
                form.reset();
                showEditor(key, false);
            }
        });
        document.getElementById('delete-' + key).addEventListener('click', () => deleteItem(key));
    }
}

for (const input of document.getElementsByClassName('form-key')) {
    prepareForm(input.value);
}

if (plateUrl) {
    document.getElementById('delete-plate').addEventListener('click', () => {
        showMessage('Se eliminarán el plato, sus ingredientes y sus imágenes. ¿Quieres continuar?', true);
    });
    document.getElementById('confirm-delete').addEventListener('click', () => {
        dialog.hide();
        deleteItem('plate');
    });
}
