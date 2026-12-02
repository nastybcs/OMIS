CREATE TABLE IF NOT EXISTS учётные_записи (
  id text PRIMARY KEY, логин text UNIQUE NOT NULL, пароль_hash text NOT NULL,
  роль text NOT NULL, состояние text NOT NULL);
CREATE TABLE IF NOT EXISTS сеансы (
  id text PRIMARY KEY, состояние text NOT NULL, время_создания bigint NOT NULL,
  учётная_запись_id text NOT NULL REFERENCES учётные_записи ON DELETE CASCADE);
-- цели действия без внешних ключей: материал удаляется, а запись в журнале остаётся
CREATE TABLE IF NOT EXISTS админ_действия (
  id text PRIMARY KEY, тип text NOT NULL, причина text NOT NULL, время bigint NOT NULL,
  администратор_id text,
  цель_запись_id text, цель_материал_id text);
CREATE TABLE IF NOT EXISTS видеопроекты (
  id text PRIMARY KEY, название text NOT NULL, ширина int NOT NULL, высота int NOT NULL,
  частота_кадров float8 NOT NULL, автор_id text NOT NULL REFERENCES учётные_записи ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS временные_шкалы (
  id text PRIMARY KEY, длительность float8 NOT NULL,
  проект_id text UNIQUE NOT NULL REFERENCES видеопроекты ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS дорожки (
  id text PRIMARY KEY, тип text NOT NULL, порядок int NOT NULL,
  шкала_id text NOT NULL REFERENCES временные_шкалы ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS медиаматериалы (
  id text PRIMARY KEY, тип text NOT NULL, формат text NOT NULL, расположение_файла text NOT NULL,
  проект_id text NOT NULL REFERENCES видеопроекты ON DELETE CASCADE);
-- медиаматериал_id без внешнего ключа: экспорт сам проверяет «Материалы доступны?»
CREATE TABLE IF NOT EXISTS клипы (
  id text PRIMARY KEY, позиция float8 NOT NULL, начало_обрезки float8 NOT NULL,
  конец_обрезки float8 NOT NULL, громкость float8 NOT NULL, медиаматериал_id text NOT NULL,
  дорожка_id text NOT NULL REFERENCES дорожки ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS текстовые_элементы (
  id text PRIMARY KEY, текст text NOT NULL, позиция float8 NOT NULL, длительность float8 NOT NULL,
  дорожка_id text NOT NULL REFERENCES дорожки ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS переходы (
  id text PRIMARY KEY, тип text NOT NULL, длительность float8 NOT NULL,
  исходный_клип_id text NOT NULL REFERENCES клипы ON DELETE CASCADE,
  следующий_клип_id text NOT NULL REFERENCES клипы ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS экспорты (
  id text PRIMARY KEY, формат text NOT NULL, состояние text NOT NULL, время_создания bigint NOT NULL,
  проект_id text NOT NULL REFERENCES видеопроекты ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS итоговые_видеофайлы (
  id text PRIMARY KEY, формат text NOT NULL, расположение_файла text NOT NULL,
  экспорт_id text UNIQUE NOT NULL REFERENCES экспорты ON DELETE CASCADE);
