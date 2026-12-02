"""Диаграмма классов модели, классы «data».

Открытые поля — это атрибуты и роли связей с диаграммы (роль хранит id связанного объекта).
Поля с подчёркиванием — внешние ключи базы данных, они не входят в интерфейс класса.
"""
from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class УчётнаяЗапись:
    id: str
    логин: str
    парольHash: str
    роль: str
    состояние: str
    сеансы: list = field(default_factory=list)


@dataclass
class ПользовательскийСеанс:
    id: str
    состояние: str
    времяСоздания: int
    _учётнаяЗапись: str = ""


@dataclass
class АвторВидеоконтента:
    id: str
    имя: str
    учётнаяЗапись: str = ""
    проекты: list = field(default_factory=list)


@dataclass
class Администратор:
    id: str
    имя: str
    учётнаяЗапись: str = ""
    действия: list = field(default_factory=list)


@dataclass
class АдминистративноеДействие:
    id: str
    тип: str
    причина: str
    время: int
    цельЗапись: str | None = None
    цельМатериал: str | None = None
    _администратор: str | None = None


@dataclass
class Медиаматериал:
    id: str
    тип: str
    формат: str
    расположениеФайла: str
    _проект: str = ""


@dataclass
class Клип:
    id: str
    позиция: float
    началоОбрезки: float
    конецОбрезки: float
    громкость: float
    медиаматериал: str = ""


@dataclass
class ТекстовыйЭлемент:
    id: str
    текст: str
    позиция: float
    длительность: float


@dataclass
class Переход:
    id: str
    тип: str
    длительность: float
    исходныйКлип: str = ""
    следующийКлип: str = ""


@dataclass
class Дорожка:
    id: str
    тип: str
    порядок: int
    клипы: list[Клип] = field(default_factory=list)
    текстовыеЭлементы: list[ТекстовыйЭлемент] = field(default_factory=list)


@dataclass
class ВременнаяШкала:
    id: str
    длительность: float
    дорожки: list[Дорожка] = field(default_factory=list)


@dataclass
class Видеопроект:
    id: str
    название: str
    ширина: int
    высота: int
    частотаКадров: float
    временнаяШкала: ВременнаяШкала = None
    медиаматериалы: list = field(default_factory=list)
    экспорты: list = field(default_factory=list)
    _автор: str = ""
    _переходы: list[Переход] = field(default_factory=list)


@dataclass
class ИтоговыйВидеофайл:
    id: str
    формат: str
    расположениеФайла: str


@dataclass
class Экспорт:
    id: str
    формат: str
    состояние: str
    времяСоздания: int
    итоговыйФайл: ИтоговыйВидеофайл | None = None
    _проект: str = ""
