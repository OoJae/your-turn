# The poster lesson's computer is the photo lesson's (spike/Dockerfile), and these lines come after it: the same photo in twice the size, and letters for everybody's own word.
RUN apt-get update && apt-get install -y --no-install-recommends python3-pil python3-numpy python3-fonttools python3-brotli fonts-noto-core fonts-noto-cjk libwebp7 && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL -A "lesson-image-build/1.0" -o /lesson/large.jpg \
      "https://commons.wikimedia.org/wiki/Special:FilePath/CONTENDER_IN_THE_ANNAPOLIS-NEWPORT_RACE_ON_CHESAPEAKE_BAY_IN_THE_EARLY_HOURS_OF_THE_RACE._THIS_IMPORTANT_SAILING..._-_NARA_-_549400.jpg?width=1920" \
  && chmod -R a+rwX /lesson
