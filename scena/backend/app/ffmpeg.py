"""Применение сохранённого описания временной шкалы через FFmpeg. Исходные файлы не изменяются."""
import json
import os
import subprocess
import tempfile
from pathlib import Path

from .model import Видеопроект

ШРИФТ = os.getenv("FONT_FILE", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
БЕЗОПАСНО = ["-protocol_whitelist", "file,pipe"]

# расширение -> (тип материала, допустимые контейнеры по ffprobe)
ФОРМАТЫ = {
    "mp4": ("видео", "mp4"), "mov": ("видео", "mov"), "webm": ("видео", "webm"), "mkv": ("видео", "matroska"),
    "mp3": ("аудио", "mp3"), "wav": ("аудио", "wav"), "ogg": ("аудио", "ogg"), "m4a": ("аудио", "m4a"),
    "png": ("изображение", "png_pipe"), "jpg": ("изображение", "jpeg_pipe,image2"),
    "jpeg": ("изображение", "jpeg_pipe,image2"),
}


def проверить_файл(путь: str, расширение: str) -> str:
    """Возвращает тип материала или ValueError, если формат не поддерживается."""
    if расширение not in ФОРМАТЫ:
        raise ValueError("Формат не поддерживается")
    тип, контейнеры = ФОРМАТЫ[расширение]
    r = subprocess.run(["ffprobe", "-v", "error", *БЕЗОПАСНО, "-show_format", "-show_streams",
                        "-of", "json", путь], capture_output=True, text=True, timeout=60)
    if r.returncode != 0:
        raise ValueError("Файл повреждён или формат не поддерживается")
    данные = json.loads(r.stdout)
    найдено = set(данные["format"]["format_name"].split(","))
    if not найдено & set(контейнеры.split(",")):
        raise ValueError("Содержимое файла не соответствует расширению")
    нужный = "audio" if тип == "аудио" else "video"
    if not any(s["codec_type"] == нужный for s in данные["streams"]):
        raise ValueError("В файле нет нужной дорожки")
    return тип


def _есть_звук(путь: str) -> bool:
    r = subprocess.run(["ffprobe", "-v", "error", *БЕЗОПАСНО, "-select_streams", "a", "-show_entries",
                        "stream=index", "-of", "csv=p=0", путь], capture_output=True, text=True, timeout=60)
    return bool(r.stdout.strip())


def отрендерить(проект: Видеопроект, материалы: dict, хранилище, формат: str, предпросмотр=False) -> bytes:
    длительность = проект.временнаяШкала.длительность
    if длительность <= 0:
        raise ValueError("Временная шкала пуста")
    Ш, В, fps = проект.ширина, проект.высота, проект.частотаКадров
    if предпросмотр:
        к = min(1.0, 640 / max(Ш, В))
        Ш, В, fps = int(Ш * к) // 2 * 2, int(В * к) // 2 * 2, min(fps, 24)

    with tempfile.TemporaryDirectory() as папка:
        папка = Path(папка)
        входы: list[str] = []
        фильтры = [f"color=c=black:s={Ш}x{В}:r={fps}:d={длительность}[v0]"]
        звуки: list[str] = []
        видео, номер, вход, пути = "v0", 0, 0, {}
        перех_из = {п.исходныйКлип: п for п in проект._переходы}
        перех_в = {п.следующийКлип: п for п in проект._переходы}

        for дорожка in sorted(проект.временнаяШкала.дорожки, key=lambda d: d.порядок):
            for клип in дорожка.клипы:
                м = материалы[клип.медиаматериал]
                if м.id not in пути:
                    пути[м.id] = папка / f"{м.id}.{м.формат}"
                    пути[м.id].write_bytes(хранилище.прочитатьФайл(м.расположениеФайла))
                путь = str(пути[м.id])
                дл = клип.конецОбрезки - клип.началоОбрезки
                if м.тип == "изображение":
                    входы += [*БЕЗОПАСНО, "-loop", "1", "-t", str(дл), "-i", путь]
                else:
                    входы += [*БЕЗОПАСНО, "-ss", str(клип.началоОбрезки), "-t", str(дл), "-i", путь]

                if дорожка.тип == "видео":
                    цепь = (f"[{вход}:v]fps={fps},scale={Ш}:{В}:"
                            f"force_original_aspect_ratio=decrease:force_divisible_by=2,format=yuva420p")
                    if (t := перех_в.get(клип.id)) is not None:
                        вид = "alpha=1" if t.тип == "растворение" else "color=black"
                        цепь += f",fade=t=in:st=0:d={min(t.длительность, дл)}:{вид}"
                    конец = дл
                    if (t := перех_из.get(клип.id)) is not None:
                        д = min(t.длительность, дл)
                        if t.тип == "затемнение":
                            цепь += f",fade=t=out:st={дл - д}:d={д}:color=black"
                        else:  # растворение: последний кадр остаётся под следующим клипом
                            цепь += f",tpad=stop_mode=clone:stop_duration={д}"
                            конец += д
                    фильтры.append(f"{цепь},setpts=PTS-STARTPTS+{клип.позиция}/TB[c{номер}]")
                    фильтры.append(f"[{видео}][c{номер}]overlay=(W-w)/2:(H-h)/2:eof_action=pass:"
                                   f"enable='between(t,{клип.позиция},{клип.позиция + конец})'[v{номер + 1}]")
                    видео = f"v{номер + 1}"
                    номер += 1

                if м.тип != "изображение" and _есть_звук(путь):
                    мс = int(клип.позиция * 1000)
                    имя = f"a{len(звуки)}"
                    фильтры.append(f"[{вход}:a]aresample=48000,asetpts=PTS-STARTPTS,volume={клип.громкость},"
                                   f"adelay={мс}:all=1[{имя}]")
                    звуки.append(f"[{имя}]")
                вход += 1

        for дорожка in проект.временнаяШкала.дорожки:
            for т in дорожка.текстовыеЭлементы:
                файл = папка / f"{т.id}.txt"
                файл.write_text(т.текст, encoding="utf-8")
                фильтры.append(
                    f"[{видео}]drawtext=fontfile={ШРИФТ}:textfile={файл}:expansion=none:fontcolor=white:"
                    f"fontsize={max(12, В // 14)}:borderw=2:x=(w-text_w)/2:y=h-text_h-h/10:"
                    f"enable='between(t,{т.позиция},{т.позиция + т.длительность})'[t{номер}]")
                видео = f"t{номер}"
                номер += 1

        фильтры.append(f"[{видео}]format=yuv420p[vout]")
        тишина = f"anullsrc=r=48000:cl=stereo:d={длительность}[sil]"
        фильтры.append(тишина)
        фильтры.append("[sil]" + "".join(звуки) +
                       f"amix=inputs={len(звуки) + 1}:duration=first:normalize=0[aout]")

        выход = папка / f"out.{формат}"
        кодеки = (["-c:v", "libvpx-vp9", "-deadline", "realtime", "-c:a", "libopus"] if формат == "webm"
                  else ["-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", "-movflags", "+faststart"])
        команда = ["ffmpeg", "-y", "-v", "error", *входы, "-filter_complex", ";".join(фильтры),
                   "-map", "[vout]", "-map", "[aout]", *кодеки, "-t", str(длительность), str(выход)]
        r = subprocess.run(команда, capture_output=True, text=True, timeout=3600)
        if r.returncode != 0:
            raise RuntimeError("Ошибка FFmpeg: " + r.stderr[-500:])
        return выход.read_bytes()
