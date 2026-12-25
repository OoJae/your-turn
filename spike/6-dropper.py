# Test 6, first half: do the lesson's clicks really repair the photo in GIMP 3.2, in any order?
# Free: it uses the GIMP already on this Mac, with no window and its own settings folder. From the project folder:
#   GIMP3_DIRECTORY="$PWD/spike/results/gimp" /Applications/GIMP.app/Contents/MacOS/gimp-console-3.2 --no-interface --quit \
#     --batch-interpreter=python-fu-eval --batch "exec(open('spike/6-dropper.py').read())"
# The dropper is a mouse tool, so its colour rule is copied from GIMP's source; GIMP itself does the picking and the colours.
# Still to do: the same clicks with a mouse, on a streamed screen.
import math, os
import gi
gi.require_version("Gimp", "3.0")
from gi.repository import Gimp, Gio

HERE = os.path.join(os.getcwd(), "spike")
LINEAR, DEFAULT = Gimp.TRCType.LINEAR, Gimp.TRCType.PERCEPTUAL
RED, GREEN, BLUE, ALL = (getattr(Gimp.HistogramChannel, c) for c in ("RED", "GREEN", "BLUE", "VALUE"))
SPOTS = {"sail": (336, 156), "jacket": (526, 429)}
AREAS = {"sail": (330, 150, 12, 12), "sea": (20, 440, 400, 180), "whole": (0, 0, 960, 648)}


class Levels:
    """One open Levels window: its settings stay live on the photo, so a later click can be fooled by an earlier one."""

    def __init__(self, name, sample_merged, mode=LINEAR):
        self.name, self.merged, self.mode = name, sample_merged, mode
        self.image = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(f"{HERE}/sails.jpg"))
        self.photo = self.image.get_layers()[0]
        # GIMP 3.2.4 always picks from the original if there is one layer; 3.2.6 and later don't. An empty layer makes both act like 3.2.8.
        empty = Gimp.Layer.new(self.image, "empty", 960, 648, Gimp.ImageType.RGBA_IMAGE, 100, Gimp.LayerMode.NORMAL)
        empty.fill(Gimp.FillType.TRANSPARENT)
        self.image.insert_layer(empty, None, 0)
        self.filters = {}
        for channel in (RED, GREEN, BLUE, ALL):
            f = self.filters[channel] = Gimp.DrawableFilter.new(self.photo, "gimp:levels", "Levels")
            f.get_config().set_property("trc", mode)
            f.get_config().set_property("channel", channel)
            f.update()
            self.photo.append_filter(f)

    def set(self, channel, setting, value):
        self.filters[channel].get_config().set_property(setting, value)
        self.filters[channel].update()

    def brighten(self):
        """The teacher drags the white triangle."""
        self.set(ALL, "high-input", 0.6)
        return self.look("brighten")

    def click(self, spot):
        """The middle dropper: app/operations/gimplevelsconfig.c lines 620-640 and 677-720."""
        c = self.image.pick_color([self.photo], *SPOTS[spot], self.merged, True, 3).color.get_rgba()
        light = [c.red, c.green, c.blue]
        brightness = 0.22248840 * light[0] + 0.71690369 * light[1] + 0.06060791 * light[2]
        screen = [v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055 for v in light]
        for channel, v in zip((RED, GREEN, BLUE), light if self.mode == LINEAR else screen):
            self.set(channel, "gamma", min(10, max(0.1, math.log(v) / math.log(brightness))))
        return self.look(spot)

    def look(self, step):
        copy = self.image.duplicate()
        layer, seen = copy.flatten(), {}
        for area, box in AREAS.items():
            copy.select_rectangle(Gimp.ChannelOps.REPLACE, *box)
            seen[area] = [round(layer.histogram(c, 0, 1).mean) for c in (RED, GREEN, BLUE)]
        Gimp.Selection.none(copy)
        self.name += f"-{step}"
        Gimp.file_save(Gimp.RunMode.NONINTERACTIVE, copy, Gio.File.new_for_path(f"{HERE}/results/{self.name}.png"), None)
        print(f"{self.name:48}", seen)
        return seen


neutral = lambda c: max(c) - min(c) <= 6
ours = Levels("ours", sample_merged=False)
pink, jacket, sail, again = ours.brighten(), ours.click("jacket"), ours.click("sail"), ours.click("sail")
theirs = Levels("gimps-own-settings", sample_merged=True)
theirs.brighten()
cyan = theirs.click("sail")
swapped = Levels("gimps-own-settings", sample_merged=True)
swapped.click("jacket")
back = swapped.click("sail")
dark = Levels("gimps-own-colour-mode", sample_merged=False, mode=DEFAULT).click("sail")
checks = {
    "pink before the first click": pink["sail"][0] - pink["sail"][2] > 40,
    "the jacket turns the sea green": jacket["sea"][1] == max(jacket["sea"]),
    "the sail then turns white-grey, and the sea blue": neutral(sail["sail"]) and sail["sea"][2] - sail["sea"][0] >= 8,
    "a second click on the sail changes nothing": again == sail,
    "trap 1, Sample merged left on: the sail turns cyan": not neutral(cyan["sail"]),
    "trap 1 again: jacket then sail goes back to pink": back["sail"][0] - back["sail"][1] > 40,
    "trap 2, default colour mode: nearly black": max(dark["whole"]) < 60,
}
print("PASS" if all(checks.values()) else "NOT PASSED")
for what, ok in checks.items():
    print("  yes" if ok else "  NO ", what)
