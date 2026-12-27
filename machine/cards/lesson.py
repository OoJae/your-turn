# The lesson "Name cards from a list": a page with twelve empty cards, and the guest list of lesson 2 as a list of addresses.
# Usage: python3 lesson.py /lesson/cards.fodt    writes the page and the list. The rest is for office.py.
import os, sys

GUESTS = [("Maya", "salad"), ("Tunde", "jollof rice"), ("Zoe", "bread"), ("Ada", "a goldfish"), ("Leo", "lemonade"), ("Grandma Rose", "walnut cake"), ("Ben", "ice"), ("Priya", "samosas"), ("Ines", "olives"), ("Kofi", "plantain"), ("Omar", "music")]  # eleven guests for twelve cards
PAGE, EDGE, WIDE, HIGH = (24, 9.35), (0.3, 0.6), 5.6, 2.85  # the page, its margins, and one card, in cm
SOURCE, TABLE, LIST = "Party", "Guests", "/lesson/list"
CORNER, FIRST, FIELDS = (266, 181), (266, 201), (634, 149)  # of the list: all lines, the first one, and "Data to Fields"

def fill(guests):
    """The list of guests, one line each. True, if it was another one before."""
    os.makedirs(LIST, exist_ok=True); path = f"{LIST}/{TABLE}.csv"; was = open(path).read() if os.path.exists(path) else ""
    now = '"Name","Brings"\n' + "".join(f'"{n}","{b}"\n' for n, b in ((n.replace('"', '""'), b) for n, b in guests))
    with open(path, "w") as f: f.write(now)
    return now != was
def make(path):
    fill(GUESTS)
    names = " ".join(f'xmlns:{n}="urn:oasis:names:tc:opendocument:xmlns:{u}:1.0"' for n, u in {"office": "office", "style": "style", "text": "text", "table": "table", "fo": "xsl-fo-compatible", "svg": "svg-compatible", "config": "config"}.items())
    def para(name, letters, more, size, extra=""): return f'<style:style style:name="{name}" style:family="paragraph"><style:paragraph-properties {more}/><style:text-properties style:font-name="{letters}" fo:font-size="{size}pt" fo:language="en" fo:country="GB" {extra}/></style:style>'
    item = lambda name, kind, value: f'<config:config-item config:name="{name}" config:type="{kind}">{value}</config:config-item>'
    at = f'text:database-name="{SOURCE}" text:table-name="{TABLE}" text:table-type="table"'
    field = lambda column: f'<text:database-display {at} text:column-name="{column}">&lt;{column}&gt;</text:database-display>'
    card = lambda n: '<table:table-cell table:style-name="card" office:value-type="string"><text:p text:style-name="name">' + (f'<text:database-next {at} text:condition="ooow:TRUE"/>' if n else "") + f'{field("Name")}</text:p><text:p text:style-name="brings">brings {field("Brings")}</text:p></table:table-cell>'
    rows = "".join('<table:table-row table:style-name="row">' + "".join(card(r * 4 + c) for c in range(4)) + "</table:table-row>" for r in range(3))
    open(path, "w").write(f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document {names} xmlns:ooow="http://openoffice.org/2004/writer" office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.text">
<office:settings><config:config-item-set config:name="ooo:view-settings"><config:config-item-map-indexed config:name="Views"><config:config-item-map-entry>{item("ZoomType", "short", 0)}{item("ZoomFactor", "short", 100)}</config:config-item-map-entry></config:config-item-map-indexed></config:config-item-set></office:settings>
<office:font-face-decls><style:font-face style:name="Caprasimo" svg:font-family="Caprasimo"/><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'"/></office:font-face-decls>
<office:automatic-styles>{para("name", "Caprasimo", 'fo:text-align="center"', 19, 'fo:color="#d4501a"')}{para("brings", "Liberation Sans", 'fo:text-align="center"', 12, 'fo:color="#2e1a10"')}{para("end", "Liberation Sans", '', 2)}
<style:style style:name="cards" style:family="table"><style:table-properties style:width="{4 * WIDE}cm" table:align="center"/></style:style><style:style style:name="column" style:family="table-column"><style:table-column-properties style:column-width="{WIDE}cm"/></style:style>
<style:style style:name="row" style:family="table-row"><style:table-row-properties style:row-height="{HIGH}cm"/></style:style><style:style style:name="card" style:family="table-cell"><style:table-cell-properties style:vertical-align="middle" fo:border="1.5pt dashed #e79a2d" fo:padding="0.1cm"/></style:style>
<style:page-layout style:name="p"><style:page-layout-properties fo:page-width="{PAGE[0]}cm" fo:page-height="{PAGE[1]}cm" fo:margin-top="{EDGE[0]}cm" fo:margin-bottom="{EDGE[0]}cm" fo:margin-left="{EDGE[1]}cm" fo:margin-right="{EDGE[1]}cm"/></style:page-layout></office:automatic-styles>
<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="p"/></office:master-styles>
<office:body><office:text><table:table table:name="Cards" table:style-name="cards"><table:table-column table:style-name="column" table:number-columns-repeated="4"/>{rows}</table:table><text:p text:style-name="end"/></office:text></office:body></office:document>''')

def settle(desk):
    """The list becomes one of LibreOffice's data sources, and its window opens above the page."""
    from office import props
    sources = desk.new("com.sun.star.sdb.DatabaseContext"); it = sources.createInstance(); it.URL = f"sdbc:flat:file://{LIST}"
    it.Info = props(Extension="csv", HeaderLine=True, FieldDelimiter=",", StringDelimiter='"', DecimalDelimiter=".", ThousandDelimiter="", CharSet="utf-8")
    it.DatabaseDocument.storeAsURL(f"file:///lesson/{SOURCE}.odb", ()); sources.registerObject(SOURCE, it); desk.do("Marks"); show(desk)  # "Marks" is the grey behind the fields
def switch(desk, on):
    """Opens or closes the window of the list. By its keys, as a person does: LibreOffice stops for good now and then if another program asks for it."""
    import hand, time
    listed = lambda: bool(desk.view.getFrame().findFrame("_beamer", 4))
    if listed() == on: return
    desk.view.getFrame().getContainerWindow().setFocus(); hand.key("ctrl+shift+F4"); end = time.monotonic() + 6
    while listed() != on and time.monotonic() < end: time.sleep(0.1)
    time.sleep(1 if on else 0.3)
def show(desk):
    """The list is open above the page, and all twelve cards can be seen."""
    import hand, time
    switch(desk, True); frame = desk.view.getFrame()
    frame.LayoutManager.hideElement("private:resource/toolbar/mailmerge"); desk.view.getViewCursor().gotoRange(desk.doc.getText().getEnd(), False); hand.glide(1130, 500)
    for _ in range(4):  # the wheel, up to the very top
        for down in (True, False): hand.xtest.fake_input(hand.d, hand.X.ButtonPress if down else hand.X.ButtonRelease, 4); hand.d.sync(); time.sleep(0.03)
    time.sleep(0.3)
def choose(desk, guests):
    """The list has these guests now, and all of its lines are chosen."""
    import hand, time
    if fill(guests): switch(desk, False)
    show(desk); hand.click(*CORNER); time.sleep(0.5)  # it reads the file when it opens, and never again
def dress(desk, text=""):
    """The last card's large letters are as small as the name needs, and in a typeface that has them all."""
    from office import ours
    name = desk.doc.getTextTables().getByIndex(0).getCellByName("D3").createEnumeration().nextElement(); own = ours(text)
    name.CharHeight, name.CharFontName, name.CharWeight = 19 * min(1, 12 / max(1, len(text))), "Caprasimo" if own else "DejaVu Serif", 100 if own else 150
def pose(desk):
    """LibreOffice cannot undo what a list has put into the cards. So the list does it again: Maya's card alone, as in the film, and then all lines are chosen."""
    import hand, time
    dress(desk); choose(desk, GUESTS); hand.click(*FIRST); time.sleep(0.4); hand.click(*FIELDS); time.sleep(0.6); hand.click(*CORNER); time.sleep(0.4)
def leave(desk):
    """Before another page comes into this window. With the list still open above it, LibreOffice may stop for good."""
    switch(desk, False)
def own(desk, text):
    """The visitor comes onto the list, and the button fills the cards once more."""
    import hand, time
    dress(desk, text); choose(desk, [*GUESTS, (text, "a chair")]); hand.click(*FIELDS); time.sleep(0.8)
def save(desk, path):
    """A sheet of A4 lying on its side, with the cards in the middle and lines to cut along."""
    doc = desk.doc; doc.lockControllers(); style = doc.getStyleFamilies().getByName("PageStyles").getByName("Standard"); was = {k: getattr(style, k) for k in ("Width", "Height", "TopMargin")}
    try:
        style.Width, style.Height, style.TopMargin = 29700, 21000, int((21000 - 3000 * HIGH) / 2); desk.write(path, FilterName="writer_pdf_Export")
    finally:
        for k in ("TopMargin", "Height", "Width"): setattr(style, k, was[k])
        doc.unlockControllers()

if __name__ == "__main__": make(sys.argv[1])
