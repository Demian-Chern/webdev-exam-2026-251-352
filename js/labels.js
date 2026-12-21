/* Русские названия уровней: в API они на английском. */
export const LEVEL_LABELS = {
    Beginner: 'Начальный',
    Intermediate: 'Средний',
    Advanced: 'Продвинутый',
};

export function levelLabel(level) {
    return LEVEL_LABELS[level] ?? level;
}
