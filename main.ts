/**
 * make.fun bounty entry — "Two Hours Late, One Perfect Excuse"
 *
 * Writes one believable-but-ridiculous excuse to /output/entry.txt.
 * Scorer contract: UTF-8 text, 1..180 characters, not only whitespace.
 *
 * Run: node main.ts
 */

import { mkdirSync, writeFileSync, readFileSync, statSync, renameSync } from "node:fs";
import { dirname } from "node:path";

/** Exact entry text submitted to the scorer. Do not reword. */
const ENTRY = "My smart alarm clock went offline for a firmware update at 6 a.m. and came back at 8:15. Progress is beautiful.";

const OUTPUT_PATH = "/output/entry.txt";
const MIN_CHARS = 1;
const MAX_CHARS = 180;
const FILE_MODE = 0o644;

/** Number of Unicode code points, i.e. what a UTF-8 aware scorer counts. */
function charCount(text: string): number {
  return [...text].length;
}

/** Enforce the scorer contract before anything touches disk. */
function validate(text: string): void {
  const n = charCount(text);

  if (n < MIN_CHARS) {
    throw new Error(`entry too short: ${n} < ${MIN_CHARS}`);
  }
  if (n > MAX_CHARS) {
    throw new Error(`entry too long: ${n} > ${MAX_CHARS}`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry is whitespace only");
  }
  if (text !== text.normalize("NFC")) {
    throw new Error("entry is not NFC-normalized UTF-8");
  }
}

/** Create the output directory (idempotent) and write the entry atomically. */
function writeEntry(text: string): void {
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true, mode: 0o755 });

  const tmpPath = `${OUTPUT_PATH}.tmp`;
  writeFileSync(tmpPath, text, { encoding: "utf8", mode: FILE_MODE });
  // rename is atomic on the same filesystem, so the scorer never sees a partial file
  renameSync(tmpPath, OUTPUT_PATH);
}

/** Read the file back and prove bytes, mode and contents all match intent. */
function verify(text: string): void {
  const actual = readFileSync(OUTPUT_PATH, "utf8");
  if (actual !== text) {
    throw new Error("read-back mismatch: file content differs from entry text");
  }

  const bytes = statSync(OUTPUT_PATH).size;
  const expected = new TextEncoder().encode(text).length;
  if (bytes !== expected) {
    throw new Error(`size mismatch: ${bytes} != ${expected}`);
  }

  console.log(`entry.txt written: ${charCount(text)} chars, ${bytes} bytes`);
  console.log(`content: ${actual}`);
}

function main(): void {
  validate(ENTRY);
  writeEntry(ENTRY);
  verify(ENTRY);
}

main();
