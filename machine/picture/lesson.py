# The lesson "Move a picture without wrecking the page": a flyer about a lost cat. Its picture lies under the words, and tears them apart wherever somebody drags it.
# Usage: python3 lesson.py /lesson/flyer.fodt    writes the flyer. The rest is for office.py.
import base64, sys

NAME = "Biscuit"
TEXT = (f"{NAME} is four years old and ginger, with a white bib and a tail that he takes for somebody else. He left on Tuesday evening through the kitchen window, and he has not come home for dinner. "
        f"That has never happened before. He answers to {NAME}, to “psst”, and to the door of the fridge. If you see him, please don’t run. Sit down, look the other way, and call 555 0142. {NAME} will come to you. He can’t stand it when nobody looks at him.")
PAGE, EDGE, SIDE = (21.4, 13.6), (0.9, 1.5), 4.9  # the page, its margins (above and below, left and right), and the picture, all in cm
SPOT = (6.75, 6.1)  # where the picture lies at first, from where the words begin

def make(path):
    names = " ".join(f'xmlns:{n}="urn:oasis:names:tc:opendocument:xmlns:{u}:1.0"' for n, u in {"office": "office", "style": "style", "text": "text", "draw": "drawing", "fo": "xsl-fo-compatible", "svg": "svg-compatible", "config": "config"}.items())
    picture = base64.b64encode(open("/opt/lesson/biscuit.png", "rb").read()).decode()
    def para(name, letters, more, size, extra=""): return f'<style:style style:name="{name}" style:family="paragraph"><style:paragraph-properties {more}/><style:text-properties style:font-name="{letters}" fo:font-size="{size}pt" fo:language="en" fo:country="GB" {extra}/></style:style>'
    item = lambda name, kind, value: f'<config:config-item config:name="{name}" config:type="{kind}">{value}</config:config-item>'
    open(path, "w").write(f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document {names} office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.text">
<office:settings><config:config-item-set config:name="ooo:view-settings"><config:config-item-map-indexed config:name="Views"><config:config-item-map-entry>{item("ZoomType", "short", 0)}{item("ZoomFactor", "short", 100)}</config:config-item-map-entry></config:config-item-map-indexed></config:config-item-set></office:settings>
<office:font-face-decls><style:font-face style:name="Caprasimo" svg:font-family="Caprasimo"/><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'"/></office:font-face-decls>
<office:automatic-styles>{para("head", "Caprasimo", 'fo:text-align="center" fo:margin-bottom="0.25cm"', 30, 'fo:color="#d4501a"')}{para("words", "Liberation Sans", 'fo:line-height="118%"', 14)}
<style:style style:name="pic" style:family="graphic"><style:graphic-properties style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" fo:margin-left="0.4cm" fo:margin-right="0.4cm" fo:margin-top="0.15cm" fo:margin-bottom="0.15cm"/></style:style>
<style:page-layout style:name="p"><style:page-layout-properties fo:page-width="{PAGE[0]}cm" fo:page-height="{PAGE[1]}cm" fo:margin-top="{EDGE[0]}cm" fo:margin-bottom="{EDGE[0]}cm" fo:margin-left="{EDGE[1]}cm" fo:margin-right="{EDGE[1]}cm"/></style:page-layout></office:automatic-styles>
<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="p"/></office:master-styles>
<office:body><office:text><text:p text:style-name="head">Have you seen {NAME}?</text:p><text:p text:style-name="words"><draw:frame draw:style-name="pic" draw:name="{NAME}" text:anchor-type="paragraph" svg:x="{SPOT[0]}cm" svg:y="{SPOT[1]}cm" svg:width="{SIDE}cm" svg:height="{SIDE}cm"><draw:image><office:binary-data>{picture}</office:binary-data></draw:image></draw:frame>{TEXT}</text:p></office:text></office:body></office:document>''')

def picture(desk): return desk.doc.getDrawPage().getByIndex(0)  # the list of graphic objects is empty for a flat file
def pose(desk): desk.view.getViewCursor().gotoStart(False); desk.view.select(picture(desk))  # its buttons are only there while it is chosen
def own(desk, text):
    """The visitor's own name for the cat, wherever the old one stood. And the words flow around the picture, however they left it."""
    from com.sun.star.text.WrapTextMode import DYNAMIC
    from office import ours
    pose(desk); picture(desk).TextWrap = DYNAMIC
    if not ours(text): head = desk.doc.getText().createEnumeration().nextElement(); head.CharFontName, head.CharWeight, head.CharHeight = "DejaVu Serif", 150, 24
    find = desk.doc.createReplaceDescriptor(); find.SearchString, find.ReplaceString, find.SearchCaseSensitive = NAME, text, True; desk.doc.replaceAll(find)
def save(desk, path): desk.write(path, FilterName="writer_pdf_Export")

if __name__ == "__main__": make(sys.argv[1])
