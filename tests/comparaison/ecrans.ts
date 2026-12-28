// Compare les captures d'écran de deux apps, prises par leur harnais de captures (tests/captures/) dans le même
// état et avec les mêmes données : texte de chaque écran, ligne à ligne, et pixels. Écrit un bilan et, pour chaque
// écran qui diffère, une image à trois volets (première app, seconde app, pixels différents en rouge).
//   node tests/comparaison/ecrans.ts <captures de la première app> <captures de la seconde> <dossier de sortie>
// Aucune dépendance : le format PNG est lu et écrit avec zlib (8 bits, RVB ou RVBA, non entrelacé, ce que produit
// Playwright).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync, inflateSync } from "node:zlib";

type Image = { width: number; height: number; rgb: Uint8Array };

/** Décode un PNG en octets RVB, ligne après ligne. */
function readPng(file: string): Image {
  const bytes = readFileSync(file);
  let width = 0, height = 0, channels = 0;
  const data: Buffer[] = [];
  for (let at = 8; at < bytes.length;) {
    const length = bytes.readUInt32BE(at), type = bytes.toString("latin1", at + 4, at + 8);
    if (type === "IHDR") {
      width = bytes.readUInt32BE(at + 8);
      height = bytes.readUInt32BE(at + 12);
      const depth = bytes[at + 16], color = bytes[at + 17], interlace = bytes[at + 20];
      if (depth !== 8 || (color !== 2 && color !== 6) || interlace) throw new Error(`${file} : format PNG non géré (profondeur ${depth}, couleur ${color})`);
      channels = color === 6 ? 4 : 3;
    }
    if (type === "IDAT") data.push(bytes.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data)), stride = width * channels;
  const rows = new Uint8Array(height * stride), rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], from = y * (stride + 1) + 1, to = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? rows[to + x - channels] : 0, up = y ? rows[to + x - stride] : 0, corner = x >= channels && y ? rows[to + x - stride - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const estimate = left + up - corner, a = Math.abs(estimate - left), b = Math.abs(estimate - up), c = Math.abs(estimate - corner);
        predicted = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      rows[to + x] = (raw[from + x] + predicted) & 255;
    }
    for (let x = 0; x < width; x++) rgb.set(rows.subarray(to + x * channels, to + x * channels + 3), (y * width + x) * 3);
  }
  return { width, height, rgb };
}

/** Écrit des octets RVB dans un PNG. */
function writePng(file: string, { width, height, rgb }: Image): void {
  const raw = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) raw.set(rgb.subarray(y * width * 3, (y + 1) * width * 3), y * (width * 3 + 1) + 1);
  const chunk = (type: string, body: Buffer) => {
    const out = Buffer.alloc(12 + body.length);
    out.writeUInt32BE(body.length, 0);
    out.write(type, 4, "latin1");
    body.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  writeFileSync(file, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]));
}

/** Écart de couleur à partir duquel deux pixels sont tenus pour différents (le lissage des lettres varie d'un rendu à l'autre). */
const TOLERANCE = 24;

/** Les pixels qui diffèrent entre deux captures : leur part, les bandes de lignes touchées, et l'image à trois volets. */
function comparePixels(first: Image, second: Image): { share: number; bands: [number, number][]; panel: Image } {
  const width = Math.max(first.width, second.width), height = Math.max(first.height, second.height);
  const panel: Image = { width: width * 3, height, rgb: new Uint8Array(width * 3 * height * 3).fill(255) };
  const touched = new Uint8Array(height);
  let different = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = x < first.width && y < first.height ? (y * first.width + x) * 3 : -1, b = x < second.width && y < second.height ? (y * second.width + x) * 3 : -1;
      const differs = a < 0 || b < 0 || Math.abs(first.rgb[a] - second.rgb[b]) > TOLERANCE || Math.abs(first.rgb[a + 1] - second.rgb[b + 1]) > TOLERANCE || Math.abs(first.rgb[a + 2] - second.rgb[b + 2]) > TOLERANCE;
      const out = (y * width * 3 + x) * 3;
      if (a >= 0) panel.rgb.set(first.rgb.subarray(a, a + 3), out);
      if (b >= 0) panel.rgb.set(second.rgb.subarray(b, b + 3), out + width * 3);
      if (differs) {
        different++;
        touched[y] = 1;
        panel.rgb.set([220, 0, 0], out + width * 6);
      } else if (b >= 0) {
        const grey = 255 - ((255 - (second.rgb[b] + second.rgb[b + 1] + second.rgb[b + 2]) / 3) >> 2); // la seconde app, estompée
        panel.rgb.set([grey, grey, grey], out + width * 6);
      }
    }
  }
  const bands: [number, number][] = [];
  for (let y = 0; y < height; y++) {
    if (!touched[y]) continue;
    const last = bands.at(-1);
    if (last && y - last[1] <= 12) last[1] = y;
    else bands.push([y, y]);
  }
  return { share: different / (width * height), bands, panel };
}

const lines = (file: string) => (existsSync(file) ? readFileSync(file, "utf8").split("\n").map((line) => line.trim()).filter(Boolean) : []);

const [firstDir, secondDir, out] = process.argv.slice(2);
if (!firstDir || !secondDir || !out) throw new Error("usage : node tests/comparaison/ecrans.ts <captures de la première app> <captures de la seconde> <sortie>");
mkdirSync(out, { recursive: true });
const names = (dir: string) => readdirSync(dir).filter((name) => name.endsWith(".png")).sort();
const shared = names(firstDir).filter((name) => existsSync(`${secondDir}/${name}`));
const alone = [...names(firstDir).filter((name) => !shared.includes(name)).map((name) => `${name} (première app seulement)`), ...names(secondDir).filter((name) => !shared.includes(name)).map((name) => `${name} (seconde app seulement)`)];

const report = ["# Écrans comparés", "", `Première app : \`${firstDir}\`. Seconde app : \`${secondDir}\`. ${shared.length} écrans communs.`, ""];
if (alone.length) report.push("Écrans sans vis-à-vis :", "", ...alone.map((name) => `- ${name}`), "");
const summary: { name: string; share: number; bands: [number, number][]; read: boolean; onlyFirst: string[]; onlySecond: string[]; sizes: string }[] = [];
for (const name of shared) {
  const first = readPng(`${firstDir}/${name}`), second = readPng(`${secondDir}/${name}`);
  const { share, bands, panel } = comparePixels(first, second);
  const text = name.replace(/\.png$/, ".txt");
  const firstLines = lines(`${firstDir}/${text}`), secondLines = lines(`${secondDir}/${text}`);
  const onlyFirst = firstLines.filter((line) => !secondLines.includes(line)), onlySecond = secondLines.filter((line) => !firstLines.includes(line));
  if (share > 0) writePng(`${out}/${name}`, panel);
  const sizes = first.width === second.width && first.height === second.height ? `${first.width} x ${first.height}` : `${first.width} x ${first.height} contre ${second.width} x ${second.height}`;
  summary.push({ name, share, bands, read: firstLines.length > 0 && secondLines.length > 0, onlyFirst, onlySecond, sizes });
  report.push(`## ${name.replace(/\.png$/, "")}`, "",
    `- Pixels différents : ${(share * 100).toFixed(2)} % (${sizes} px)${bands.length ? `, lignes ${bands.map(([from, to]) => `${from} à ${to}`).join(", ")}` : ""}`,
    ...(onlyFirst.length || onlySecond.length ? [
      ...onlyFirst.map((line) => `- Texte de la première app seulement : « ${line} »`),
      ...onlySecond.map((line) => `- Texte de la seconde app seulement : « ${line} »`),
    ] : [firstLines.length ? "- Texte identique, ligne à ligne" : "- Texte non relevé"]), "");
}
writeFileSync(`${out}/ecrans.md`, report.join("\n"));
writeFileSync(`${out}/ecrans.json`, JSON.stringify(summary, null, 2));
console.log(`${shared.length} écrans comparés, ${summary.filter((screen) => screen.share === 0).length} identiques au pixel, ${summary.filter((screen) => screen.read && !screen.onlyFirst.length && !screen.onlySecond.length).length} au texte identique sur ${summary.filter((screen) => screen.read).length} textes relevés ; bilan : ${out}/ecrans.md`);
