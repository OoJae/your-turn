# The teacher's helper inside the computer of every GIMP lesson on the shelf (lessons/shelf.ts). It does for GIMP what machine/office/office.py does for LibreOffice, and takes the same messages.
# Usage: python3 kit.py                  Needs hand.py, darkroom.py and the lesson's own lesson.py beside it.
#        python3 kit.py open             asks the one that is running to start GIMP with the lesson's pile of layers, which it makes first
import json, socket, socketserver, sys, threading, time
import darkroom as gimp, hand, lesson

PILE = "/lesson/form.xcf"  # the lesson as it begins
REST = (1160, 680)  # below the window, where the mouse does no harm
def back():
    """The pile as it was, whatever happened since. If GIMP is in a state that we don't know, it starts afresh."""
    try: gimp.swap(PILE)
    except Exception as e: print("a fresh GIMP:", e, flush=True); gimp.start(PILE)
def answer(job):
    do, body = job.get("do"), b""
    if do == "open": gimp.start(lesson.FIRST); lesson.pile(gimp, PILE); back(); lesson.settle(gimp)
    elif do == "keep": pass  # nobody has to keep it: PILE is there since the computer was made
    elif do == "again": back(); lesson.settle(gimp); lesson.pose(gimp); hand.glide(*REST); gimp.still()
    elif do == "own": back(); lesson.settle(gimp); lesson.own(gimp, job["text"]); hand.glide(*REST); gimp.still()
    elif do == "save": body = lesson.save(gimp)
    else: raise RuntimeError("unknown")
    return body

busy = threading.Lock()
class Visitor(socketserver.StreamRequestHandler):
    def handle(self):
        for line in iter(self.rfile.readline, b""):
            job, began, body = json.loads(line), time.monotonic(), b""
            with busy:
                try: body = answer(job); said = {"took": round(time.monotonic() - began, 2), **({"size": len(body)} if body else {"ok": job.get("do")})}
                except Exception as e: print(job.get("do"), repr(e), flush=True); hand.let_go(); said = {"no": str(e)[:200] or type(e).__name__}
            try: self.wfile.write(json.dumps(said, separators=(",", ":")).encode() + b"\n" + body)
            except OSError: return  # the line broke. What was begun is finished all the same

class Room(socketserver.ThreadingTCPServer): allow_reuse_address = daemon_threads = True
if __name__ == "__main__":
    if len(sys.argv) < 2: Room(("127.0.0.1", gimp.PORT), Visitor).serve_forever()
    with socket.create_connection(("127.0.0.1", gimp.PORT), 90) as s:
        s.sendall(json.dumps({"do": sys.argv[1]}).encode() + b"\n")
        with s.makefile() as f: print(f.readline())
