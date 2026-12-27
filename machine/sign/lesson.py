# The lesson "Sign a form without printing it": the adoption papers of a goldfish, and a name on a yellow note.
# Usage: python3 lesson.py /lesson    writes form.png and note.png there. The rest is for machine/gimp/kit.py.
import os, sys, time

FIRST = "/lesson/form.png"
YELLOW, INK, SIZE = (255, 222, 74), (24, 36, 104), (1500, 1000)
NOTE, LINE = (96, 536, 800, 396), (150, 852, 800)  # where the note lies on the form: left, top, width, height. And the line for the name: from, how low, to
NAME = "10,120 40,60 72,8 82,6 84,60 88,122;34,82 70,74 104,70;164,84 144,74 128,92 130,116 150,122 166,98 174,10 168,70 168,112 182,122 196,108;238,84 220,74 202,90 204,116 224,122 240,98 242,82 240,112 254,122 276,106 300,92;368,30 334,34 322,80 342,120 384,118 408,76 394,36 362,28 348,44 378,58 430,40;60,148 180,140 330,142 440,134"  # Ada O. and a line under it, in steps of a pen

def smooth(points, n=14):
    """A pen goes in curves, not from corner to corner."""
    p = [points[0], *points, points[-1]]; out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for k in range(n):
            t = k / n; out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return [*out, points[-1]]
def strokes(text): return [[tuple(float(n) for n in p.split(",")) for p in s.split()] for s in text.split(";") if s.strip()]
def note(text, path, fine=14):
    """A yellow note with this name on it, as large as the line allows, however large it was written."""
    from PIL import Image, ImageDraw
    lines = strokes(text); xs, ys = [x for s in lines for x, _ in s], [y for s in lines for _, y in s]; wide, high = NOTE[2] * 4, NOTE[3] * 4
    k = 4 * min(540 / max(max(xs) - min(xs), 60), 200 / max(max(ys) - min(ys), 60)); left, top = wide / 2 - k * (max(xs) + min(xs)) / 2, 4 * (LINE[1] + 14 - NOTE[1]) - k * max(ys)  # it stands on the line
    ink = Image.new("L", (wide, high), 0); pen = ImageDraw.Draw(ink)
    for s in lines:
        dots = [(left + k * x, top + k * y) for x, y in (smooth(s, fine) if len(s) > 2 else s)]
        for i, (x, y) in enumerate(dots):
            thick = 15 + 7 * min(i, len(dots) - 1 - i, 12) / 12  # it begins and ends thin
            x0, y0 = dots[max(i - 1, 0)]; far = max(1, int(max(abs(x - x0), abs(y - y0)) // 4))
            for j in range(far): u = x0 + (x - x0) * j / far; v = y0 + (y - y0) * j / far; pen.ellipse((u - thick, v - thick, u + thick, v + thick), fill=255)
            pen.ellipse((x - thick, y - thick, x + thick, y + thick), fill=255)
    paper = Image.new("RGBA", (wide // 4, high // 4), (*YELLOW, 255)); paper.paste((*INK, 255), None, ink.resize(paper.size, Image.LANCZOS))
    whole = Image.new("RGBA", SIZE, (*YELLOW, 0)); whole.paste(paper, NOTE[:2]); whole.save(path)  # as large as the form. GIMP's dropper looks in the wrong place on a layer that doesn't begin in the corner

def make(folder):
    from PIL import Image, ImageDraw, ImageFont
    def font(name, size): return ImageFont.truetype(next(p for p in (f"/usr/share/fonts/truetype/{name}", os.environ.get("FONTS", "") + "/" + os.path.basename(name)) if os.path.exists(p)), size)
    head, words, small = font("caprasimo.ttf", 92), font("dejavu/DejaVuSans.ttf", 40), font("dejavu/DejaVuSans.ttf", 26)
    form = Image.new("RGB", (SIZE[0] * 2, SIZE[1] * 2), (255, 255, 255)); pen = ImageDraw.Draw(form); dark, orange = (46, 26, 16), (212, 80, 26)
    pen.rectangle((56, 56, 2943, 1943), outline=orange, width=12); pen.rectangle((84, 84, 2915, 1915), outline=orange, width=4)
    pen.ellipse((2150, 240, 2590, 520), fill=(238, 129, 38)); pen.polygon([(2560, 380), (2790, 230), (2740, 380), (2790, 540)], fill=(212, 80, 26)); pen.polygon([(2330, 260), (2420, 160), (2500, 290)], fill=(212, 80, 26))  # the fish
    pen.ellipse((2220, 320, 2280, 380), fill=(255, 255, 255)); pen.ellipse((2232, 334, 2264, 366), fill=dark); pen.arc((2130, 400, 2230, 470), 10, 80, fill=dark, width=8)
    for x, y, r in ((2070, 330, 22), (2020, 250, 30), (2090, 170, 16)): pen.ellipse((x - r, y - r, x + r, y + r), outline=(90, 150, 190), width=7)
    form = form.resize(SIZE, Image.LANCZOS); pen = ImageDraw.Draw(form)
    pen.text((96, 84), "Adoption papers", font=head, fill=orange); pen.text((96, 206), "for one goldfish, called Gerald", font=words, fill=dark)
    for i, line in enumerate(("I will feed Gerald once a day, whatever he says.", "I will change his water, and turn his castle now and then.", "I will never tell him about the cat.")):
        y = 370 + 92 * i; pen.rectangle((100, y + 4, 136, y + 40), outline=dark, width=4); pen.line((106, y + 20, 116, y + 34, 134, y), fill=orange, width=7); pen.text((168, y - 4), line, font=words, fill=dark)
    pen.line((LINE[0], LINE[1], LINE[2], LINE[1]), fill=dark, width=4); pen.text((150, 866), "Signature", font=small, fill=dark); pen.line((960, 852, 1380, 852), fill=dark, width=4); pen.text((960, 866), "Date", font=small, fill=dark); pen.text((980, 794), "1 April", font=words, fill=dark)
    form.save(f"{folder}/form.png"); note(NAME, f"{folder}/note.png")

def lay(gimp, path):
    """The note goes on top of the form, and it is the layer that the next tool works on."""
    gimp.fu(f'(let ((note (car (gimp-file-load-layer 1 {gimp.image} "{path}")))) (gimp-item-set-name note "My name") (gimp-image-insert-layer {gimp.image} note 0 0) (gimp-displays-flush))')
def pile(gimp, path):
    """The form and the note, as GIMP's own kind of file."""
    gimp.fu(f"(gimp-image-set-resolution {gimp.image} 128 128)"); lay(gimp, "/lesson/note.png"); gimp.fu(f'(gimp-xcf-save 1 {gimp.image} "{path}")')
def settle(gimp): gimp.hand.key("m"); gimp.still()  # the Move tool. Once the box is closed, it pushes the name to where it belongs
BOX, PAPER, OK = [["click", 308, 67], ["wait", 0.7], ["click", 360, 632], ["wait", 1.2], ["click", 1112, 353], ["wait", 0.5]], ["click", 100, 555], ["click", 1084, 505]
def pose(gimp): gimp.hand.play(BOX)  # the menu, the box and its dropper, as at the end of the film
def own(gimp, text):
    """The visitor's own name, on a yellow note of its own. The hand does with it what they did with ours."""
    if len(text) > 30_000: raise RuntimeError("too long for a name")
    note(text, "/tmp/own.png", 4); gimp.fu(f"(gimp-image-remove-layer {gimp.image} {gimp.layers()[0]})"); lay(gimp, "/tmp/own.png"); time.sleep(1)
    gimp.hand.play([*BOX, PAPER, ["wait", 1], OK, ["wait", 0.8]])
def save(gimp):
    gimp.confirm(); path = "/tmp/saved.pdf"
    if os.path.exists(path): os.remove(path)
    gimp.fu(f'(file-pdf-export #:run-mode 1 #:image {gimp.image} #:file "{path}")')
    with open(path, "rb") as f: return f.read()

if __name__ == "__main__": make(sys.argv[1])
