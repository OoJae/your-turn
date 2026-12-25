// The live view of one machine, opened with a short-lived address that leads to one port and nothing else.
// Behind that port is our own screen server (see 1-freeze.ts), because Daytona's crashes.
import { api, openViews, type Machine } from "./daytona";
import { connect } from "./vnc";

export { ESCAPE, F10 } from "./vnc";
export type View = Awaited<ReturnType<typeof openView>>;

export const VIEW_PORT = 6080;
export async function viewAddress(m: Machine) {
  const { url } = await api("POST", `/sandboxes/${m.id}/ports/${VIEW_PORT}/signed-preview-urls`, { expires_in_seconds: 900 });
  return `${url.replace(/^http/, "ws").replace(/\/$/, "")}/websockify`;
}

export async function openView(m: Machine) {
  const view = await connect(await viewAddress(m));
  openViews.set(m.id, view.close);
  return view;
}
