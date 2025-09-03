class DynalistClone {
    constructor() {
        this.items = [];
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadItems();
        this.hideLoading();
    }

    bindEvents() {
        document.getElementById('addRootItem').addEventListener('click', () => {
            this.addItem();
        });

        document.getElementById('expandAll').addEventListener('click', () => {
            this.expandAll();
        });

        document.getElementById('collapseAll').addEventListener('click', () => {
            this.collapseAll();
        });
    }

    async loadItems() {
        try {
            console.log('🔄 Начинаем загрузку элементов...');
            const response = await fetch('/api/items');
            console.log('Ответ на загрузку:', response.status, response.statusText);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            console.log('Полученные данные:', data);
            console.log('Количество элементов:', data.items ? data.items.length : 0);
            
            this.items = data.items || [];
            this.renderItems();
        } catch (error) {
            console.error('❌ Ошибка загрузки:', error);
            this.showError('Ошибка загрузки данных: ' + error.message);
        }
    }

    renderItems() {
        const container = document.getElementById('itemsList');
        
        if (this.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>Список пуст</h3>
                    <p>Добавьте первый элемент для начала работы</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.items.map(item => this.renderItem(item)).join('');
    }

    renderItem(item, level = 0) {
        const hasChildren = item.children && item.children.length > 0;
        const toggleIcon = hasChildren ? '▼' : '•';
        
        console.log('Рендерим элемент с ID:', item.id, 'и контентом:', item.content);
        
        return `
            <div class="list-item" data-id="${item.id}">
                <div class="item-content">
                    <button class="toggle-btn" onclick="console.log('Клик по toggle для ID: ${item.id}'); app.toggleItem('${item.id}')" 
                            style="visibility: ${hasChildren ? 'visible' : 'hidden'}">
                        ${toggleIcon}
                    </button>
                    <input type="text" class="item-text" value="${this.escapeHtml(item.content)}" 
                           onblur="app.updateItem('${item.id}', this.value)"
                           onkeypress="if(event.key==='Enter') this.blur()">
                    <div class="item-actions">
                        <button class="btn btn-small btn-secondary" 
                                onclick="console.log('Клик по добавление дочернего для ID: ${item.id}'); app.addChildItem('${item.id}')">
                            + Дочерний
                        </button>
                        <button class="btn btn-small btn-danger" 
                                onclick="console.log('КЛИК ПО КНОПКЕ УДАЛЕНИЯ! ID:', '${item.id}'); app.deleteItem('${item.id}'); return false;">
                            Удалить
                        </button>
                    </div>
                </div>
                ${hasChildren ? `
                    <div class="children-container" id="children-${item.id}">
                        ${item.children.map(child => this.renderItem(child, level + 1)).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }

    async addItem(parentId = null) {
        try {
            console.log('Добавление элемента, parentId:', parentId);
            const response = await fetch('/api/items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    content: 'Новый элемент',
                    parentId: parentId
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const newItem = await response.json();
            console.log('Элемент добавлен:', newItem);
            await this.loadItems(); // Перезагружаем список
        } catch (error) {
            console.error('Ошибка добавления:', error);
            this.showError('Ошибка добавления элемента: ' + error.message);
        }
    }

    async addChildItem(parentId) {
        await this.addItem(parentId);
    }

    async updateItem(id, newContent) {
        if (!newContent.trim()) {
            return;
        }

        try {
            console.log('Обновление элемента:', id, 'новый контент:', newContent);
            const response = await fetch(`/api/items/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    content: newContent
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const updatedItem = await response.json();
            console.log('Элемент обновлен:', updatedItem);
        } catch (error) {
            console.error('Ошибка обновления:', error);
            this.showError('Ошибка обновления элемента: ' + error.message);
            await this.loadItems(); // Перезагружаем в случае ошибки
        }
    }

    async deleteItem(id) {
        console.log('=== НАЧАЛО ПРОЦЕССА УДАЛЕНИЯ ===');
        console.log('ID элемента для удаления:', id);
        console.log('Тип ID:', typeof id);
        
        if (!confirm('Вы уверены, что хотите удалить этот элемент и все его дочерние элементы?')) {
            console.log('Пользователь отменил удаление');
            return;
        }

        try {
            console.log('Отправляем DELETE запрос к серверу...');
            const url = `/api/items/${id}`;
            console.log('URL запроса:', url);
            
            const response = await fetch(url, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            console.log('Получен ответ от сервера');
            console.log('Status:', response.status);
            console.log('StatusText:', response.statusText);
            console.log('OK:', response.ok);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Ошибка сервера:', errorText);
                throw new Error(`HTTP error! status: ${response.status}, text: ${errorText}`);
            }

            const result = await response.json();
            console.log('Результат удаления:', result);
            
            if (result.success) {
                console.log('✅ Элемент успешно удален, перезагружаем список');
                await this.loadItems(); // Перезагружаем список
                this.showSuccess('Элемент успешно удален');
            } else {
                throw new Error('Сервер не подтвердил удаление');
            }
        } catch (error) {
            console.error('❌ ОШИБКА УДАЛЕНИЯ:', error);
            console.error('Стек ошибки:', error.stack);
            this.showError('Ошибка удаления элемента: ' + error.message);
        }
        
        console.log('=== КОНЕЦ ПРОЦЕССА УДАЛЕНИЯ ===');
    }

    toggleItem(id) {
        const container = document.getElementById(`children-${id}`);
        const toggleBtn = document.querySelector(`[data-id="${id}"] .toggle-btn`);
        
        if (container) {
            if (container.classList.contains('collapsed')) {
                container.classList.remove('collapsed');
                toggleBtn.textContent = '▼';
            } else {
                container.classList.add('collapsed');
                toggleBtn.textContent = '▶';
            }
        }
    }

    expandAll() {
        document.querySelectorAll('.children-container').forEach(container => {
            container.classList.remove('collapsed');
        });
        document.querySelectorAll('.toggle-btn').forEach(btn => {
            if (btn.style.visibility === 'visible') {
                btn.textContent = '▼';
            }
        });
    }

    collapseAll() {
        document.querySelectorAll('.children-container').forEach(container => {
            container.classList.add('collapsed');
        });
        document.querySelectorAll('.toggle-btn').forEach(btn => {
            if (btn.style.visibility === 'visible') {
                btn.textContent = '▶';
            }
        });
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }

    showError(message) {
        const errorDiv = document.getElementById('error');
        const errorMessage = document.getElementById('errorMessage');
        errorMessage.textContent = message;
        errorDiv.style.display = 'flex';
        
        // Автоматически скрыть через 5 секунд
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }

    showSuccess(message) {
        // Создаем временное уведомление об успехе
        const successDiv = document.createElement('div');
        successDiv.className = 'error'; // Используем тот же стиль, но с зеленым цветом
        successDiv.style.backgroundColor = '#27ae60';
        successDiv.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;
        
        document.querySelector('.container').insertBefore(successDiv, document.querySelector('.toolbar'));
        
        // Автоматически скрыть через 3 секунды
        setTimeout(() => {
            if (successDiv.parentElement) {
                successDiv.remove();
            }
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Инициализация приложения
const app = new DynalistClone();