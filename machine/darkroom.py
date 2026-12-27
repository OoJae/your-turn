# Where the visitor's own photo goes, inside their cloud computer. GIMP starts afresh with the photo, the teacher's hand does the first steps
# on it, and the finished photo goes back the same way. The page comes in through door.py, and so can nobody else.
# A message is one line of JSON. If it names a size, that many bytes follow it.
#   open  {"do": "open", "size": 200000} and the photo      GIMP starts with it
#   play  {"do": "play", "stages": {"linear": [["click", 1042, 165]]}}      the hand works, and says where it is
#   save  {"do": "save"}      presses OK if a box is still open, and sends the photo as it is then
# In the poster lesson the photo is a pile of layers, and there are three more:
#   keep  {"do": "keep"}      puts the pile aside as it is now
#   again {"do": "again"}     brings that pile back, whatever happened since
#   word  {"do": "word", "text": "LAGOS"}      the visitor's own word takes the place of the one on the poster, letter by letter
# Usage: python3 darkroom.py    Needs hand.py beside it.
#        python3 darkroom.py /lesson/sails.jpg    asks the one that is running for a fresh GIMP with this photo
import json, os, re, socket, socketserver, struct, subprocess, sys, threading, time
os.environ.update(DISPLAY=":99", HOME="/root")
import hand
from Xlib import X

PORT, FU = 5902, 10008  # ours, and the one where GIMP takes scripts. Both can only be reached from inside.
PHOTO, SAVED, PILE, MOST = "/tmp/photo.jpg", "/tmp/saved.jpg", "/lesson/pile.xcf", 12_000_000  # bytes
SERVER = f'(plug-in-script-fu-server #:run-mode 1 #:ip "127.0.0.1" #:port {FU} #:logfile "/tmp/script-fu.log")'
TITLE, ROLE = hand.d.intern_atom("_NET_WM_NAME"), hand.d.intern_atom("WM_WINDOW_ROLE")

class Over(Exception): """Somebody opened another photo, or this one again."""

def windows():
    """Every window in sight that has a title. The window manager keeps a tiny one outside the screen, and so does GIMP once somebody has dragged a layer out of its list."""
    for w in hand.walk(hand.root):
        try:
            name = w.get_full_property(TITLE, X.AnyPropertyType)
            if name and name.value and w.get_attributes().map_state == X.IsViewable and w.get_geometry().width > 9: yield (name.value if isinstance(name.value, str) else bytes(name.value).decode("utf8", "replace")), w
        except Exception: pass  # it went away while we looked
def window(fits): return next((w for title, w in windows() if fits(title)), None)

def until(there, seconds, what):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        found = there()
        if found: return found
        time.sleep(0.05)
    raise RuntimeError(f"no {what} after {seconds} seconds")

def look(): return hand.root.get_image(0, 0, 1280, 720, X.ZPixmap, 0xFFFFFFFF).data
def still(quiet=0.4, limit=5):
    """Waits until the screen has stopped changing."""
    last, since, end = look(), time.monotonic(), time.monotonic() + limit
    while time.monotonic() - since < quiet and time.monotonic() < end:
        time.sleep(0.08); now = look()
        if now != last: last, since = now, time.monotonic()

def fu(script):
    """Asks GIMP to run a line of Script-Fu, and returns its answer."""
    with socket.create_connection(("127.0.0.1", FU), 5) as s:
        script = script.encode(); s.settimeout(30); s.sendall(b"G" + struct.pack(">H", len(script)) + script)
        with s.makefile("rb") as f: _, failed, n = struct.unpack(">cBH", f.read(4)); text = f.read(n).decode("utf8", "replace")
    if failed: raise RuntimeError(text)
    return text

gimp, image = None, 1  # the program, and its number for the photo
def main(title=""): return window(lambda t: t.endswith("GIMP") and t.lstrip("*").startswith(title))
def shown(photo, seconds):
    name = os.path.splitext(os.path.basename(photo))[0]; until(lambda: main(f"[{name}]") or main(f"{name}."), seconds, "photo in GIMP")  # in brackets, unless it is GIMP's own kind of file
    w = main(); w.configure(x=0, y=29, width=1278, height=600)  # as the lesson has it
    hand.glide(640, 690); hand.key("shift+ctrl+j"); still()  # the whole photo, as large as it fits

def start(photo):
    """A fresh GIMP with this photo in it. Takes a quarter of a minute on a computer that has just been brought back.
    It keeps its splash picture: with --no-splash GIMP puts off a one-time reset until its photo area first gets focus, and the visitor's
    first click would then swap the tool and close the Levels box (gimp_set_focused_once in GIMP's source)."""
    global gimp, image
    subprocess.run(["pkill", "-9", "-f", "/opt/gimp"])
    if gimp: gimp.wait()
    until(lambda: not main(), 5, "end of the old GIMP")
    with open("/tmp/gimp.log", "w") as log:
        gimp = subprocess.Popen(["/opt/gimp/AppRun", photo, "--batch-interpreter", "plug-in-script-fu-eval", "-b", SERVER], stdout=log, stderr=log, start_new_session=True)
    shown(photo, 40); image = 1

def swap(photo):
    """This photo takes the place of the one that is open now. Fails if somebody left GIMP in a state we don't know."""
    global image
    for _ in range(4): hand.key("esc"); time.sleep(0.12)  # menus, boxes, and a tool that isn't done
    others = [t for t, _ in windows() if not t.endswith("GIMP")]
    if others or box(): raise RuntimeError(f"still open: {others}")
    old, image = [int(n) for n in re.findall(r"\d+", fu("(car (gimp-get-images))"))], int(re.search(r"\d+", fu(f'(car (gimp-file-load 1 "{photo}"))'))[0])
    fu(f"(gimp-image-undo-enable {image})")  # GIMP leaves it off for a photo that a script has loaded
    fu(f"(gimp-displays-reconnect {old[0]} {image})" if len(old) == 1 else f"(gimp-display-new {image})")
    shown(photo, 5)

def box():
    """An open box of one of GIMP's tools, such as Levels or Hue-Saturation. It may be rolled up, and then nobody sees it."""
    for w in hand.walk(hand.root):
        try:
            role = w.get_full_property(ROLE, X.AnyPropertyType)
            if role and re.fullmatch(rb"gimp-.+-tool", bytes(role.value)): return w
        except Exception: pass  # it went away while we looked
def confirm():
    """Presses OK in an open box, because GIMP leaves out of the saved photo what nobody has confirmed. The visitor may have dragged the box half off the screen,
    enlarged it, unfolded parts of it or turned Levels into Curves. OK is always in its lower right corner."""
    for _ in range(2):  # the first click may only close a menu
        w = box()
        if not w: return
        size = w.get_geometry(); hand.put(w, min(753, 1278 - size.width), max(0, min(53, 690 - size.height))); time.sleep(0.3)
        at, size = hand.root.translate_coords(w, 0, 0), w.get_geometry(); hand.click(at.x + size.width - 51, at.y + size.height - 23)
        end = time.monotonic() + 5
        while time.monotonic() < end:
            if not box(): return still(0.3)
            time.sleep(0.05)
    raise RuntimeError("a box stays open")

def save():
    confirm()
    if os.path.exists(SAVED): os.remove(SAVED)
    fu(f'(file-jpeg-export #:run-mode 1 #:image {image} #:file "{SAVED}" #:options -1 #:quality 0.94 #:sub-sampling "sub-sampling-1x1")')
    with open(SAVED, "rb") as f: return f.read()

# The poster. Everything here is measured in the photo's own dots.
WIDE, EDGE, RIGHT, LARGEST, MIDDLE = 1816, 910, 1786, 440, 232  # the photo, where the big sail ends at the height of the word, where the word ends, how large its letters may be, and where its middle is
OURS, OTHERS = "Caprasimo Regular", "DejaVu Serif Bold"  # the page's own typeface, and one for words with letters that it doesn't have
def layers(): return [int(n) for n in re.findall(r"\d+", fu(f"(gimp-image-get-layers {image})"))]
def size(text, font):
    """How wide and high the letters are at 100 dots, and how wide the first one is."""
    wide = [int(n) for n in re.findall(r"\d+", fu(f'(let ((f (car (gimp-font-get-by-name "{font}")))) (append (gimp-text-get-extents-font {quoted(text)} 100 f) (gimp-text-get-extents-font {quoted(text[0])} 100 f)))'))]
    return wide[0], wide[1], wide[4]
def quoted(text): return '"' + re.sub(r'(["\\])', r"\\\1", text) + '"'
def word(text):
    """The sail hides about a third of the first letter, and the rest fits beside it."""
    found = [n for n in layers() if "1" in fu(f"(car (gimp-item-id-is-text-layer {n}))")]
    if not found: raise RuntimeError("no word on the poster")
    layer, font = found[0], OURS if re.fullmatch("[ -~\u00a1-\u00ff\u2018\u2019\u201c\u201d\u2013\u2014\u20ac]*", text) else OTHERS
    wide, high, first = size(text, font); large = min(LARGEST, 100 * (RIGHT - EDGE) / (wide - first / 3)); x, y = EDGE - first / 300 * large, MIDDLE - high * large / 200
    fu(f'(begin (gimp-image-undo-group-start {image}) (gimp-text-layer-set-text {layer} " ") (gimp-text-layer-set-font {layer} (car (gimp-font-get-by-name "{font}"))) (gimp-text-layer-set-font-size {layer} {large:.1f} 0) (gimp-layer-set-offsets {layer} {round(x)} {round(y)}) (gimp-image-reorder-item {image} {layer} 0 1) (gimp-image-set-selected-layers {image} (vector {layer})))')  # between the sail and the photo, wherever it was
    try:
        for i in range(1, len(text) + 1): fu(f"(begin (gimp-text-layer-set-text {layer} {quoted(text[:i])}) (gimp-displays-flush))"); time.sleep(0.09)
    finally: fu(f"(gimp-image-undo-group-end {image})")

busy, turn = threading.Lock(), 0
class Visitor(socketserver.StreamRequestHandler):
    def tell(self, body=b"", **words):
        try: self.wfile.write(json.dumps({**words, **({"size": len(body)} if body else {})}, separators=(",", ":")).encode() + b"\n" + body)
        except OSError: pass  # the line broke. What was begun is finished all the same.

    def handle(self):
        global turn
        for line in iter(self.rfile.readline, b""):
            job = json.loads(line); do, size = job.get("do"), job.get("size", 0)
            if size > MOST: return self.tell(no="too large")
            body = self.rfile.read(size)
            if len(body) < size: return
            if do == "open": turn += 1  # stops the hand
            mine = turn
            with busy:
                try: answer = self.answer(do, job, body, mine)
                except Exception as e:
                    if not isinstance(e, Over): print(do, repr(e), flush=True)
                    hand.watched(lambda *now: None); hand.let_go(); answer = {"no": str(e)[:200] or "over"}
            self.tell(**answer)

    def answer(self, do, job, body, mine):
        began = time.monotonic(); hand.watched(lambda *now: None)
        if do == "open":
            if body:
                with open(PHOTO, "wb") as f: f.write(body)
            photo = PHOTO if body else job["file"]
            try:
                if job.get("fresh"): raise RuntimeError("asked for")
                swap(photo)
            except Exception as e: print("a fresh GIMP:", e, flush=True); self.tell(fresh=True); start(photo)
        elif do == "keep": fu(f'(gimp-xcf-save 1 {image} "{PILE}")')
        elif do == "again": swap(PILE); hand.key("m"); still()  # the Move tool in hand
        elif do == "word": word(job["text"])
        elif do in ("play", "save"):
            def note(*now):
                if mine != turn: raise Over
                self.tell(hand=now)
            hand.watched(note)
            if do == "save": return {"body": save(), "took": round(time.monotonic() - began, 2)}
            for name, steps in job["stages"].items(): self.tell(stage=name); hand.play(steps)
        else: return {"no": "unknown"}
        return {"ok": do, "took": round(time.monotonic() - began, 2)}

class Darkroom(socketserver.ThreadingTCPServer): allow_reuse_address = daemon_threads = True
if __name__ == "__main__":
    if len(sys.argv) < 2: Darkroom(("127.0.0.1", PORT), Visitor).serve_forever()
    with socket.create_connection(("127.0.0.1", PORT), 60) as s:
        s.sendall(json.dumps({"do": "open", "file": sys.argv[1], "fresh": True}).encode() + b"\n")
        with s.makefile() as f: print(next(line for line in f if '"ok"' in line or '"no"' in line))
