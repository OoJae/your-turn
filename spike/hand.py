# The teacher's hand, inside the cloud computer. One mouse does both the moving and the clicking, exactly like a visitor's live screen.
# (xdotool moves with one X device and clicks with another. GIMP keeps a tool for each, so it swaps tools and closes the Levels box.)
# Usage: python3 hand.py '[["click",335,66],["wait",0.9],["drag",803,359,606,359],["key","shift+ctrl+j"],["with","ctrl","click",300,200],["top","Levels"]]'
import json, sys, time
from Xlib import X, XK, display
from Xlib.ext import xtest
from Xlib.protocol import event

d = display.Display(); root = d.screen().root

def move(x, y):
    xtest.fake_input(d, X.MotionNotify, x=int(x), y=int(y)); d.sync()

def glide(x, y, steps=12):
    p = root.query_pointer()
    for i in range(1, steps + 1):
        move(p.root_x + (x - p.root_x) * i / steps, p.root_y + (y - p.root_y) * i / steps); time.sleep(0.02)

def button(down):
    xtest.fake_input(d, X.ButtonPress if down else X.ButtonRelease, 1); d.sync()

def click(x, y):
    glide(x, y); time.sleep(0.1); button(True); time.sleep(0.08); button(False)

def double(x, y):
    click(x, y); time.sleep(0.09); button(True); time.sleep(0.06); button(False)

def follow(points):
    """Along a line with corners, at an even speed."""
    for (x, y), (x2, y2) in zip(points, points[1:]):
        n = max(1, round(((x2 - x) ** 2 + (y2 - y) ** 2) ** 0.5 / 8))
        for i in range(1, n + 1): move(x + (x2 - x) * i / n, y + (y2 - y) * i / n); time.sleep(0.02)

def drag(x, y, *to):
    """To one place, or on through several: x, y, x2, y2, x3, y3 ..."""
    glide(x, y); time.sleep(0.1); button(True); time.sleep(0.1)
    if len(to) == 2: glide(*to, 20)
    else: follow([(x, y), *zip(to[::2], to[1::2])])
    time.sleep(0.1); button(False)

NAMES = {"ctrl": "Control_L", "shift": "Shift_L", "enter": "Return", "tab": "Tab", "esc": "Escape"}
def press(name, down):
    xtest.fake_input(d, X.KeyPress if down else X.KeyRelease, d.keysym_to_keycode(XK.string_to_keysym(NAMES.get(name, name)))); d.sync()

def key(names):
    names = names.split("+")
    for n in names: press(n, True); time.sleep(0.03)
    for n in reversed(names): press(n, False)

def holding(name, what, *args):
    """Does something while a key is held down."""
    press(name, True); time.sleep(0.2); DO[what](*args); time.sleep(0.15); press(name, False)

def watched(note):
    """From here on the hand is slower, starts and stops gently, and says where it is and whether it presses: note(x, y, down)."""
    global move, button, glide
    if not hasattr(watched, "note"):
        fast, plain, now = move, button, [640, 360, 0]
        def move(x, y): fast(x, y); now[:2] = round(x), round(y); watched.note(*now)
        def button(down): plain(down); now[2] = int(down); watched.note(*now)
        def glide(x, y, steps=30):
            p = root.query_pointer()
            for i in range(1, steps + 1):
                k = i / steps; k = k * k * (3 - 2 * k)
                move(p.root_x + (x - p.root_x) * k, p.root_y + (y - p.root_y) * k); time.sleep(0.02)
    watched.note = note

def let_go():
    """After something went wrong halfway."""
    button(False)
    for name in ("ctrl", "shift"): press(name, False)

def walk(w):
    """This window and all the windows in it."""
    yield w
    try: inside = w.query_tree().children
    except Exception: return  # it went away while we looked
    for c in inside: yield from walk(c)

def named(title, seconds=8):
    """The windows with this title, as soon as there are any."""
    for _ in range(seconds * 20):
        found = []
        for w in walk(root):
            try:
                if w.get_wm_name() == title and w.get_wm_class(): found.append(w)
            except Exception: pass  # it went away while we looked
        if found: return found
        time.sleep(0.05)
    raise RuntimeError(f"no window called {title}")

def state(w, on, *names):
    """Asks the window manager to switch one or two of a window's states on or off."""
    data = (32, [int(on), *([d.intern_atom(f"_NET_WM_STATE_{n}") for n in names] + [0])[:2], 1, 0])
    root.send_event(event.ClientMessage(window=w, client_type=d.intern_atom("_NET_WM_STATE"), data=data), event_mask=X.SubstructureRedirectMask | X.SubstructureNotifyMask); d.sync()

def top(title):
    """Keeps a window above the others. GIMP's main window would cover Levels as soon as somebody clicks the photo."""
    for w in named(title): state(w, True, "ABOVE")

def fill(kind):
    """Makes this kind of program's window as large as the screen."""
    for w in list(walk(root)):
        try:
            if kind in (w.get_wm_class() or ()): state(w, True, "MAXIMIZED_VERT", "MAXIMIZED_HORZ")
        except Exception: pass  # it went away while we looked

def put(w, x, y):
    """This window goes here in its usual size, wherever somebody left it and however large they made it."""
    state(w, False, "SHADED"); state(w, False, "MAXIMIZED_VERT", "MAXIMIZED_HORZ"); w.configure(x=int(x), y=int(y)); d.sync()
def place(title, x, y):
    for w in named(title): put(w, x, y)

# Looked up at the moment of use, because film.py puts its own glide, move and press in place of these.
DO = {"click": lambda *a: click(*a), "double": lambda *a: double(*a), "drag": lambda *a: drag(*a), "move": lambda *a: glide(*a), "key": lambda *a: key(*a), "with": lambda *a: holding(*a), "wait": time.sleep, "top": top, "place": place, "fill": fill}

def play(steps):
    for name, *args in steps: DO[name](*args)

if __name__ == "__main__": play(json.loads(sys.argv[1]))
