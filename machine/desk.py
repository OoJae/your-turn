# Paints the lesson computer's background in the page's own colours: cream paper with the three-colour stripe.
from Xlib import X, Xatom, display

d = display.Display(); screen = d.screen(); root = screen.root
picture = root.create_pixmap(1280, 720, screen.root_depth)
pen = picture.create_gc(foreground=0xF5E9CB)
picture.fill_rectangle(pen, 0, 0, 1280, 720)
for i, colour in enumerate((0xE79A2D, 0xD4501A, 0x8E2F14)):
    pen.change(foreground=colour); picture.fill_rectangle(pen, 0, 336 + 40 * i, 1280, 40)
for name in ("_XROOTPMAP_ID", "ESETROOT_PMAP_ID"):  # where the window manager looks for it
    root.change_property(d.intern_atom(name), Xatom.PIXMAP, 32, [picture.id])
root.change_attributes(background_pixmap=picture); root.clear_area(0, 0, 0, 0)
d.set_close_down_mode(X.RetainPermanent); d.sync()  # the picture stays after this program ends
