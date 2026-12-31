// Run from the project directory. No package installation is required.
import { readFileSync, writeFileSync } from "node:fs";
const text = (path) => readFileSync(path, "utf8");
const assets = { woff2: "font/woff2", avif: "image/avif", webp: "image/webp" };
let html = text("index.html")
  .replace(
    /<link rel="stylesheet"[^>]*>/,
    () => "<style>" + text("style.css") + "</style>",
  )
  .replace(/<script defer src="[^"]+"><\/script>/g, "")
  .replace(
    /assets\/[\w-]+\.(woff2|avif|webp)/g,
    (path, ext) =>
      "data:" +
      assets[ext] +
      ";base64," +
      readFileSync(path).toString("base64"),
  )
  .replace(
    "</body>",
    () =>
      "<script>" +
      text("journey.js") +
      "\n" +
      text("landscape.js") +
      "\n" +
      text("app.js") +
      "</script>\n<!--\n" +
      text("assets/Newsreader-OFL.txt") +
      "\n-->\n</body>",
  );
const bytes = Buffer.byteLength(html);
if (bytes >= 500000) throw Error("Standalone size limit exceeded");
writeFileSync(process.argv[2] || "Maicap.html", html);
console.log(bytes + " bytes");
