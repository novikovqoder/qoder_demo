const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'lists.json');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Убедимся, что папка data существует
async function ensureDataDir() {
    const dataDir = path.dirname(DATA_FILE);
    try {
        await fs.access(dataDir);
    } catch {
        await fs.mkdir(dataDir, { recursive: true });
    }
}

// Загрузка данных
async function loadData() {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch {
        // Если файл не существует, создаем начальную структуру
        const initialData = {
            items: [
                {
                    id: '1',
                    content: 'Добро пожаловать в Dynalist Clone!',
                    children: [
                        {
                            id: '2',
                            content: 'Это ваш первый элемент списка',
                            children: []
                        },
                        {
                            id: '3',
                            content: 'Вы можете создавать вложенные элементы',
                            children: [
                                {
                                    id: '4',
                                    content: 'Как этот!',
                                    children: []
                                }
                            ]
                        }
                    ]
                }
            ]
        };
        await saveData(initialData);
        return initialData;
    }
}

// Сохранение данных
async function saveData(data) {
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
}

// API маршруты
app.get('/api/items', async (req, res) => {
    try {
        const data = await loadData();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка загрузки данных' });
    }
});

app.post('/api/items', async (req, res) => {
    try {
        const data = await loadData();
        const newItem = {
            id: Date.now().toString(),
            content: req.body.content || 'Новый элемент',
            children: []
        };
        
        if (req.body.parentId) {
            // Добавить к родительскому элементу
            const parent = findItemById(data.items, req.body.parentId);
            if (parent) {
                parent.children.push(newItem);
            }
        } else {
            // Добавить в корень
            data.items.push(newItem);
        }
        
        await saveData(data);
        res.json(newItem);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка создания элемента' });
    }
});

app.put('/api/items/:id', async (req, res) => {
    try {
        const data = await loadData();
        const item = findItemById(data.items, req.params.id);
        
        if (item) {
            item.content = req.body.content;
            await saveData(data);
            res.json(item);
        } else {
            res.status(404).json({ error: 'Элемент не найден' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Ошибка обновления элемента' });
    }
});

app.delete('/api/items/:id', async (req, res) => {
    try {
        console.log('DELETE запрос для ID:', req.params.id);
        const data = await loadData();
        console.log('Данные загружены, количество items:', data.items.length);
        const removed = removeItemById(data.items, req.params.id);
        console.log('Результат удаления:', removed ? 'успешно' : 'элемент не найден');
        
        if (removed) {
            await saveData(data);
            console.log('Данные сохранены');
            res.json({ success: true });
        } else {
            res.status(404).json({ error: 'Элемент не найден' });
        }
    } catch (error) {
        console.error('Ошибка удаления:', error);
        res.status(500).json({ error: 'Ошибка удаления элемента' });
    }
});

// Вспомогательные функции
function findItemById(items, id) {
    for (const item of items) {
        if (item.id === id) {
            return item;
        }
        const found = findItemById(item.children, id);
        if (found) {
            return found;
        }
    }
    return null;
}

function removeItemById(items, id) {
    for (let i = 0; i < items.length; i++) {
        if (items[i].id === id) {
            return items.splice(i, 1)[0];
        }
        const removed = removeItemById(items[i].children, id);
        if (removed) {
            return removed;
        }
    }
    return null;
}

// Запуск сервера
async function start() {
    await ensureDataDir();
    app.listen(PORT, () => {
        console.log(`Сервер запущен на http://localhost:${PORT}`);
        console.log('Сервер готов к обработке запросов');
    });
}

start().catch(console.error);