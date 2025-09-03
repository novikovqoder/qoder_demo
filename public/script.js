class DynalistClone {
    constructor() {
        this.items = [];
        this.init();
    }

    async init() {
        await this.loadItems();
        this.bindEvents();
        this.render();
    }

    async loadItems() {
        try {
            const response = await fetch('/api/items');
            const data = await response.json();
            this.items = data.items || [];
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
            this.items = [];
        }
    }

    async saveItems() {
        try {
            await fetch('/api/items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ items: this.items })
            });
        } catch (error) {
            console.error('Ошибка сохранения данных:', error);
        }
    }

    bindEvents() {
        const addRootBtn = document.getElementById('add-root-item');
        addRootBtn.addEventListener('click', () => {
            this.addItem();
        });
    }

    async addItem(parentId = null) {
        try {
            const response = await fetch('/api/items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    content: 'Новый элемент',
                    parentId
                })
            });
            
            if (response.ok) {
                await this.loadItems();
                this.render();
            }
        } catch (error) {
            console.error('Ошибка добавления элемента:', error);
        }
    }

    async updateItem(id, content) {
        try {
            const response = await fetch(`/api/items/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ content })
            });
            
            if (response.ok) {
                await this.loadItems();
            }
        } catch (error) {
            console.error('Ошибка обновления элемента:', error);
        }
    }

    async deleteItem(id) {
        try {
            const response = await fetch(`/api/items/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                await this.loadItems();
                this.render();
            }
        } catch (error) {
            console.error('Ошибка удаления элемента:', error);
        }
    }

    render() {
        const container = document.getElementById('list-container');
        
        if (this.items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>Пока нет элементов</h3>
                    <p>Нажмите "Добавить элемент" чтобы начать</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.renderItems(this.items);
        this.bindItemEvents();
    }

    renderItems(items) {
        return items.map(item => this.renderItem(item)).join('');
    }

    renderItem(item) {
        const hasChildren = item.children && item.children.length > 0;
        const isCollapsed = item.collapsed || false;
        
        return `
            <div class="list-item" data-id="${item.id}">
                <div class="item-content">
                    <button class="toggle-btn ${hasChildren ? (isCollapsed ? 'collapsed' : 'expanded') : 'no-children'}"></button>
                    <input type="text" class="item-text" value="${this.escapeHtml(item.content)}" 
                           data-id="${item.id}">
                    <div class="item-actions">
                        <button class="btn btn-secondary add-child" data-id="${item.id}">
                            ➕ Дочерний
                        </button>
                        <button class="btn btn-danger delete-item" data-id="${item.id}">
                            🗑️ Удалить
                        </button>
                    </div>
                </div>
                ${hasChildren ? `
                    <div class="children ${isCollapsed ? 'collapsed' : ''}" data-parent="${item.id}">
                        ${this.renderItems(item.children)}
                    </div>
                ` : ''}
            </div>
        `;
    }

    bindItemEvents() {
        // Редактирование текста
        document.querySelectorAll('.item-text').forEach(input => {
            input.addEventListener('blur', (e) => {
                const id = e.target.dataset.id;
                const content = e.target.value.trim();
                if (content) {
                    this.updateItem(id, content);
                }
            });

            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.target.blur();
                }
            });
        });

        // Добавление дочерних элементов
        document.querySelectorAll('.add-child').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const parentId = e.target.dataset.id;
                this.addItem(parentId);
            });
        });

        // Удаление элементов
        document.querySelectorAll('.delete-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                if (confirm('Удалить этот элемент и все дочерние элементы?')) {
                    this.deleteItem(id);
                }
            });
        });

        // Сворачивание/разворачивание
        document.querySelectorAll('.toggle-btn').forEach(btn => {
            if (!btn.classList.contains('no-children')) {
                btn.addEventListener('click', (e) => {
                    const itemElement = e.target.closest('.list-item');
                    const childrenElement = itemElement.querySelector('.children');
                    
                    if (childrenElement) {
                        const isCollapsed = childrenElement.classList.contains('collapsed');
                        childrenElement.classList.toggle('collapsed');
                        btn.classList.toggle('collapsed', !isCollapsed);
                        btn.classList.toggle('expanded', isCollapsed);
                    }
                });
            }
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    new DynalistClone();
});