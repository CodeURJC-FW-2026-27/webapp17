import { request, showMessage } from './requests.js';

const grid = document.getElementById('menu-grid');
const retry = document.getElementById('retry');
let loading = false;
let failed = false;

async function loadMore() {
    const bottom = window.scrollY + window.innerHeight;
    if (loading || failed || bottom < document.documentElement.scrollHeight - 100) {
        return;
    }

    // Each batch includes the address of the next one, with the current filters.
    const batches = document.getElementsByClassName('next-batch');
    const nextUrl = batches[batches.length - 1].value;
    if (!nextUrl) {
        return;
    }

    loading = true;
    try {
        const plates = await request(nextUrl, { method: 'GET' }, true);
        grid.innerHTML += plates;
    } catch (error) {
        failed = true;
        retry.classList.remove('hidden');
        showMessage(error.message);
    }
    loading = false;

    // A tall screen can fit more than one batch.
    if (!failed) {
        loadMore();
    }
}

retry.addEventListener('click', () => {
    failed = false;
    retry.classList.add('hidden');
    loadMore();
});

window.addEventListener('scroll', loadMore);
window.addEventListener('resize', loadMore);
loadMore();
