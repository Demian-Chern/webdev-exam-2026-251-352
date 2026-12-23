/*
 * Личный кабинет: таблица заявок с пагинацией и окно «Подробнее».
 */
import { getCourses, getOrders, getTutors } from './api.js';
import { showNotification } from './notifications.js';
import { PAGE_SIZE, getPageCount, getPageItems, renderPagination } from './pagination.js';
import { formatDate, formatTime, getCourseEndDate, timeToMinutes } from './format.js';
import * as pricing from './pricing.js';

const tableBody = document.getElementById('orders-table-body');
const paginationList = document.getElementById('orders-pagination');
const modalElement = document.getElementById('details-modal');
const modalTitle = document.getElementById('details-modal-title');
const detailsList = document.getElementById('details-list');
const optionsList = document.getElementById('details-options');
const totalOutput = document.getElementById('details-total');

let orders = [];
let courses = new Map();
let tutors = new Map();
let currentPage = 1;

const formatPrice = (price) => `${price.toLocaleString('ru-RU')} ₽`;
const percent = (share) => `${share * 100}%`;

function createElement(tag, text = '', className = '') {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = className;
    return element;
}

/** Название курса или имя репетитора: в заявке есть только их id. */
function orderTitle(order) {
    if (order.course_id) {
        return courses.get(order.course_id)?.name ?? `Курс №${order.course_id}`;
    }
    const tutor = tutors.get(order.tutor_id);
    return tutor ? `Репетитор: ${tutor.name}` : `Репетитор №${order.tutor_id}`;
}

/** Порядковый номер заявки в общем списке (не id из базы). */
function orderNumber(order) {
    return orders.indexOf(order) + 1;
}

function createOrderRow(order) {
    const row = document.createElement('tr');

    const actionCell = createElement('td', '', 'text-end');
    const detailsButton = createElement('button', '', 'btn btn-sm btn-outline-primary text-nowrap');
    detailsButton.type = 'button';
    detailsButton.dataset.orderId = order.id;
    detailsButton.dataset.action = 'details';
    const icon = createElement('i', '', 'bi bi-eye me-1');
    icon.setAttribute('aria-hidden', 'true');
    detailsButton.append(icon, 'Подробнее');
    actionCell.append(detailsButton);

    row.append(
        createElement('td', orderNumber(order)),
        createElement('td', orderTitle(order), 'fw-semibold'),
        createElement('td', formatDate(order.date_start), 'd-none d-md-table-cell'),
        createElement('td', formatPrice(order.price), 'd-none d-sm-table-cell text-nowrap'),
        actionCell,
    );
    return row;
}

function showMessageRow(content, className = 'text-body-secondary') {
    const row = document.createElement('tr');
    const cell = createElement('td', '', `text-center py-4 ${className}`);
    cell.colSpan = 5;
    cell.append(...content);
    row.append(cell);
    tableBody.replaceChildren(row);
}

/** Рисует текущую страницу заявок и пагинацию. */
function render() {
    // После удаления последней записи на странице переходим на предыдущую
    currentPage = Math.min(currentPage, getPageCount(orders.length, PAGE_SIZE));

    if (orders.length === 0) {
        const link = createElement('a', 'Выбрать курс или репетитора');
        link.href = 'index.html#courses';
        showMessageRow(['У вас пока нет заявок. ', link]);
    } else {
        tableBody.replaceChildren(...getPageItems(orders, currentPage).map(createOrderRow));
    }
    renderPagination(paginationList, orders.length, currentPage, (page) => {
        currentPage = page;
        render();
    });
}

/** Строки «название — значение» с основными данными заявки. */
function detailRows(order) {
    const course = courses.get(order.course_id);
    const tutor = tutors.get(order.tutor_id);
    const start = order.time_start.slice(0, 5);
    const rows = [];

    if (order.course_id) {
        rows.push(['Курс', orderTitle(order)]);
        if (course) {
            rows.push(['Преподаватель', course.teacher], ['Описание', course.description]);
        }
    } else {
        rows.push(['Репетитор', tutor?.name ?? `№${order.tutor_id}`]);
    }
    rows.push(['Дата начала', formatDate(order.date_start)]);

    // У курса занятие длится week_length часов, у репетитора — все заказанные часы
    const lessonHours = order.course_id ? course?.week_length : order.duration;
    const end = lessonHours ? ` – ${formatTime(timeToMinutes(start) + lessonHours * 60)}` : '';
    rows.push(['Время занятий', `${start}${end}`]);

    if (course) {
        const endDate = formatDate(getCourseEndDate(course, order.date_start));
        rows.push(['Продолжительность', `${course.total_length} нед., до ${endDate}`]);
    }
    rows.push(['Всего часов', order.duration], ['Студентов', order.persons]);
    return rows;
}

/** Применённые к заявке скидки и надбавки: [название, изменение цены, это скидка]. */
function appliedOptions(order) {
    const options = [
        [
            pricing.isWeekendOrHoliday(order.date_start),
            'Выходной или праздничный день', `×${pricing.WEEKEND_MULTIPLIER}`,
        ],
        [
            pricing.morningSurcharge(order.time_start) > 0,
            'Утренние занятия', `+${formatPrice(pricing.MORNING_SURCHARGE)}`,
        ],
        [
            pricing.eveningSurcharge(order.time_start) > 0,
            'Вечерние занятия', `+${formatPrice(pricing.EVENING_SURCHARGE)}`,
        ],
        [order.early_registration, 'Ранняя регистрация', `−${percent(pricing.EARLY_DISCOUNT)}`, true],
        [order.group_enrollment, 'Групповая запись', `−${percent(pricing.GROUP_DISCOUNT)}`, true],
        [order.intensive_course, 'Интенсивный курс', `+${percent(pricing.INTENSIVE_SURCHARGE)}`],
        [
            order.supplementary,
            'Дополнительные учебные материалы',
            `+${formatPrice(pricing.SUPPLEMENTARY_PER_STUDENT)} за студента`,
        ],
        [
            order.personalized,
            'Индивидуальные занятия',
            `+${formatPrice(pricing.PERSONALIZED_PER_WEEK)} за неделю`,
        ],
        [order.excursions, 'Культурные экскурсии', `+${percent(pricing.EXCURSIONS_SURCHARGE)}`],
        [order.assessment, 'Оценка уровня владения языком', `+${formatPrice(pricing.ASSESSMENT_FEE)}`],
        [order.interactive, 'Интерактивная онлайн-платформа', `+${percent(pricing.INTERACTIVE_SURCHARGE)}`],
    ];
    return options.filter(([applied]) => applied).map(([, ...option]) => option);
}

function showDetails(order) {
    modalTitle.textContent = `Заявка №${orderNumber(order)}`;

    detailsList.replaceChildren(...detailRows(order).flatMap(([name, value]) => [
        createElement('dt', name, 'col-sm-5'),
        createElement('dd', value, 'col-sm-7'),
    ]));

    const items = appliedOptions(order).map(([name, change, isDiscount]) => {
        const item = createElement('li', '', 'list-group-item d-flex justify-content-between gap-2');
        const color = isDiscount ? 'text-bg-success' : 'text-bg-warning';
        item.append(
            createElement('span', name),
            createElement('span', change, `badge ${color} align-self-center`),
        );
        return item;
    });
    if (items.length === 0) {
        items.push(createElement('li', 'Нет', 'list-group-item text-body-secondary'));
    }
    optionsList.replaceChildren(...items);

    totalOutput.textContent = formatPrice(order.price);
    bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

async function loadOrders() {
    try {
        const [orderList, courseList, tutorList] = await Promise.all([
            getOrders(),
            getCourses(),
            getTutors(),
        ]);
        orders = orderList;
        courses = new Map(courseList.map((course) => [course.id, course]));
        tutors = new Map(tutorList.map((tutor) => [tutor.id, tutor]));
        render();
    } catch (error) {
        showMessageRow(['Не удалось загрузить заявки'], 'text-danger');
        showNotification(error.message, 'danger');
    }
}

tableBody.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action="details"]');
    if (button) {
        showDetails(orders.find((order) => order.id === Number(button.dataset.orderId)));
    }
});

loadOrders();
