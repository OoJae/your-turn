# The lesson computer's one door to the outside. Behind it are two rooms: the live screen, and the darkroom for the visitor's own photo.
# Usage: python3 door.py
from websockify.websocketproxy import ProxyRequestHandler, WebSocketProxy

DOOR, SCREEN, DARKROOM = 6080, 5901, 5902

class Door(ProxyRequestHandler):
    def validate_connection(self):  # websockify gives every connection a process of its own, so this changes nothing for the others
        if self.path.split("?")[0].endswith("/photo"): self.server.target_port = DARKROOM

if __name__ == "__main__": WebSocketProxy(RequestHandlerClass=Door, listen_port=DOOR, target_host="127.0.0.1", target_port=SCREEN).start_server()
