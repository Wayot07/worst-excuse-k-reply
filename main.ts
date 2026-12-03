// The Worst Excuse for Replying k to a Three-Paragraph Message
// u-ryns-the-worst-excuse-for-replying-k-to-a-three-a512a707
//
// Writes ONE excuse for replying "k" to a three-paragraph message to
// /output/entry.txt (or $OUTPUT_PATH when set): a single line of plain
// text, 1-280 UTF-8 characters, not only white space, with no trailing
// newline. The line is a fixed, original composition drafted for this
// competition; the program is deterministic by design.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const ENTRY =
  "I read your essay in the shower, cried a little, and by the time I dried off, k was all that was left of my feelings.";

const OUTPUT_PATH = process.env.OUTPUT_PATH ?? "/output/entry.txt";

// Gate limits from the competition's sealed scorer (RULES.txt):
// /output/entry.txt must be UTF-8 text of 1 to 280 characters, not only
// white space, and a single line.
const MIN_CHARS = 1;
const MAX_CHARS = 280;

// Each gate rule is its own named check, so a failing gate names the rule
// that failed instead of a generic "gate" error, and all failures are
// reported together rather than stopping at the first one. A check is a
// { name, run } pair: the name is what the failure report prints, the run
// returns null when the rule passes or a short reason when it fails.

function checkLength(line) {
  const chars = [...line].length;
  return chars < MIN_CHARS || chars > MAX_CHARS
    ? `${chars} characters, must be ${MIN_CHARS}-${MAX_CHARS}`
    : null;
}

function checkSingleLine(line) {
  if (line.includes("\n") || line.includes("\r")) {
    return "line must not contain a newline";
  }
  return null;
}

function checkNonWhitespace(line) {
  return line.trim().length === 0 ? "line is only whitespace" : null;
}

function checkUtf8RoundTrip(line) {
  // The gate scores the file as UTF-8 text: the line must survive an
  // encode/decode round trip byte for byte, or the file is not what we wrote.
  const roundTripped = new TextDecoder("utf-8", { fatal: true }).decode(
    new TextEncoder().encode(line),
  );
  return roundTripped === line ? null : "line is not valid UTF-8 text";
}

function checkNoSurroundingWhitespace(line) {
  // The gate counts every character in the file, so stray padding would eat
  // the 280-char budget and a trailing newline would break the single line.
  if (line !== line.trim()) {
    return "line has leading or trailing whitespace";
  }
  return null;
}

function checkNoControlChars(line) {
  // A one-line excuse has no business carrying C0/C1 control characters;
  // the gate reads UTF-8 text, and a stray control byte would not survive it.
  const bad = [...line].find(
    (ch) => ch.codePointAt(0) < 0x20 || ch.codePointAt(0) === 0x7f,
  );
  return bad === undefined
    ? null
    : `contains control character U+${bad.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
}

function checkEndsWithSentencePunctuation(line) {
  // A one-line excuse reads as a finished sentence, not a cut-off fragment.
  return /[.!?]$/.test(line)
    ? null
    : "line does not end with sentence punctuation";
}

/** @type {{ name: string, run: (line: string) => string | null }[]} */
const GATE_CHECKS = [
  { name: "length", run: checkLength },
  { name: "single-line", run: checkSingleLine },
  { name: "non-whitespace", run: checkNonWhitespace },
  { name: "utf8-round-trip", run: checkUtf8RoundTrip },
  { name: "no-surrounding-whitespace", run: checkNoSurroundingWhitespace },
  { name: "no-control-chars", run: checkNoControlChars },
  { name: "ends-with-sentence-punctuation", run: checkEndsWithSentencePunctuation },
];

function selfCheck(line) {
  const failures = GATE_CHECKS.map(({ name, run }) => {
    const reason = run(line);
    console.log(`${reason === null ? "PASS" : "FAIL"} ${name}${reason === null ? "" : `: ${reason}`}`);
    return reason === null ? null : `${name}: ${reason}`;
  }).filter((failure) => failure !== null);
  console.log(
    `gate: ${GATE_CHECKS.length - failures.length}/${GATE_CHECKS.length} checks passed`,
  );
  if (failures.length > 0) {
    throw new Error(`gate failed: ${failures.join("; ")}`);
  }
}

selfCheck(ENTRY);
mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, ENTRY, "utf8");
console.log(`wrote ${[...ENTRY].length} chars to ${OUTPUT_PATH}`);
