/*
 * Клиентская пагинация: режет массив на страницы и рисует
 * кнопки Bootstrap в переданном списке <ul class="pagination">.
 */
export const PAGE_SIZE = 5;

/** Возвращает записи указанной страницы (страницы считаются с 1). */
export function getPageItems(items, page, pageSize = PAGE_SIZE) {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
}

export function getPageCount(total, pageSize = PAGE_SIZE) {
    return Math.max(1, Math.ceil(total / pageSize));
}

function createPageItem(label, page, { active = false, disabled = false, ariaLabel = '' } = {}) {
    const item = document.createElement('li');
    item.className = 'page-item';
    if (active) {
        item.classList.add('active');
        item.setAttribute('aria-current', 'page');
    }
    if (disabled) {
        item.classList.add('disabled');
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'page-link';
    button.textContent = label;
    button.dataset.page = page;
    button.disabled = disabled;
    if (ariaLabel) {
        button.setAttribute('aria-label', ariaLabel);
    }
    item.append(button);
    return item;
}

/**
 * Рисует кнопки пагинации. Если страница всего одна, список очищается.
 * @param {HTMLElement} container список <ul class="pagination">
 * @param {number} total общее число записей
 * @param {number} currentPage текущая страница
 * @param {(page: number) => void} onChange вызывается при выборе страницы
 */
export function renderPagination(container, total, currentPage, onChange) {
    const pageCount = getPageCount(total);
    if (pageCount === 1) {
        container.replaceChildren();
        container.onclick = null;
        return;
    }

    const items = [
        createPageItem('«', currentPage - 1, {
            disabled: currentPage === 1,
            ariaLabel: 'Предыдущая страница',
        }),
    ];
    for (let page = 1; page <= pageCount; page++) {
        items.push(createPageItem(String(page), page, { active: page === currentPage }));
    }
    items.push(createPageItem('»', currentPage + 1, {
        disabled: currentPage === pageCount,
        ariaLabel: 'Следующая страница',
    }));
    container.replaceChildren(...items);

    container.onclick = (event) => {
        const button = event.target.closest('button[data-page]');
        if (button && !button.disabled) {
            onChange(Number(button.dataset.page));
        }
    };
}
