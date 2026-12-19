const IMAGE_DIMENSION_MAP = {
  "conference-room": { width: 1024, height: 767 },
  "courtyard-parking": { width: 1024, height: 767 },
  "dining-terrace": { width: 1024, height: 767 },
  "event-party-hall": { width: 1024, height: 767 },
  "homestay-exterior": { width: 1600, height: 899 },
  "hotel-exterior": { width: 1016, height: 548 },
  "hotel-kitchen": { width: 1024, height: 581 },
  "room-ac-deluxe": { width: 767, height: 1024 },
  "room-nonac-classic": { width: 767, height: 1024 },
  "room-twin-sharing": { width: 767, height: 1024 },
  "suite-classic": { width: 1024, height: 581 },
  "suite-deluxe": { width: 1000, height: 555 },
  "suite-serene": { width: 996, height: 547 },
  "swimming-pool": { width: 1024, height: 767 },
};

export function getCardImageProps(
  src,
  sizes = "(max-width: 767px) 92vw, (max-width: 991px) 46vw, 420px"
) {
  const clean = String(src || "").trim();
  const match = /^\/images\/([a-z0-9-]+)\.webp$/i.exec(clean);
  if (!match) {
    return { src: clean };
  }
  const stem = match[1].toLowerCase();
  const dims = IMAGE_DIMENSION_MAP[stem];
  if (!dims) {
    return { src: clean };
  }
  return {
    src: clean,
    srcSet: `/images/${stem}-400w.webp 400w, /images/${stem}-640w.webp 640w, ${clean} ${dims.width}w`,
    sizes,
    width: dims.width,
    height: dims.height,
  };
}
