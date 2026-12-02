// Клиентская сторона контроллеров: методы с теми же именами, что на диаграмме, каждый вызывает свой HTTP-маршрут.
import type { Stream, Видеопроект, Медиаматериал, УчётнаяЗапись, Экспорт } from "./model";

// Служебные функции модуля (в интерфейс классов не входят)
let автор = "";
export const сеанс = () => sessionStorage.getItem("sessionId") ?? "";
export const авторСеанса = () => автор;
export const забытьСеанс = () => { автор = ""; sessionStorage.removeItem("sessionId"); };

async function запрос(метод: string, путь: string, тело?: unknown): Promise<Response> {
  const форма = тело instanceof FormData;
  const r = await fetch("/api" + путь, {
    method: метод,
    headers: { "X-Session-Id": сеанс(), ...(тело && !форма ? { "Content-Type": "application/json" } : {}) },
    body: форма ? (тело as FormData) : тело ? JSON.stringify(тело) : undefined,
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Error(e.ошибка ?? `Ошибка сервера (${r.status})`);
  }
  return r;
}
const json = async <T>(метод: string, путь: string, тело?: unknown): Promise<T> => (await запрос(метод, путь, тело)).json();

export class КонтроллерАвторизации {
  зарегистрировать(логин: string, пароль: string) { return json<УчётнаяЗапись>("POST", "/auth/register", { логин, пароль }); }
  async войти(логин: string, пароль: string) {
    const s = await json<УчётнаяЗапись & { sessionId: string }>("POST", "/auth/login", { логин, пароль });
    sessionStorage.setItem("sessionId", s.sessionId);
    автор = s.id;
    return s;
  }
  async проверитьСеанс(sessionId: string) {
    sessionStorage.setItem("sessionId", sessionId);
    автор = (await json<{ id: string }>("GET", "/auth/session")).id;
    return автор;
  }
}

// authorId сервер берёт из сеанса, поэтому в запрос он не передаётся
export class КонтроллерПроектов {
  создатьПроект(_authorId: string, название: string) { return json<Видеопроект>("POST", "/projects", { название }); }
  открытьПроект(_authorId: string, projectId: string) { return json<Видеопроект>("GET", `/projects/${projectId}`); }
  async проверитьДоступ(_authorId: string, projectId: string) { return (await json<{ доступРазрешён: boolean }>("GET", `/projects/${projectId}/access`)).доступРазрешён; }
  async сохранитьПроект(projectId: string) { await запрос("POST", `/projects/${projectId}/save`); }
  async удалитьПроект(_authorId: string, projectId: string) { await запрос("DELETE", `/projects/${projectId}`); }
}

export class КонтроллерМедиаматериалов {
  загрузитьМатериал(projectId: string, файл: File) {
    const f = new FormData();
    f.append("file", файл);
    return json<Медиаматериал>("POST", `/projects/${projectId}/media`, f);
  }
  получитьМатериалы(projectId: string) { return json<Медиаматериал[]>("GET", `/projects/${projectId}/media`); }
  async удалитьМатериал(mediaId: string) { await запрос("DELETE", `/media/${mediaId}`); }
}

const изменить = (projectId: string, путь: string, тело: unknown) => json<Видеопроект>("POST", `/projects/${projectId}/${путь}`, тело);

export class КонтроллерРедактирования {
  применитьОперацию(projectId: string, операция: string) { return изменить(projectId, "operation", { операция }); }
  добавитьКлип(projectId: string, mediaId: string, позиция: number) { return изменить(projectId, "clips", { mediaId, позиция }); }
  обрезатьКлип(projectId: string, clipId: string, начало: number, конец: number) { return изменить(projectId, `clips/${clipId}/trim`, { начало, конец }); }
  разделитьКлип(projectId: string, clipId: string, позиция: number) { return изменить(projectId, `clips/${clipId}/split`, { позиция }); }
  добавитьТекст(projectId: string, текст: string, позиция: number, длительность: number) { return изменить(projectId, "texts", { текст, позиция, длительность }); }
  добавитьПереход(projectId: string, fromClipId: string, toClipId: string, тип: string) { return изменить(projectId, "transitions", { fromClipId, toClipId, тип }); }
}

export class КонтроллерПросмотраЭкспорта {
  async сформироватьПредпросмотр(projectId: string): Promise<Stream> { return (await запрос("GET", `/projects/${projectId}/preview`)).blob(); }
  экспортировать(projectId: string, формат: string) { return json<Экспорт>("POST", `/projects/${projectId}/export`, { формат }); }
  async получитьСтатусЭкспорта(exportId: string) { return (await json<{ состояние: string }>("GET", `/exports/${exportId}/status`)).состояние; }
}

export class КонтроллерАдминистрирования {
  получитьУчётныеЗаписи() { return json<УчётнаяЗапись[]>("GET", "/admin/accounts"); }
  async блокировать(accountId: string, причина: string) { await запрос("POST", `/admin/accounts/${accountId}/block`, { причина }); }
  async разблокировать(accountId: string, причина: string) { await запрос("POST", `/admin/accounts/${accountId}/unblock`, { причина }); }
  async удалитьМедиаматериал(mediaId: string, причина: string) { await запрос("POST", `/admin/media/${mediaId}/delete`, { причина }); }
}
