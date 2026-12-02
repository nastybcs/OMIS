"""IРепозиторий и шесть репозиториев (диаграмма классов модели) поверх PostgreSQL."""
from __future__ import annotations

from abc import ABC, abstractmethod

from .db import все, выполнить, один, транзакция
from .model import *


class IРепозиторий(ABC):
    @abstractmethod
    def найтиПоId(self, id: str): ...

    @abstractmethod
    def сохранить(self, объект) -> None: ...

    @abstractmethod
    def удалить(self, id: str) -> None: ...


def _запись(r) -> УчётнаяЗапись | None:
    return r and УчётнаяЗапись(r["id"], r["логин"], r["пароль_hash"], r["роль"], r["состояние"])


class РепозиторийУчётныхЗаписей(IРепозиторий):
    def найтиПоЛогину(self, логин):
        return _запись(один("SELECT * FROM учётные_записи WHERE логин=%s", логин))

    def найтиПоId(self, id):
        return _запись(один("SELECT * FROM учётные_записи WHERE id=%s", id))

    def получитьВсе(self):
        return [_запись(r) for r in все("SELECT * FROM учётные_записи ORDER BY логин")]

    def сохранить(self, запись: УчётнаяЗапись):
        выполнить("INSERT INTO учётные_записи VALUES (%s,%s,%s,%s,%s) ON CONFLICT (id) DO UPDATE SET "
                  "пароль_hash=excluded.пароль_hash, роль=excluded.роль, состояние=excluded.состояние",
                  запись.id, запись.логин, запись.парольHash, запись.роль, запись.состояние)

    def удалить(self, id):
        выполнить("DELETE FROM учётные_записи WHERE id=%s", id)


def _сеанс(r):
    return r and ПользовательскийСеанс(r["id"], r["состояние"], r["время_создания"], r["учётная_запись_id"])


class РепозиторийСеансов(IРепозиторий):
    def найтиПоId(self, id):
        return _сеанс(один("SELECT * FROM сеансы WHERE id=%s", id))

    def найтиАктивный(self, sessionId):
        return _сеанс(один("SELECT * FROM сеансы WHERE id=%s AND состояние='Активен'", sessionId))

    def сохранить(self, сеанс):
        выполнить(
            "INSERT INTO сеансы VALUES (%s,%s,%s,%s) ON CONFLICT (id) DO UPDATE SET состояние=excluded.состояние",
            сеанс.id, сеанс.состояние, сеанс.времяСоздания, сеанс._учётнаяЗапись)

    def закрыть(self, sessionId):
        выполнить("UPDATE сеансы SET состояние='Закрыт' WHERE id=%s", sessionId)

    def удалить(self, id):
        выполнить("DELETE FROM сеансы WHERE id=%s", id)


def _действие(r):
    return r and АдминистративноеДействие(r["id"], r["тип"], r["причина"], r["время"],
                                          r["цель_запись_id"], r["цель_материал_id"], r["администратор_id"])


class РепозиторийАдмДействий(IРепозиторий):
    def найтиПоId(self, id):
        return _действие(один("SELECT * FROM админ_действия WHERE id=%s", id))

    def сохранить(self, д):
        выполнить("INSERT INTO админ_действия VALUES (%s,%s,%s,%s,%s,%s,%s)",
                          д.id, д.тип, д.причина, д.время, д._администратор, д.цельЗапись, д.цельМатериал)

    def найтиПоАдминистратору(self, adminId):
        return [_действие(r) for r in все(
            "SELECT * FROM админ_действия WHERE администратор_id=%s ORDER BY время DESC", adminId)]

    def удалить(self, id):
        выполнить("DELETE FROM админ_действия WHERE id=%s", id)


class РепозиторийПроектов(IРепозиторий):
    """Сохраняет проект целиком: шкала, дорожки, клипы, тексты, переходы."""

    def найтиПоId(self, projectId):
        with транзакция() as с:
            p = с.execute("SELECT * FROM видеопроекты WHERE id=%s", (projectId,)).fetchone()
            if not p:
                return None
            ш = с.execute("SELECT * FROM временные_шкалы WHERE проект_id=%s", (projectId,)).fetchone()
            дорожки, переходы = [], []
            for d in с.execute("SELECT * FROM дорожки WHERE шкала_id=%s ORDER BY порядок", (ш["id"],)).fetchall():
                клипы = [Клип(k["id"], k["позиция"], k["начало_обрезки"], k["конец_обрезки"], k["громкость"],
                              k["медиаматериал_id"])
                         for k in с.execute("SELECT * FROM клипы WHERE дорожка_id=%s ORDER BY позиция", (d["id"],))]
                тексты = [ТекстовыйЭлемент(t["id"], t["текст"], t["позиция"], t["длительность"])
                          for t in с.execute("SELECT * FROM текстовые_элементы WHERE дорожка_id=%s ORDER BY позиция",
                                             (d["id"],))]
                дорожки.append(Дорожка(d["id"], d["тип"], d["порядок"], клипы, тексты))
            for t in с.execute(
                    "SELECT п.* FROM переходы п JOIN клипы к ON к.id=п.исходный_клип_id "
                    "JOIN дорожки д ON д.id=к.дорожка_id WHERE д.шкала_id=%s", (ш["id"],)):
                переходы.append(Переход(t["id"], t["тип"], t["длительность"],
                                        t["исходный_клип_id"], t["следующий_клип_id"]))
        return Видеопроект(p["id"], p["название"], p["ширина"], p["высота"], p["частота_кадров"],
                           ВременнаяШкала(ш["id"], ш["длительность"], дорожки),
                           _автор=p["автор_id"], _переходы=переходы)

    def найтиПоАвтору(self, authorId):
        return [self.найтиПоId(r["id"]) for r in
                все("SELECT id FROM видеопроекты WHERE автор_id=%s ORDER BY название", authorId)]

    def сохранить(self, проект: Видеопроект):
        ш = проект.временнаяШкала
        with транзакция() as с:
            с.execute(
                "INSERT INTO видеопроекты VALUES (%s,%s,%s,%s,%s,%s) ON CONFLICT (id) DO UPDATE SET "
                "название=excluded.название, ширина=excluded.ширина, высота=excluded.высота, "
                "частота_кадров=excluded.частота_кадров",
                (проект.id, проект.название, проект.ширина, проект.высота, проект.частотаКадров, проект._автор))
            с.execute("DELETE FROM временные_шкалы WHERE проект_id=%s", (проект.id,))
            с.execute("INSERT INTO временные_шкалы VALUES (%s,%s,%s)", (ш.id, ш.длительность, проект.id))
            for d in ш.дорожки:
                с.execute("INSERT INTO дорожки VALUES (%s,%s,%s,%s)", (d.id, d.тип, d.порядок, ш.id))
                for k in d.клипы:
                    с.execute("INSERT INTO клипы VALUES (%s,%s,%s,%s,%s,%s,%s)",
                              (k.id, k.позиция, k.началоОбрезки, k.конецОбрезки, k.громкость,
                               k.медиаматериал, d.id))
                for t in d.текстовыеЭлементы:
                    с.execute("INSERT INTO текстовые_элементы VALUES (%s,%s,%s,%s,%s)",
                              (t.id, t.текст, t.позиция, t.длительность, d.id))
            for п in проект._переходы:
                с.execute("INSERT INTO переходы VALUES (%s,%s,%s,%s,%s)",
                          (п.id, п.тип, п.длительность, п.исходныйКлип, п.следующийКлип))

    def удалить(self, projectId):
        выполнить("DELETE FROM видеопроекты WHERE id=%s", projectId)


def _медиа(r):
    return r and Медиаматериал(r["id"], r["тип"], r["формат"], r["расположение_файла"], r["проект_id"])


class РепозиторийМедиаматериалов(IРепозиторий):
    def найтиПоId(self, mediaId):
        return _медиа(один("SELECT * FROM медиаматериалы WHERE id=%s", mediaId))

    def найтиПоПроекту(self, projectId):
        return [_медиа(r) for r in все("SELECT * FROM медиаматериалы WHERE проект_id=%s ORDER BY id", projectId)]

    def сохранить(self, м):
        выполнить("INSERT INTO медиаматериалы VALUES (%s,%s,%s,%s,%s)",
                  м.id, м.тип, м.формат, м.расположениеФайла, м._проект)

    def удалить(self, mediaId):
        выполнить("DELETE FROM медиаматериалы WHERE id=%s", mediaId)


class РепозиторийЭкспортов(IРепозиторий):
    def _собрать(self, r):
        if not r:
            return None
        f = один("SELECT * FROM итоговые_видеофайлы WHERE экспорт_id=%s", r["id"])
        файл = f and ИтоговыйВидеофайл(f["id"], f["формат"], f["расположение_файла"])
        return Экспорт(r["id"], r["формат"], r["состояние"], r["время_создания"], файл, r["проект_id"])

    def найтиПоId(self, exportId):
        return self._собрать(один("SELECT * FROM экспорты WHERE id=%s", exportId))

    def найтиПоПроекту(self, projectId):
        return [self._собрать(r) for r in все(
            "SELECT * FROM экспорты WHERE проект_id=%s ORDER BY время_создания DESC", projectId)]

    def сохранить(self, э):
        with транзакция() as с:
            с.execute("INSERT INTO экспорты VALUES (%s,%s,%s,%s,%s) ON CONFLICT (id) DO UPDATE SET "
                      "состояние=excluded.состояние",
                      (э.id, э.формат, э.состояние, э.времяСоздания, э._проект))
            if э.итоговыйФайл:
                ф = э.итоговыйФайл
                с.execute("INSERT INTO итоговые_видеофайлы VALUES (%s,%s,%s,%s) ON CONFLICT (экспорт_id) DO NOTHING",
                          (ф.id, ф.формат, ф.расположениеФайла, э.id))

    def удалить(self, id):
        выполнить("DELETE FROM экспорты WHERE id=%s", id)
