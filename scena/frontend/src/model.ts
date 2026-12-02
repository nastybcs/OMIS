// Классы «data» диаграммы модели: только нарисованные атрибуты и роли связей.
// Исключение: список «переходы» у проекта, иначе переходы нечем отдать на клиент.
export type УчётнаяЗапись = { id: string; логин: string; роль: string; состояние: string };
export type Медиаматериал = { id: string; тип: string; формат: string; расположениеФайла: string };
export type Клип = { id: string; позиция: number; началоОбрезки: number; конецОбрезки: number; громкость: number; медиаматериал: string };
export type ТекстовыйЭлемент = { id: string; текст: string; позиция: number; длительность: number };
export type Дорожка = { id: string; тип: string; порядок: number; клипы: Клип[]; текстовыеЭлементы: ТекстовыйЭлемент[] };
export type Переход = { id: string; тип: string; длительность: number; исходныйКлип: string; следующийКлип: string };
export type Видеопроект = { id: string; название: string; ширина: number; высота: number; частотаКадров: number;
  временнаяШкала: { id: string; длительность: number; дорожки: Дорожка[] }; переходы: Переход[] };
export type Экспорт = { id: string; формат: string; состояние: string; времяСоздания: number };
export type Stream = Blob;
