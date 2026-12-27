// What the page says in every lesson. No browser is needed to read this file, so that dev/voice.ts can have it all spoken.
export const onItsWay = (phone: boolean) => `Your ${phone ? "tap" : "click"} is on its way. The connection is slow.`;
export const COMING = "Hold on. Your computer is on its way.", HERE = "Your computer is here, and its time is running. Press the button below.", RECONNECT = "The connection dropped. Going back to your computer.";
export const later = (instead: string) => `Your computer is taking too long. ${instead} for now.`;
export const TIME = "Time’s up. That computer has been wiped.", WRAP = "That’s a wrap.", WIPED = `${WRAP} Your computer has been wiped.`;
