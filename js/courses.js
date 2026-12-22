/*
 * Список курсов: загрузка из API и вывод в таблицу #courses-table.
 */
import { getCourses } from './api.js';
import { showNotification } from './notifications.js';
import { levelLabel } from './labels.js';
import { getPageItems, renderPagination } from './pagination.js';
import { openCourseOrder } from './order-form.js';

const tableBody = document.getElementById('courses-table-body');
const paginationList = document.getElementById('courses-pagination');
const searchForm = document.getElementById('courses-search-form');
const searchName = document.getElementById('course-search-name');
const searchLevel = document.getElementById('course-search-level');

let courses = [];
let filteredCourses = [];
let currentPage = 1;
let selectedCourseId = null;
let tooltips = [];

/** Длительность курса в часах: количество недель × часов в неделю. */
export function courseHours(course) {
    return course.total_length * course.week_length;
}

function createCell(text, className = '') {
    const cell = document.createElement('td');
    cell.textContent = text;
    if (className) {
        cell.className = className;
    }
    return cell;
}

function createCourseRow(course) {
    const row = document.createElement('tr');
    row.dataset.courseId = course.id;
    row.classList.toggle('table-active', course.id === selectedCourseId);

    const nameCell = createCell(course.name, 'fw-semibold');
    const descriptionCell = document.createElement('td');
    descriptionCell.className = 'd-none d-lg-table-cell';
    const description = document.createElement('div');
    description.className = 'course-description';
    description.textContent = course.description;
    // Полный текст описания — во всплывающей подсказке (описание в таблице обрезается)
    description.dataset.bsToggle = 'tooltip';
    description.dataset.bsTitle = course.description;
    tooltips.push(new bootstrap.Tooltip(description));
    descriptionCell.append(description);

    const durationCell = createCell(
        `${course.total_length} нед., ${courseHours(course)} ч`,
        'text-nowrap',
    );

    const actionCell = document.createElement('td');
    actionCell.className = 'text-end';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-sm btn-primary text-nowrap';
    button.dataset.courseId = course.id;
    button.textContent = 'Выбрать';
    actionCell.append(button);

    row.append(
        nameCell,
        createCell(levelLabel(course.level)),
        createCell(course.teacher, 'd-none d-md-table-cell'),
        descriptionCell,
        durationCell,
        actionCell,
    );
    return row;
}

function showMessageRow(text, className = 'text-body-secondary') {
    const row = document.createElement('tr');
    const cell = createCell(text, `text-center py-4 ${className}`);
    cell.colSpan = 6;
    row.append(cell);
    tableBody.replaceChildren(row);
}

/** Рисует текущую страницу отфильтрованных курсов и пагинацию. */
function render() {
    // Подсказки удалённых строк нужно убрать, иначе они могут остаться на экране
    tooltips.forEach((tooltip) => tooltip.dispose());
    tooltips = [];

    if (filteredCourses.length === 0) {
        showMessageRow('Курсы не найдены');
    } else {
        tableBody.replaceChildren(...getPageItems(filteredCourses, currentPage).map(createCourseRow));
    }
    renderPagination(paginationList, filteredCourses.length, currentPage, (page) => {
        currentPage = page;
        render();
    });
}

/** Оставляет курсы, подходящие под название и уровень из формы поиска. */
function applyFilters() {
    const name = searchName.value.trim().toLowerCase();
    const level = searchLevel.value;
    filteredCourses = courses.filter((course) => {
        const matchesName = course.name.toLowerCase().includes(name);
        const matchesLevel = level === '' || course.level === level;
        return matchesName && matchesLevel;
    });
    currentPage = 1;
    render();
}

export function getLoadedCourses() {
    return courses;
}

async function loadCourses() {
    try {
        courses = await getCourses();
        applyFilters();
    } catch (error) {
        showMessageRow('Не удалось загрузить курсы', 'text-danger');
        showNotification(error.message, 'danger');
    }
}

/** Подсвечивает строку выбранного курса. */
function selectCourse(id) {
    selectedCourseId = id;
    tableBody.querySelectorAll('tr').forEach((row) => {
        row.classList.toggle('table-active', Number(row.dataset.courseId) === id);
    });
}

tableBody.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-course-id]');
    if (!row) {
        return;
    }
    const id = Number(row.dataset.courseId);
    selectCourse(id);
    // Кнопка «Выбрать» дополнительно открывает окно заявки
    if (event.target.closest('button')) {
        openCourseOrder(courses.find((course) => course.id === id));
    }
});

searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    applyFilters();
});
searchName.addEventListener('input', applyFilters);
searchLevel.addEventListener('change', applyFilters);

loadCourses();
