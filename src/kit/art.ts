// What a lesson brings along besides its list: how it looks before the film, how to read a screen that is never the same twice, and what of it is unlike all the others.
import type { ComponentType } from "react";
import type { Pixels } from "../live/compare";
import type { Reader } from "./read";
import { art as birthday } from "./birthday";
import { art as cards } from "./name-cards";
import { art as contents } from "./contents";
import { art as hiss } from "./hiss";
import { art as money } from "./money";
import { art as picture } from "./picture";
import { art as secret } from "./secret";
import { art as sign } from "./sign";
import { art as slides } from "./slides";

export type Art = {
  /** The title card. */
  Title: ComponentType;
  /** Without it, the nearest of the filmed pictures is the answer. */
  read?: Reader;
  /** Where the program's playhead is, from 0 to 1. Nothing, if it isn't playing. */
  playhead?(now: Pixels): number | undefined;
};
export const ARTS: Record<string, Art> = { picture, birthday, secret, sign, contents, cards, money, slides, hiss };
