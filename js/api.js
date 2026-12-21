/*
 * Общий слой работы с API. Все запросы идут через request(),
 * которая всегда добавляет api_key в строку запроса (даже для POST, PUT и DELETE).
 */
import { API_URL, API_KEY } from './config.js';

/** Ошибка запроса к API: message — текст для показа пользователю. */
export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

/**
 * Выполняет запрос к API и возвращает разобранный JSON.
 * @param {string} path путь, например '/courses' или '/orders/5'
 * @param {{method?: string, params?: Object, body?: Object}} [options]
 */
export async function request(path, { method = 'GET', params = {}, body } = {}) {
    const url = new URL(API_URL + path);
    url.searchParams.set('api_key', API_KEY);
    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    const init = { method };
    if (body !== undefined) {
        init.headers = { 'Content-Type': 'application/json' };
        init.body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(url, init);
    } catch {
        throw new ApiError('Не удалось связаться с сервером. Проверьте подключение к интернету.', 0);
    }

    let data = null;
    try {
        data = await response.json();
    } catch {
        // Тело ответа не JSON (например, пустое) — это допустимо для DELETE
    }

    if (!response.ok) {
        const message = (data && data.error) || `Ошибка сервера (код ${response.status}).`;
        throw new ApiError(message, response.status);
    }
    return data;
}

export const getCourses = () => request('/courses');
export const getCourse = (id) => request(`/courses/${id}`);
export const getTutors = () => request('/tutors');
export const getTutor = (id) => request(`/tutors/${id}`);
export const getOrders = () => request('/orders');
export const getOrder = (id) => request(`/orders/${id}`);
export const createOrder = (order) => request('/orders', { method: 'POST', body: order });
export const updateOrder = (id, order) => request(`/orders/${id}`, { method: 'PUT', body: order });
export const deleteOrder = (id) => request(`/orders/${id}`, { method: 'DELETE' });
