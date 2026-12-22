/*
 * Модальное окно заявки: оформление заявки на курс или к репетитору.
 * Заполняет поля, считает стоимость и отправляет заявку в API.
 */
import { createOrder } from './api.js';
import { showNotification } from './notifications.js';
import { calculatePrice, parseIsoDate, toIsoDate } from './pricing.js';

const modalElement = document.getElementById('order-modal');
const modalTitle = document.getElementById('order-modal-title');
const form = document.getElementById('order-form');
const idInput = document.getElementById('order-id');
const courseIdInput = document.getElementById('order-course-id');
const tutorIdInput = document.getElementById('order-tutor-id');
const courseNameInput = document.getElementById('order-course-name');
const teacherInput = document.getElementById('order-teacher-name');
const dateSelect = document.getElementById('order-date-select');
const dateInput = document.getElementById('order-date-input');
const timeSelect = document.getElementById('order-time');
const durationInput = document.getElementById('order-duration');
const hoursInput = document.getElementById('order-hours');
const personsInput = document.getElementById('order-persons');
const totalOutput = document.getElementById('order-total');
const submitButton = document.getElementById('order-submit-button');
const badges = {
    early: document.getElementById('order-badge-early'),
    group: document.getElementById('order-badge-group'),
    intensive: document.getElementById('order-badge-intensive'),
};
const extraNames = ['supplementary', 'personalized', 'excursions', 'assessment', 'interactive'];

// Время начала занятий с репетитором: каждый час с 9:00 до 20:00
const TUTOR_START_HOURS = Array.from({ length: 12 }, (_, i) => i + 9);

// Что оформляется: { kind: 'course', course } или { kind: 'tutor', tutor }
let current = null;

/** Дата без времени в формате YYYY-MM-DD из строки API вида 2026-12-01T09:00:00. */
function datePart(dateTime) {
    return dateTime.slice(0, 10);
}

/** 2026-12-01 → 01.12.2026 */
function formatDate(isoDate) {
    const [year, month, day] = isoDate.split('-');
    return `${day}.${month}.${year}`;
}

function formatTime(totalMinutes) {
    const hours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
    const minutes = String(totalMinutes % 60).padStart(2, '0');
    return `${hours}:${minutes}`;
}

function timeToMinutes(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
}

/** Уникальные даты начала курса, которые ещё не прошли, по возрастанию. */
export function getCourseStartDates(course) {
    const today = toIsoDate(new Date());
    const dates = new Set(course.start_dates.map(datePart));
    return [...dates].filter((date) => date >= today).sort();
}

/** Время начала занятий курса в выбранную дату (HH:MM), по возрастанию. */
function getCourseTimes(course, isoDate) {
    return course.start_dates
        .filter((dateTime) => datePart(dateTime) === isoDate)
        .map((dateTime) => dateTime.slice(11, 16))
        .sort();
}

/** Дата окончания курса: дата начала плюс количество недель курса. */
function getCourseEndDate(course, isoDate) {
    const end = parseIsoDate(isoDate);
    end.setDate(end.getDate() + course.total_length * 7);
    return toIsoDate(end);
}

function selectedDate() {
    return current?.kind === 'tutor' ? dateInput.value : dateSelect.value;
}

/** Длительность в часах: для курса — недели × часы в неделю, для репетитора — из поля. */
function orderHours() {
    if (current.kind === 'course') {
        return current.course.total_length * current.course.week_length;
    }
    return Number(hoursInput.value);
}

function selectedExtras() {
    return Object.fromEntries(extraNames.map((name) => [name, form.elements[name].checked]));
}

/** Считает стоимость по текущему состоянию формы; null, если данных пока не хватает. */
function currentPrice() {
    const students = Number(personsInput.value);
    const hours = current ? orderHours() : 0;
    if (!current || !selectedDate() || !timeSelect.value || !(students >= 1) || !(hours >= 1)) {
        return null;
    }
    const isCourse = current.kind === 'course';
    return calculatePrice({
        feePerHour: isCourse ? current.course.course_fee_per_hour : current.tutor.price_per_hour,
        hours,
        date: selectedDate(),
        time: timeSelect.value,
        students,
        hoursPerWeek: isCourse ? current.course.week_length : 0,
        weeks: isCourse ? current.course.total_length : 1,
        extras: selectedExtras(),
    });
}

/** Пересчитывает стоимость и плашки автоматических скидок и надбавок. */
function updateTotal() {
    const price = currentPrice();
    for (const [name, badge] of Object.entries(badges)) {
        badge.classList.toggle('d-none', !price || !price.options[name]);
    }
    totalOutput.textContent = price ? `${price.total.toLocaleString('ru-RU')} ₽` : '0 ₽';
}

function fillTimeSelect(options) {
    const placeholder = new Option('Выберите время', '', true, true);
    placeholder.disabled = true;
    timeSelect.replaceChildren(placeholder, ...options);
    timeSelect.disabled = false;
}

/** После выбора даты открывает выбор времени; для курса показывает дату окончания. */
function onDateChange() {
    if (!current || !selectedDate()) {
        return;
    }
    if (current.kind === 'course') {
        const { course } = current;
        const lessonMinutes = course.week_length * 60;
        fillTimeSelect(getCourseTimes(course, selectedDate()).map((time) => {
            const end = formatTime(timeToMinutes(time) + lessonMinutes);
            return new Option(`${time} – ${end}`, time);
        }));
        const endDate = formatDate(getCourseEndDate(course, selectedDate()));
        durationInput.value = `${course.total_length} нед., до ${endDate}`;
    } else {
        fillTimeSelect(TUTOR_START_HOURS.map((hour) => {
            const time = formatTime(hour * 60);
            return new Option(time, time);
        }));
    }
    updateTotal();
}

/** Показывает поля нужного вида заявки, лишние отключает, чтобы они не мешали проверке. */
function showFieldsFor(kind) {
    const toggle = (selector, active) => {
        document.querySelectorAll(selector).forEach((element) => {
            element.classList.toggle('d-none', !active);
            const controls = element.matches('input, select')
                ? [element]
                : element.querySelectorAll('input, select');
            controls.forEach((control) => {
                control.disabled = !active;
            });
        });
    };
    toggle('.order-course-only', kind === 'course');
    toggle('.order-tutor-only', kind === 'tutor');
    // Время недоступно, пока не выбрана дата
    timeSelect.disabled = true;
}

function resetForm(kind) {
    form.reset();
    form.classList.remove('was-validated');
    idInput.value = '';
    courseIdInput.value = '';
    tutorIdInput.value = '';
    durationInput.value = '';
    const placeholder = new Option('Сначала выберите дату', '', true, true);
    placeholder.disabled = true;
    timeSelect.replaceChildren(placeholder);
    showFieldsFor(kind);
}

/** Открывает окно для оформления заявки на выбранный курс. */
export function openCourseOrder(course) {
    resetForm('course');
    current = { kind: 'course', course };
    modalTitle.textContent = 'Оформление заявки на курс';
    courseIdInput.value = course.id;
    courseNameInput.value = course.name;
    teacherInput.value = course.teacher;

    const dates = getCourseStartDates(course);
    const placeholder = new Option(
        dates.length === 0 ? 'Нет доступных дат начала' : 'Выберите дату',
        '',
        true,
        true,
    );
    placeholder.disabled = true;
    dateSelect.replaceChildren(
        placeholder,
        ...dates.map((date) => new Option(formatDate(date), date)),
    );

    updateTotal();
    bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

/** Открывает окно для оформления занятий с выбранным репетитором. */
export function openTutorOrder(tutor) {
    resetForm('tutor');
    current = { kind: 'tutor', tutor };
    modalTitle.textContent = 'Оформление занятий с репетитором';
    tutorIdInput.value = tutor.id;
    teacherInput.value = tutor.name;
    dateInput.min = toIsoDate(new Date());

    updateTotal();
    bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

/** Тело POST-запроса: заполнено только одно из полей course_id и tutor_id, второе равно 0. */
function buildOrder(price) {
    const isCourse = current.kind === 'course';
    return {
        course_id: isCourse ? current.course.id : 0,
        tutor_id: isCourse ? 0 : current.tutor.id,
        date_start: selectedDate(),
        time_start: timeSelect.value,
        duration: orderHours(),
        persons: Number(personsInput.value),
        price: price.total,
        early_registration: price.options.early,
        group_enrollment: price.options.group,
        intensive_course: price.options.intensive,
        ...selectedExtras(),
    };
}

async function onSubmit(event) {
    event.preventDefault();
    form.classList.add('was-validated');
    const price = currentPrice();
    if (!form.checkValidity() || !price) {
        return;
    }

    submitButton.disabled = true;
    try {
        await createOrder(buildOrder(price));
        bootstrap.Modal.getOrCreateInstance(modalElement).hide();
        showNotification('Заявка успешно оформлена. Посмотреть её можно в личном кабинете.', 'success');
    } catch (error) {
        showNotification(error.message, 'danger');
    } finally {
        submitButton.disabled = false;
    }
}

dateSelect.addEventListener('change', onDateChange);
dateInput.addEventListener('change', onDateChange);
// Любое изменение формы (время, студенты, часы, опции) пересчитывает стоимость
form.addEventListener('input', updateTotal);
form.addEventListener('change', updateTotal);
form.addEventListener('submit', onSubmit);
