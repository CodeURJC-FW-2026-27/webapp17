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
        field(key, 'remove').value = 'no';
        showPhoto(field(key, 'original').value);
        clear.classList.add('hidden');
        showError(key, 'image', imageError(key));
    });

    field(key, 'form').addEventListener('reset', () => {
        field(key, 'remove').value = 'no';
        showPhoto(field(key, 'original').value);
        clear.classList.add('hidden');
    });
}


for (const input of document.getElementsByClassName('form-key')) {
    preparePhoto(input.value);
}
