import { nameError } from './rules.js';
import { request, showMessage } from './requests.js';

export function field(key, name) {
    return document.getElementById(key + '-' + name);
}

function showError(key, name, message) {
    field(key, name + '-error').textContent = message;
    if (message) {
        field(key, name).classList.add('is-invalid');
    } else {
        field(key, name).classList.remove('is-invalid');
    }
    return !message;
}

async function checkName(key, submitting) {
    const input = field(key, 'name');
    const name = input.value;
    const message = nameError(name);
    if (message) {
        return showError(key, 'name', message);
    }

    const base = key === 'plate' ? '/plates' : document.getElementById('plate-url').value + '/ingredients';
    const currentId = field(key, 'current').value;
    try {
        const result = await request(base + '/check-name', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, currentId })
        });

        // An older reply must not replace feedback about a newer name.
        if (input.value !== name) {
            return false;
        }
        return showError(key, 'name', result.valid ? '' : result.message);
    } catch (error) {
        if (input.value === name) {
            showError(key, 'name', error.message);
            if (submitting) {
                showMessage(error.message);
            }
        }
        return false;
    }
}

for (const input of document.getElementsByTagName('input')) {
    if (input.name === 'name') {
        const key = input.id.slice(0, -5);
        input.addEventListener('input', () => checkName(key, false));
    }
}
