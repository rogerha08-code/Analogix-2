// Busca automáticamente la foto de cada equipo en src/assets/xiaomi, src/assets/android y src/assets/relojes, src/assets/consolas, src/assets/audifonos y src/assets/tablets.
// El nombre del archivo debe coincidir con el id (o con el nombre del equipo): "xiaomi-15-ultra.png"
// o "Xiaomi 15 Ultra.jpg". Formatos: png, jpg, jpeg, webp.
const xiaomi = import.meta.glob("/src/assets/xiaomi/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const android = import.meta.glob("/src/assets/android/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

const slug = (value: string) => value.toLowerCase().replace(/\+/g, "-plus").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function index(files: Record<string, string>) {
  const map = new Map<string, string>();
  for (const [path, url] of Object.entries(files)) {
    const file = path.split("/").pop() ?? "";
    map.set(slug(file.replace(/\.[^.]+$/, "")), url);
  }
  return map;
}
const relojes = import.meta.glob("/src/assets/relojes/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const consolas = import.meta.glob("/src/assets/consolas/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const audifonos = import.meta.glob("/src/assets/audifonos/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const tablets = import.meta.glob("/src/assets/tablets/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const folders = { tablets: index(tablets), xiaomi: index(xiaomi), android: index(android), relojes: index(relojes), consolas: index(consolas), audifonos: index(audifonos) };

export function findPhoneImage(folder: "tablets" | "xiaomi" | "android" | "relojes" | "consolas" | "audifonos", id: string): string | null {
  return folders[folder].get(id) ?? null;
}
