# The teacher's helper inside the computer of every LibreOffice lesson. It brings the page back to how the film left it, puts the visitor's own words in, and hands out their finished file.
# The page comes in through door.py, and so can nobody else. A message is one line of JSON, as in darkroom.py:
#   keep  {"do": "keep"}      remembers the page as it is now, right after the film
#   again {"do": "again"}     that page is back, whatever happened since. With "fresh": true it is loaded anew
#   own   {"do": "own", "text": "Ada"}      the visitor's own words, by lesson.py
#   save  {"do": "save"}      the finished file
# Usage: python3 office.py    Needs hand.py and the lesson's own lesson.py beside it. LibreOffice must listen on port 2002.
import json, os, socketserver, sys, threading, time
os.environ.update(DISPLAY=":99", HOME="/root")
import hand, uno
from com.sun.star.beans import PropertyValue

PORT, KEPT, SAVED, NOTES = 5902, "/lesson/kept", "/tmp/saved", "/lesson/kept.json"; REST = (1160, 560)  # REST is where the mouse does no harm. KEPT is a folder, so that the page keeps its name in the window's title
def props(**all): return tuple(PropertyValue(k, 0, v, 0) for k, v in all.items())

class Desk:
    """LibreOffice, as another program reaches it."""
    def __init__(self):
        here = uno.getComponentContext(); find = here.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", here)
        self.context = find.resolve("uno:socket,host=127.0.0.1,port=2002;urp;StarOffice.ComponentContext"); self.new = lambda name: self.context.ServiceManager.createInstanceWithContext(name, self.context)
        self.desktop = self.new("com.sun.star.frame.Desktop")
    @property
    def doc(self): return next(d for d in self.desktop.getComponents() if hasattr(d, "getCurrentController") and d.getCurrentController())
    @property
    def view(self): return self.doc.getCurrentController()
    def do(self, command, **args): self.new("com.sun.star.frame.DispatchHelper").executeDispatch(self.view.getFrame(), f".uno:{command}", "", 0, props(**args))
    def write(self, path, **how): self.doc.storeToURL(f"file://{path}", props(**how))
    @property
    def steps(self): return [*self.doc.getUndoManager().getAllUndoActionTitles()]

def look(): return hand.root.get_image(0, 0, 1280, 700, hand.X.ZPixmap, 0xFFFFFFFF).data
def still(quiet=0.4, limit=6):
    """Waits until the screen has stopped changing."""
    last, since, end = look(), time.monotonic(), time.monotonic() + limit
    while time.monotonic() - since < quiet and time.monotonic() < end:
        time.sleep(0.08); now = look()
        if now != last: last, since = now, time.monotonic()

def note(**what): json.dump(what, open(NOTES, "w"))
def ours(text):
    """Whether the page's own typeface has all these letters. For the others the large words get one that does."""
    return all(c in " \u2018\u2019\u201c\u201d\u2013\u2014\u20ac" or "!" <= c <= "~" or "\u00a1" <= c <= "\u00ff" for c in text)
def keep(desk):
    os.makedirs(KEPT, exist_ok=True); file = f"{KEPT}/{os.path.splitext(os.path.basename(desk.doc.getURL()))[0]}"; desk.write(file); note(steps=desk.steps, file=file)
def again(desk, fresh=False, pose=True):
    """Takes back what the visitor did. If their changes can't be counted any more, the page is loaded as it was kept. `pose`: and everything lies there as at the end of the film."""
    for _ in range(3): hand.key("esc"); time.sleep(0.12)  # menus and boxes
    fresh = fresh or getattr(lesson, "FRESH", False); kept = json.load(open(NOTES)); want, undo = kept["steps"], desk.doc.getUndoManager()
    if not fresh:
        for _ in range(200):
            now = desk.steps  # the newest first
            if now[len(now) - len(want):] != want or len(now) <= len(want): break
            undo.undo()
        for _ in range(20):
            if len(desk.steps) >= len(want) or not undo.isRedoPossible(): break
            undo.redo()
    if fresh or desk.steps != want: getattr(lesson, "leave", lambda _: None)(desk); desk.view.getFrame().loadComponentFromURL(f"file://{kept['file']}", "_self", 0, props(OnMainThread=True)); time.sleep(0.5); note(steps=[], file=kept["file"])
    if pose: lesson.pose(desk); hand.glide(*REST); still()
def own(desk, text): getattr(lesson, "remember", lambda _: None)(desk); again(desk, pose=False); lesson.own(desk, text); hand.glide(*REST); still()
def save(desk):
    lesson.save(desk, SAVED)
    with open(SAVED, "rb") as f: return f.read()

busy = threading.Lock()
class Visitor(socketserver.StreamRequestHandler):
    def handle(self):
        for line in iter(self.rfile.readline, b""):
            job, began, body = json.loads(line), time.monotonic(), b""
            with busy:
                try:
                    desk, do = Desk(), job.get("do")
                    if do == "keep": keep(desk)
                    elif do == "again": again(desk, job.get("fresh", False))
                    elif do == "own": own(desk, job["text"])
                    elif do == "save": body = save(desk)
                    else: raise RuntimeError("unknown")
                    answer = {"took": round(time.monotonic() - began, 2), **({"size": len(body)} if body else {"ok": do})}
                except Exception as e: why = getattr(e, "Message", "") or str(e) or type(e).__name__; print(job.get("do"), why, flush=True); hand.let_go(); answer = {"no": why[:200]}
            try: self.wfile.write(json.dumps(answer, separators=(",", ":")).encode() + b"\n" + body)
            except OSError: return  # the line broke. What was begun is finished all the same

class Office(socketserver.ThreadingTCPServer): allow_reuse_address = daemon_threads = True
if __name__ == "__main__":
    import lesson; REST = getattr(lesson, "REST", REST)
    Office(("127.0.0.1", PORT), Visitor).serve_forever()
