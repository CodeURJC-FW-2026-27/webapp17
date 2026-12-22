import { nameError, descriptionError, timeError, priceError } from './rules.js';
import { request, showMessage } from './requests.js';

// A key identifies the plate, the new ingredient or one ingredient being edited.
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

function imageError(key) {
    const input = field(key, 'image');
    if (!input.value && !field(key, 'current').value) {
        return 'Selecciona una imagen del elemento.';
    }
    if (input.value && !/\.(jpg|jpeg|png|webp)$/i.test(input.value)) {
        return 'Elige una imagen JPG, PNG o WebP.';
    }
    return '';
}

function validateField(key, name) {
    const value = field(key, name).value;
    let message = '';
    if (name === 'description') {
        message = descriptionError(value);
    } else if (name === 'type' && !value) {
        message = 'Selecciona un tipo de plato.';
    } else if (name === 'price') {
        message = priceError(value);
    } else if (name === 'time') {
        message = timeError(value);
    }
    return showError(key, name, message);
}

function formFields(key) {
    return key === 'plate' ? ['description', 'type', 'price', 'time'] : ['description'];
}

export async function validateForm(key) {
    let valid = await checkName(key, true);
    for (const name of formFields(key)) {
        if (!validateField(key, name)) {
            valid = false;
        }
    }
    const imageValid = showError(key, 'image', imageError(key));
    return valid && imageValid;
}

// The temporary URL belongs to this one photo input.
function preparePhoto(key) {
    const input = field(key, 'image');
    const preview = field(key, 'preview');
    const clear = field(key, 'clear');
    let previewUrl = '';

    function showPhoto(url) {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = '';
        }
        preview.innerHTML = '';
        clear.classList.add('hidden');
        if (url) {
            const image = document.createElement('img');
            image.addEventListener('error', () => {
                image.classList.add('hidden');
                showError(key, 'image', 'No se ha podido abrir la imagen. Prueba con otro archivo.');
            });
            image.src = url;
            image.alt = 'Vista previa de la imagen';
            preview.appendChild(image);
            clear.classList.remove('hidden');
        }
    }

    // The file input accepts both a click and a file dropped on it.
    input.addEventListener('input', () => {
        const valid = showError(key, 'image', imageError(key));
        if (valid && input.files[0]) {
            field(key, 'remove').value = 'no';
            const url = URL.createObjectURL(input.files[0]);
            showPhoto(url);
            previewUrl = url;
        } else {
            showPhoto(field(key, 'remove').value === 'yes' ? '' : field(key, 'original').value);
            clear.classList.remove('hidden');
        }
    });

    clear.addEventListener('click', () => {
        input.value = '';
        field(key, 'remove').value = 'yes';
        showPhoto('');
        showError(key, 'image', imageError(key));
    });

    field(key, 'form').addEventListener('reset', () => {
        field(key, 'remove').value = 'no';
        showPhoto(field(key, 'original').value);
    });
}

export function prepareFields(key) {
    preparePhoto(key);
    field(key, 'name').addEventListener('input', () => checkName(key, false));

    for (const name of formFields(key)) {
        field(key, name).addEventListener('input', () => validateField(key, name));
    }

    field(key, 'form').addEventListener('reset', () => {
        for (const name of ['name', 'description', 'image']) {
            showError(key, name, '');
        }
    });
}
