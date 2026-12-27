# Writes the guest list for the lesson "Sort a list": an OpenDocument spreadsheet with its letters large enough for a phone, and its first column too narrow on purpose.
# Usage: python3 guests.py /lesson/guests.ods
import sys, zipfile

HEAD = ("Name", "Seats", "Can’t eat")
GUESTS = [("Maya", 2, ""), ("Tunde", 1, ""), ("Zoe", 1, "NUTS!"), ("Ada", 3, ""), ("Leo", 2, "milk"), ("Grandma Rose", 1, ""), ("Ben", 2, ""), ("Priya", 2, ""), ("Ines", 1, ""), ("Kofi", 2, ""), ("Omar", 1, "fish"), ("Hana", 1, "")]
WORDS = ' table:default-cell-style-name="words"'
WIDTHS, HEIGHT, LETTERS = (2.3, 1.95, 2.95), 0.82, 16  # cm, cm and points

NAMES = " ".join(f'xmlns:{n}="urn:oasis:names:tc:opendocument:xmlns:{u}:1.0"' for n, u in {"office": "office", "style": "style", "text": "text", "table": "table", "fo": "xsl-fo-compatible", "config": "config", "number": "datastyle", "manifest": "manifest"}.items())
def xml(kind, body): return f'<?xml version="1.0" encoding="UTF-8"?>\n<office:document-{kind} {NAMES} office:version="1.3">{body}</office:document-{kind}>'
def cell(v):
    if v == "": return "<table:table-cell/>"
    if isinstance(v, int): return f'<table:table-cell office:value-type="float" office:value="{v}"><text:p>{v}</text:p></table:table-cell>'
    return f'<table:table-cell{" table:style-name=" + chr(34) + "nuts" + chr(34) if v == "NUTS!" else ""} office:value-type="string"><text:p>{v}</text:p></table:table-cell>'
def style(name, family, inside): return f'<style:style style:name="{name}" style:family="{family}">{inside}</style:style>'
def item(name, kind, value): return f'<config:config-item config:name="{name}" config:type="{kind}">{value}</config:config-item>'

columns = "".join(style(f"c{i}", "table-column", f'<style:table-column-properties style:column-width="{w}cm"/>') for i, w in enumerate(WIDTHS))
row = style("r", "table-row", f'<style:table-row-properties style:row-height="{HEIGHT}cm" style:use-optimal-row-height="false"/>')
nuts = style("nuts", "table-cell", '<style:text-properties fo:color="#c9211e" fo:font-weight="bold"/>')
letters = '<number:text-style style:name="t"><number:text-content/></number:text-style><style:style style:name="words" style:family="table-cell" style:data-style-name="t"/>'  # so that a visitor's name stays what they typed
rows = "".join('<table:table-row table:style-name="r">' + "".join(map(cell, r)) + "</table:table-row>" for r in [HEAD, *GUESTS])
rows += '<table:table-row table:style-name="r" table:number-rows-repeated="40"><table:table-cell/></table:table-row>'
content = xml("content", f'<office:automatic-styles>{letters}{columns}{row}{nuts}</office:automatic-styles><office:body><office:spreadsheet><table:table table:name="Guests">'
    + "".join(f'<table:table-column table:style-name="c{i}"{"" if i == 1 else WORDS}/>' for i in range(len(WIDTHS))) + rows + "</table:table></office:spreadsheet></office:body>")
styles = xml("styles", f'<office:styles><style:default-style style:family="table-cell"><style:text-properties style:font-name="Liberation Sans" fo:font-size="{LETTERS}pt" fo:language="en" fo:country="GB"/></style:default-style></office:styles>')
settings = xml("settings", '<office:settings><config:config-item-set config:name="ooo:view-settings"><config:config-item-map-indexed config:name="Views"><config:config-item-map-entry>'
    + item("ViewId", "string", "view1") + item("ActiveTable", "string", "Guests") + item("ShowPageBreaks", "boolean", "false") + "</config:config-item-map-entry></config:config-item-map-indexed></config:config-item-set></office:settings>")
manifest = f'<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest {NAMES} manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.spreadsheet"/>' + "".join(f'<manifest:file-entry manifest:full-path="{n}.xml" manifest:media-type="text/xml"/>' for n in ("content", "styles", "settings")) + "</manifest:manifest>"

with zipfile.ZipFile(sys.argv[1], "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("mimetype", "application/vnd.oasis.opendocument.spreadsheet", zipfile.ZIP_STORED)
    for name, text in (("content.xml", content), ("styles.xml", styles), ("settings.xml", settings), ("META-INF/manifest.xml", manifest)): z.writestr(name, text)
