/*
 * Список репетиторов: загрузка из API, фильтрация в реальном времени
 * и выбор репетитора для заявки.
 */
import { getTutors } from './api.js';
import { showNotification } from './notifications.js';
import { levelLabel } from './labels.js';
import { openTutorOrder } from './order-form.js';

const tableBody = document.getElementById('tutors-table-body');
const filterForm = document.getElementById('tutors-search-form');
const filterLanguage = document.getElementById('tutor-search-language');
const filterLevel = document.getElementById('tutor-search-level');
const filterExperience = document.getElementById('tutor-search-experience');
const orderButton = document.getElementById('tutor-order-button');
const orderHint = document.getElementById('tutor-order-hint');

const COLUMN_COUNT = 7;

let tutors = [];
let selectedTutorId = null;

export function getSelectedTutor() {
    return tutors.find((tutor) => tutor.id === selectedTutorId) ?? null;
}

function createCell(text, className = '') {
    const cell = document.createElement('td');
    cell.textContent = text;
    if (className) {
        cell.className = className;
    }
    return cell;
}

/** В API нет фотографий репетиторов, поэтому вместо фото — круглая заглушка с иконкой. */
function createPhotoCell() {
    const cell = document.createElement('td');
    const photo = document.createElement('div');
    photo.className = 'tutor-photo rounded-circle bg-secondary-subtle text-secondary '
        + 'd-flex align-items-center justify-content-center fs-4';
    photo.setAttribute('aria-hidden', 'true');
    const icon = document.createElement('i');
    icon.className = 'bi bi-person-fill';
    photo.append(icon);
    cell.append(photo);
    return cell;
}

function createTutorRow(tutor) {
    const row = document.createElement('tr');
    row.dataset.tutorId = tutor.id;
    row.classList.toggle('table-active', tutor.id === selectedTutorId);

    const actionCell = document.createElement('td');
    actionCell.className = 'text-end';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-sm btn-primary text-nowrap';
    button.dataset.tutorId = tutor.id;
    button.textContent = 'Выбрать';
    actionCell.append(button);

    row.append(
        createPhotoCell(),
        createCell(tutor.name, 'fw-semibold'),
        createCell(levelLabel(tutor.language_level)),
        createCell(tutor.languages_spoken.join(', '), 'd-none d-md-table-cell'),
        createCell(tutor.work_experience, 'text-nowrap'),
        createCell(tutor.price_per_hour, 'text-nowrap'),
        actionCell,
    );
    return row;
}

function showMessageRow(text, className = 'text-body-secondary') {
    const row = document.createElement('tr');
    const cell = createCell(text, `text-center py-4 ${className}`);
    cell.colSpan = COLUMN_COUNT;
    row.append(cell);
    tableBody.replaceChildren(row);
}

/** Подходит ли репетитор под фильтры: пустое поле фильтром не считается. */
function matchesFilters(tutor) {
    const language = filterLanguage.value;
    const level = filterLevel.value;
    const experience = filterExperience.value.trim();

    if (language !== '' && !tutor.languages_offered.includes(language)) {
        return false;
    }
    if (level !== '' && tutor.language_level !== level) {
        return false;
    }
    if (experience !== '' && tutor.work_experience < Number(experience)) {
        return false;
    }
    return true;
}

function render() {
    const visible = tutors.filter(matchesFilters);
    if (visible.length === 0) {
        showMessageRow('Репетиторы не найдены');
        return;
    }
    tableBody.replaceChildren(...visible.map(createTutorRow));
}

/** Заполняет список языков фильтра языками, которые преподают репетиторы. */
function fillLanguageOptions() {
    const languages = new Set(tutors.flatMap((tutor) => tutor.languages_offered));
    const options = [...languages].sort().map((language) => new Option(language, language));
    filterLanguage.append(...options);
}

function selectTutor(id) {
    selectedTutorId = id;
    tableBody.querySelectorAll('tr').forEach((row) => {
        row.classList.toggle('table-active', Number(row.dataset.tutorId) === id);
    });

    const tutor = getSelectedTutor();
    orderButton.disabled = tutor === null;
    orderHint.textContent = tutor
        ? `Выбран репетитор: ${tutor.name}`
        : 'Сначала выберите репетитора в таблице';
}

async function loadTutors() {
    try {
        tutors = await getTutors();
        fillLanguageOptions();
        render();
    } catch (error) {
        showMessageRow('Не удалось загрузить репетиторов', 'text-danger');
        showNotification(error.message, 'danger');
    }
}

tableBody.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-tutor-id]');
    if (row) {
        selectTutor(Number(row.dataset.tutorId));
    }
});

orderButton.addEventListener('click', () => {
    const tutor = getSelectedTutor();
    if (tutor) {
        openTutorOrder(tutor);
    }
});

// Таблица обновляется сразу при любом изменении полей, кнопки поиска нет
filterForm.addEventListener('submit', (event) => event.preventDefault());
filterLanguage.addEventListener('change', render);
filterLevel.addEventListener('change', render);
filterExperience.addEventListener('input', render);

loadTutors();
