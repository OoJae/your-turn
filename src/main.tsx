import { createRoot } from "react-dom/client";
import "@fontsource/caprasimo/400.css";
import "@fontsource-variable/jost";
import "./style.css";
import "./live/broke";
import { Player } from "./player/Player";

createRoot(document.getElementById("root")!).render(<Player />);
