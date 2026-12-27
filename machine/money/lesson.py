# The lesson "See where the money went": sixty payments of one December, and a pivot table that makes six lines of them.
# Usage: python3 lesson.py /lesson/december.fods    writes the sheet. The rest is for office.py.
import sys

RENT = [(1, "Landlord", 650)]
FOOD = [(where, d, v) for where, d, v in (("Green Grocer", 2, 23.4), ("Bakery", 4, 8.15), ("Market", 5, 41.2), ("Pizza Roma", 7, 12.6), ("Green Grocer", 9, 17.95), ("Market", 11, 36.1), ("Bakery", 12, 9.8), ("Green Grocer", 14, 28.45), ("Pizza Roma", 15, 14.3), ("Market", 18, 52.75), ("Bakery", 19, 7.9), ("Noodle Bar", 21, 19.6), ("Green Grocer", 22, 33.25), ("Market", 24, 64.8), ("Bakery", 27, 11.4), ("Noodle Bar", 29, 21.15), ("Pizza Roma", 30, 15.2))]
COFFEE = [("Station Café" if d % 4 == 0 else "Corner Café", d, 7.4 if d in (4, 11, 18) else 4.6 if d % 5 == 0 else 3.8) for d in range(1, 32) if (d + 1) % 7 not in (6, 0) and d != 25]  # every working day of December 2026
BUS = [("City Bus", d, 2.8) for d in (1, 3, 8, 10, 14, 16, 17, 21, 28, 31)]
GERALD = [("Fish & Friends", d, v) for d, v in ((3, 6.5), (5, 24.9), (10, 31), (12, 39.9), (19, 8.75), (23, 45))]  # food, a castle, a lamp, a second castle, a plant, and a third castle
PRESENTS = [("Toy Attic", 12, 18.5), ("Bookshop", 19, 27), ("Flower Stall", 20, 12.95), ("Bookshop", 23, 34)]
LINES = sorted([(d, where, "Rent", v) for d, where, v in RENT] + [(d, where, what, v) for what, of in (("Food", FOOD), ("Coffee", COFFEE), ("Bus", BUS), ("Gerald", GERALD), ("Presents", PRESENTS)) for where, d, v in of], key=lambda p: p[0])
YEAR, NAME, PLACE = 2026, "Where it went", "F2"  # the small table beside the list

def make(path):
    names = " ".join(f'xmlns:{n}="urn:oasis:names:tc:opendocument:xmlns:{u}:1.0"' for n, u in {"office": "office", "style": "style", "text": "text", "table": "table", "fo": "xsl-fo-compatible", "number": "datastyle", "svg": "svg-compatible"}.items())
    word = lambda what, style="n": f'<table:table-cell table:style-name="{style}" office:value-type="string"><text:p>{what.replace("&", "&amp;")}</text:p></table:table-cell>'
    day = lambda d: f'<table:table-cell table:style-name="d" office:value-type="date" office:date-value="{YEAR}-12-{d:02}"><text:p>{d} December</text:p></table:table-cell>'
    paid = lambda v: f'<table:table-cell table:style-name="m" office:value-type="float" office:value="{v}"><text:p>{v:.2f}</text:p></table:table-cell>'
    row = lambda inner: f'<table:table-row table:style-name="r">{inner}</table:table-row>'
    column = lambda name, wide: f'<style:style style:name="{name}" style:family="table-column"><style:table-column-properties style:column-width="{wide}cm"/></style:style>'
    letters = lambda size, more="": f'<style:text-properties style:font-name="Liberation Sans" fo:font-size="{size}pt" fo:language="en" fo:country="GB" {more}/>'
    def named(name, box="", more="", data=""): return f'<style:style style:name="{name.replace(" ", "_20_")}" style:display-name="{name}" style:family="table-cell" style:parent-style-name="Default" {data}><style:table-cell-properties style:vertical-align="middle" {box}/>{letters(15, more)}</style:style>'
    edge, head = 'fo:border-bottom="0.5pt solid #d9cfb4"', ('fo:background-color="#8e2f14"', 'fo:font-weight="bold" fo:color="#fff6df"')
    lines = [row(word("Day", "h") + word("Where", "h") + word("What for", "h") + word("Paid", "hr"))] + [row(day(d) + word(where) + word(what) + paid(v)) for d, where, what, v in LINES]
    open(path, "w").write(f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document {names} office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.spreadsheet">
<office:font-face-decls><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'"/></office:font-face-decls>
<office:styles><number:number-style style:name="money"><number:number number:decimal-places="2" number:min-decimal-places="2" number:min-integer-digits="1"/></number:number-style><style:style style:name="Default" style:family="table-cell">{letters(13)}</style:style>
{named("Pivot Table Field", *head)}{named("Pivot Table Corner", *head)}{named("Pivot Table Category", edge)}{named("Pivot Table Value", edge, "", 'style:data-style-name="money"')}{named("Pivot Table Title", *head)}{named("Pivot Table Result", 'fo:background-color="#f0bd5a"', 'fo:font-weight="bold"', 'style:data-style-name="money"')}</office:styles>
<office:automatic-styles><number:date-style style:name="day"><number:day/><number:text> </number:text><number:month number:style="long" number:textual="true"/></number:date-style>
{column("a", 3.4)}{column("b", 3.9)}{column("c", 2.8)}{column("d", 2.4)}{column("e", 0.9)}{column("f", 4.4)}{column("g", 3.6)}<style:style style:name="r" style:family="table-row"><style:table-row-properties style:row-height="0.66cm" style:use-optimal-row-height="false"/></style:style>
<style:style style:name="h" style:family="table-cell" style:parent-style-name="Default"><style:table-cell-properties style:vertical-align="middle" {head[0]}/>{letters(13, head[1])}</style:style><style:style style:name="hr" style:family="table-cell" style:parent-style-name="Default"><style:table-cell-properties style:vertical-align="middle" style:text-align-source="fix" {head[0]}/><style:paragraph-properties fo:text-align="end"/>{letters(13, head[1])}</style:style>
<style:style style:name="n" style:family="table-cell" style:parent-style-name="Default"><style:table-cell-properties style:vertical-align="middle" {edge}/></style:style>
<style:style style:name="m" style:family="table-cell" style:parent-style-name="Default" style:data-style-name="money"><style:table-cell-properties style:vertical-align="middle" {edge}/></style:style>
<style:style style:name="d" style:family="table-cell" style:parent-style-name="Default" style:data-style-name="day"><style:table-cell-properties style:vertical-align="middle" style:text-align-source="fix" {edge}/><style:paragraph-properties fo:text-align="start"/></style:style></office:automatic-styles>
<office:body><office:spreadsheet><table:table table:name="December">{"".join(f'<table:table-column table:style-name="{c}"/>' for c in "abcdefg")}{"".join(lines)}</table:table></office:spreadsheet></office:body></office:document>''')

def sheet(desk): return desk.doc.getSheets().getByIndex(0)
def settle(desk):
    """The small table beside the list. For now it only knows the sum."""
    from com.sun.star.sheet.DataPilotFieldOrientation import DATA
    from com.sun.star.sheet.GeneralFunction import SUM
    tables = sheet(desk).getDataPilotTables(); it = tables.createDataPilotDescriptor(); it.setSourceRange(sheet(desk).getCellRangeByName(f"A1:D{len(LINES) + 1}").getRangeAddress()); it.ShowFilterButton = False
    paid = it.getDataPilotFields().getByName("Paid"); paid.Orientation, paid.Function = DATA, SUM
    tables.insertNewByName(NAME, sheet(desk).getCellRangeByName(PLACE).getCellAddress(), it); desk.doc.getUndoManager().clear()
def pose(desk):
    """The window of the small table is open, as the film leaves it."""
    import hand, time
    desk.view.setActiveSheet(sheet(desk)); desk.view.setFirstVisibleRow(0); desk.view.select(sheet(desk).getCellRangeByName(PLACE)); time.sleep(0.2)
    hand.click(146, 37); time.sleep(0.5); hand.click(187, 145); hand.named("Pivot Table Layout"); time.sleep(0.5)

def bought(text):
    """"Cinema 12.50" is a cinema for 12.50. The last number is the price, with a point or a comma. Without one it was a gift."""
    import re
    price = [*re.finditer(r"\d[\d.,]*", text)][-1:]; what = " ".join((text[:price[0].start()] + " " + text[price[0].end():] if price else text).split()).strip(" ,.:;-")
    if not price: return what or "Something", 0.0
    whole, cents = re.fullmatch(r"(.*?)(?:[.,](\d{1,2}))?[.,]*", price[0].group()).groups()
    return what or "Something", min(float(f"{re.sub(r'[.,]', '', whole)}.{cents or 0}"), 99999)
def own(desk, text):
    """The visitor's payment comes first on the list, in orange. Then the table looks at the list again."""
    from com.sun.star.sheet.CellInsertMode import DOWN
    from com.sun.star.sheet.DataPilotFieldOrientation import ROW
    what, paid = bought(text); cells = sheet(desk); row = cells.getCellRangeByName("A3:D3"); cells.insertCells(row.getRangeAddress(), DOWN)
    for c, was in zip("ABCD", ("A2", "B2", "C2", "D2")):
        here, there = cells.getCellRangeByName(f"{c}3"), cells.getCellRangeByName(was)
        for k in ("CellStyle", "NumberFormat", "VertJustify", "HoriJustify", "BottomBorder"): setattr(here, k, getattr(there, k))
        here.CellBackColor, here.CharWeight = 0xFF9D1C, 150
    cells.getCellRangeByName("A3").setValue(cells.getCellRangeByName("A2").getValue()); cells.getCellRangeByName("B3").setString("You"); cells.getCellRangeByName("C3").setString(what); cells.getCellRangeByName("D3").setValue(paid)
    table = cells.getDataPilotTables().getByName(NAME); table.getDataPilotFields().getByName("What for").Orientation = ROW; table.refresh()
    desk.view.setActiveSheet(cells); desk.view.setFirstVisibleRow(0); desk.view.select(cells.getCellRangeByName("C3"))
def save(desk, path): desk.write(path, FilterName="Calc MS Excel 2007 XML")

if __name__ == "__main__": make(sys.argv[1])
