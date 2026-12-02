"""Функции доступа к PostgreSQL и мелкие помощники (не классы: на диаграммах их нет)."""
import os
import time
import uuid
from contextlib import contextmanager
from pathlib import Path

import psycopg
from psycopg.rows import dict_row


def новый_id() -> str:
    return uuid.uuid4().hex


def сейчас() -> int:
    return int(time.time() * 1000)


@contextmanager
def транзакция():
    dsn = os.getenv("DATABASE_URL", "postgresql://scena:scena@localhost:5432/scena")
    with psycopg.connect(dsn, row_factory=dict_row) as соединение:
        yield соединение


def все(sql, *args):
    with транзакция() as с:
        return с.execute(sql, args).fetchall()


def один(sql, *args):
    with транзакция() as с:
        return с.execute(sql, args).fetchone()


def выполнить(sql, *args):
    with транзакция() as с:
        с.execute(sql, args)


def создать_таблицы():
    with транзакция() as с:
        с.execute((Path(__file__).parent / "schema.sql").read_text(encoding="utf-8"))
