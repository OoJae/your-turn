# The lesson "A contents page that writes itself": the manual for a goldfish. One chapter's title is only large letters, so the contents page has never heard of it.
# Usage: python3 lesson.py /lesson/manual.fodt    writes the manual. The rest is for office.py.
import sys

PAGE, EDGE = (21.4, 8.6), (0.8, 1.6, 2.2)  # each page and its margins (above and below, right, left), in cm. So low that the contents and the first chapter fit on one screen
CHAPTERS = [("The cat", "There is one. It lives here too. Gerald doesn’t know, and that’s why he sleeps so well. Please leave it like that."),
            ("Dinner, once a day", "As much as fits on a fingertip. He will say that he had nothing yesterday. He says that every day."),
            ("Turning the castle", "On the first of the month. Then he thinks that he has moved to a better place."),
            ("Conversation", "Gerald likes the weather, and stories in which nobody goes fishing.")]

YOURS = "This page is yours. Nobody knows more about it than you do."

def make(path):
    names = " ".join(f'xmlns:{n}="urn:oasis:names:tc:opendocument:xmlns:{u}:1.0"' for n, u in {"office": "office", "style": "style", "text": "text", "fo": "xsl-fo-compatible", "config": "config"}.items())
    def para(name, letters, more, size, extra="", kind=""): return f'<style:style style:name="{name}" style:family="paragraph" {kind}><style:paragraph-properties {more}/><style:text-properties style:font-name="{letters}" fo:font-size="{size}pt" fo:language="en" fo:country="GB" {extra}/></style:style>'
    item = lambda name, kind, value: f'<config:config-item config:name="{name}" config:type="{kind}">{value}</config:config-item>'
    def named(name, shown, letters, more, size, extra="", outline=""): return para(name, letters, more, size, extra, f'style:display-name="{shown}" style:class="text" {outline}')
    level = '<text:index-entry-text/><text:index-entry-tab-stop style:type="right" style:leader-char="."/><text:index-entry-page-number/>'
    listed = "".join(f'<text:p text:style-name="Contents_20_1">{title}<text:tab/>{n}</text:p>' for n, (title, _) in enumerate(CHAPTERS, 2) if n > 2)
    chapters = "".join((f'<text:p text:style-name="big">{title}</text:p>' if n == 0 else f'<text:h text:style-name="next" text:outline-level="1">{title}</text:h>') + f'<text:p text:style-name="words">{text}</text:p>' for n, (title, text) in enumerate(CHAPTERS))
    open(path, "w").write(f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document {names} office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.text">
<office:settings><config:config-item-set config:name="ooo:view-settings"><config:config-item-map-indexed config:name="Views"><config:config-item-map-entry>{item("ZoomType", "short", 0)}{item("ZoomFactor", "short", 100)}</config:config-item-map-entry></config:config-item-map-indexed></config:config-item-set></office:settings>
<office:font-face-decls><style:font-face style:name="Caprasimo" svg:font-family="Caprasimo" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"/><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"/></office:font-face-decls>
<office:styles>{para("Standard", "Liberation Sans", 'fo:line-height="120%"', 14, "", 'style:class="text"')}
{named("Title", "Title", "Caprasimo", 'fo:margin-bottom="0.35cm"', 30, 'fo:color="#d4501a"', 'style:parent-style-name="Standard"')}
{named("Heading_20_1", "Heading 1", "Caprasimo", 'fo:margin-top="0cm" fo:margin-bottom="0.2cm"', 22, 'fo:color="#8e2f14"', 'style:parent-style-name="Standard" style:next-style-name="Standard" style:default-outline-level="1"')}
{named("Heading_20_2", "Heading 2", "Caprasimo", 'fo:margin-top="0cm" fo:margin-bottom="0.2cm"', 17, 'fo:color="#e07b1f"', 'style:parent-style-name="Standard" style:next-style-name="Standard" style:default-outline-level="2"')}
{para("Contents_20_1", "Liberation Sans", 'fo:line-height="128%"', 14, "", 'style:display-name="Contents 1" style:class="index" style:parent-style-name="Standard"').replace('fo:line-height="128%"/>', f'fo:line-height="128%"><style:tab-stops><style:tab-stop style:position="{PAGE[0] - EDGE[1] - EDGE[2]}cm" style:type="right" style:leader-style="dotted" style:leader-text="."/></style:tab-stops></style:paragraph-properties>')}
{para("Contents_20_2", "Liberation Sans", 'fo:line-height="128%" fo:margin-left="0.8cm"', 14, "", 'style:display-name="Contents 2" style:class="index" style:parent-style-name="Standard"')}</office:styles>
<office:automatic-styles>{para("big", "Liberation Sans", 'fo:break-before="page" fo:margin-bottom="0.2cm"', 22, 'fo:font-weight="bold"', 'style:parent-style-name="Standard"')}{para("next", "Caprasimo", 'fo:break-before="page"', 22, 'fo:color="#8e2f14"', 'style:parent-style-name="Heading_20_1"')}{para("words", "Liberation Sans", 'fo:line-height="120%"', 14, "", 'style:parent-style-name="Standard"')}
<style:style style:name="toc" style:family="section"><style:section-properties/></style:style>
<style:page-layout style:name="p"><style:page-layout-properties fo:page-width="{PAGE[0]}cm" fo:page-height="{PAGE[1]}cm" fo:margin-top="{EDGE[0]}cm" fo:margin-bottom="{EDGE[0]}cm" fo:margin-left="{EDGE[2]}cm" fo:margin-right="{EDGE[1]}cm"/></style:page-layout></office:automatic-styles>
<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="p"/></office:master-styles>
<office:body><office:text><text:p text:style-name="Title">How to look after Gerald</text:p>
<text:table-of-content text:style-name="toc" text:protected="true" text:name="Contents"><text:table-of-content-source text:outline-level="2" text:use-index-marks="false"><text:index-title-template/><text:table-of-content-entry-template text:outline-level="1" text:style-name="Contents_20_1">{level}</text:table-of-content-entry-template><text:table-of-content-entry-template text:outline-level="2" text:style-name="Contents_20_2">{level}</text:table-of-content-entry-template></text:table-of-content-source><text:index-body>{listed}</text:index-body></text:table-of-content>
{chapters}</office:text></office:body></office:document>''')

def pose(desk):
    """The list of styles is open for the forgotten title, as the film leaves it."""
    import hand, time
    desk.view.getViewCursor().gotoStart(False); time.sleep(0.2); hand.click(420, 540); time.sleep(0.4); hand.click(174, 108); time.sleep(0.8)
def own(desk, text):
    """The visitor's own chapter comes before all others. Then the contents page counts again."""
    from com.sun.star.style.BreakType import NONE, PAGE_BEFORE
    from office import ours
    doc = desk.doc; words = doc.getText(); every = words.createEnumeration(); cat = None
    while every.hasMoreElements() and cat is None: part = every.nextElement(); cat = part if part.supportsService("com.sun.star.text.Paragraph") and part.getString() == CHAPTERS[0][0] else None
    words.createTextCursorByRange(cat).setAllPropertiesToDefault(); cat.ParaStyleName, cat.BreakType = "Heading 1", PAGE_BEFORE
    at = words.createTextCursorByRange(cat.getStart()); words.insertString(at, text, False); words.insertControlCharacter(at, 0, False); words.insertString(at, YOURS, False); words.insertControlCharacter(at, 0, False)
    at.gotoStart(False); every = words.createEnumeration(); parts = []
    while every.hasMoreElements(): parts.append(every.nextElement())
    mine = next(i for i, p in enumerate(parts) if p.supportsService("com.sun.star.text.Paragraph") and p.getString() == text); parts[mine + 1].ParaStyleName, parts[mine + 1].BreakType = "Standard", NONE; parts[mine + 2].BreakType = PAGE_BEFORE
    if not ours(text): parts[mine].CharFontName, parts[mine].CharWeight = "DejaVu Serif", 150
    doc.getDocumentIndexes().getByIndex(0).update(); desk.view.getViewCursor().gotoStart(False)
def save(desk, path): desk.write(path, FilterName="MS Word 2007 XML")

if __name__ == "__main__": make(sys.argv[1])
