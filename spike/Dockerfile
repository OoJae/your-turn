FROM debian:trixie
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl xdotool x11-utils python3 python3-xlib \
      tigervnc-scraping-server websockify fonts-dejavu adwaita-icon-theme \
      libgl1 libegl1 libgtk-3-0t64 at-spi2-core dbus-x11 \
  && rm -rf /var/lib/apt/lists/*
# Debian 13 ships GIMP 3.0.4. The lesson needs 3.2, so use GIMP's own build, checked against its published checksum.
RUN curl -fsSL -o /tmp/gimp.AppImage https://download.gimp.org/gimp/v3.2/linux/GIMP-3.2.8-x86_64.AppImage \
  && echo "8b43dc23e58a1b66ace9dd6d4d5f7e8532f3398e6109f95a1ec0b6ad036aa250  /tmp/gimp.AppImage" | sha256sum -c - \
  && chmod +x /tmp/gimp.AppImage && cd /opt && /tmp/gimp.AppImage --appimage-extract >/dev/null \
  && mv squashfs-root gimp && chmod -R a+rX gimp && rm /tmp/gimp.AppImage
# US National Archives item 549400, Mike Lien, June 1973, marked public domain.
RUN mkdir -p /lesson && curl -fsSL -A "lesson-image-build/1.0" -o /lesson/sails.jpg \
      "https://commons.wikimedia.org/wiki/Special:FilePath/CONTENDER_IN_THE_ANNAPOLIS-NEWPORT_RACE_ON_CHESAPEAKE_BAY_IN_THE_EARLY_HOURS_OF_THE_RACE._THIS_IMPORTANT_SAILING..._-_NARA_-_549400.jpg?width=960" \
  && chmod -R a+rwX /lesson
