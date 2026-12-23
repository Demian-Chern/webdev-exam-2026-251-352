/*
 * Расчёт стоимости заявки. Чистые функции без обращения к DOM.
 *
 * Стоимость = ((цена за час × часы × выходной/праздник) + утро + вечер) × студенты,
 * затем проценты автоматических опций и опций-чекбоксов (применяются по очереди
 * к текущей сумме), затем фиксированные доплаты чекбоксов.
 */
export const WEEKEND_MULTIPLIER = 1.5;
export const MORNING_SURCHARGE = 400;
export const EVENING_SURCHARGE = 1000;
export const EARLY_DISCOUNT = 0.1;
export const GROUP_DISCOUNT = 0.15;
export const INTENSIVE_SURCHARGE = 0.2;
export const SUPPLEMENTARY_PER_STUDENT = 2000;
export const PERSONALIZED_PER_WEEK = 1500;
export const EXCURSIONS_SURCHARGE = 0.25;
export const ASSESSMENT_FEE = 300;
export const INTERACTIVE_SURCHARGE = 0.5;
export const GROUP_MIN_STUDENTS = 5;
export const INTENSIVE_MIN_HOURS_PER_WEEK = 5;

// Нерабочие праздничные дни РФ с фиксированной датой: [месяц, день]
const HOLIDAYS = [
    ...Array.from({ length: 8 }, (_, i) => [1, i + 1]), // новогодние каникулы 1–8 января
    [2, 23],
    [3, 8],
    [5, 1],
    [5, 9],
    [6, 12],
    [11, 4],
];

/** Разбирает YYYY-MM-DD в локальную дату (без сдвига часовых поясов). */
export function parseIsoDate(isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year, month - 1, day);
}

export function toIsoDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

export function isWeekendOrHoliday(isoDate) {
    const date = parseIsoDate(isoDate);
    const weekday = date.getDay();
    if (weekday === 0 || weekday === 6) {
        return true;
    }
    return HOLIDAYS.some(([month, day]) => date.getMonth() + 1 === month && date.getDate() === day);
}

/** Час начала из строки HH:MM (дробная часть — минуты). */
function startHour(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours + minutes / 60;
}

export function morningSurcharge(time) {
    const hour = startHour(time);
    return hour >= 9 && hour < 12 ? MORNING_SURCHARGE : 0;
}

export function eveningSurcharge(time) {
    const hour = startHour(time);
    return hour >= 18 && hour <= 20 ? EVENING_SURCHARGE : 0;
}

/** Запись «не менее чем за месяц»: дата начала не раньше, чем через месяц от сегодняшнего дня. */
export function isEarlyRegistration(isoDate, today = new Date()) {
    const limit = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
    return parseIsoDate(isoDate) >= limit;
}

export function isGroupEnrollment(students) {
    return students >= GROUP_MIN_STUDENTS;
}

export function isIntensiveCourse(hoursPerWeek) {
    return hoursPerWeek >= INTENSIVE_MIN_HOURS_PER_WEEK;
}

/**
 * Считает итоговую стоимость и сообщает, какие автоматические опции применены.
 * @param {{feePerHour: number, hours: number, date: string, time: string,
 *          students: number, hoursPerWeek?: number, weeks?: number,
 *          extras?: Object<string, boolean>, registeredAt?: Date}} input
 *          extras — выбранные чекбоксы, registeredAt — когда оформлена заявка
 */
export function calculatePrice({
    feePerHour, hours, date, time, students, hoursPerWeek = 0, weeks = 1, extras = {},
    registeredAt = new Date(),
}) {
    const multiplier = isWeekendOrHoliday(date) ? WEEKEND_MULTIPLIER : 1;
    let total = (feePerHour * hours * multiplier + morningSurcharge(time) + eveningSurcharge(time))
        * students;

    const options = {
        early: isEarlyRegistration(date, registeredAt),
        group: isGroupEnrollment(students),
        intensive: isIntensiveCourse(hoursPerWeek),
    };
    if (options.intensive) {
        total *= 1 + INTENSIVE_SURCHARGE;
    }
    if (options.early) {
        total *= 1 - EARLY_DISCOUNT;
    }
    if (options.group) {
        total *= 1 - GROUP_DISCOUNT;
    }
    if (extras.excursions) {
        total *= 1 + EXCURSIONS_SURCHARGE;
    }
    if (extras.interactive) {
        total *= 1 + INTERACTIVE_SURCHARGE;
    }
    if (extras.supplementary) {
        total += SUPPLEMENTARY_PER_STUDENT * students;
    }
    if (extras.personalized) {
        total += PERSONALIZED_PER_WEEK * weeks;
    }
    if (extras.assessment) {
        total += ASSESSMENT_FEE;
    }
    return { total: Math.round(total), options };
}
