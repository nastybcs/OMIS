"""Сквозная проверка по бизнес-процессам. Нужны запущенные сервер, rq worker, PostgreSQL, Redis, S3."""
import json
import os
import subprocess
import time
import uuid

import pytest
import requests

URL = os.getenv("URL", "http://127.0.0.1:8000") + "/api"


def вызов(метод, путь, s=None, ok=200, **kw):
    r = requests.request(метод, URL + путь, headers={"X-Session-Id": s} if s else {}, timeout=300, **kw)
    assert r.status_code == ok, (путь, r.status_code, r.text[:300])
    return r


def автор():
    логин = "u" + uuid.uuid4().hex[:10]
    данные = {"логин": логин, "пароль": "secret123"}
    вызов("post", "/auth/register", json=данные)
    return данные, вызов("post", "/auth/login", json=данные).json()


@pytest.fixture(scope="module")
def файлы(tmp_path_factory):
    d = tmp_path_factory.mktemp("media")
    def ff(*a):
        subprocess.run(["ffmpeg", "-v", "error", "-y", *a], check=True)
    ff("-f", "lavfi", "-i", "testsrc=s=320x240:d=4", "-f", "lavfi", "-i", "sine=d=4", "-shortest", str(d / "a.mp4"))
    ff("-f", "lavfi", "-i", "sine=f=300:d=3", str(d / "voice.wav"))
    ff("-f", "lavfi", "-i", "color=red:s=200x200", "-frames:v", "1", str(d / "pic.png"))
    (d / "bad.txt").write_text("x")
    (d / "fake.mp4").write_text("#EXTM3U\nfile:///etc/passwd\n")
    return d


def test_все_сценарии(файлы, tmp_path):
    # 1. регистрация и вход
    данные, user = автор()
    s = user["sessionId"]
    assert user["роль"] == "Автор"
    вызов("post", "/auth/register", json=данные, ok=400)
    вызов("post", "/auth/login", json={**данные, "пароль": "wrong!!"}, ok=403)

    # 2. создание и редактирование
    p = вызов("post", "/projects", s, json={"название": "Ролик"}).json()
    pid = p["id"]
    base = f"/projects/{pid}"
    def op(**o):
        return вызов("post", base + "/operation", s, json={"операция": json.dumps(o)}).json()
    op(тип="параметрыВидео", ширина=640, высота=360, частотаКадров=30)

    def загрузить(имя, ok=200):
        with open(файлы / имя, "rb") as f:
            return вызов("post", base + "/media", s, ok=ok, files={"file": (имя, f)}).json()
    загрузить("bad.txt", 400)
    загрузить("fake.mp4", 400)
    v, a, i = загрузить("a.mp4"), загрузить("voice.wav"), загрузить("pic.png")
    assert (v["тип"], a["тип"], i["тип"]) == ("видео", "аудио", "изображение")

    def клип(m, поз):
        return вызов("post", base + "/clips", s, json={"mediaId": m["id"], "позиция": поз}).json()
    p = клип(v, 0)
    first = p["временнаяШкала"]["дорожки"][0]["клипы"][0]["id"]
    p = вызов("post", f"{base}/clips/{first}/trim", s, json={"начало": 0.5, "конец": 3.5}).json()
    p = вызов("post", f"{base}/clips/{first}/split", s, json={"позиция": 1.5}).json()
    клип(i, 3)
    клип(a, 1)
    c = p["временнаяШкала"]["дорожки"][0]["клипы"]
    вызов("post", base + "/transitions", s,
          json={"fromClipId": c[0]["id"], "toClipId": c[1]["id"], "тип": "растворение"})
    вызов("post", base + "/texts", s, json={"текст": "Привет: 100% 'мир'", "позиция": 0, "длительность": 2})
    op(тип="громкость", clipId=first, значение=0.5)
    вызов("post", base + "/save", s, json={})
    p = вызов("get", base, s).json()
    assert p["временнаяШкала"]["длительность"] == 8.0
    assert len(p["переходы"]) == 1
    assert len(вызов("get", base + "/preview", s).content) > 1000

    # чужой автор не видит проект
    чужой = автор()[1]["sessionId"]
    вызов("get", base, чужой, ok=403)
    вызов("get", base + "/preview", чужой, ok=403)
    вызов("delete", f"/media/{v['id']}", чужой, ok=403)

    # 3. экспорт
    def экспорт(формат):
        e = вызов("post", base + "/export", s, json={"формат": формат}).json()
        for _ in range(200):
            st = вызов("get", f"/exports/{e['id']}/status", s).json()
            if st["состояние"] != "В обработке":
                return e["id"], st
            time.sleep(0.5)
        pytest.fail("экспорт не завершился")
    for формат in ("mp4", "webm", "mov"):
        eid, st = экспорт(формат)
        assert st["состояние"] == "Завершён", st
    вызов("get", f"/exports/{eid}/status", чужой, ok=403)

    # 4. администрирование
    adm = вызов("post", "/auth/login", json={"логин": "admin_01", "пароль": os.environ["ADMIN_PASSWORD"]}).json()
    a_s = adm["sessionId"]
    вызов("get", "/admin/accounts", s, ok=403)
    вызов("post", f"/admin/accounts/{user['id']}/block", s, ok=403, json={"причина": "x"})
    вызов("post", f"/admin/accounts/{user['id']}/block", a_s, ok=400, json={"причина": " "})
    вызов("post", f"/admin/accounts/{user['id']}/block", a_s, json={"причина": "спам"})
    вызов("get", base, s, ok=403)
    вызов("post", "/auth/login", json=данные, ok=403)
    вызов("post", f"/admin/accounts/{user['id']}/unblock", a_s, json={"причина": "ошибка"})
    вызов("post", f"/admin/media/{v['id']}/delete", a_s, json={"причина": "нарушение"})

    # экспорт после удаления материала: статус «Ошибка» и причина
    s = вызов("post", "/auth/login", json=данные).json()["sessionId"]
    _, st = экспорт("mp4")
    assert st["состояние"] == "Ошибка"
    вызов("delete", base, s)
