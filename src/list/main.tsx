import { Load } from "../player/Load";
import { start } from "../start";
import { List } from "./List";

start(<Load name="guest-list" also={async () => true}>{(film) => <List film={film} />}</Load>);
