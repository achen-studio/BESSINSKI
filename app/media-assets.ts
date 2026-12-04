// Only byte-verified, publicly available R2 objects are migrated.
const remoteAssets = new Set([
  "sormoi2moi-oct28-5.webp",
  "le-ciel-pleure-de-lor-cover-oct28.webp",
  "le-ciel-pleure-de-lor-oct28-0.webp",
  "bessinski-share.png",
  "le-ciel.webp",
  "sormoi2moi-oct28-1.webp",
  "sormoi2moi-oct28-3.webp",
  "sormoi2moi-oct28-4.webp",
  "portrait.webp",
  "kevin-portrait-test.jpg",
  "sormoi2moi-oct28-2.webp",
  "sormoi2moi-cover-oct28.webp",
  "sormoi2moi-oct28-0.webp",
  "la-nuit.webp",
  "sormoi-media-3.webp",
  "sormoi-hero.webp",
  "sormoi.webp",
  "le-ciel-pleure-de-lor-oct28-3.webp"
]);

export function mediaAsset(filename: string): string {
  return remoteAssets.has(filename)
    ? `https://bessinski.achen.work/bess/${filename}`
    : `/bess/${filename}`;
}

export function mediaCrossOrigin(filename: string): "anonymous" | undefined {
  return remoteAssets.has(filename) ? "anonymous" : undefined;
}
