// Шесть окон: состояния из диаграммы состояний, вид — по макетам.
// Там, где по диаграмме классов данных взять неоткуда, показаны образцы с самого макета.
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { сеанс } from "./controllers";
import type { Клип, ТекстовыйЭлемент } from "./model";
import { at, T, ГРАДИЕНТЫ, время, точка, Выпадающее, Окно, Диалог, Логотип, Шапка, Боковое,
  type P, type Меню, type Запрос, type Пункт } from "./ui";
import { выйти, перейти, хранилище } from "./views";

const ФОРМАТЫ_КАДРА = [["Full HD", 1920, 1080, "16:9"], ["Quad HD", 2560, 1440, "16:9"], ["Vertical", 1080, 1920, "9:16"]] as const;
const круг = (x: number, y: number, d: number, фон: string): CSSProperties => at(x, y, d, d, { borderRadius: "50%", background: фон });
const Играть = ({ x, y, d, onClick }: { x: number; y: number; d: number; onClick?: () => void }) => (
  <button aria-label="Предпросмотр" onClick={onClick} style={{ ...круг(x, y, d, "#ffffffe8"), color: "#3157f6", fontSize: d * 0.3 }}>▶</button>
);

export function UI_Авторизация({ п, с }: P) {
  const [логин, setЛогин] = useState("");
  const [пароль, setПароль] = useState("");
  const [помощь, setПомощь] = useState(false);
  return (<>
    <div style={{ ...круг(450, 480, 480, "#e2e4fe") }} />
    <div style={at(0, 0, 790, 900, { overflow: "hidden", background: "linear-gradient(140deg,#1c3278 5%,#2a4cc8 65%,#3a55f5)" })}>
      <div style={круг(-80, -60, 340, "#2a70b02e")} /><div style={круг(495, 35, 190, "#ffffff10")} /><div style={круг(450, 480, 480, "#ffffff0b")} />
    </div>
    <Логотип x={62} y={54} />
    <div style={at(12, 67, 78, 14, { background: "#fff", clipPath: "polygon(0 100%,12% 55%,80% 0,100% 0,88% 50%,100% 100%)" })} />
    <T x={116} y={74} size={22} bold c="#fff">SCENA</T>
    <T x={62} y={216} size={45} bold c="#fff">Создавай видео,</T>
    <T x={62} y={270} size={45} bold c="#fff">которые хочется смотреть.</T>
    <T x={62} y={330} size={17} c="#c5d6ff">Все проекты, материалы и экспорт — в одном рабочем пространстве.</T>
    <div style={at(76, 455, 560, 254, { background: "#ffffff14", borderRadius: 20 })} />
    <div style={at(94, 473, 524, 218, { background: "#0c1532", borderRadius: 18 })} />
    <div style={at(116, 496, 300, 170, { background: ГРАДИЕНТЫ[0], borderRadius: 14 })} />
    <div style={{ ...круг(232, 547, 68, "#ffffffe0"), color: "#3157f6", textAlign: "center", lineHeight: "70px", fontSize: 20 }}>▶</div>
    <div style={at(438, 496, 156, 46, { background: "#1c2440", border: "1px solid #2c3658", borderRadius: 12 })} />
    <T x={454} y={520} size={12} bold c="#fff">00:12 / 01:48</T>
    {[[556, 96, "#25b7f2"], [594, 122, "#7359f5"], [632, 70, "#5578ff"]].map(([y, w, c]) => (
      <div key={y} style={at(438, y as number, 156, 18, { background: "#1c2440", borderRadius: 9 })}>
        <div style={at(0, 0, w as number, 18, { background: c as string, borderRadius: 9 })} /></div>))}
    <T x={62} y={773} size={14} bold c="#c5d6ff">Умный монтаж • Быстрый экспорт • Облачные проекты</T>

    <div className="card" style={at(890, 120, 430, 650)} />
    <T x={940} y={186} size={30} bold>Добро пожаловать</T>
    <T x={940} y={221} c="#75819d">Войдите в своё рабочее пространство</T>
    <form onSubmit={(e) => { e.preventDefault(); п.авторизация.войти(логин, пароль); }} style={at(0, 0)}>
      <T x={940} y={282} size={12} bold c="#75819d">Логин</T>
      <input className="field" name="login" aria-label="Логин" value={логин} onChange={(e) => setЛогин(e.target.value)} style={at(940, 298, 330, 50)} />
      <T x={940} y={384} size={12} bold c="#75819d">Пароль</T>
      <input className="field" name="password" aria-label="Пароль" type="password" value={пароль} onChange={(e) => setПароль(e.target.value)} style={at(940, 400, 330, 50)} />
      <button className="btn primary" disabled={с.занято} style={at(940, 500, 330, 46)}>Войти</button>
      <button type="button" className="btn" disabled={с.занято} onClick={() => п.авторизация.зарегистрироваться(логин, пароль)} style={at(940, 562, 330, 46)}>Создать аккаунт</button>
    </form>
    <div style={at(940, 637, 330, 1, { background: "#e2e8f8" })} />
    <button onClick={() => setПомощь(true)} style={at(1030, 666, 150, 22, { color: "#3157f6", fontWeight: 700, fontSize: 12 })}>Нужна помощь?</button>
    {помощь && <Окно заголовок="Помощь" закрыть={() => setПомощь(false)}>
      <p>Логин: 3–32 символа. Пароль: не короче 6 символов.</p>
      <p>Чтобы зарегистрироваться, заполните оба поля и нажмите «Создать аккаунт».</p>
      <p>Если учётная запись заблокирована, обратитесь к администратору.</p></Окно>}
  </>);
}

const ничего = () => {};

/** Шапка и боковое меню окон автора. Пункты без методов на диаграмме ничего не делают. */
function Каркас({ с, путь, активный }: P & { путь: string; активный: string }) {
  const [меню, setМеню] = useState<Меню>(null);
  return (<>
    <Шапка путь={путь} логин={с.логин} меню={() => setМеню({ x: 1180, y: 60, пункты: [["Выход", выйти]] })} />
    <Боковое заголовок="РАБОЧАЯ ОБЛАСТЬ" активный={активный} пункты={[
      ["Проекты", "папка", () => перейти("Проекты")], ["Медиатека", "медиа", ничего],
      ["Экспорты", "экспорт", ничего], ["Настройки", "настройки", ничего]]} />
    <Выпадающее меню={меню} закрыть={() => setМеню(null)} />
  </>);
}

// образцы с макета «Мои проекты»
const ОБРАЗЦЫ = [
  { название: "Путешествие по миру", подпись: "5 минут назад • 1920×1080", полоса: 166 },
  { название: "Трейлер проекта", подпись: "Вчера • 1920×1080", полоса: 102 },
  { название: "Гайд по монтажу", подпись: "3 дня назад • 2560×1440", полоса: 209 },
];

export function UI_Проекты({ п, с }: P) {
  const [поиск, setПоиск] = useState("");
  const [прокрутка, setПрокрутка] = useState(0);
  const новый = () => перейти("СозданиеПроекта");
  const карточки = [
    ...с.проекты.map((p, i) => ({ id: p.id, название: p.название, подпись: `только что • ${p.ширина}×${p.высота}`, полоса: ОБРАЗЦЫ[i % 3].полоса })),
    ...ОБРАЗЦЫ.slice(с.проекты.length).map((о) => ({ ...о, id: "" })),
  ].filter((к) => к.название.toLowerCase().includes(поиск.toLowerCase()));
  const страницы = Math.max(1, Math.ceil(карточки.length / 3));
  const стр = Math.min(прокрутка, страницы - 1);
  const открыть = (id: string) => id ? п.проекты.открытьПроект(сеанс(), id)
    : п.проекты.показатьСообщение("Это образец с макета, а не настоящий проект");
  return (<>
    <Каркас п={п} с={с} путь="Проекты / Моя студия" активный="Проекты" />
    <T x={278} y={117} size={32} bold>Мои проекты</T>
    <T x={278} y={153} c="#75819d">Продолжите монтаж или начните новую историю.</T>
    <button className="btn primary" onClick={новый} style={at(1160, 110, 220, 46)}>＋ Новый проект</button>
    <input className="field" aria-label="Найти проект" placeholder="⌕ Найти проект..." value={поиск}
      onChange={(e) => { setПоиск(e.target.value); setПрокрутка(0); }} style={at(278, 196, 570, 48, { paddingLeft: 26 })} />
    <div className="pill" style={at(872, 204, 118, 32, { background: "#e0e7ff", color: "#3157f6" })}><i />12 проектов</div>
    <div className="pill" style={at(1004, 204, 118, 32, { background: "#e0f3fd", color: "#25b7f2" })}><i />3 экспорта</div>
    <div onWheel={(e) => setПрокрутка(Math.max(0, Math.min(страницы - 1, стр + Math.sign(e.deltaY))))} style={at(270, 275, 1080, 260)}>
      {карточки.slice(стр * 3, стр * 3 + 3).map((к, i) => (
        <article className="card project" key={к.id || к.название} onClick={() => открыть(к.id)} style={at(8 + i * 358, 7, 336, 246, { cursor: "pointer" })}>
          <div style={at(16, 16, 304, 134, { background: ГРАДИЕНТЫ[i % 3], borderRadius: 16 })}>
            <div style={{ ...круг(257, 17, 26, "#ffffffe0"), color: "#3157f6", fontSize: 8, lineHeight: "27px", textAlign: "center" }}>▶</div>
            <div style={at(18, 90, 268, 8, { background: "#ffffff60", borderRadius: 4 })}>
              <div style={at(0, 0, к.полоса, 8, { background: "#fff", borderRadius: 4 })} /></div>
          </div>
          <div style={at(18, 165, 300, 28, { fontSize: 17, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis" })}>{к.название}</div>
          <T x={18} y={207} size={12} c="#75819d">{к.подпись}</T>
          {к.id && <button className="del btn red" aria-label="Удалить проект" onClick={(e) => { e.stopPropagation(); if (confirm(`Удалить «${к.название}»?`)) п.проекты.удалитьПроект(к.id); }}
            style={at(290, 200, 30, 30)}>✕</button>}
        </article>))}
    </div>
    {страницы > 1 && <>
      <button aria-label="Предыдущие" onClick={() => setПрокрутка(Math.max(0, стр - 1))} style={at(244, 388, 28, 40, { color: "#3157f6", fontSize: 26 })}>‹</button>
      <button aria-label="Следующие" onClick={() => setПрокрутка(Math.min(страницы - 1, стр + 1))} style={at(1340, 388, 28, 40, { color: "#3157f6", fontSize: 26 })}>›</button></>}
    <div className="card" onClick={новый} style={at(278, 560, 336, 214, { background: "#eef8ff", cursor: "pointer" })}>
      <div style={at(26, 26, 54, 54, { background: "#fff", borderRadius: 16, color: "#3157f6", fontSize: 26, textAlign: "center", lineHeight: "52px" })}>＋</div>
      <T x={26} y={118} size={17} bold>Создать новый проект</T>
      <T x={26} y={148} size={12} c="#75819d">Пустой проект или шаблон</T>
    </div>
    <div className="card" style={at(636, 560, 694, 214)} />
    <T x={664} y={595} bold>Недавняя активность</T>
    {([["#25b7f2", "Экспорт «Путешествие по миру» — 72%", "2 мин"], ["#27b481", "Автосохранение проекта завершено", "8 мин"]] as const).map(([цвет, текст, когда], i) => (
      <div key={текст} style={at(664, 630 + i * 62, 638, 40, { borderBottom: i === 0 ? "1px solid #e8edf9" : undefined })}>
        <div style={круг(1, 7, 14, цвет)} /><div style={at(30, 5, 470, 20, { fontSize: 13, fontWeight: 700 })}>{текст}</div>
        <T x={516} y={15} size={11} c="#75819d">{когда}</T>
      </div>))}
  </>);
}

export function UI_СозданиеПроекта({ п, с }: P) {
  const [название, setНазвание] = useState("Мой новый ролик");
  const [формат, setФормат] = useState(0);
  const [fps, setFps] = useState(60);
  const [авто, setАвто] = useState(true);
  const создать = async () => {
    if (!название.trim()) return п.проекты.показатьОшибка("Укажите название проекта");
    хранилище.изменить({ автосохранение: авто });
    await п.проекты.создатьПроект(название);
    const p = хранилище.получить().проект;
    const [, ширина, высота] = ФОРМАТЫ_КАДРА[формат];
    if (p) await п.редактор.применитьОперацию(p.id, JSON.stringify({ тип: "параметрыВидео", ширина, высота, частотаКадров: fps }));
  };
  const шаг = (x: number, n: number) => (
    <div style={{ ...круг(x, 226, 36, n === 1 ? "#3157f6" : "#eaf0ff"), color: n === 1 ? "#fff" : "#3157f6", fontSize: 12, fontWeight: 700, textAlign: "center", lineHeight: "38px" }}>{n}</div>);
  return (<>
    <Каркас п={п} с={с} путь="Проекты / Новый проект" активный="Проекты" />
    <T x={278} y={113} size={32} bold>Новый проект</T>
    <T x={278} y={149} c="#75819d">Пара минут — и монтажная область готова.</T>
    <div className="card" style={at(278, 196, 1050, 600)} />
    <div style={at(344, 243, 216, 3, { background: "#3157f6" })} /><div style={at(596, 243, 216, 3, { background: "#dde4f5" })} />
    {шаг(308, 1)}{шаг(560, 2)}{шаг(812, 3)}
    <T x={306} y={286} size={22} bold>Основные параметры</T>
    <T x={306} y={330} size={12} bold c="#75819d">Название проекта</T>
    <input className="field" aria-label="Название проекта" value={название} onChange={(e) => setНазвание(e.target.value)} style={at(306, 346, 994, 50)} />
    <T x={306} y={434} size={12} bold c="#75819d">Формат кадра</T>
    {ФОРМАТЫ_КАДРА.map(([имя, ш, в, стороны], i) => (
      <button key={имя} className={`opt ${i === формат ? "on" : ""}`} onClick={() => setФормат(i)} style={at(306 + i * 322, 454, i === 2 ? 350 : 306, 104, { textAlign: "left" })}>
        <T x={23} y={27} size={17} bold>{имя}</T><T x={23} y={59} size={13} c="#75819d">{ш} × {в} • {стороны}</T>
        {i === формат && <span style={{ ...круг(261, 11, 20, "#3157f6"), color: "#fff", fontSize: 10, textAlign: "center", lineHeight: "21px" }}>✓</span>}
      </button>))}
    <T x={306} y={600} size={12} bold c="#75819d">Частота кадров</T>
    {[30, 60].map((x, i) => (
      <button key={x} className={`opt b ${x === fps ? "on" : ""}`} onClick={() => setFps(x)} style={at(306 + i * 186, 620, 170, 50, { color: x === fps ? "#3157f6" : "#15285a", fontSize: 14 })}>{x} FPS</button>))}
    <T x={710} y={600} size={12} bold c="#75819d">Автосохранение</T>
    <button className="opt" role="switch" aria-checked={авто} onClick={() => setАвто(!авто)} style={at(710, 620, 256, 50, { textAlign: "left" })}>
      <T x={21} y={25} bold>Каждые 2 минуты</T>
      <span style={at(207, 13, 34, 22, { borderRadius: 11, background: авто ? "#27b481" : "#cbd3e6" })}><span style={круг(авто ? 15 : 3, 3, 16, "#fff")} /></span>
    </button>
    <button className="btn" onClick={() => перейти("Проекты")} style={at(1000, 716, 138, 46)}>Отмена</button>
    <button className="btn primary" disabled={с.занято} onClick={создать} style={at(1154, 716, 146, 46)}>Создать</button>
  </>);
}

type Элемент = { id: string; x: number; дл: number; подпись: string; фон: string; цвет?: string; клип?: Клип; текст?: ТекстовыйЭлемент };

export function UI_Редактор({ п, с }: P) {
  const p = с.проект!;
  const [выбран, setВыбран] = useState("");
  const [головка, setГоловка] = useState(0);
  const [меню, setМеню] = useState<Меню>(null);
  const [запрос, setЗапрос] = useState<Запрос>(null);
  const [свойства, setСвойства] = useState({ Масштаб: 0.585, Прозрачность: 0.805 });  // только внешний вид
  const видео = useRef<HTMLVideoElement>(null);
  const файл = useRef<HTMLInputElement>(null);
  const дорожка = (тип: string) => p.временнаяШкала.дорожки.find((d) => d.тип === тип)!;
  const клипы = p.временнаяШкала.дорожки.flatMap((d) => d.клипы);
  const клип = клипы.find((k) => k.id === выбран);
  // имени файла у Медиаматериала на диаграмме нет
  const названия = new Map(с.материалы.map((m, i) => [m.id, `${m.тип}_${i + 1}.${m.формат}`]));
  const имя = (id: string) => названия.get(id) ?? "материал удалён";
  const операция = (о: object) => п.редактор.применитьОперацию(p.id, JSON.stringify(о));
  const всего = p.временнаяШкала.длительность;
  const шкала = Math.max(33, всего + 3);
  const пкс = 1222 / шкала; // 00:00 на макете в x=190
  const X = (сек: number) => 182 + сек * пкс;
  const кПозиции = (сек: number) => { setГоловка(сек); if (видео.current) видео.current.currentTime = сек; };

  useEffect(() => {
    п.редактор.контроллерМатериалов.получитьМатериалы(p.id)
      .then((все) => все.forEach((m) => п.редактор.показатьМатериал(m)))
      .catch((e: Error) => п.редактор.показатьОшибка(e.message));
  }, [p.id]);
  useEffect(() => {
    if (!с.автосохранение) return;
    const t = setInterval(() => п.проекты.сохранитьПроект(p.id), 120_000);
    return () => clearInterval(t);
  }, [p.id, с.автосохранение]);

  const сохранитьИВыйти = async () => { await п.проекты.сохранитьПроект(p.id); перейти("Проекты"); };
  const экспорт = () => перейти("Экспорт");
  const предпросмотр = () => п.редактор.предварительныйПросмотр(p.id);
  const добавитьТекст = (позиция: number) => setЗапрос({ заголовок: "Добавить текст", поля: [["текст", "Текст", ""], ["дл", "Длительность, с", "3"]],
    готово: (v) => операция({ тип: "текст", текст: v.текст, позиция, длительность: +v.дл }) });
  const менюПроекта = (e: MouseEvent) => setМеню({ ...точка(e), пункты: [
    ["Сохранить проект", () => п.проекты.сохранитьПроект(p.id)], ["Предпросмотр", предпросмотр], ["Экспортировать…", экспорт],
    ["Добавить текст…", () => добавитьТекст(головка)],
    ["Переименовать…", () => setЗапрос({ заголовок: "Переименовать проект", поля: [["название", "Название", p.название]], готово: (v) => операция({ тип: "переименовать", название: v.название }) })],
    ["Вернуться к проектам", сохранитьИВыйти]] });

  const обрезать = (k: Клип) => setЗапрос({ заголовок: "Обрезать клип", поля: [["начало", "Начало в исходном файле, с", String(k.началоОбрезки)], ["конец", "Конец, с", String(k.конецОбрезки)]],
    готово: (v) => операция({ тип: "обрезать", clipId: k.id, начало: +v.начало, конец: +v.конец }) });
  const разделить = (k: Клип) => операция({ тип: "разделить", clipId: k.id, позиция: головка });

  const менюКлипа = (e: MouseEvent, k: Клип) => {
    e.preventDefault(); e.stopPropagation(); setВыбран(k.id);
    const следующий = p.временнаяШкала.дорожки.find((d) => d.клипы.some((x) => x.id === k.id))!.клипы.find((x) => x.позиция > k.позиция);
    const число = (заголовок: string, значение: number, готово: (x: number) => void) =>
      () => setЗапрос({ заголовок, поля: [["x", заголовок, String(значение)]], готово: (v) => готово(+v.x) });
    const переход = (вид: string): Пункт => [`Переход «${вид}»`, () => операция({ тип: "переход", fromClipId: k.id, toClipId: следующий!.id, вид })];
    setМеню({ ...точка(e), пункты: [
      ["Разделить по позиции", () => разделить(k)], ["Обрезать…", () => обрезать(k)],
      ["Громкость (0–2)…", число("Громкость (0–2)", k.громкость, (x) => операция({ тип: "громкость", clipId: k.id, значение: x }))],
      ...(следующий ? [переход("растворение"), переход("затемнение")] : []),
      ["Удалить клип", () => операция({ тип: "удалить", id: k.id })]] });
  };

  const бросить = (e: React.DragEvent) => {
    e.preventDefault();
    const позиция = Math.max(0, Math.round(((точка(e).x - 182) / пкс) * 10) / 10);
    const m = e.dataTransfer.getData("media"), k = e.dataTransfer.getData("clip");
    if (m) операция({ тип: "добавитьКлип", mediaId: m, позиция });
    if (k) операция({ тип: "переместить", clipId: k, позиция: Math.max(0, позиция - Number(e.dataTransfer.getData("dx")) / пкс) });
  };

  const цветаВидео = ["#3157f6", "#7359f5", "#5578ff"];
  const изКлипа = (k: Клип, i: number, цвета: string[], цвет?: string): Элемент =>
    ({ id: k.id, x: k.позиция, дл: k.конецОбрезки - k.началоОбрезки, подпись: имя(k.медиаматериал), фон: цвета[i % цвета.length], цвет, клип: k });
  const эффекты: Элемент[] = [
    ...дорожка("текст").текстовыеЭлементы.map((t) => ({ id: t.id, x: t.позиция, дл: t.длительность, подпись: `Текст · ${t.текст}`, фон: "#7359f5", текст: t })),
    ...p.переходы.map((t) => {
      const k = клипы.find((x) => x.id === t.следующийКлип)!;
      return { id: t.id, x: k.позиция, дл: t.длительность, подпись: `Переход · ${t.тип}`, фон: "#5578ff" };
    }),
  ];
  const строки: [string, number, Элемент[]][] = [
    ["V1 ВИДЕО", 686, дорожка("видео").клипы.map((k, i) => изКлипа(k, i, цветаВидео))],
    ["A1 АУДИО", 746, дорожка("аудио").клипы.map((k, i) => изКлипа(k, i, ["#25b7f2", "#6fd3f4"], "#15285a"))],
    ["FX ЭФФЕКТЫ", 806, эффекты],
  ];
  const ползунок = (подпись: keyof typeof свойства, y: number, цвет: string) => (<>
    <T x={1172} y={y} size={11} bold c="#75819d">{подпись}</T>
    <input type="range" className="range" aria-label={подпись} min={0} max={1} step={0.005} value={свойства[подпись]}
      onChange={(e) => setСвойства({ ...свойства, [подпись]: +e.target.value })}
      style={{ ...at(1172, y + 14, 236, 20), "--c": цвет, "--p": `${свойства[подпись] * 100}%` } as CSSProperties} />
  </>);
  const длинаПлеера = всего || 0;

  return (<>
    <Шапка логин={с.логин} меню={менюПроекта} путь={<>
      <button onClick={сохранитьИВыйти} style={{ position: "static", fontWeight: 700 }}>Проекты</button> /{" "}
      <button onClick={менюПроекта} style={{ position: "static", fontWeight: 700 }}>{p.название}</button></>} />

    <div style={at(0, 72, 229, 544, { background: "#fff", borderRight: "1px solid #e8edf9" })} />
    <T x={24} y={103} size={16} bold>Медиатека</T>
    <button className="btn" onClick={() => файл.current!.click()} style={at(24, 128, 180, 42)}>＋ Загрузить</button>
    <input ref={файл} type="file" hidden accept="video/*,audio/*,image/*" onChange={async (e) => {
      const f = e.target.files?.[0]; e.target.value = ""; if (f) await п.редактор.загрузитьМатериал(p.id, f);
    }} />
    <div style={at(24, 192, 180, 420, { overflowY: "auto", overflowX: "hidden" })}>
      {с.материалы.map((m, i) => {
        const активен = клип?.медиаматериал === m.id;
        const добавить = () => операция({ тип: "добавитьКлип", mediaId: m.id, позиция: головка });
        return (
          <div key={m.id} className="media" draggable title="Двойной щелчок или перетаскивание — на шкалу"
            onDragStart={(e) => e.dataTransfer.setData("media", m.id)} onDoubleClick={добавить}
            onContextMenu={(e) => { e.preventDefault(); setМеню({ ...точка(e), пункты: [["Добавить на шкалу", добавить]] }); }}
            style={at(0, i * 84, 180, 70, { borderRadius: 14, cursor: "grab", background: активен ? "#eef8ff" : "#fff", border: `1px solid ${активен ? "#eef8ff" : "#e2e8f8"}` })}>
            <div style={at(9, 9, 64, 50, { borderRadius: 10, background: m.тип === "аудио" ? "#ffd887" : ГРАДИЕНТЫ[i % 2] })} />
            <div style={at(83, 20, 94, 18, { fontSize: 12, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis" })}>{имя(m.id)}</div>
            <T x={83} y={47} size={10} c="#75819d">{m.тип}</T>
          </div>);
      })}
    </div>

    <div style={at(250, 94, 874, 500, { background: "#0c1532", borderRadius: 18 })} />
    {с.предпросмотр
      ? <video ref={видео} className="player" src={с.предпросмотр} autoPlay style={at(278, 120, 818, 432)}
          onTimeUpdate={(e) => setГоловка(e.currentTarget.currentTime)}
          onClick={(e) => (e.currentTarget.paused ? e.currentTarget.play() : e.currentTarget.pause())} />
      : <><div style={at(278, 120, 818, 432, { background: ГРАДИЕНТЫ[0], borderRadius: 12 })} /><Играть x={643} y={292} d={88} onClick={предпросмотр} /></>}
    <T x={278} y={573} size={11} bold c="#dfe6ff">{время(головка, p.частотаКадров)}</T>
    <input type="range" className="range" aria-label="Позиция воспроизведения" min={0} max={длинаПлеера || 1} step={0.1} value={Math.min(головка, длинаПлеера || 1)}
      onChange={(e) => кПозиции(+e.target.value)}
      style={{ ...at(512, 561, 350, 20), "--c": "#25b7f2", "--t": "#fff", "--bg": "#2a334d", "--p": `${(Math.min(головка, длинаПлеера) / (длинаПлеера || 1)) * 100}%` } as CSSProperties} />
    <T x={1041} y={573} size={11} bold c="#dfe6ff">{время(всего, p.частотаКадров)}</T>

    <div style={at(1146, 72, 294, 544, { background: "#fff", borderLeft: "1px solid #e8edf9" })} />
    <T x={1172} y={103} size={16} bold>Свойства</T>
    <div style={at(1172, 136, 244, 20, { fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis" })}>{клип ? имя(клип.медиаматериал) : "Клип не выбран"}</div>
    {ползунок("Масштаб", 190, "#3157f6")}
    {ползунок("Прозрачность", 254, "#25b7f2")}
    <button className="btn" disabled={!клип} onClick={() => клип && разделить(клип)} style={at(1172, 326, 236, 46)}>Разделить</button>
    <button className="btn" disabled={!клип} onClick={() => клип && обрезать(клип)} style={at(1172, 386, 236, 46)}>Обрезать</button>

    <div style={at(0, 616, 1440, 284, { background: "#17213f" })} />
    <T x={24} y={646} size={11} bold c="#93abeb">ТАЙМЛАЙН</T>
    {[0, 1, 2, 3].map((i) => {
      const t = (i * 10 * Math.max(1, Math.ceil(шкала / 40)));
      return t <= шкала && <T key={i} x={190 + t * пкс} y={655} size={10} c="#8794b8">{`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`}</T>;
    })}
    <div style={at(190, 667, 1222, 1, { background: "#34415f" })} onClick={(e) => кПозиции(Math.max(0, Math.min(всего, (точка(e).x - 190) / пкс)))} />
    {строки.map(([подпись, y, элементы]) => (
      <div key={подпись} style={at(0, 0)}>
        <T x={24} y={y + 22} size={11} bold c="#c5d0ee">{подпись}</T>
        <div className="lane" data-track={подпись} onDragOver={(e) => e.preventDefault()} onDrop={бросить}
          onClick={(e) => кПозиции(Math.max(0, Math.min(всего, (точка(e).x - 182) / пкс)))}
          onContextMenu={(e) => { e.preventDefault(); const сек = Math.max(0, (точка(e).x - 182) / пкс);
            setМеню({ ...точка(e), пункты: [["Добавить текст здесь…", () => добавитьТекст(Math.round(сек * 10) / 10)]] }); }}
          style={at(170, y, 1240, 52, { background: "#101a33", border: "1px solid #2c3a60", borderRadius: 10 })} />
        {элементы.map((э) => (
          <button key={э.id} className={`clip ${э.клип?.id === выбран ? "sel" : ""}`} title={э.подпись}
            draggable={!!э.клип} onDragOver={(e) => e.preventDefault()} onDrop={бросить}
            onDragStart={(e) => { e.dataTransfer.setData("clip", э.id); e.dataTransfer.setData("dx", String(точка(e).x - X(э.x))); }}
            onClick={(e) => { if (э.клип) { setВыбран(э.клип.id); кПозиции(Math.min(всего, Math.max(0, (точка(e).x - 182) / пкс))); } }}
            onContextMenu={(e) => {
              if (э.клип) return менюКлипа(e, э.клип);
              e.preventDefault();
              setМеню({ ...точка(e), пункты: [[э.текст ? "Удалить текст" : "Удалить переход", () => операция({ тип: "удалить", id: э.id })]] });
            }}
            style={at(X(э.x), y + 9, Math.max(14, э.дл * пкс - 8), 34, { background: э.фон, color: э.цвет })}>{э.подпись}</button>))}
      </div>))}
    <div style={at(X(головка), 668, 2, 190, { background: головка ? "#fff9" : "transparent", pointerEvents: "none" })} />
    <Выпадающее меню={меню} закрыть={() => setМеню(null)} />
    <Диалог запрос={запрос} закрыть={() => setЗапрос(null)} />
  </>);
}

export function UI_Экспорт({ п, с }: P) {
  const p = с.проект!;
  const [формат, setФормат] = useState("mp4");
  const [имяФайла, setИмяФайла] = useState(`${p.название}.mp4`);  // на экспорт не влияет
  const нод = (a: number, b: number): number => (b ? нод(b, a % b) : a);
  const г = нод(p.ширина, p.высота);
  const сменитьФормат = (x: string) => { setФормат(x); setИмяФайла(имяФайла.replace(/\.(mp4|mov|webm)$/i, "") + "." + x); };
  return (<>
    <Каркас п={п} с={с} путь="Редактор / Экспорт" активный="Экспорты" />
    <T x={278} y={113} size={32} bold>Экспорт видео</T>
    <T x={278} y={149} c="#75819d">Проверьте результат и подготовьте финальный файл.</T>
    <div className="card" style={at(278, 196, 560, 590)} />
    <T x={306} y={229} bold>Предпросмотр</T>
    <div style={at(306, 258, 504, 316, { background: "#0c1532", borderRadius: 16 })} />
    {с.предпросмотр ? <video className="player" src={с.предпросмотр} controls style={at(326, 278, 464, 276)} />
      : <><div style={at(326, 278, 464, 276, { background: ГРАДИЕНТЫ[0], borderRadius: 12 })} /><Играть x={522} y={380} d={72} onClick={() => п.редактор.предварительныйПросмотр(p.id)} /></>}
    <T x={306} y={606} size={17} bold>{p.название}</T>
    <T x={306} y={636} size={12} c="#75819d">{время(p.временнаяШкала.длительность, p.частотаКадров)} • {p.ширина / г}:{p.высота / г} • Stereo</T>
    <div className="pill" style={at(306, 682, 140, 32, { background: "#e8f8f0", color: "#27b481" })}><i />Автосохранено</div>

    <div className="card" style={at(866, 196, 462, 590)} />
    <T x={896} y={229} bold>Параметры файла</T>
    <T x={896} y={270} size={12} bold c="#75819d">Формат</T>
    <select className="field" aria-label="Формат" value={формат} onChange={(e) => сменитьФормат(e.target.value)} style={at(896, 286, 402, 50)}>
      <option value="mp4">MP4 · H.264</option><option value="mov">MOV · H.264</option><option value="webm">WebM · VP9</option></select>
    <T x={896} y={358} size={12} bold c="#75819d">Разрешение</T>
    <select className="field" aria-label="Разрешение" style={at(896, 374, 402, 50)}>
      <option>{p.ширина} × {p.высота}</option></select>
    <T x={896} y={446} size={12} bold c="#75819d">Имя файла</T>
    <input className="field" aria-label="Имя файла" value={имяФайла} onChange={(e) => setИмяФайла(e.target.value)} style={at(896, 462, 402, 50)} />
    {/* прогресса у Экспорта на диаграмме нет: полоса и подписи — образец с макета */}
    <T x={896} y={562} size={12} bold>Экспорт 72%</T>
    <div style={at(896, 584, 402, 14, { background: "#eaf0ff", borderRadius: 7 })}>
      <div style={at(0, 0, 289, 14, { background: "linear-gradient(90deg,#3157f6,#25b7f2)", borderRadius: 7 })} /></div>
    <T x={896} y={616} size={11} c="#75819d">Осталось около 18 секунд</T>
    <button className="btn" onClick={() => перейти("Редактор")} style={at(896, 692, 150, 46)}>Отменить</button>
    <button className="btn primary" disabled={с.занято} onClick={() => п.экспорт.экспортировать(p.id, формат)} style={at(1062, 692, 236, 46)}>Экспортировать</button>
  </>);
}

// образцы с макета: списка всех материалов и чтения журнала на диаграмме нет
const МАТЕРИАЛЫ = [["portal_test.mp4", "18 МБ • video_editor"], ["voice_raw.wav", "4 МБ • creator_19"]] as const;

export function UI_Администрирование({ п, с }: P) {
  const [меню, setМеню] = useState<Меню>(null);
  const [запрос, setЗапрос] = useState<Запрос>(null);
  const а = п.администрирование;
  const спросить = (заголовок: string, готово: (причина: string) => void) =>
    setЗапрос({ заголовок, поля: [["причина", "Причина (обязательно)", ""]], готово: (v) => готово(v.причина) });
  useEffect(() => { а.показатьУчётныеЗаписи(); }, []);
  const цвета = ["#3157f6", "#25b7f2", "#7359f5"];
  return (<>
    <Шапка путь="Администрирование" логин={с.логин} меню={() => setМеню({ x: 1180, y: 60, пункты: [["Выход", выйти]] })} />
    <Боковое заголовок="АДМИНИСТРИРОВАНИЕ" активный="Аккаунты" пункты={[
      ["Аккаунты", "люди", () => а.показатьУчётныеЗаписи()], ["Медиаматериалы", "медиа", ничего], ["Журнал", "настройки", ничего]]} />
    <T x={278} y={113} size={32} bold>Панель администратора</T>
    <T x={278} y={149} c="#75819d">Управление пользователями и медиаматериалами.</T>
    <div className="pill" style={at(1120, 112, 120, 32, { background: "#e0f3f0", color: "#27b481" })}><i />Система online</div>

    <div className="card" style={at(278, 198, 662, 590)} />
    <T x={306} y={232} size={16} bold>Учётные записи</T>
    <div style={at(306, 268, 606, 44, { background: "#eaf0ff", borderRadius: 12 })} />
    {([[324, "Пользователь"], [550, "Роль"], [674, "Статус"], [820, "Действие"]] as const).map(([x, t]) => <T key={t} x={x} y={292} size={11} bold c="#75819d">{t}</T>)}
    <div style={at(306, 312, 606, 460, { overflowY: "auto", overflowX: "hidden" })}>
      {[...с.учётныеЗаписи].sort((a, b) => Number(a.роль === "Администратор") - Number(b.роль === "Администратор") || a.логин.localeCompare(b.логин)).map((u, i) => {
        const админ = u.роль === "Администратор", активна = u.состояние === "Активна";
        return (
          <div key={u.id} className="account" data-login={u.логин} style={at(0, i * 66, 606, 66)}>
            <div style={{ ...круг(6, 15, 36, цвета[i % 3]), color: "#fff", fontSize: 11, fontWeight: 700, textAlign: "center", lineHeight: "38px" }}>{u.логин[0].toUpperCase()}</div>
            <div style={at(54, 24, 180, 20, { fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis" })}>{u.логин}</div>
            <T x={244} y={34} size={12}>{админ ? "Админ" : "Автор"}</T>
            <div style={at(368, 17, 100, 30, { borderRadius: 15, textAlign: "center", lineHeight: "31px", fontSize: 11, fontWeight: 700,
              background: активна ? "#e8f8f0" : "#fdeef0", color: активна ? "#27b481" : "#ed5c69" })}>{активна ? "Активен" : "Блок."}</div>
            {админ ? <T x={541} y={33} c="#75819d">—</T>
              : <button className={`btn ${активна ? "red" : ""}`} style={at(500, 14, 96, 38)} onClick={() =>
                  спросить(`${активна ? "Блокировать" : "Разблокировать"} ${u.логин}`, (r) => (активна ? а.блокировать(u.id, r) : а.разблокировать(u.id, r)))}>{активна ? "Блок." : "Разбл."}</button>}
            <div style={at(0, 57, 606, 1, { background: "#e8edf9" })} />
          </div>);
      })}
    </div>

    <div className="card" style={at(968, 198, 360, 590)} />
    <T x={994} y={232} size={16} bold>Модерация медиа</T>
    {МАТЕРИАЛЫ.map(([название, подпись], i) => (
      <div key={название} className="media" style={at(994, 276 + i * 132, 308, 112, { background: "#eef8ff", borderRadius: 14 })}>
        <div style={at(12, 12, 86, 88, { borderRadius: 12, background: ГРАДИЕНТЫ[i + 1] })} />
        <div style={at(114, 24, 184, 20, { fontSize: 12, fontWeight: 700 })}>{название}</div>
        <T x={114} y={57} size={10} c="#75819d">{подпись}</T>
        <button className="btn red" onClick={() => спросить(`Удалить «${название}»`, (r) => а.удалитьМедиаматериал(название, r))} style={at(114, 74, 176, 30)}>Удалить</button>
      </div>))}
    <div style={at(994, 553, 308, 1, { background: "#e8edf9" })} />
    <T x={994} y={586} size={11} bold c="#75819d">Последнее действие</T>
    <T x={994} y={616} size={12} bold>Разблокирован video_editor</T>
    <T x={994} y={642} size={10} c="#75819d">2 минуты назад</T>

    <Выпадающее меню={меню} закрыть={() => setМеню(null)} />
    <Диалог запрос={запрос} закрыть={() => setЗапрос(null)} />
  </>);
}
