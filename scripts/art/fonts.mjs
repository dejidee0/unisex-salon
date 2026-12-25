// Cuts the two open-licensed typefaces down to the one width, the weights and the characters this site uses.
// One-off. In an empty folder: npm i subset-font, download the TTFs named below from github.com/google/fonts, then run this.
import subsetFont from "subset-font";
import { readFileSync, writeFileSync } from "node:fs";
// Basic Latin, Latin-1, the accented letters of Yoruba, Igbo and Hausa names, combining marks, ₦ and typographic marks.
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join("");
const text = range(0x20, 0x7e) + range(0xa0, 0xff) + "ẸẹỌọṢṣỊịỤụṄṅŃńǸǹƁɓƊɗƘƙƳƴ" + range(0x300, 0x304) + "\u0323" + "‘’“”–—…•₦€→";
const root = process.argv[2]; // where to write, ending in a slash
for (const [f, out, axes] of [["display.ttf", "display.woff2", { wdth: 62.5, wght: 500 }], ["fira400.ttf", "text-400.woff2"], ["fira500.ttf", "text-500.woff2"]]) {
  const b = await subsetFont(readFileSync(f), text, { targetFormat: "woff2", noLayoutClosure: true, ...(axes ? { variationAxes: axes } : {}) });
  writeFileSync(root + out, b); console.log(out, Math.round(b.length / 1024) + "KB");
}
