# The lesson "Take the hiss out of a recording": Grandma Rose's old tape, and what the teacher does with it.
import array, time, wave
import hand
TAPE, OWN = "/lesson/tape.wav", "/tmp/recording.wav"
LONGEST, PIECE = 31, 0.8  # seconds of a visitor's recording, and of the quiet that Audacity learns the hiss from
PROFILE, OK = ["click", 639, 248], ["click", 775, 563]
def box(*then):
    """Effect, Noise Removal and Repair, Noise Reduction. The mouse has to go straight across, or the menu closes. The same way as in lessons/hiss.ts."""
    hand.play([["click", 403, 37], ["wait", 0.3], ["move", 488, 256], ["wait", 0.5], ["move", 740, 256], ["wait", 0.1], ["click", 752, 337]]); hand.named("Noise Reduction"); time.sleep(0.4); hand.play([*then])

def pose(audacity): pass
def quiet(file):
    """Where in it the quietest piece begins. The first and the last moments don't count, because the microphone clicks there."""
    with wave.open(file) as w:
        rate, n = w.getframerate(), w.getnframes()
        if w.getnchannels() != 1 or w.getsampwidth() != 2 or not 1.5 * rate < n < LONGEST * rate: raise RuntimeError("no such recording")
        sound = array.array("h", w.readframes(n))
    step = rate // 10; loud = [sum(map(abs, sound[i:i + step:4])) for i in range(0, n - step, step)]; long = round(PIECE * 10)  # tenths of a second
    sums = {i: sum(loud[i:i + long]) for i in range(1, len(loud) - long)}
    return min(sums, key=lambda i: sums[i] or 1e12) / 10  # nothing at all is no hiss
def own(audacity, body, note):
    with open(OWN, "wb") as f: f.write(body)
    at = quiet(OWN); audacity.play(OWN); audacity.do("SelectTracks: Track=0 TrackCount=1 Mode=Set"); audacity.do(f"SelectTime: Start={at} End={at + PIECE} RelativeTo=ProjectStart"); time.sleep(0.5); note("quiet")
    box(PROFILE, ["wait", 0.6], ["key", "ctrl+a"], ["wait", 0.3]); note("known"); box(OK, ["wait", 0.5])
