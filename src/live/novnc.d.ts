declare module "@novnc/novnc" {
  export default class RFB extends EventTarget {
    constructor(host: HTMLElement, line: WebSocket, options?: object);
    viewOnly: boolean; scaleViewport: boolean; background: string; qualityLevel: number; compressionLevel: number;
    focus(options?: FocusOptions): void;
    sendKey(key: number, code: string | null, down?: boolean): void;
    getImageData(): ImageData;
    disconnect(): void;
  }
}
