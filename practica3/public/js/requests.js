// Name checks can overlap while the user types.
let pending = 0;

export async function request(url, options, expectHtml = false) {
    const loading = document.getElementById('loading');
    pending++;
    loading.classList.remove('hidden');

    let response;
    let result;
    try {
        response = await fetch(url, options);
        if (response.ok && expectHtml) {
            return await response.text();
        }

        result = await response.json();
    } catch (error) {
        throw new Error('No se pudo completar la petición. Comprueba la conexión e inténtalo de nuevo.');
    } finally {
        pending--;
        if (pending === 0) {
            loading.classList.add('hidden');
        }
    }
    if (!response.ok) {
        throw new Error(result.message);
    }
    return result;
}

export const dialog = new bootstrap.Modal(document.getElementById('message-dialog'));

export function showMessage(message, confirmDelete = false) {
    const confirmButton = document.getElementById('confirm-delete');
    const closeButton = document.getElementById('close-dialog');
    const title = document.getElementById('dialog-title');
    document.getElementById('dialog-message').textContent = message;

    if (confirmDelete) {
        title.textContent = 'Borrar plato';
        closeButton.textContent = 'Cancelar';
        confirmButton.classList.remove('hidden');
    } else {
        title.textContent = 'No se pudo completar la operación';
        closeButton.textContent = 'Cerrar';
        confirmButton.classList.add('hidden');
    }
    dialog.show();
}
