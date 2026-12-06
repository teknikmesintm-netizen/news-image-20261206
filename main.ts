// One Day in the World — 6 December 2026. Entry for make.fun's
// news-image-20261206 bounty (program/v1, Node 22, standard library only).
//
// The poster (entry.png) ships in this repo: a 1024x1024 PNG summing up
// 6 December 2026's world news in four panels. The program never touches
// the network; it checks the poster against the bounty gates and copies
// it, byte for byte, into the output directory.
//
// Gates: a single PNG, at most 1 MiB, at most 1024x1024 px, mode 0644
// (the grader reads the output as another user, so it must be readable).

import * as fs from "node:fs";
import * as crypto from "node:crypto";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const POSTER = "entry.png";
const ONE_MIB = 1024 * 1024;
const MAX_SIDE = 1024;
const MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function abort(reason: string): never {
  console.error(`entry: ${reason}`);
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(here, POSTER);
const outDir = path.resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
const target = path.join(outDir, POSTER);

function checkSignature(buf: Buffer): void {
  for (let i = 0; i < MAGIC.length; i++) {
    if (buf[i] !== MAGIC[i]) abort(`${POSTER} is not a PNG file`);
  }
}

function readDimensions(buf: Buffer): [number, number] {
  // IHDR must be the first chunk: a 4-byte length of 13, then "IHDR".
  if (buf.readUInt32BE(8) !== 13) abort(`${POSTER} has a bad IHDR length`);
  if (buf.toString("latin1", 12, 16) !== "IHDR") {
    abort(`${POSTER} has no IHDR chunk first`);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width === 0 || height === 0) abort(`${POSTER} has a zero side`);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    abort(`${POSTER} is ${width}x${height}, over the 1024x1024 gate`);
  }
  return [width, height];
}

const data = fs.readFileSync(source);
checkSignature(data);
if (data.length > ONE_MIB) {
  abort(`${POSTER} is ${data.length} bytes, over the 1 MiB gate`);
}
const [w, h] = readDimensions(data);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(target, data);
// World-readable on purpose: the grader reads the output as a different
// user, and a private mode would fail the run.
fs.chmodSync(target, 0o644);

const digest = crypto.createHash("sha256").update(data).digest("hex");
console.log(`poster ${POSTER} ${data.length} bytes ${w}x${h} sha256:${digest}`);
console.log(`output ${target}`);
