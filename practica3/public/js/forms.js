import { request, showMessage } from './requests.js';
import { field, prepareFields, validateForm } from './fields.js';

const list = document.getElementById('ingredient-list');

function addIngredient(key, html) {
    const card = document.createElement('div');
    card.classList.add('col-12', 'col-sm-6', 'col-lg-3');
    card.innerHTML = html;
    const summary = card.getElementsByClassName('ingredient-card')[0];
    card.id = 'card-' + summary.id.slice(8);
    list.appendChild(card);
    field(key, 'form').reset();
    document.getElementById('empty-list').classList.add('hidden');
}

for (const input of document.getElementsByClassName('form-key')) {
    const key = input.value;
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
            if (await validateForm(key)) {
                const result = await request(form.action, { method: 'POST', body: new FormData(form) }, key !== 'plate');
                if (key === 'plate') {
                    window.location.href = result.url;
                } else if (list) {
                    addIngredient(key, result);
                } else {
                    window.location.href = form.action.split('/ingredients/')[0];
                }
            }
        } catch (error) {
            showMessage(error.message);
        } finally {
            saving = false;
        }
    });
}
