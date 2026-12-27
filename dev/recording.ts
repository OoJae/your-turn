// A recording for the tests that play a visitor with one of their own: eight seconds of Grandma Rose's tape, with two seconds of nothing but hiss in front.
export async function recording(from = 0.5, seconds = 8) {
  const tape = Buffer.from(await Bun.file(`${import.meta.dir}/../machine/hiss/tape.wav`).bytes()), rate = tape.readUInt32LE(24) * 2, head = Buffer.from(tape.subarray(0, 44)), sound = tape.subarray(44 + from * rate, 44 + (from + seconds) * rate);
  head.writeUInt32LE(36 + sound.length, 4); head.writeUInt32LE(sound.length, 40); return Buffer.concat([head, sound]);
}
