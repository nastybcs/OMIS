import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { собратьПредставления } from "./infrastructure";
import { хранилище } from "./views";
import * as Э from "./screens";
import { Холст } from "./ui";
import "./style.css";

const п = собратьПредставления();

function Приложение() {
  const с = useSyncExternalStore(хранилище.подписаться, хранилище.получить);
  const Окно = { Авторизация: Э.UI_Авторизация, Проекты: Э.UI_Проекты, СозданиеПроекта: Э.UI_СозданиеПроекта,
    Редактор: Э.UI_Редактор, Экспорт: Э.UI_Экспорт, Администрирование: Э.UI_Администрирование }[с.экран];
  return <Холст с={с}><Окно п={п} с={с} /></Холст>;
}

createRoot(document.getElementById("root")!).render(<Приложение />);
