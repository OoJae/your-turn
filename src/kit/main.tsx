import { SHELF, KITS } from "../../lessons/shelf";
import { Load } from "../player/Load";
import { start } from "../start";
import { ARTS } from "./art";
import { Lesson } from "./Lesson";

// All these lessons share one page. Its address says which one it is.
const id = location.pathname.replace(/^\/|(\.html)?\/?$/g, ""), kit = KITS.find((k) => k.id === id), film = SHELF.find((l) => l.id === id)?.film;
start(kit && film ? <Load name={film} also={async () => true}>{(film) => <Lesson film={film} kit={kit} art={ARTS[id]} />}</Load> : <p className="note">There is no lesson with that name. <a href="/lessons">See them all</a>.</p>);
