"""Точка входа: Приложение <<main>> и КонфигураторПриложения.

HTTP-маршруты повторяют методы контроллеров один к одному.
"""
from __future__ import annotations

import os
import sys
from dataclasses import asdict

import uvicorn
from fastapi import Body, Depends, FastAPI, File, Header, UploadFile
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from .controllers import _hash
from .db import новый_id
from .infrastructure import КонтейнерЗависимостей
from .model import УчётнаяЗапись

КОДЫ = {ValueError: 400, PermissionError: 403, LookupError: 404}


def _json(объект):
    """Наружу не выходят служебные поля с подчёркиванием, кроме переходов проекта."""
    d = {k: v for k, v in asdict(объект).items() if not k.startswith("_")}
    if hasattr(объект, "_переходы"):
        d["переходы"] = [asdict(п) for п in объект._переходы]
    return d


class КонфигураторПриложения:
    def настроитьЗависимости(self, контейнер: КонтейнерЗависимостей) -> None:
        self.контейнер = контейнер
        контейнер.собратьПриложение()

    def создатьКонтроллеры(self) -> list:
        ф = self.контейнер.фабрикаКонтроллеров
        return [ф.создатьКонтроллерАвторизации(), ф.создатьКонтроллерПроектов(),
                ф.создатьКонтроллерМедиаматериалов(), ф.создатьКонтроллерРедактирования(),
                ф.создатьКонтроллерПросмотраЭкспорта(), ф.создатьКонтроллерАдминистрирования()]

    def создатьПредставления(self) -> list:
        return []  # представления создаются на клиенте (ФабрикаПредставлений)

    def связатьКомпоненты(self) -> None:
        # администратор создаётся при первом запуске: регистрация создаёт только авторов
        записи = self.контейнер.фабрикаРепозиториев.создатьРепозиторийУчётныхЗаписей()
        логин, пароль = os.getenv("ADMIN_LOGIN", "admin_01"), os.getenv("ADMIN_PASSWORD")
        if пароль and not записи.найтиПоЛогину(логин):
            записи.сохранить(УчётнаяЗапись(новый_id(), логин, _hash(пароль), "Администратор", "Активна"))


class Приложение:
    def __init__(self):
        self.контейнер = КонтейнерЗависимостей()
        self.конфигуратор = КонфигураторПриложения()
        self.конфигуратор.настроитьЗависимости(self.контейнер)
        (self.контроллерАвторизации, self.контроллерПроектов, self.контроллерМедиаматериалов,
         self.контроллерРедактирования, self.контроллерПросмотраЭкспорта,
         self.контроллерАдминистрирования) = self.конфигуратор.создатьКонтроллеры()
        self.представления = self.конфигуратор.создатьПредставления()
        self.конфигуратор.связатьКомпоненты()
        self._сервер: uvicorn.Server | None = None
        self._web = _маршруты(self)

    def запустить(self) -> None:
        self._сервер = uvicorn.Server(uvicorn.Config(self._web, host=os.getenv("HOST", "127.0.0.1"),
                                                    port=int(os.getenv("PORT", "8000"))))
        self._сервер.run()

    def остановить(self) -> None:
        if self._сервер:
            self._сервер.should_exit = True

    @staticmethod
    def main(args: list[str]) -> None:
        Приложение().запустить()


def _маршруты(приложение: Приложение) -> FastAPI:
    web = FastAPI(title="SCENA")
    auth, projects = приложение.контроллерАвторизации, приложение.контроллерПроектов
    media, edit = приложение.контроллерМедиаматериалов, приложение.контроллерРедактирования
    export, admin = приложение.контроллерПросмотраЭкспорта, приложение.контроллерАдминистрирования
    р = приложение.контейнер.фабрикаРепозиториев
    записи, сеансы = р.создатьРепозиторийУчётныхЗаписей(), р.создатьРепозиторийСеансов()
    экспорты, материалы = р.создатьРепозиторийЭкспортов(), р.создатьРепозиторийМедиаматериалов()

    def ошибка(_, e: Exception):
        код = next(k for тип, k in КОДЫ.items() if isinstance(e, тип))
        return JSONResponse({"ошибка": str(e)}, status_code=код)

    for тип in КОДЫ:
        web.add_exception_handler(тип, ошибка)

    # ---- проверки доступа (проверитьСеанс / проверитьДоступ)
    def пользователь(sessionId: str = Header("", alias="X-Session-Id")):
        id = auth.проверитьСеанс(sessionId)
        запись = записи.найтиПоId(id)
        return id, запись

    def автор(п=Depends(пользователь)) -> str:
        if п[1].роль != "Автор":
            raise PermissionError("Доступно только автору")
        return п[0]

    def администратор(п=Depends(пользователь)):
        if п[1].роль != "Администратор":
            raise PermissionError("Нужны права администратора")
        return п[0]

    def проект(projectId: str, authorId: str = Depends(автор)) -> str:
        if not projects.проверитьДоступ(authorId, projectId):
            raise PermissionError("Нет доступа к проекту")
        return projectId

    def экспорт_автора(exportId: str, authorId: str = Depends(автор)):
        э = экспорты.найтиПоId(exportId)
        if not э or not projects.проверитьДоступ(authorId, э._проект):
            raise PermissionError("Нет доступа к экспорту")
        return э

    def учётная(з):  # парольHash наружу не отдаётся
        return {"id": з.id, "логин": з.логин, "роль": з.роль, "состояние": з.состояние}

    # ---- КонтроллерАвторизации
    @web.post("/api/auth/register")
    def register(логин: str = Body(...), пароль: str = Body(...)):
        return учётная(auth.зарегистрировать(логин, пароль))

    @web.post("/api/auth/login")
    def login(логин: str = Body(...), пароль: str = Body(...)):
        сеанс = auth.войти(логин, пароль)
        return {"sessionId": сеанс.id, **учётная(записи.найтиПоId(сеанс._учётнаяЗапись))}

    @web.get("/api/auth/session")
    def session(sessionId: str = Header("", alias="X-Session-Id")):
        return {"id": auth.проверитьСеанс(sessionId)}

    # ---- КонтроллерПроектов
    @web.post("/api/projects")
    def project_create(название: str = Body(..., embed=True), authorId: str = Depends(автор)):
        return _json(projects.создатьПроект(authorId, название))

    @web.get("/api/projects/{projectId}")
    def project_open(projectId: str, authorId: str = Depends(автор)):
        return _json(projects.открытьПроект(authorId, projectId))

    @web.get("/api/projects/{projectId}/access")
    def project_access(projectId: str, authorId: str = Depends(автор)):
        return {"доступРазрешён": projects.проверитьДоступ(authorId, projectId)}

    @web.post("/api/projects/{projectId}/save")
    def project_save(projectId: str = Depends(проект)):
        projects.сохранитьПроект(projectId)
        return {}

    @web.delete("/api/projects/{projectId}")
    def project_delete(projectId: str, authorId: str = Depends(автор)):
        projects.удалитьПроект(authorId, projectId)
        return {}

    # ---- КонтроллерМедиаматериалов
    @web.post("/api/projects/{projectId}/media")
    def media_upload(projectId: str = Depends(проект), файл: UploadFile = File(..., alias="file")):
        return _json(media.загрузитьМатериал(projectId, файл))

    @web.get("/api/projects/{projectId}/media")
    def media_list(projectId: str = Depends(проект)):
        return [_json(x) for x in media.получитьМатериалы(projectId)]

    @web.delete("/api/media/{mediaId}")
    def media_delete(mediaId: str, authorId: str = Depends(автор)):
        м = материалы.найтиПоId(mediaId)
        if not м or not projects.проверитьДоступ(authorId, м._проект):
            raise PermissionError("Нет доступа к материалу")
        media.удалитьМатериал(mediaId)
        return {}

    # ---- КонтроллерРедактирования
    @web.post("/api/projects/{projectId}/operation")
    def op(операция: str = Body(..., embed=True), projectId: str = Depends(проект)):
        return _json(edit.применитьОперацию(projectId, операция))

    @web.post("/api/projects/{projectId}/clips")
    def clip_add(mediaId: str = Body(...), позиция: float = Body(...), projectId: str = Depends(проект)):
        return _json(edit.добавитьКлип(projectId, mediaId, позиция))

    @web.post("/api/projects/{projectId}/clips/{clipId}/trim")
    def clip_trim(clipId: str, начало: float = Body(...), конец: float = Body(...),
                  projectId: str = Depends(проект)):
        return _json(edit.обрезатьКлип(projectId, clipId, начало, конец))

    @web.post("/api/projects/{projectId}/clips/{clipId}/split")
    def clip_split(clipId: str, позиция: float = Body(..., embed=True), projectId: str = Depends(проект)):
        return _json(edit.разделитьКлип(projectId, clipId, позиция))

    @web.post("/api/projects/{projectId}/texts")
    def text_add(текст: str = Body(...), позиция: float = Body(...), длительность: float = Body(...),
                 projectId: str = Depends(проект)):
        return _json(edit.добавитьТекст(projectId, текст, позиция, длительность))

    @web.post("/api/projects/{projectId}/transitions")
    def transition_add(fromClipId: str = Body(...), toClipId: str = Body(...), тип: str = Body(...),
                       projectId: str = Depends(проект)):
        return _json(edit.добавитьПереход(projectId, fromClipId, toClipId, тип))

    # ---- КонтроллерПросмотраЭкспорта
    @web.get("/api/projects/{projectId}/preview")
    def preview(projectId: str = Depends(проект)):
        return Response(export.сформироватьПредпросмотр(projectId).read(), media_type="video/mp4")

    @web.post("/api/projects/{projectId}/export")
    def export_start(формат: str = Body(..., embed=True), projectId: str = Depends(проект)):
        return _json(export.экспортировать(projectId, формат))

    @web.get("/api/exports/{exportId}/status")
    def export_status(э=Depends(экспорт_автора)):
        return {"состояние": export.получитьСтатусЭкспорта(э.id)}

    # ---- КонтроллерАдминистрирования
    @web.get("/api/admin/accounts")
    def accounts(_=Depends(администратор)):
        return [учётная(з) for з in admin.получитьУчётныеЗаписи()]

    @web.post("/api/admin/accounts/{accountId}/block")
    def block(accountId: str, причина: str = Body(..., embed=True), _=Depends(администратор)):
        admin.блокировать(accountId, причина)
        return {}

    @web.post("/api/admin/accounts/{accountId}/unblock")
    def unblock(accountId: str, причина: str = Body(..., embed=True), _=Depends(администратор)):
        admin.разблокировать(accountId, причина)
        return {}

    @web.post("/api/admin/media/{mediaId}/delete")
    def admin_delete(mediaId: str, причина: str = Body(..., embed=True), _=Depends(администратор)):
        admin.удалитьМедиаматериал(mediaId, причина)
        return {}

    статика = os.getenv("STATIC_DIR", os.path.join(os.path.dirname(__file__), "../../frontend/dist"))
    if os.path.isdir(статика):
        web.mount("/", StaticFiles(directory=статика, html=True))
    return web


if __name__ == "__main__":
    Приложение.main(sys.argv)
