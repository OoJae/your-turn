# The lesson "Find who shares your birthday": 23 people who work together, and one cake for each of them. Unless two share a day.
# Usage: python3 lesson.py /lesson/birthdays.fods    writes the sheet. The rest is for office.py.
import sys

LEFT = [("Ada", 2, 11), ("Ben", 7, 24), ("Chidi", 5, 9), ("Dana", 12, 3), ("Elif", 1, 17), ("Farid", 8, 30), ("Greta", 10, 30), ("Hana", 4, 6), ("Ivo", 6, 21), ("Jun", 11, 14), ("Kofi", 3, 8), ("Lena", 9, 2)]
RIGHT = [("Marta", 7, 1), ("Nils", 1, 28), ("Olu", 6, 12), ("Priya", 11, 5), ("Quinn", 2, 19), ("Rosa", 8, 16), ("Sam", 10, 30), ("Tomás", 4, 25), ("Uma", 5, 9), ("Viktor", 12, 22), ("Zoe", 3, 27)]
MONTHS = "January February March April May June July August September October November December".split()
YEAR, ROWS = 2028, 14  # a leap year, so that nobody is left out
STYLE, RANGE = "A cake", f"A2:E{ROWS}"  # the first style of the list, so it is chosen from the start

BOX, LIST = 560, (920, 155)  # where the teacher puts the box, and its list of reasons

def make(path):
    names = " ".join(f'xmlns:{n}="urn:oasis:names:tc:opendocument:xmlns:{u}:1.0"' for n, u in {"office": "office", "style": "style", "text": "text", "table": "table", "fo": "xsl-fo-compatible", "number": "datastyle", "config": "config"}.items())
    item = lambda name, kind, value: f'<config:config-item config:name="{name}" config:type="{kind}">{value}</config:config-item>'
    cell = lambda what="", style="n": f'<table:table-cell table:style-name="{style}"' + (f' office:value-type="string"><text:p>{what}</text:p></table:table-cell>' if what else "/>")
    day = lambda m, d: f'<table:table-cell table:style-name="d" office:value-type="date" office:date-value="{YEAR}-{m:02}-{d:02}"><text:p>{d} {MONTHS[m - 1]}</text:p></table:table-cell>'
    two = lambda who: cell(who[0]) + day(*who[1:]) if who else cell() + cell(style="d")
    row = lambda inner: f'<table:table-row table:style-name="r">{inner}</table:table-row>'
    column = lambda name, wide: f'<style:style style:name="{name}" style:family="table-column"><style:table-column-properties style:column-width="{wide}cm"/></style:style>'
    letters = lambda size, more="": f'<style:text-properties style:font-name="Liberation Sans" fo:font-size="{size}pt" fo:language="en" fo:country="GB" {more}/>'
    middle, edge = '<style:table-cell-properties style:vertical-align="middle" fo:padding-left="0.2cm"/>', 'fo:border-bottom="0.5pt solid #d9cfb4"'
    lines = [row(cell("Name", "h") + cell("Birthday", "h") + cell(style="g") + cell("Name", "h") + cell("Birthday", "h"))]
    for i in range(ROWS - 1): lines.append(row(two(LEFT[i] if i < len(LEFT) else None) + cell(style="g") + two(RIGHT[i] if i < len(RIGHT) else None)))
    open(path, "w").write(f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document {names} office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.spreadsheet">
<office:font-face-decls><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"/></office:font-face-decls>
<office:styles><style:style style:name="Default" style:family="table-cell">{letters(13)}</style:style>
<style:style style:name="{STYLE}" style:family="table-cell" style:parent-style-name="Default"><style:table-cell-properties fo:background-color="#ff9d1c"/>{letters(13, 'fo:font-weight="bold"')}</style:style></office:styles>
<office:automatic-styles><number:date-style style:name="day"><number:day/><number:text> </number:text><number:month number:style="long" number:textual="true"/></number:date-style>
{column("a", 2.1)}{column("b", 3.4)}{column("c", 0.3)}{column("e", 4.7)}<style:style style:name="r" style:family="table-row"><style:table-row-properties style:row-height="0.84cm" style:use-optimal-row-height="false"/></style:style>
<style:style style:name="h" style:family="table-cell" style:parent-style-name="Default"><style:table-cell-properties style:vertical-align="middle" fo:background-color="#8e2f14"/>{letters(13, 'fo:font-weight="bold" fo:color="#fff6df"')}</style:style>
<style:style style:name="n" style:family="table-cell" style:parent-style-name="Default"><style:table-cell-properties style:vertical-align="middle" {edge}/></style:style>
<style:style style:name="d" style:family="table-cell" style:parent-style-name="Default" style:data-style-name="day"><style:table-cell-properties style:vertical-align="middle" {edge}/><style:paragraph-properties fo:text-align="start"/></style:style>
<style:style style:name="g" style:family="table-cell" style:parent-style-name="Default"/></office:automatic-styles>
<office:body><office:spreadsheet><table:table table:name="Birthdays"><table:table-column table:style-name="a"/><table:table-column table:style-name="b"/><table:table-column table:style-name="c"/><table:table-column table:style-name="e"/><table:table-column table:style-name="b"/>{"".join(lines)}</table:table></office:spreadsheet></office:body></office:document>''')

def sheet(desk): return desk.doc.getSheets().getByIndex(0)
def pose(desk):
    """The box with the list of reasons, as the film leaves it."""
    import hand, time
    desk.view.select(sheet(desk).getCellRangeByName(RANGE)); desk.do("ConditionalFormatDialog"); box = hand.named(f"Conditional Formatting for {RANGE}")[0]; time.sleep(0.8)
    at = hand.root.translate_coords(box, 0, 0); x, y = at.x, at.y
    if abs(x - BOX) > 3: hand.drag(x + 280, y - 12, BOX + 280, y - 12); time.sleep(0.5)
    hand.click(*LIST); time.sleep(0.6)
def rule(desk):
    """Whatever the visitor tried: from here on, whoever shares a day gets the colour."""
    from com.sun.star.sheet.ConditionOperator2 import DUPLICATE
    from office import props
    cells = sheet(desk).getCellRangeByName(RANGE); rules = cells.ConditionalFormat; rules.clear(); rules.addNew(props(Operator=DUPLICATE, StyleName=STYLE)); cells.ConditionalFormat = rules
def own(desk, text):
    """The visitor's birthday, "14 March", and under it somebody famous who shares it."""
    from famous import born
    day, month = text.split(); day, month = int(day), MONTHS.index(month) + 1; name = born(month, day)
    for row, who in ((13, "You"), (14, name)): sheet(desk).getCellRangeByName(f"D{row}").setString(who); sheet(desk).getCellRangeByName(f"E{row}").setFormula(f"{YEAR}-{month:02}-{day:02}")
    rule(desk)  # last, because it paints all of them again
    desk.view.select(sheet(desk).getCellRangeByName("D13"))
def save(desk, path): desk.write(path, FilterName="Calc MS Excel 2007 XML")

if __name__ == "__main__": make(sys.argv[1])
