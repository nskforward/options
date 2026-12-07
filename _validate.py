#!/usr/bin/env python3
"""Валидация сайта курса: битые ссылки, обязательные элементы, соответствие NAV."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent
errors = []
warnings = []

html_files = sorted(ROOT.glob("*.html"))

def check_links(fname, text):
    # href и src, кроме data:, #, mailto:, javascript:
    for m in re.finditer(r'(?:href|src)\s*=\s*"([^"]+)"', text):
        url = m.group(1)
        if url.startswith(("data:", "#", "mailto:", "javascript:", "http")):
            continue
        target = ROOT / url.split("#")[0]
        if not target.exists():
            errors.append(f"{fname}: битая ссылка -> {url}")
    # якорные ссылки на существующие файлы вида 01-01-...html
    for m in re.finditer(r'href\s*=\s*"([0-9]{2}-[0-9]{2}-[a-z-]+\.html)', text):
        if not (ROOT / m.group(1)).exists():
            errors.append(f"{fname}: ссылка на несуществующий раздел -> {m.group(1)}")

def check_nav_match():
    # извлечь NAV из common.js
    common = (ROOT / "assets" / "common.js").read_text(encoding="utf-8")
    nav_files = re.findall(r"f:\s*'([0-9]{2}-[0-9]{2}-[a-z-]+\.html)'", common)
    for f in nav_files:
        if not (ROOT / f).exists():
            errors.append(f"common.js NAV ссылается на отсутствующий файл: {f}")
    on_disk = [p.name for p in html_files if re.match(r"[0-9]{2}-[0-9]{2}-", p.name)]
    for f in on_disk:
        if f not in nav_files:
            errors.append(f"Файл {f} на диске, но отсутствует в NAV common.js")
    return len(nav_files), len(on_disk)

def check_page(fname, text):
    # Страница-игра симулятора вместо теста содержит игровой контейнер
    if fname == "09-02-lottery-simulator.html":
        for needle, desc in [('id="sim-app"', "контейнер игры #sim-app"),
                             ('assets/sim-data.js', "данные симулятора"),
                             ('assets/sim-engine.js', "движок симулятора")]:
            if needle not in text:
                errors.append(f"{fname}: отсутствует {desc}")
        # порядок скриптов: math → common → sim-data → sim-engine
        order = [text.find('assets/math.js'), text.find('assets/common.js'),
                 text.find('assets/sim-data.js'), text.find('assets/sim-engine.js')]
        if order != sorted(order) or -1 in order:
            errors.append(f"{fname}: неверный порядок подключения скриптов")
    required = [
        ('<link rel="stylesheet" href="assets/styles.css">', "подключение стилей"),
        ('<script src="assets/common.js"></script>', "подключение common.js"),
        ('id="sidebar-root"', "sidebar-root"),
        ('class="topbar"', "topbar"),
        ('data-pager', "пейджер"),
        ('id="quiz"', "блок теста"),
        ('renderQuiz(', "вызов renderQuiz"),
        ('class="checklist"', "чеклист"),
        ('id="crumbs"', "хлебные крошки"),
        ('lang="ru"', "атрибут lang"),
        ('viewport', "meta viewport"),
        ('assets/fonts/InterVariable.woff2', "локальный шрифт Inter"),
    ]
    for needle, desc in required:
        if needle in ('id="quiz"', 'renderQuiz(') and fname == "09-02-lottery-simulator.html":
            continue  # на странице-игре теста нет по дизайну
        if needle not in text:
            errors.append(f"{fname}: отсутствует {desc}")
    # тест: 4-6 вопросов
    nq = len(re.findall(r'\bq:\s*["\']', text))
    if "quiz" in text.lower() and not (4 <= nq <= 6) and "09-02" not in fname:
        warnings.append(f"{fname}: подозрительное число вопросов теста: {nq}")
    # виджеты: не больше двух интерактивных блоков на страницу
    nw = len(re.findall(r'data-widget=', text)) + len(re.findall(r'data-tabs', text))
    if nw > 2:
        warnings.append(f"{fname}: интерактивных блоков {nw} (договорено не больше 2)")
    # external resources
    for m in re.finditer(r'(?:src|href)\s*=\s*"https?://[^"]+"', text):
        url = m.group(1)
        if "www.w3.org" not in url:  # xmlns svg не считается
            warnings.append(f"{fname}: внешний ресурс {url}")
    # title
    if not re.search(r"<title>[^<]+</title>", text):
        errors.append(f"{fname}: отсутствует <title>")

def main():
    for f in html_files:
        text = f.read_text(encoding="utf-8")
        check_links(f.name, text)
        if f.name == "404.html":
            continue
        if f.name != "index.html":
            check_page(f.name, text)
        # index проверяем мягче
        else:
            for needle, desc in [('<link rel="stylesheet" href="assets/styles.css">', "стили"),
                                 ('id="toc-root"', "toc-root"),
                                 ('assets/fonts/InterVariable.woff2', "локальный шрифт Inter")]:
                if needle not in text:
                    errors.append(f"index.html: отсутствует {desc}")

    nav_n, disk_n = check_nav_match()

    print(f"Файлов HTML: {len(html_files)}, страниц разделов: {disk_n}, записей NAV: {nav_n}")
    if warnings:
        print("\n— Предупреждения —")
        for w in warnings:
            print("  ⚠️", w)
    if errors:
        print("\n— ОШИБКИ —")
        for e in errors:
            print("  ❌", e)
        sys.exit(1)
    print("\n✅ Валидация пройдена: битых ссылок и пропусков нет.")

if __name__ == "__main__":
    main()
