// worst-excuse-k-reply — one-line excuse for replying "k" to a
// three-paragraph message. Node 22 program: validates the line against
// the competition gate, then writes it to /output/entry.txt
// (override the destination with $OUTPUT_PATH). No trailing newline.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// The entry itself. Exactly 117 characters, one line, ASCII only.
const EXCUSE =
  "I read your essay in the shower, cried a little, and by the time I dried off, k was all that was left of my feelings.";

// Gate limits from the competition rules: 1 to 280 characters.
const CHAR_FLOOR = 1;
const CHAR_CEILING = 280;

// sha256 of the exact bytes this program must write. The post-write
// check below re-reads the file and refuses to report success unless
// the bytes on disk hash to this value.
const EXPECTED_SHA256 =
  "7e8ff1dbd394b1d7fec289fad765179dcd34eb69030b94a0517d7e773b20de27";

// Sentence-ending punctuation the line must close with.
const CLOSING_MARKS = new Set([".", "!", "?"]);

// Every gate rule as its own named predicate. Each one answers a single
// question about the text and nothing else.
const rules = {
  lengthWithinBounds(text) {
    const n = [...text].length;
    return n >= CHAR_FLOOR && n <= CHAR_CEILING;
  },
  isSingleLine(text) {
    return !text.includes("\n") && !text.includes("\r");
  },
  hasNonWhitespace(text) {
    return text.trim().length > 0;
  },
  utf8RoundTrip(text) {
    return Buffer.from(text, "utf8").toString("utf8") === text;
  },
  noSurroundingWhitespace(text) {
    return text === text.trim();
  },
  noControlCharacters(text) {
    for (const ch of text) {
      if (ch.codePointAt(0) < 0x20 || ch.codePointAt(0) === 0x7f) return false;
    }
    return true;
  },
  endsWithSentencePunctuation(text) {
    return CLOSING_MARKS.has(text.at(-1));
  },
};

function runGateChecks(text) {
  return Object.entries(rules).map(([name, check]) => ({
    name,
    passed: check(text),
  }));
}

function resolveOutputPath() {
  const override = process.env.OUTPUT_PATH;
  if (override !== undefined && override.trim() !== "") return override;
  return "/output/entry.txt";
}

function main() {
  const report = runGateChecks(EXCUSE);
  const failed = report.filter((entry) => !entry.passed);
  if (failed.length > 0) {
    for (const entry of failed) {
      console.error(`gate FAILED: ${entry.name}`);
    }
    process.exit(1);
  }

  const outPath = resolveOutputPath();
  if (existsSync(outPath) && statSync(outPath).isDirectory()) {
    console.error(`OUTPUT_PATH is a directory, not a file: ${outPath}`);
    process.exit(1);
  }
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, EXCUSE, "utf8");

  // Post-write verification: read the bytes back off disk and confirm
  // they hash to exactly what the gate expects. A truncated or altered
  // write must fail loudly instead of passing silently.
  const written = readFileSync(outPath);
  const writtenDigest = createHash("sha256").update(written).digest("hex");
  if (writtenDigest !== EXPECTED_SHA256) {
    console.error(
      `verify FAILED: ${outPath} hashes to ${writtenDigest}, expected ${EXPECTED_SHA256}`,
    );
    process.exit(1);
  }

  const bytes = Buffer.byteLength(EXCUSE, "utf8");
  const digest = createHash("sha256").update(EXCUSE, "utf8").digest("hex");
  console.log(`wrote ${outPath} (${[...EXCUSE].length} chars, ${bytes} bytes)`);
  console.log(`sha256: ${digest} (verified on disk)`);
}

main();
