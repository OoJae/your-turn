# Films the teacher's part, inside the cloud computer. It keeps every change on the screen exactly, with no video compression, so the film and
# the live computer look the same at the moment one becomes the other. The teacher's mouse is not in the picture; its path is saved beside it,
# and so are the keys the teacher presses.
# Usage: python3 film.py stages.json out    makes out.json and out.bin, ready for the page. Needs hand.py beside it.
import ctypes, json, sys, threading, time, zlib
import numpy as np
import hand
from Xlib import X, display

W, H, PACE = 1280, 720, 0.04  # at most 25 pictures a second
eye = display.Display(); root = eye.screen().root  # a connection of its own, so looking never holds up the hand
webp = ctypes.CDLL("libwebp.so.7"); webp.WebPEncodeLosslessRGBA.restype = ctypes.c_size_t; webp.WebPFree.argtypes = [ctypes.c_void_p]

def look():
    """The screen, one number a dot."""
    return np.frombuffer(root.get_image(0, 0, W, H, X.ZPixmap, 0xFFFFFFFF).data, "<u4").reshape(H, W) & 0xFFFFFF

def changed(old, new):
    """The smallest box around everything that changed, and what is in it now. Dots that didn't change are see-through, so they cost nothing."""
    is_new = np.ones_like(new, bool) if old is None else old != new
    rows, columns = np.flatnonzero(is_new.any(1)), np.flatnonzero(is_new.any(0))
    if not len(rows): return None
    x, y, w, h = int(columns[0]), int(rows[0]), int(columns[-1] - columns[0]) + 1, int(rows[-1] - rows[0]) + 1
    box = (slice(y, y + h), slice(x, x + w)); dots = np.where(is_new[box], new[box] | 0xFF000000, 0).astype("<u4")
    return (x, y, w, h), dots.view(np.uint8).reshape(h, w, 4)[..., [2, 1, 0, 3]].tobytes()  # red, green, blue, visible

def pack(w, h, dots):
    """A WebP picture that keeps every dot exactly."""
    out = ctypes.c_void_p(); size = webp.WebPEncodeLosslessRGBA(dots, w, h, w * 4, ctypes.byref(out))
    if not size: raise RuntimeError("could not pack a picture")
    body = ctypes.string_at(out, size); webp.WebPFree(out)
    return body

class Film:
    def __init__(self):
        self.stages, self.screen, self.began, self.rolling = [], None, 0.0, True
        self.lock = threading.Lock()

    def clock(self): return round(time.monotonic() - self.began, 3)

    def frame(self):
        with self.lock:
            at, new = self.clock(), look()
            found = changed(self.screen, new)
            if found: self.stages[-1]["pictures"].append([at, *found[0], zlib.compress(found[1], 1)])  # quick for now, packed well after filming
            self.screen = new

    def roll(self):
        while self.rolling:
            since = time.monotonic(); self.frame(); time.sleep(max(0.005, PACE - (time.monotonic() - since)))

    def stage(self, name, steps):
        if self.stages: self.frame()  # what changed until now belongs to the stage before
        with self.lock:
            self.began = time.monotonic()
            self.stages.append({"name": name, "seconds": 0, "pictures": [], "hand": [], "keys": []})
        hand.play(steps); self.frame()
        self.stages[-1]["seconds"] = self.clock()

    def save(self, name):
        at = 0
        with open(name + ".bin", "wb") as out:
            for s in self.stages:
                for p in s["pictures"]:
                    body = pack(p[3], p[4], zlib.decompress(p[5])); out.write(body)
                    p[5:] = [at, len(body)]; at += len(body)
        json.dump({"width": W, "height": H, "stages": self.stages}, open(name + ".json", "w"), separators=(",", ":"))
        return f'{sum(len(s["pictures"]) for s in self.stages)} pictures, {at / 1e6:.1f} MB, {sum(s["seconds"] for s in self.stages):.1f} seconds'

if __name__ == "__main__":
    film = Film()
    hand.watched(lambda *now: film.stages[-1]["hand"].append([film.clock(), *now]))
    def noted(do):
        def both(names, *a):
            stage, since = film.stages[-1], film.clock(); do(names, *a)
            stage["keys"].append([since, round(max(film.clock(), since + 1.1), 3), names])  # long enough to read
        return both
    hand.key, hand.holding = noted(hand.key), noted(hand.holding)

    stages = json.load(open(sys.argv[1]))
    camera = threading.Thread(target=film.roll, daemon=True)
    for i, (name, steps) in enumerate(stages.items()):
        if i == 1: camera.start()
        film.stage(name, steps)
    film.rolling = False; camera.join()
    print(film.save(sys.argv[2]))
