import { Load } from "../player/Load";
import { start } from "../start";
import { Poster } from "./Poster";

start(<Load name="sail-poster" also={async () => true}>{(film) => <Poster film={film} />}</Load>);
