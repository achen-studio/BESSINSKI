// Reuse decoded images across hero scenes; GPU textures remain renderer-owned.
const images = new Map<string, Promise<HTMLImageElement>>();

export function loadHeroImage(source: string): Promise<HTMLImageElement> {
  const url = new URL(source, window.location.href).href;
  const existing = images.get(url);
  if (existing) return existing;
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    // Same-origin requests match HTML images; remote WebGL sources require CORS.
    if (new URL(url).origin !== window.location.origin) image.crossOrigin = "anonymous";
    image.onload = () => {
      image.onload = image.onerror = null;
      image.decode().then(() => resolve(image), reject);
    };
    image.onerror = () => {
      image.onload = image.onerror = null;
      reject(new Error(`Unable to load hero image: ${url}`));
    };
    image.src = url;
  }).catch(error => { images.delete(url); throw error; });
  images.set(url, pending);
  return pending;
}
