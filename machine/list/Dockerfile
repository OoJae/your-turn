FROM debian:trixie
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl xdotool x11-utils python3 python3-xlib python3-numpy \
      tigervnc-scraping-server websockify fonts-dejavu fonts-liberation fonts-noto-core fonts-noto-cjk adwaita-icon-theme libwebp7 \
      libgtk-3-0t64 at-spi2-core dbus-x11 \
      libreoffice-calc libreoffice-gtk3 libreoffice-style-colibre \
  && rm -rf /var/lib/apt/lists/* && mkdir -p /lesson && chmod a+rwX /lesson && soffice --version
