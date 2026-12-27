# The lesson "Hide a secret so it stays hidden": a recipe that everybody wants, and a black bar over the part that nobody may know.
# Usage: python3 lesson.py /lesson/recipe.fodg    writes the page. The rest is for office.py.
import sys

SECRET = "ketchup"
LINES = ["4 eggs", "200 g of sugar", "250 g of ground walnuts", "100 g of flour"]
PAGE = (25.4, 14.2)  # cm

def make(path):
    names = " ".join(f'xmlns:{n}="urn:oasis:names:tc:opendocument:xmlns:{u}:1.0"' for n, u in {"office": "office", "style": "style", "text": "text", "draw": "drawing", "fo": "xsl-fo-compatible", "svg": "svg-compatible"}.items())
    def words(name, letters, size, colour, more=""): return f'<style:style style:name="{name}" style:family="paragraph"><style:paragraph-properties {more}/><style:text-properties style:font-name="{letters}" fo:font-size="{size}pt" fo:color="{colour}" fo:language="en" fo:country="GB"/></style:style>'
    def frame(name, x, y, wide, high, style, text): return f'<draw:frame draw:name="{name}" draw:style-name="t" svg:x="{x}cm" svg:y="{y}cm" svg:width="{wide}cm" svg:height="{high}cm"><draw:text-box>' + "".join(f'<text:p text:style-name="{style}">{t}</text:p>' for t in text) + '</draw:text-box></draw:frame>'
    open(path, "w").write(f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document {names} office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.graphics">
<office:font-face-decls><style:font-face style:name="Caprasimo" svg:font-family="Caprasimo"/><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'"/></office:font-face-decls>
<office:styles><style:style style:name="standard" style:family="graphic"><style:graphic-properties draw:stroke="none" draw:fill="solid" draw:fill-color="#111111"/></style:style></office:styles>
<office:automatic-styles><style:page-layout style:name="p"><style:page-layout-properties fo:page-width="{PAGE[0]}cm" fo:page-height="{PAGE[1]}cm" fo:margin-top="0.5cm" fo:margin-bottom="0.5cm" fo:margin-left="0.5cm" fo:margin-right="0.5cm" style:print-orientation="landscape"/></style:page-layout>
<style:style style:name="t" style:family="graphic" style:parent-style-name="standard"><style:graphic-properties draw:stroke="none" draw:fill="none" draw:auto-grow-height="false" fo:padding="0cm"/></style:style>
{words("head", "Caprasimo", 34, "#d4501a")}{words("list", "Liberation Sans", 20, "#2e1a10", 'fo:line-height="140%"')}{words("mine", "Liberation Sans", 20, "#8e2f14", 'fo:line-height="140%"')}</office:automatic-styles>
<office:master-styles><style:master-page style:name="Default" style:page-layout-name="p"/></office:master-styles>
<office:body><office:drawing><draw:page draw:name="Recipe" draw:master-page-name="Default">
{frame("Title", 1.6, 1.0, 22, 1.8, "head", ["Grandma Rose’s walnut cake"])}{frame("List", 1.6, 3.4, 14, 5.6, "list", LINES)}{frame("Words", 1.6, 9.2, 7, 1.3, "list", ["and a spoonful of"])}{frame("Secret", 7.6, 9.2, 10.5, 1.3, "mine", [SECRET])}
</draw:page></office:drawing></office:body></office:document>''')

def settle(desk):
    """Makes room: no panel at the right, and the whole page as large as it fits. The list of pages at the left is switched off in settings.xcu."""
    import time
    desk.do("Sidebar"); time.sleep(1); desk.do("ZoomPage")

def piece(desk, name): page = desk.doc.getDrawPages().getByIndex(0); return next(page.getByIndex(i) for i in range(page.getCount()) if page.getByIndex(i).Name == name)
def bar(desk): page = desk.doc.getDrawPages().getByIndex(0); return page.getByIndex(page.getCount() - 1)  # the newest piece
def pose(desk): desk.do("ZoomPage"); desk.view.select(bar(desk))
def own(desk, text):
    """The visitor's own secret, with the bar on top of it again."""
    piece(desk, "Secret").setString(text); pose(desk)
def save(desk, path):
    """A copy that nobody can look under: the word leaves the page before the file is made."""
    secret = piece(desk, "Secret"); word = secret.getString(); secret.setString("")
    try: desk.write(path, FilterName="draw_pdf_Export")
    finally: secret.setString(word)

if __name__ == "__main__": make(sys.argv[1])
