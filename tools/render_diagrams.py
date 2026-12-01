"""Generate the editable SVG diagrams and the BPMN 2.0 interchange file."""
from html import escape
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1] / "docs" / "diagrams"
GREEN = "#315a46"
BACKGROUND = "#f4f7f1"
INK = "#263b30"
DATA = "#e7f2f6"
USER = "#fcf0d7"


class Diagram:
    def __init__(self, width, height, title):
        self.items = [
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img">',
            f"<title>{escape(title)}</title>",
            '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#466658"/></marker></defs>',
            f'<rect width="100%" height="100%" fill="{BACKGROUND}"/>',
            f'<g font-family="Arial, sans-serif" fill="{INK}">',
        ]
        self.text(width / 2, 36, title, size=23, bold=True)

    def text(self, x, y, label, size=15, bold=False, anchor="middle"):
        weight = "700" if bold else "400"
        self.items.append(
            f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-size="{size}" font-weight="{weight}">'
            + "".join(
                f'<tspan x="{x}" dy="{0 if i == 0 else size + 4}">{escape(line)}</tspan>'
                for i, line in enumerate(label.splitlines())
            ) + "</text>"
        )

    def frame(self, x, y, w, h, fill, radius=8, stroke=GREEN):
        self.items.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>')

    def box(self, x, y, w, h, label, fill="#ffffff", radius=8, size=16):
        self.frame(x, y, w, h, fill, radius)
        self.text(x + w / 2, y + h / 2 + size / 3 - (len(label.splitlines()) - 1) * (size + 4) / 2, label, size, True)

    def line(self, *points, arrow=True, dashed=False):
        attrs = (' marker-end="url(#arrow)"' if arrow else "") + (' stroke-dasharray="6 4"' if dashed else "")
        data = " ".join(f"{x},{y}" for x, y in points)
        self.items.append(f'<polyline points="{data}" fill="none" stroke="#466658" stroke-width="1.7"{attrs}/>')

    def save(self, name):
        (ROOT / f"{name}.svg").write_text("\n".join(self.items + ["</g>", "</svg>", ""]), encoding="utf-8")


def mind_map():
    d = Diagram(1100, 620, "MM-01. Предметная область «АгроТракторс»")
    nodes = [
        (55, 85, "Пользователи и роли", "Диспетчер • наблюдатель\nАдминистратор • датчик"),
        (55, 254, "Функции", "Реестр • обзор • поиск\nПростой • рекомендация • решение"),
        (55, 423, "Сущности и данные", "Машина • датчик • показание\nПростой • решение"),
        (730, 85, "Бизнес-процессы", "Получить сигнал • учесть простой\nОценить готовность • записать решение"),
        (730, 254, "Внешние источники", "Контроллер или симулятор\nУровень и качество топлива"),
        (730, 423, "Ограничения и риски", "Потеря связи • устаревшие данные\nОценочные пороги • один парк"),
    ]
    for x, y, _, _ in nodes:
        left = x < 550
        d.line((430 if left else 670, 306), (x + 315 if left else x, y + 52), arrow=False)
    d.box(430, 250, 240, 112, "Единица техники\nГотовность к работе", "#dce9d5", size=19)
    for x, y, title, details in nodes:
        d.frame(x, y, 315, 104, "#ffffff")
        d.text(x + 157.5, y + 27, title, 17, True)
        d.text(x + 157.5, y + 57, details, 15)
    d.save("mm-01")


def idef_context():
    d = Diagram(1100, 515, "IDEF0 A-0. Поддержка решений по технике")
    d.box(387, 188, 326, 132, "Учитывать использование\nсельскохозяйственной техники\nA0", "#ffffff", 0, 18)
    d.text(550, 93, "C1. Права и правила учёта\nC2. Срок диагностики и пороги рекомендаций", 16)
    d.line((550, 131), (550, 188))
    d.text(216, 205, "I1. Учётные и инвентарные данные\nI2. Сигналы датчика\nI3. Запросы и подтверждения", 15)
    d.line((45, 271), (387, 271))
    d.text(882, 205, "O1. Сводка и карточки\nO2. Учтённые простои\nO3. Рекомендации и решения", 15)
    d.line((713, 271), (1054, 271))
    d.line((550, 409), (550, 320))
    d.text(550, 437, "M1. Диспетчер, наблюдатель и администратор\nM2. Датчик, React, Django REST Framework и SQLite", 16)
    d.save("idef-a-minus-0")


def idef_decomposition(name, title, blocks, controls, mechanisms, inputs, outputs, internal):
    d = Diagram(1330, 570, title)
    positions = [207, 545, 883]
    top = 220
    for i, x in enumerate(positions):
        d.box(x, top, 237, 114, blocks[i], "#ffffff", 0, 17)
        cx = x + 118.5
        d.text(cx, 117, controls[i], 14)
        d.line((cx, 168), (cx, top))
        d.line((cx, 416), (cx, top + 114))
        d.text(cx, 442, mechanisms[i], 14)
    d.text(112, 253, inputs, 13)
    d.line((24, 317), (positions[0], 317))
    d.line((1120, 317), (1306, 317))
    d.text(1219, 252, outputs, 13)
    for index, label in enumerate(internal):
        end = positions[index + 1]
        start = positions[index] + 237
        d.line((start, 277), (end, 277))
        d.text((start + end) / 2, 237, label, 12)
    if name == "idef-a0":
        for start, label in [(positions[1] - 100, "I2. Сигнал"), (positions[2] - 100, "I3. Запрос")]:
            d.text(start + 48, 302, label, 12, True)
            d.line((start, 316), (start + 100, 316))
    d.save(name)


def dfd_context():
    d = Diagram(1270, 620, "DFD-0. Контекст системы")
    d.box(490, 190, 290, 230, "0\nАгроТракторс", "#ffffff", 28, 22)
    d.box(32, 113, 192, 85, "E1. Диспетчер", USER)
    d.box(32, 245, 192, 85, "E2. Наблюдатель", USER)
    d.box(32, 377, 192, 85, "E3. Администратор", USER)
    d.box(1025, 245, 210, 85, "E4. Контроллер", USER)
    for y, stop, pair in [(136, 212, ("B1. Запросы и решение", "B2. Карточка и журнал")),
                          (269, 282, ("B3. Запрос просмотра", "B4. Сводка и журналы")),
                          (401, 356, ("B5. Данные настройки", "B6. Результат настройки"))]:
        d.line((224, y), (424, y), (424, stop), (490, stop))
        d.line((490, stop + 24), (390, stop + 24), (390, y + 35), (224, y + 35))
        d.text(314 if y == 401 else 337, y - 10, pair[0], 13)
        d.text(320, y + 56, pair[1], 13)
    d.line((1025, 272), (780, 272))
    d.line((780, 310), (1025, 310))
    d.text(900, 260, "B7. Сигнал и ключ", 13)
    d.text(902, 334, "B8. Ответ о приёме", 13)
    d.save("dfd-0")


def dfd_level_one():
    d = Diagram(1330, 700, "DFD-1. Учёт использования парка")
    for x, label in [(45, "E3. Администратор"), (352, "E4. Контроллер"), (797, "E1. Диспетчер"), (1087, "E2. Наблюдатель")]:
        d.box(x, 90, 195, 59, label, USER, size=15)
    for x, label in [(122, "1. Вести доступ\nи реестр"), (523, "2. Учесть\nтелеметрию"), (932, "3. Оценить машину\nи учесть решение")]:
        d.box(x, 290, 245, 84, label, "#ffffff", 24, 17)

    # External pairs match DFD-0. A dispatcher uses both the register and the assessment.
    routes = [
        ([(113, 149), (113, 251), (170, 251), (170, 290)], "B5", 103, 226),
        ([(203, 290), (203, 229), (152, 229), (152, 149)], "B6", 211, 210),
        ([(414, 149), (414, 244), (573, 244), (573, 290)], "B7", 472, 233),
        ([(622, 290), (622, 215), (474, 215), (474, 149)], "B8", 552, 205),
        ([(825, 149), (825, 177), (275, 177), (275, 290)], "B1а", 320, 166),
        ([(311, 290), (311, 197), (850, 197), (850, 149)], "B2а", 370, 220),
        ([(880, 149), (880, 231), (974, 231), (974, 290)], "B1б", 913, 219),
        ([(1016, 290), (1016, 202), (924, 202), (924, 149)], "B2б", 963, 192),
        ([(1134, 149), (1134, 244), (1083, 244), (1083, 290)], "B3", 1101, 200),
        ([(1140, 290), (1140, 264), (1221, 264), (1221, 149)], "B4", 1250, 205),
    ]
    for points, label, x, y in routes:
        d.line(*points)
        d.text(x, y, label, 13, True)

    stores = [
        (42, "D1. Пользователи,\nмашины и датчики"),
        (368, "D2. Показания"),
        (698, "D3. Простои"),
        (1028, "D4. Решения"),
    ]
    for x, label in stores:
        d.box(x, 560, 258, 69, label, DATA, 0)
    internal = [
        ([(169, 374), (169, 560)], "F1", 151, 449),
        ([(221, 560), (221, 374)], "F2", 240, 495),
        ([(280, 560), (280, 439), (558, 439), (558, 374)], "F3", 352, 427),
        ([(588, 374), (588, 493), (491, 493), (491, 560)], "F4", 512, 518),
        ([(648, 374), (648, 509), (770, 509), (770, 560)], "F5", 761, 524),
        ([(300, 580), (335, 580), (335, 537), (1098, 537), (1098, 374)], "F6", 372, 531),
        ([(524, 560), (524, 478), (979, 478), (979, 374)], "F7", 683, 468),
        ([(905, 560), (905, 450), (1019, 450), (1019, 374)], "F8", 951, 439),
        ([(714, 560), (714, 476), (672, 476), (672, 374)], "F11", 734, 488),
        ([(467, 560), (467, 457), (610, 457), (610, 374)], "F12", 501, 446),
        ([(1130, 374), (1130, 560)], "F9", 1148, 471),
        ([(1250, 560), (1250, 417), (1161, 417), (1161, 374)], "F10", 1231, 406),
    ]
    for points, label, x, y in internal:
        d.line(*points)
        d.text(x, y, label, 13, True)
    d.save("dfd-1")


def er():
    d = Diagram(1240, 655, "ER-01. Логическая модель данных")
    entities = [
        (48, 91, "Machine", ["PK id", "UQ inventory_code • name", "kind, manufactured_year", "next_diagnostic_on, notes"]),
        (466, 91, "Tracker", ["PK id", "FK UQ machine_id", "UQ serial", "key_hash"]),
        (885, 91, "TelemetrySample", ["PK id", "FK tracker_id", "recorded_at, state", "fuel_percent, fuel_quality"]),
        (48, 402, "Downtime", ["PK id", "FK machine_id", "started_at", "ended_at (NULL разрешён)"]),
        (466, 402, "OperationDecision", ["PK id", "FK machine_id, decided_by_id", "FK based_on_id (NULL разрешён)", "action, reason, comment, created_at"]),
        (885, 402, "User (Django)", ["PK id", "UQ username", "password (хеш), is_active", "группы доступа во встроенной модели"]),
    ]
    w, h = 307, 151
    for x, y, name, fields in entities:
        d.frame(x, y, w, h, "#ffffff")
        d.frame(x, y, w, 38, DATA)
        d.text(x + 14, y + 25, name, 17, True, "start")
        d.text(x + 14, y + 60, "\n".join(fields), 14, anchor="start")
    edges = [
        ([(355, 167), (466, 167)], [(370, 157, "1"), (449, 157, "0..1")]),
        ([(773, 167), (885, 167)], [(791, 157, "1"), (868, 157, "0..N")]),
        ([(200, 242), (200, 402)], [(218, 263, "1"), (226, 390, "0..N")]),
        ([(355, 225), (399, 225), (399, 376), (568, 376), (568, 402)],
         [(371, 215, "1"), (599, 390, "0..N")]),
        ([(1038, 242), (1038, 326), (654, 326), (654, 402)],
         [(1065, 264, "0..1"), (687, 390, "0..N")]),
        ([(773, 485), (885, 485)], [(796, 475, "0..N"), (868, 475, "1")]),
    ]
    for points, cards in edges:
        d.line(*points, arrow=False)
        for x, y, card in cards:
            d.text(x, y, card, 13, True)
    d.text(620, 606, "PK — первичный ключ · FK — внешний ключ · UQ — уникальное поле · 0..N — ноль или много записей", 15)
    d.save("er-01")


BPMN_NODES = {
    # Id: (kind, lane, label, x, y, width, height)
    "Start": ("startEvent", 0, "Нужна оценка\nмашины", 114, 139, 34, 34),
    "Open": ("userTask", 0, "Открыть\nкарточку", 200, 117, 132, 78),
    "Check": ("serviceTask", 1, "Проверить\nпоказание", 352, 372, 134, 78),
    "Fresh": ("exclusiveGateway", 1, "Сигнал свежий?", 520, 387, 48, 48),
    "Calc": ("serviceTask", 1, "Рассчитать\nрекомендацию", 633, 296, 146, 78),
    "Verify": ("serviceTask", 1, "Предложить\nпроверить данные", 633, 461, 146, 78),
    "Merge": ("exclusiveGateway", 1, "", 827, 387, 48, 48),
    "Review": ("userTask", 0, "Рассмотреть\nрекомендацию", 803, 117, 146, 78),
    "Confirm": ("exclusiveGateway", 0, "Подтвердить?", 991, 132, 48, 48),
    "Skip": ("endEvent", 0, "Без записи", 1110, 139, 34, 34),
    "Submit": ("userTask", 0, "Подтвердить\nрешение", 1012, 217, 132, 73),
    "Recheck": ("serviceTask", 1, "Перепроверить\nоснование", 981, 373, 140, 76),
    "Changed": ("exclusiveGateway", 1, "Данные прежние?", 1166, 387, 48, 48),
    "Conflict": ("serviceTask", 1, "Сообщить\nоб изменениях", 1237, 461, 145, 78),
    "Save": ("serviceTask", 1, "Записать\nрешение", 1237, 296, 145, 78),
    "Stale": ("endEvent", 1, "Нужна новая\nоценка", 1432, 483, 34, 34),
    "Done": ("endEvent", 1, "Решение\nзаписано", 1432, 318, 34, 34),
}
BPMN_FLOWS = [
    ("Start", "Open", "", [(148, 156), (200, 156)]),
    ("Open", "Check", "", [(332, 156), (419, 156), (419, 372)]),
    ("Check", "Fresh", "", [(486, 411), (520, 411)]),
    ("Fresh", "Calc", "Да", [(544, 387), (544, 335), (633, 335)]),
    ("Fresh", "Verify", "Нет", [(544, 435), (544, 500), (633, 500)]),
    ("Calc", "Merge", "", [(779, 335), (851, 335), (851, 387)]),
    ("Verify", "Merge", "", [(779, 500), (851, 500), (851, 435)]),
    ("Merge", "Review", "", [(827, 411), (800, 411), (800, 256), (868, 256), (868, 195)]),
    ("Review", "Confirm", "", [(949, 156), (991, 156)]),
    ("Confirm", "Skip", "Нет", [(1039, 156), (1110, 156)]),
    ("Confirm", "Submit", "Да", [(1015, 180), (1015, 201), (1078, 201), (1078, 217)]),
    ("Submit", "Recheck", "", [(1078, 290), (1078, 373)]),
    ("Recheck", "Changed", "", [(1121, 411), (1166, 411)]),
    ("Changed", "Save", "Да", [(1190, 387), (1190, 335), (1237, 335)]),
    ("Changed", "Conflict", "Нет", [(1190, 435), (1190, 500), (1237, 500)]),
    ("Conflict", "Stale", "", [(1382, 500), (1432, 500)]),
    ("Save", "Done", "", [(1382, 335), (1432, 335)]),
]
BPMN_LABELS = {
    ("Fresh", "Calc"): (575, 317), ("Fresh", "Verify"): (574, 477),
    ("Confirm", "Skip"): (1072, 135), ("Confirm", "Submit"): (1029, 195),
    ("Changed", "Save"): (1212, 325), ("Changed", "Conflict"): (1208, 484),
}
BPMN_DEFAULT = {"Fresh": "Verify", "Confirm": "Skip", "Changed": "Conflict"}
BPMN_NS = {
    "bpmn": "http://www.omg.org/spec/BPMN/20100524/MODEL",
    "bpmndi": "http://www.omg.org/spec/BPMN/20100524/DI",
    "dc": "http://www.omg.org/spec/DD/20100524/DC",
    "di": "http://www.omg.org/spec/DD/20100524/DI",
}


def bpmn():
    title = "BPMN-01. Оценка машины и фиксация решения"
    d = Diagram(1530, 620, title)
    d.frame(38, 68, 1460, 508, "#ffffff", 0)
    d.frame(38, 68, 50, 508, DATA, 0)
    d.line((38, 295), (1498, 295), arrow=False)
    for name, center in [("Диспетчер", 181), ("Система", 438)]:
        d.items.append(f'<text x="63" y="{center}" transform="rotate(-90 63 {center})" text-anchor="middle" font-size="16" font-weight="700">{name}</text>')
    for source, target, label, points in BPMN_FLOWS:
        d.line(*points)
        if label:
            d.text(*BPMN_LABELS[source, target], label, 13, True)
    for kind, lane, label, x, y, w, h in BPMN_NODES.values():
        cx, cy = x + w / 2, y + h / 2
        if kind.endswith("Event"):
            d.items.append(f'<circle cx="{cx}" cy="{cy}" r="16" fill="white" stroke="{GREEN}" stroke-width="{4 if kind == "endEvent" else 1.7}"/>')
            d.text(cx, y + h + 18, label, 13)
        elif kind == "exclusiveGateway":
            d.items.append(f'<polygon points="{cx},{y} {x+w},{cy} {cx},{y+h} {x},{cy}" fill="{USER}" stroke="{GREEN}" stroke-width="1.7"/>')
            d.text(cx, cy + 6, "×", 20, True)
            if label:
                d.text(cx, y - 12, label, 13, True)
        else:
            d.box(x, y, w, h, label, DATA if lane else "#ffffff", 9, 14)
            d.text(x + 15, y + 17, "⚙" if lane else "○", 12)
    d.save("bpmn-01")

    for prefix, uri in BPMN_NS.items():
        ET.register_namespace(prefix, uri)

    def element(parent, qualified_name, **attrs):
        prefix, tag = qualified_name.split(":")
        qualified = f"{{{BPMN_NS[prefix]}}}{tag}"
        return ET.SubElement(parent, qualified, attrs) if parent is not None else ET.Element(qualified, attrs)

    xml = element(None, "bpmn:definitions", id="Definitions_Agro", targetNamespace="urn:agrotractors:bpmn")
    process = element(xml, "bpmn:process", id="Process_Fleet", name=title, isExecutable="false")
    lane_set = element(process, "bpmn:laneSet", id="LaneSet_Fleet")
    for lane_index, name in [(0, "Диспетчер"), (1, "Система")]:
        lane = element(lane_set, "bpmn:lane", id=f"Lane_{lane_index}", name=name)
        for node, (_, node_lane, *_rest) in BPMN_NODES.items():
            if lane_index == node_lane:
                element(lane, "bpmn:flowNodeRef").text = node
    for node, (kind, _, label, *_rest) in BPMN_NODES.items():
        attrs = {"id": node, "name": label.replace("\n", " ")}
        if node in BPMN_DEFAULT:
            attrs["default"] = f"F_{node}_{BPMN_DEFAULT[node]}"
        flow_node = element(process, "bpmn:" + kind, **attrs)
        for start, end, _label, _points in BPMN_FLOWS:
            if node == end:
                element(flow_node, "bpmn:incoming").text = f"F_{start}_{end}"
        for start, end, _label, _points in BPMN_FLOWS:
            if node == start:
                element(flow_node, "bpmn:outgoing").text = f"F_{start}_{end}"
    for source, target, label, _ in BPMN_FLOWS:
        element(process, "bpmn:sequenceFlow", id=f"F_{source}_{target}", sourceRef=source, targetRef=target, name=label)
    diagram = element(xml, "bpmndi:BPMNDiagram", id="Diagram_Fleet")
    plane = element(diagram, "bpmndi:BPMNPlane", id="Plane_Fleet", bpmnElement="Process_Fleet")

    def bounds(parent, x, y, width, height):
        return element(parent, "dc:Bounds", x=str(x), y=str(y), width=str(width), height=str(height))

    for lane_index, y, h in [(0, 68, 227), (1, 295, 281)]:
        shape = element(plane, "bpmndi:BPMNShape", id=f"Shape_Lane_{lane_index}", bpmnElement=f"Lane_{lane_index}", isHorizontal="true")
        bounds(shape, 38, y, 1460, h)
    for node, (kind, _, label, x, y, w, h) in BPMN_NODES.items():
        shape = element(plane, "bpmndi:BPMNShape", id=f"Shape_{node}", bpmnElement=node)
        bounds(shape, x, y, w, h)
        if label and (kind.endswith("Event") or kind.endswith("Gateway")):
            bounds(element(shape, "bpmndi:BPMNLabel"), x + w / 2 - 48, y + h + 3 if kind.endswith("Event") else y - 28, 96, 29)
    for source, target, label, points in BPMN_FLOWS:
        flow = f"F_{source}_{target}"
        edge = element(plane, "bpmndi:BPMNEdge", id=f"Edge_{flow}", bpmnElement=flow)
        for x, y in points:
            element(edge, "di:waypoint", x=str(x), y=str(y))
        if label:
            x, y = BPMN_LABELS[source, target]
            bounds(element(edge, "bpmndi:BPMNLabel"), x - 15, y - 12, 30, 18)
    ET.indent(xml)
    ET.ElementTree(xml).write(ROOT / "bpmn-01.bpmn", encoding="utf-8", xml_declaration=True)


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    mind_map()
    idef_context()
    idef_decomposition(
        "idef-a0", "IDEF0 A0. Декомпозиция учёта использования",
        ["A1. Вести реестр\nи разграничивать доступ", "A2. Преобразовывать\nтелеметрию", "A3. Оценивать готовность\nи учитывать решения"],
        ["C1. Права доступа\nи уникальность кода", "C1. Правила сигнала\nи границы простоя", "C1. Право подтверждения\nC2. Диагностика и пороги"],
        ["M1. Администратор и диспетчер\nM2. Django и SQLite", "M2. Датчик, Django и SQLite", "M1. Диспетчер и наблюдатель\nM2. React, Django и SQLite"],
        "I1. Учётные и\nинвентарные данные", "O1. Сводка и карточки\nO2. Учтённые простои\nO3. Решения и советы",
        ["Карточка,\nпривязка", "Показания,\nпростои"],
    )
    idef_decomposition(
        "idef-a2", "IDEF0 A2. Учёт сигнала и интервала простоя",
        ["A21. Проверять\nисточник и поля", "A22. Сохранять\nпоказание", "A23. Учитывать\nинтервал простоя"],
        ["Ключ и схема\nдопустимых значений", "Монотонность и\nуникальность времени", "Один открытый интервал\nСостояние «в работе» закрывает его"],
        ["DRF и хеш ключа\nDjango", "Сервис телеметрии\nи SQLite", "Сервис телеметрии\nи SQLite"],
        "Сигнал датчика\nи привязка машины", "Подтверждённое\nпоказание, простой",
        ["Проверенное\nпоказание", "Состояние\nи время"],
    )
    dfd_context()
    dfd_level_one()
    er()
    bpmn()


if __name__ == "__main__":
    main()
