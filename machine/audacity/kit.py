# The teacher's helper inside the computer of the Audacity lesson (lessons/shelf.ts). It takes the same messages as machine/office/office.py, and one more: "hear" gives out what is in the window. "own" brings the visitor's own recording along.
# Audacity has a door for other programs: two pipes, one to ask and one to be answered. The mouse does the rest.
# Usage: python3 kit.py    Needs hand.py and the lesson's own lesson.py beside it, and an open Audacity.
import json, os, select, socketserver, threading, time
os.environ.update(DISPLAY=":99", HOME="/root")
import hand, lesson

PORT, MOST = 5902, 4_000_000
REST, STOP = (1160, 560), (155, 82)
ASK, HEAR = (f"/tmp/audacity_script_pipe.{way}.{os.getuid()}" for way in ("to", "from"))

class Audacity:
    """Audacity, as another program reaches it."""
    def __init__(self):
        """Opening a pipe waits for the other side, and Audacity may be waiting at the other one. So nobody waits here."""
        self.ear, self.kept, self.owes = os.open(HEAR, os.O_RDONLY | os.O_NONBLOCK), b"", 0
        for left in range(100, 0, -1):
            try: self.ask = os.open(ASK, os.O_WRONLY | os.O_NONBLOCK); break
            except OSError:
                if left == 1: raise
                time.sleep(0.1)
    def answer(self, seconds):
        """The next answer, or nothing, if it takes too long. Each one ends with an empty line."""
        end = time.monotonic() + seconds
        while b"\n\n" not in self.kept.lstrip(b"\n"):
            if not select.select([self.ear], [], [], max(0, end - time.monotonic()))[0]: return None
            more = os.read(self.ear, 4096)
            if not more: raise RuntimeError("Audacity is gone")
            self.kept += more
        said, self.kept = self.kept.lstrip(b"\n").split(b"\n\n", 1); return said.decode(errors="replace")
    def do(self, command):
        """While a menu or a box is open, the door is shut: Audacity answers when it is gone. So this closes it, if nothing comes."""
        os.write(self.ask, (command + "\n").encode()); self.owes += 1
        while True:
            said = self.answer(3)
            if said is None: away(); said = self.answer(6)
            if said is None: raise RuntimeError(f"{command}: no answer")
            self.owes -= 1
            if not self.owes: break  # the others were for commands that nobody waits for any more
        if not said.rstrip().endswith("OK"): raise RuntimeError(f"{command}: {said[:160]}")
        return said
    def play(self, file):
        """Nothing but this sound is in the window, as wide and as high as the window allows."""
        self.do("SelectAll:"); self.do("RemoveTracks:"); self.do(f'Import2: Filename="{file}"'); self.do("FitV:"); self.do("FitInWindow:"); self.do("SelectNone:"); self.do("CursTrackStart:")
    def write(self, file):
        self.do("SelectAll:"); self.do(f'Export2: Filename="{file}" NumChannels=1')
        with open(file, "rb") as f: return f.read()

def away():
    """Closes menus and boxes."""
    for _ in range(3): hand.key("esc"); time.sleep(0.15)

def look(): return hand.root.get_image(0, 0, 1280, 700, hand.X.ZPixmap, 0xFFFFFFFF).data
def still(quiet=0.4, limit=8):
    """Waits until the screen has stopped changing."""
    last, since, end = look(), time.monotonic(), time.monotonic() + limit
    while time.monotonic() - since < quiet and time.monotonic() < end:
        time.sleep(0.08); now = look()
        if now != last: last, since = now, time.monotonic()

program = None
def answer(job, body, note):
    global program
    do = job.get("do")
    if do in ("again", "own"): away(); hand.click(*STOP)  # nothing can be taken away while it plays
    program = program or Audacity()
    if do == "keep": return b""  # the tape lies there since the computer was made
    if do == "again": program.play(lesson.TAPE); lesson.pose(program)
    elif do == "own": lesson.own(program, body, note)
    elif do in ("hear", "save"): return program.write("/tmp/heard.mp3")
    else: raise RuntimeError("unknown")
    hand.glide(*REST); still(); return b""

busy = threading.Lock()
class Visitor(socketserver.StreamRequestHandler):
    def handle(self):
        for line in iter(self.rfile.readline, b""):
            job, began, file = json.loads(line), time.monotonic(), b""; size = job.get("size", 0)
            if size > MOST: return
            def note(stage): self.wfile.write(json.dumps({"stage": stage}).encode() + b"\n")  # the page gives up on a helper that says nothing for long
            body, told = b"", began
            while len(body) < size:  # on a thin line a recording is on its way for longer than that
                piece = self.rfile.read1(min(1 << 16, size - len(body)))
                if not piece: return
                body += piece
                if time.monotonic() - told > 1: note("coming"); told = time.monotonic()
            arrived = time.monotonic()
            with busy:
                try: file = answer(job, body, note); said = {"took": round(time.monotonic() - arrived, 2), **({"came": round(arrived - began, 2)} if size else {}), **({"size": len(file)} if file else {"ok": job.get("do")})}
                except Exception as e: print(job.get("do"), repr(e), flush=True); hand.let_go(); said = {"no": str(e)[:200] or type(e).__name__}
            try: self.wfile.write(json.dumps(said, separators=(",", ":")).encode() + b"\n" + file)
            except OSError: return  # the line broke. What was begun is finished all the same

class Room(socketserver.ThreadingTCPServer): allow_reuse_address = daemon_threads = True
if __name__ == "__main__": Room(("127.0.0.1", PORT), Visitor).serve_forever()
