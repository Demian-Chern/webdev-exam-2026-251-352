/*
 * Форматирование дат и времени, общее для главной и личного кабинета.
 */
import { parseIsoDate, toIsoDate } from './pricing.js';

/** 2026-12-01 → 01.12.2026 */
export function formatDate(isoDate) {
    const [year, month, day] = isoDate.split('-');
    return `${day}.${month}.${year}`;
}

/** Минуты от начала суток → HH:MM */
export function formatTime(totalMinutes) {
    const hours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
    const minutes = String(totalMinutes % 60).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/** HH:MM → минуты от начала суток */
export function timeToMinutes(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
}

/** Дата окончания курса: дата начала плюс количество недель курса. */
export function getCourseEndDate(course, isoDate) {
    const end = parseIsoDate(isoDate);
    end.setDate(end.getDate() + course.total_length * 7);
    return toIsoDate(end);
}
