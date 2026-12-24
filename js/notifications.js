/*
 * Уведомления: alert-сообщения в области #notifications.
 * Каждое исчезает само через 5 секунд или по кнопке закрытия.
 */
const HIDE_DELAY_MS = 5000;

/** Закрывает уведомление через HIDE_DELAY_MS. */
function hideLater(alert) {
    setTimeout(() => {
        // Если пользователь уже закрыл уведомление, элемента в DOM нет
        if (alert.isConnected) {
            bootstrap.Alert.getOrCreateInstance(alert).close();
        }
    }, HIDE_DELAY_MS);
}

// Приветственные уведомления из разметки тоже исчезают сами
document.querySelectorAll('#notifications .alert').forEach(hideLater);

/**
 * Показывает уведомление.
 * @param {string} message текст (вставляется как текст, не как HTML)
 * @param {'success'|'danger'|'warning'|'info'} [type]
 */
export function showNotification(message, type = 'info') {
    const area = document.getElementById('notifications');
    if (!area) {
        return;
    }

    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.setAttribute('role', 'alert');
    alert.append(message);

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'btn-close';
    closeButton.setAttribute('data-bs-dismiss', 'alert');
    closeButton.setAttribute('aria-label', 'Закрыть');
    alert.append(closeButton);

    area.append(alert);
    hideLater(alert);
}
