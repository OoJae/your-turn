# The lesson "Change every slide at once": a talk by Zoe, nine and a half. Twelve slides, and behind them the one master slide that gives all of them their look.
# Usage: python3 lesson.py /lesson/reasons.fodp    writes the slides. The rest is for office.py.
import sys, time
import hand

REASONS = ["Somebody is glad when you come home", "He eats what Dad drops", "No more cold feet", "Burglars don’t like him", "We would go outside. Every day", "He never says “in a minute”",
           "The cat needs a boss", "He can keep a secret", "Grandma wants one, too", "I would tidy my room. Maybe", "He finds lost socks", "His name is already Gravy"]
PAGE, BROWN = (25.4, 14.2875), "#8a7f70"  # cm, and the colour of a carpet that nobody chose

def slide(n, text): return f'''<draw:page draw:name="Reason {n}" draw:master-page-name="Talk"><draw:frame presentation:style-name="n" presentation:class="title" svg:x="1.6cm" svg:y="1.1cm" svg:width="22cm" svg:height="4.6cm"><draw:text-box><text:p><text:span text:style-name="big">{n}</text:span></text:p></draw:text-box></draw:frame>
<draw:frame presentation:style-name="w" presentation:class="outline" svg:x="1.6cm" svg:y="6.4cm" svg:width="22cm" svg:height="6.4cm"><draw:text-box><text:p>{text}</text:p></draw:text-box></draw:frame></draw:page>'''
def make(path):
    names = " ".join(f'xmlns:{n}="urn:oasis:names:tc:opendocument:xmlns:{u}:1.0"' for n, u in {"office": "office", "style": "style", "text": "text", "draw": "drawing", "fo": "xsl-fo-compatible", "svg": "svg-compatible", "presentation": "presentation"}.items())
    letters = lambda size, face, more="": f'<style:text-properties style:font-name="{face}" fo:font-family="{face}" fo:font-size="{size}pt" fo:color="#ffffff" fo:language="en" fo:country="GB" {more}/>'
    plain = 'draw:stroke="none" draw:fill="none" draw:auto-grow-height="false" fo:padding="0cm"'
    open(path, "w").write(f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document {names} office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.presentation">
<office:font-face-decls><style:font-face style:name="Caprasimo" svg:font-family="Caprasimo"/><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'"/></office:font-face-decls>
<office:styles><style:style style:name="Talk-background" style:family="presentation"><style:graphic-properties draw:stroke="none" draw:fill="solid" draw:fill-color="{BROWN}"/></style:style>
<style:style style:name="Talk-title" style:family="presentation"><style:graphic-properties {plain} draw:textarea-vertical-align="bottom"/><style:paragraph-properties fo:text-align="start"/>{letters(54, "Caprasimo")}</style:style>
<style:style style:name="Talk-outline1" style:family="presentation"><style:graphic-properties {plain}/><style:paragraph-properties fo:text-align="start"/>{letters(44, "Caprasimo")}</style:style></office:styles>
<office:automatic-styles><style:page-layout style:name="p"><style:page-layout-properties fo:page-width="{PAGE[0]}cm" fo:page-height="{PAGE[1]}cm" fo:margin-top="0cm" fo:margin-bottom="0cm" fo:margin-left="0cm" fo:margin-right="0cm" style:print-orientation="landscape"/></style:page-layout>
<style:style style:name="bg" style:family="drawing-page"><style:drawing-page-properties draw:fill="solid" draw:fill-color="{BROWN}" draw:background-size="border"/></style:style>
<style:style style:name="m" style:family="presentation" style:parent-style-name="Talk-title"/><style:style style:name="n" style:family="presentation" style:parent-style-name="Talk-title"/><style:style style:name="big" style:family="text"><style:text-properties fo:font-size="96pt"/></style:style><style:style style:name="w" style:family="presentation" style:parent-style-name="Talk-outline1"/></office:automatic-styles>
<office:master-styles><style:master-page style:name="Talk" style:page-layout-name="p" draw:style-name="bg"><draw:frame presentation:style-name="m" presentation:class="title" presentation:placeholder="true" svg:x="1.6cm" svg:y="1.1cm" svg:width="22cm" svg:height="4.6cm"><draw:text-box/></draw:frame>
<draw:frame presentation:style-name="w" presentation:class="outline" presentation:placeholder="true" svg:x="1.6cm" svg:y="6.4cm" svg:width="22cm" svg:height="6.4cm"><draw:text-box/></draw:frame></style:master-page></office:master-styles>
<office:body><office:presentation>{"".join(slide(i + 1, r) for i, r in enumerate(REASONS))}</office:presentation></office:body></office:document>''')

REST = (700, 610)  # where no tooltip comes up
FRESH = True  # Impress keeps no undo step for a colour from its sidebar, so the slides are loaded anew each time
def settle(desk): desk.do("DiaMode")  # all twelve at once
def master(desk): return desk.doc.getMasterPages().getByIndex(0)
def pose(desk):
    """The box with the colours, open above the master slide. Only the mouse can open it, because whoever asks for it otherwise waits until it is closed."""
    desk.do("NormalMultiPaneGUI"); time.sleep(0.5)
    if not desk.view.IsMasterPageMode: desk.view.IsMasterPageMode = True
    time.sleep(0.6); hand.play([["click", 257, 37], ["wait", 0.5], ["click", 318, 254]]); hand.named("Page Properties"); time.sleep(0.6); hand.play([["click", 250, 195], ["wait", 0.6]])
def remember(desk): global colour; colour = master(desk).Background.FillColor  # the helper takes everything back before it writes something
def own(desk, text):
    """The visitor's own reason on a thirteenth slide, and all of them in their colour."""
    from com.sun.star.drawing.FillStyle import SOLID
    from office import ours
    back = desk.doc.createInstance("com.sun.star.drawing.Background"); back.FillStyle, back.FillColor = SOLID, colour; master(desk).Background = back
    pages = desk.doc.getDrawPages(); page = desk.doc.duplicate(pages.getByIndex(pages.getCount() - 1)); page.Name = f"Reason {pages.getCount()}"
    page.getByIndex(0).setString(str(pages.getCount())); words = page.getByIndex(1); words.setString(text)
    if not ours(text): words.CharFontName, words.CharWeight, words.CharHeight = "DejaVu Serif", 150, 40
    if hasattr(desk.view, "IsMasterPageMode"): desk.view.IsMasterPageMode = False
    desk.do("DiaMode"); time.sleep(0.8)
def save(desk, path): desk.write(path, FilterName="Impress MS PowerPoint 2007 XML")

if __name__ == "__main__": make(sys.argv[1])
