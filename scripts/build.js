import { build } from "esbuild";
import { readFile, copyFile } from "node:fs/promises";

// The stand-alone assets carry the license when copied without the rest of the package.
const license = await readFile(new URL("../LICENSE", import.meta.url), "utf8");
await Promise.all(
  [
    ["src/core.js", "dist/core.js", "esm"],
    ["src/cal-it.js", "dist/cal-it.js", "esm"],
    ["src/embed.js", "dist/cal-it.embed.js", "iife"],
  ].map(([entry, outfile, format]) =>
    build({
      entryPoints: [entry],
      outfile,
      format,
      bundle: true,
      minify: true,
      target: "es2020",
      legalComments: "none",
      banner: { js: "/*!\n" + license.trim() + "\n*/" },
    }),
  ),
);
await Promise.all(
  ["core", "cal-it"].map((name) =>
    copyFile("src/" + name + ".d.ts", "dist/" + name + ".d.ts"),
  ),
);
