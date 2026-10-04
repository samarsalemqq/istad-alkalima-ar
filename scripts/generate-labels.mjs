// يولّد صور النصوص العربية (PNG) من data/words.json و data/ui-labels.json
// ويكتب ملف components/ar-scenes/arLabels.generated.ts
//
// التشغيل:  npm run labels
//
// السبب: ViroText لا يُشكّل الحروف العربية، فنعرض كل نص كصورة عبر ViroImage.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "assets", "labels");
const fontFile = path.join(root, "assets", "fonts", "Tajawal-Bold.ttf");
const manifestFile = path.join(root, "components", "ar-scenes", "arLabels.generated.ts");

// شكل كل نوع بطاقة: حجم الخط (dpi)، لون الخلفية، الهامش الأفقي، والارتفاع بالبكسل
// الارتفاع ثابت لكل نوع حتى يظهر الخط بنفس الحجم في كل البطاقات
const STYLES = {
  word: { dpi: 800, background: "rgba(20,24,38,0.82)", padX: 80, height: 280 },
  found: { dpi: 800, background: "rgba(22,101,52,0.92)", padX: 80, height: 280 },
  wrong: { dpi: 800, background: "rgba(153,27,27,0.92)", padX: 80, height: 280 },
  ui: { dpi: 480, background: "rgba(20,24,38,0.70)", padX: 60, height: 170 },
};

const escapeXml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function renderLabel(key, text, styleName) {
  const style = STYLES[styleName];
  if (!style) throw new Error(`Unknown style "${styleName}" for label "${key}"`);

  // 1) النص: Pango + HarfBuzz يشكّلان العربية والتشكيل بشكل صحيح
  const textPng = await sharp({
    text: {
      text: `<span foreground="white">${escapeXml(text)}</span>`,
      font: "Tajawal Bold",
      fontfile: fontFile,
      rgba: true,
      dpi: style.dpi,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });

  // 2) البطاقة: مستطيل بزوايا دائرية خلف النص
  const width = textPng.info.width + style.padX * 2;
  const height = Math.max(style.height, textPng.info.height + 20);
  const top = Math.round((height - textPng.info.height) / 2);
  const radius = Math.round(height * 0.28);
  const card = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<rect width="${width}" height="${height}" rx="${radius}" fill="${style.background}"/></svg>`,
  );

  await sharp(card)
    .composite([{ input: textPng.data, left: style.padX, top }])
    .png()
    .toFile(path.join(outDir, `${key}.png`));

  return { key, aspect: Number((width / height).toFixed(3)) };
}

const words = JSON.parse(await readFile(path.join(root, "data", "words.json"), "utf8"));
const ui = JSON.parse(await readFile(path.join(root, "data", "ui-labels.json"), "utf8"));

const jobs = [
  ...Object.entries(ui).map(([key, v]) => [key, v.text, v.style]),
  // لكل كلمة ثلاث صور: عادية، خضراء (إجابة صحيحة)، حمراء (إجابة خاطئة)
  ...words.flatMap((w) => [
    [`word_${w.id}`, w.word, "word"],
    [`word_${w.id}_found`, w.word, "found"],
    [`word_${w.id}_wrong`, w.word, "wrong"],
  ]),
];

await mkdir(outDir, { recursive: true });
const results = [];
for (const [key, text, style] of jobs) results.push(await renderLabel(key, text, style));

const lines = results.map(
  (r) => `  ${r.key}: { source: require("../../assets/labels/${r.key}.png"), aspect: ${r.aspect} },`,
);
await writeFile(
  manifestFile,
  `// ملف مولَّد تلقائيًا — لا تعدّليه يدويًا. شغّلي: npm run labels\n` +
    `export const AR_LABELS = {\n${lines.join("\n")}\n} as const;\n`,
);

console.log(`Generated ${results.length} labels in assets/labels/`);
