// Общие элементы макетов. Все координаты — пиксели макета 1440×900.
import { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { Представления } from "./infrastructure";
import { хранилище, type Состояние } from "./views";

export type P = { п: Представления; с: Состояние };

export const at = (x: number, y: number, w?: number, h?: number, s: CSSProperties = {}): CSSProperties =>
  ({ left: x, top: y, width: w, height: h, ...s });

/** Строка текста: x — левый край, y — середина строки. */
export const T = ({ x, y, size = 14, c, bold, children, onClick }: { x: number; y: number; size?: number; c?: string;
  bold?: boolean; children: ReactNode; onClick?: (e: MouseEvent) => void }) => (
  <div onClick={onClick} style={{ left: x, top: y - size, height: size * 2, lineHeight: `${size * 2}px`, fontSize: size,
    color: c, fontWeight: bold ? 700 : 400, cursor: onClick ? "pointer" : undefined }}>{children}</div>
);

export const ГРАДИЕНТЫ = ["linear-gradient(150deg,#66c9ff,#6e7bff 50%,#9d6cf5)", "linear-gradient(150deg,#7359f5,#38c1f2)",
  "linear-gradient(150deg,#3157f6,#25b7f2)"];

export const время = (x: number, fps = 30) => {
  const k = Math.round(x * fps);
  const два = (n: number) => String(n).padStart(2, "0");
  return `${два(Math.floor(k / fps / 60))}:${два(Math.floor(k / fps) % 60)}:${два(Math.floor(k % fps))}`;
};
export const коротко = (x: number) => `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
/** Холст 1440×900, подогнанный под окно. */
export function Холст({ с, children }: { с: Состояние; children: ReactNode }) {
  const размер = () => Math.min(innerWidth / 1440, innerHeight / 900);
  const [к, setК] = useState(размер);
  useEffect(() => { const f = () => setК(размер()); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  useEffect(() => {
    if (!с.сообщение && !с.ошибка) return;
    const t = setTimeout(() => хранилище.изменить({ сообщение: "", ошибка: "" }), 5000);
    return () => clearTimeout(t);
  }, [с.сообщение, с.ошибка]);
  return (
    <div className="stage" style={{ transform: `scale(${к})`, left: (innerWidth - 1440 * к) / 2, top: (innerHeight - 900 * к) / 2 }}>
      {children}
      {с.ошибка && <div className="toast err" role="alert">{с.ошибка}</div>}
      {с.сообщение && <div className="toast">{с.сообщение}</div>}
    </div>
  );
}

export type Пункт = [string, () => void];
export type Меню = { x: number; y: number; пункты: Пункт[] } | null;

/** Позиция указателя в координатах макета. */
export const точка = (e: MouseEvent) => {
  const r = (e.currentTarget as HTMLElement).closest(".stage")!.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * 1440) / r.width, y: ((e.clientY - r.top) * 900) / r.height };
};

export function Выпадающее({ меню, закрыть }: { меню: Меню; закрыть: () => void }) {
  if (!меню) return null;
  return (<>
    <div style={{ inset: 0, zIndex: 19 }} onClick={закрыть} onContextMenu={(e) => { e.preventDefault(); закрыть(); }} />
    <div className="menu" style={{ left: Math.min(меню.x, 1210), top: Math.min(меню.y, 890 - меню.пункты.length * 37) }}>
      {меню.пункты.map(([имя, f]) => <button key={имя} onClick={() => { закрыть(); f(); }}>{имя}</button>)}
    </div></>);
}

export function Окно({ заголовок, закрыть, children }: { заголовок: string; закрыть: () => void; children: ReactNode }) {
  return (<>
    <div className="veil" onClick={закрыть} />
    <div className="card dialog" style={{ zIndex: 26 }} role="dialog">
      <h3>{заголовок}</h3>{children}
      <div className="row"><button className="btn" onClick={закрыть}>Закрыть</button></div>
    </div></>);
}

export type Поле = [ключ: string, подпись: string, значение: string];
export type Запрос = { заголовок: string; поля: Поле[]; готово: (v: Record<string, string>) => void } | null;

export function Диалог({ запрос, закрыть }: { запрос: Запрос; закрыть: () => void }) {
  if (!запрос) return null;
  return (<>
    <div className="veil" onClick={закрыть} />
    <form className="card dialog" style={{ zIndex: 26 }} onSubmit={(e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      закрыть(); запрос.готово(v);
    }}>
      <h3>{запрос.заголовок}</h3>
      {запрос.поля.map(([ключ, подпись, значение], i) => (
        <label key={ключ}>{подпись}<input className="field" name={ключ} defaultValue={значение} autoFocus={i === 0} /></label>))}
      <div className="row"><button type="button" className="btn" onClick={закрыть}>Отмена</button><button className="btn primary">ОК</button></div>
    </form></>);
}

function Значок({ вид }: { вид: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {вид === "папка" && <><rect x="2" y="5" width="18" height="15" rx="4" /><path d="M7 5V3h8v2" /></>}
      {вид === "медиа" && <><rect x="2" y="2" width="18" height="18" rx="4" /><path d="M9 7l6 4-6 4z" fill="currentColor" /></>}
      {вид === "экспорт" && <path d="M11 15V2M5 8l6-6 6 6M2 15v5h18v-5" />}
      {вид === "настройки" && <><circle cx="11" cy="11" r="4" /><circle cx="11" cy="11" r="9" strokeDasharray="4 3" /></>}
      {вид === "люди" && <><circle cx="9" cy="6" r="4" /><path d="M2 20c0-9 14-9 14 0M15 10c3 1 5 3 5 6" /></>}
    </svg>
  );
}

export const Логотип = ({ x, y }: { x: number; y: number }) => (
  <svg style={{ left: x, top: y }} width="40" height="40" viewBox="0 0 40 40">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#3157f6" /><stop offset="1" stopColor="#25b7f2" /></linearGradient></defs>
    <rect width="40" height="40" rx="12" fill="url(#lg)" /><path d="M0 17l12-4h16l-9 7 9 7H0z" fill="#fff" />
  </svg>
);

export function Шапка({ путь, логин, меню }: { путь: ReactNode; логин: string; меню: (e: MouseEvent) => void }) {
  return (<>
    <div style={at(0, 0, 1440, 72, { background: "#fff", borderBottom: "1px solid #e8edf9" })} />
    <Логотип x={28} y={16} />
    <T x={82} y={36} size={22} bold>SCENA</T>
    <T x={230} y={38} size={13} bold c="#75819d">{путь}</T>
    <button onClick={меню} aria-label="Меню пользователя" style={at(1230, 17, 150, 38, { background: "#eaf0ff", borderRadius: 19 })}>
      <span style={at(12, 7, 24, 24, { borderRadius: "50%", background: "#3157f6", color: "#fff", fontSize: 11, fontWeight: 700, lineHeight: "24px", textAlign: "center" })}>A</span>
      <span style={at(47, 11, 96, 18, { fontSize: 13, fontWeight: 700, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis" })}>{логин}</span>
    </button>
  </>);
}

export function Боковое({ заголовок, пункты, активный }: { заголовок: string; активный: string;
  пункты: [имя: string, значок: string, действие: () => void][] }) {
  return (<>
    <div style={at(0, 72, 230, 828, { background: "linear-gradient(165deg,#19306f,#3157f6)" })} />
    {пункты.map(([имя, значок, действие], i) => (
      <button key={имя} onClick={действие} style={at(16, 92 + i * 62, 198, 48, { borderRadius: 13,
        color: имя === активный ? "#fff" : "#b9c8f5", background: имя === активный ? "#ffffff26" : "transparent",
        border: `1px solid ${имя === активный ? "#ffffff30" : "transparent"}` })}>
        <span style={at(14, 11)}><Значок вид={значок} /></span>
        <span style={at(49, 15, undefined, undefined, { fontSize: 14, fontWeight: имя === активный ? 700 : 400 })}>{имя}</span>
      </button>))}
    {/* на макете эта подпись наезжает на первый пункт; здесь она поднята на несколько пикселей */}
    <T x={30} y={81} size={11} bold c="#b9c8f5">{заголовок}</T>
    <T x={30} y={840} size={11} bold c="#93abeb">SCENA CLOUD</T>
    <T x={30} y={862} size={11} c="#b9c8f5">Синхронизация включена</T>
  </>);
}
