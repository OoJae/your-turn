# Gets the poster lesson's photo ready, inside its cloud computer. The photo is the one from the photo lesson, and this does what the teacher and the
# visitor did there: straight, cropped, without the hair, and with its colours back, as GIMP made them there.
# Usage: python3 photo.py /lesson/large.jpg /lesson/photo.png
import sys
import numpy as np
from PIL import Image, ImageFilter

BRIGHT, CURVES = 0.625, [1.465, 0.85, 0.79]  # the teacher's white triangle, and how much the click on the sail bent red, green and blue
def light(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def shade(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)

photo = Image.open(sys.argv[1]).convert("RGB"); k = photo.width / 960  # every number below was measured on a copy that is 960 dots wide
hair = [round(v * k) for v in (548, 574, 646, 645)]; water = photo.crop((hair[0] - round(112 * k), hair[1], hair[2] - round(112 * k), hair[3]))
soft = Image.new("L", water.size, 0); soft.paste(255, (round(12 * k), round(12 * k), water.width - round(12 * k), water.height)); photo.paste(water, hair[:2], soft.filter(ImageFilter.GaussianBlur(5 * k)))
photo = photo.rotate(np.degrees(np.arctan2(391 - 407, 693 - 245)), resample=Image.BICUBIC).crop([round(v * k) for v in (26, 34, 934, 613)])
dots = shade(np.maximum(light(np.asarray(photo) / 255), 1e-6) ** CURVES / BRIGHT)
Image.fromarray((dots * 255 + 0.5).astype("uint8")).save(sys.argv[2])
