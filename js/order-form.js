/*
 * Модальное окно заявки. Пока умеет открываться для курса:
 * заполняет данные курса и список дат начала из start_dates.
 */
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

/** Дата без времени в формате YYYY-MM-DD из строки API вида 2026-12-01T09:00:00. */
function datePart(dateTime) {
    return dateTime.slice(0, 10);
}

/** 2026-12-01 → 01.12.2026 */
function formatDate(isoDate) {
    const [year, month, day] = isoDate.split('-');
    return `${day}.${month}.${year}`;
}

function todayIso() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
}

/** Уникальные даты начала курса, которые ещё не прошли, по возрастанию. */
export function getCourseStartDates(course) {
    const today = todayIso();
    const dates = new Set(course.start_dates.map(datePart));
    return [...dates].filter((date) => date >= today).sort();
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
}

/** Открывает окно для оформления заявки на выбранный курс. */
export function openCourseOrder(course) {
    resetForm();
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
