# The computer of every lesson in LibreOffice Writer, Calc, Draw and Impress. The lesson with the guest list has one of its own (machine/list), from before.
FROM debian:trixie
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl xdotool x11-utils python3 python3-xlib python3-numpy python3-pil python3-uno python3-fonttools python3-brotli \
      tigervnc-scraping-server websockify fonts-dejavu fonts-liberation fonts-noto-core fonts-noto-cjk adwaita-icon-theme libwebp7 \
      libgtk-3-0t64 at-spi2-core dbus-x11 \
      libreoffice-writer libreoffice-calc libreoffice-draw libreoffice-impress libreoffice-gtk3 libreoffice-style-colibre \
  && rm -rf /var/lib/apt/lists/* && mkdir -p /lesson && chmod a+rwX /lesson && soffice --version
