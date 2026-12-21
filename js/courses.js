/*
 * Список курсов: загрузка из API и вывод в таблицу #courses-table.
 */
import { getCourses } from './api.js';
import { showNotification } from './notifications.js';
import { levelLabel } from './labels.js';

const tableBody = document.getElementById('courses-table-body');

let courses = [];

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

    const nameCell = createCell(course.name, 'fw-semibold');
    const descriptionCell = document.createElement('td');
    descriptionCell.className = 'd-none d-lg-table-cell';
    const description = document.createElement('div');
    description.className = 'course-description';
    description.textContent = course.description;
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

export function renderCourses(list) {
    if (list.length === 0) {
        showMessageRow('Курсы не найдены');
        return;
    }
    tableBody.replaceChildren(...list.map(createCourseRow));
}

export function getLoadedCourses() {
    return courses;
}

async function loadCourses() {
    try {
        courses = await getCourses();
        renderCourses(courses);
    } catch (error) {
        showMessageRow('Не удалось загрузить курсы', 'text-danger');
        showNotification(error.message, 'danger');
    }
}

loadCourses();
