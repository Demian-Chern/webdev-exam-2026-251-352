/*
 * Модальное окно заявки. Пока умеет открываться для курса:
 * заполняет данные курса, список дат и времени, считает стоимость.
 */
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
const timeSelect = document.getElementById('order-time');
const durationInput = document.getElementById('order-duration');
const personsInput = document.getElementById('order-persons');
const totalOutput = document.getElementById('order-total');
const badges = {
    early: document.getElementById('order-badge-early'),
    group: document.getElementById('order-badge-group'),
    intensive: document.getElementById('order-badge-intensive'),
};

// Курс, для которого открыто окно
let currentCourse = null;

/** Дата без времени в формате YYYY-MM-DD из строки API вида 2026-12-01T09:00:00. */
function datePart(dateTime) {
    return dateTime.slice(0, 10);
}

/** 2026-12-01 → 01.12.2026 */
function formatDate(isoDate) {
    const [year, month, day] = isoDate.split('-');
    return `${day}.${month}.${year}`;
}

/** Уникальные даты начала курса, которые ещё не прошли, по возрастанию. */
export function getCourseStartDates(course) {
    const today = toIsoDate(new Date());
    const dates = new Set(course.start_dates.map(datePart));
    return [...dates].filter((date) => date >= today).sort();
}

/** 9 и 2 → «09:00»; hour может быть дробным (минуты). */
function formatTime(totalMinutes) {
    const hours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
    const minutes = String(totalMinutes % 60).padStart(2, '0');
    return `${hours}:${minutes}`;
}

function timeToMinutes(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
}

/** Время начала занятий в выбранную дату (HH:MM), по возрастанию. */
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

/** Пересчитывает стоимость и плашки автоматических скидок и надбавок. */
function updateTotal() {
    const students = Number(personsInput.value);
    const ready = currentCourse && dateSelect.value && timeSelect.value && students >= 1;
    if (!ready) {
        Object.values(badges).forEach((badge) => badge.classList.add('d-none'));
        totalOutput.textContent = '0 ₽';
        return;
    }

    const { total, options } = calculatePrice({
        feePerHour: currentCourse.course_fee_per_hour,
        hours: currentCourse.total_length * currentCourse.week_length,
        date: dateSelect.value,
        time: timeSelect.value,
        students,
        hoursPerWeek: currentCourse.week_length,
    });
    for (const [name, badge] of Object.entries(badges)) {
        badge.classList.toggle('d-none', !options[name]);
    }
    totalOutput.textContent = `${total.toLocaleString('ru-RU')} ₽`;
}

/** После выбора даты открывает выбор времени и показывает дату окончания курса. */
function onDateChange() {
    const times = getCourseTimes(currentCourse, dateSelect.value);
    const lessonMinutes = currentCourse.week_length * 60;
    const placeholder = new Option('Выберите время', '', true, true);
    placeholder.disabled = true;
    timeSelect.replaceChildren(
        placeholder,
        ...times.map((time) => {
            const end = formatTime(timeToMinutes(time) + lessonMinutes);
            return new Option(`${time} – ${end}`, time);
        }),
    );
    timeSelect.disabled = false;

    const endDate = formatDate(getCourseEndDate(currentCourse, dateSelect.value));
    durationInput.value = `${currentCourse.total_length} нед., до ${endDate}`;
    updateTotal();
}

function showFieldsFor(kind) {
    document.querySelectorAll('.order-course-only').forEach((element) => {
        element.classList.toggle('d-none', kind !== 'course');
    });
    document.querySelectorAll('.order-tutor-only').forEach((element) => {
        element.classList.toggle('d-none', kind !== 'tutor');
    });
}

function resetForm() {
    form.reset();
    form.classList.remove('was-validated');
    idInput.value = '';
    courseIdInput.value = '';
    tutorIdInput.value = '';
    timeSelect.replaceChildren(new Option('Сначала выберите дату', '', true, true));
    timeSelect.options[0].disabled = true;
    timeSelect.disabled = true;
    durationInput.value = '';
    currentCourse = null;
    updateTotal();
}

/** Открывает окно для оформления заявки на выбранный курс. */
export function openCourseOrder(course) {
    resetForm();
    currentCourse = course;
    showFieldsFor('course');
    modalTitle.textContent = 'Оформление заявки на курс';
    courseIdInput.value = course.id;
    courseNameInput.value = course.name;
    teacherInput.value = course.teacher;

    const placeholder = new Option('Выберите дату', '', true, true);
    placeholder.disabled = true;
    const dates = getCourseStartDates(course);
    dateSelect.replaceChildren(
        placeholder,
        ...dates.map((date) => new Option(formatDate(date), date)),
    );
    if (dates.length === 0) {
        placeholder.textContent = 'Нет доступных дат начала';
    }

    bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

dateSelect.addEventListener('change', onDateChange);
timeSelect.addEventListener('change', updateTotal);
personsInput.addEventListener('input', updateTotal);
