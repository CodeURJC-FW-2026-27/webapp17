export function validSearch(text) {
    return typeof text === 'string' && /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ().,'-]{0,80}$/.test(text);
}

export function nameError(name) {
    if (!name) {
        return 'Escribe un nombre.';
    }
    if (!validSearch(name)) {
        return 'Usa hasta 80 caracteres con letras, números, espacios, guiones o signos como paréntesis.';
    }
    if (!/^[A-ZÁÉÍÓÚÜÑ]/.test(name)) {
        return 'El nombre debe empezar por mayúscula.';
    }
    if (/\s$/.test(name)) {
        return 'Quita el espacio final del nombre.';
    }
    return '';
}

export function descriptionError(text) {
    if (typeof text !== 'string' || !/\S/.test(text)) {
        return 'Escribe una descripción.';
    }
    if (text.length < 10 || text.length > 500) {
        return 'La descripción debe tener entre 10 y 500 caracteres.';
    }
    return '';
}

export function priceError(price) {
    if (typeof price !== 'string' || !/^\d{1,3}(\.\d{1,2})?$/.test(price) || price < 1 || price > 100) {
        return 'Escribe un precio entre 1 y 100 € con un máximo de dos decimales.';
    }
    return '';
}

export function timeError(minutes) {
    if (typeof minutes !== 'string' || !/^\d{1,3}$/.test(minutes) || minutes > 60) {
        return 'Indica un tiempo entre 0 y 60 minutos enteros.';
    }
    return '';
}
