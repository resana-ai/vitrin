#!/usr/bin/env node
// Copies this product's icon from @resana/ui's brand art into public/ (favicon, apple-touch, PWA).
// Generated at build time, never committed: the design system stays the single source (handbook §8.3).
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const brand = join(app, "..", "..", "packages", "ui", "brand");
const product = process.env.RESANA_PRODUCT ?? "vitrin";
const dir = existsSync(join(brand, "products", product)) ? join(brand, "products", product) : null;
const pub = join(app, "public");
mkdirSync(pub, { recursive: true });

const icon = dir ? join(dir, `${product}-icon.svg`) : join(brand, "logo", "resana-icon.svg");
const png = dir ? join(dir, `${product}-icon-512.png`) : join(brand, "png", "resana-icon-512.png");
copyFileSync(icon, join(pub, "icon.svg"));
copyFileSync(png, join(pub, "icon-512.png"));
copyFileSync(png, join(pub, "apple-touch-icon.png"));
console.log(`brand assets → public/ (${dir ? product : "resana"})`);
