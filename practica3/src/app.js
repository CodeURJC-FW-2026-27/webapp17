import express from 'express';
import mustacheExpress from 'mustache-express';
import router, { showError } from './router.js';
import { loadDemoData } from './menuService.js';

const app = express();
app.use(express.static('./public'));
app.set('views', './views');
app.engine('html', mustacheExpress());
app.set('view engine', 'html');
app.use(express.json());
app.use('/', router);
app.use((req, res) => {
    showError(res, 'La página solicitada no existe.', '/', 404);
});

try {
    await loadDemoData();
    app.listen(3001, '127.0.0.1', () => {
        console.log('Sakura Buffet: http://localhost:3001/');
    });
} catch (error) {
    console.error(error);
}
