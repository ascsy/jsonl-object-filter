// JSONL object filter (Node 22, standard library only).
//
// Reads the single /input/<id>.in file, keeps every line that is exactly one
// JSON object per RFC 8259, and writes those lines byte-for-byte (each
// followed by one LF) to /output/<id>.out. A line ends at an LF byte and
// nowhere else, so a CR before an LF stays part of its line and is written
// back out. When nothing passes, an empty output file is still written.

const fs = require("node:fs");
const path = require("node:path");

const LF = 0x0a;
const CR = 0x0d;
const TAB = 0x09;
const SPACE = 0x20;
const OPEN_BRACE = 0x7b;
const CLOSE_BRACE = 0x7d;
const LF_BUFFER = Buffer.from([LF]);

function isJsonWhitespace(byte) {
  return byte === SPACE || byte === TAB || byte === CR;
}

// A line can only be an object when its first and last non-whitespace bytes
// are the braces; JSON.parse then decides the whole grammar (escapes,
// number forms, control characters, one value only, and so on).
function isObjectLine(line) {
  let start = 0;
  let end = line.length;
  while (start < end && isJsonWhitespace(line[start])) start += 1;
  while (end > start && isJsonWhitespace(line[end - 1])) end -= 1;
  if (end - start < 2) return false;
  if (line[start] !== OPEN_BRACE || line[end - 1] !== CLOSE_BRACE) {
    return false;
  }
  let value;
  try {
    value = JSON.parse(line.toString("utf8"));
  } catch {
    return false;
  }
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function main() {
  const inputDir = "/input";
  const names = fs.readdirSync(inputDir).filter((name) => name.endsWith(".in"));
  names.sort();
  const inputName = names[0];
  const id = inputName.slice(0, -3);
  const data = fs.readFileSync(path.join(inputDir, inputName));

  const kept = [];
  let lineStart = 0;
  for (let i = 0; i < data.length; i += 1) {
    if (data[i] === LF) {
      const line = data.subarray(lineStart, i);
      if (isObjectLine(line)) {
        kept.push(line, LF_BUFFER);
      }
      lineStart = i + 1;
    }
  }
  // A final line with no LF after it is still a line; a file that ends with
  // an LF (or is empty) has no further line.
  if (lineStart < data.length) {
    const line = data.subarray(lineStart);
    if (isObjectLine(line)) {
      kept.push(line, LF_BUFFER);
    }
  }

  fs.mkdirSync("/output", { recursive: true });
  fs.writeFileSync(path.join("/output", id + ".out"), Buffer.concat(kept));
}

main();
