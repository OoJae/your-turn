# The computer of the lesson in Audacity.
FROM debian:trixie
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl xdotool x11-utils python3 python3-xlib python3-numpy python3-pil \
      tigervnc-scraping-server websockify fonts-dejavu fonts-liberation fonts-noto-core adwaita-icon-theme libwebp7 \
      libgtk-3-0t64 at-spi2-core dbus-x11 audacity \
  && rm -rf /var/lib/apt/lists/* && mkdir -p /lesson && chmod a+rwX /lesson && dpkg -s audacity | grep Version
