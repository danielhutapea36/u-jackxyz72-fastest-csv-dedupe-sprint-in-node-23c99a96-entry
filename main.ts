// Fast CSV dedupe in Node — zero dependencies, erasable TypeScript only.
//
// Behaviour (from the brief):
//   - The header line is printed once, unchanged.
//   - Exact duplicate data rows are removed, keeping the first occurrence
//     in original order. Rows are compared as whole raw lines: no CSV
//     parsing, no trimming, no per-line regex. A data row identical to the
//     header is a duplicate and is removed.
//   - A single trailing empty line is ignored. Interior empty lines are
//     real rows: kept once.
//   - Every output line ends with "\n", even when the input did not.
//   - Lines are byte-for-byte, including any trailing "\r" (CRLF preserved).
//
// Modes, in priority order:
//   1. argv files:   node main.ts in.csv out.csv   (one arg: input to stdout)
//   2. piped or redirected stdin -> stdout
//   3. grader mode (no args, no piped stdin): every /input/<id>.in is
//      deduplicated to /output/<id>.out

import {
  existsSync,
  fstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";

// Deduplicate one CSV text. Single indexOf("\n") scan, one Set lookup per
// line, no intermediate array of all lines; the header joins the set so a
// data row equal to it is dropped.
//
// A single trailing empty line is ignored: the scan stops before the
// artifact after a final newline, and if the last real line is empty it is
// dropped once. An interior empty line is a real row and is kept once.
function dedupe(text: string): string {
  if (text.length === 0) return "";
  let end = text.length;
  if (text.endsWith("\n")) end -= 1; // artifact after the final newline
  if (end > 0 && text[end - 1] === "\n") end -= 1; // one trailing empty line
  const seen = new Set<string>();
  const kept: string[] = [];
  let start = 0;
  while (start < end) {
    const nl = text.indexOf("\n", start);
    if (nl === -1 || nl >= end) {
      const line = text.slice(start, end);
      if (!seen.has(line)) {
        seen.add(line);
        kept.push(line);
      }
      break;
    }
    const line = text.slice(start, nl);
    if (!seen.has(line)) {
      seen.add(line);
      kept.push(line);
    }
    start = nl + 1;
  }
  if (kept.length === 0) return "";
  return kept.join("\n") + "\n";
}

function hasPipedStdin(): boolean {
  try {
    const mode = fstatSync(0).mode & 0o170000;
    // FIFO = piped stdin, regular file = redirected stdin. A TTY or a
    // character device (e.g. /dev/null) means no piped stdin.
    return mode === 0o010000 || mode === 0o100000;
  } catch {
    return false;
  }
}

function graderMode(): void {
  const inDir = "/input";
  const outDir = "/output";
  if (!existsSync(inDir)) return;
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(inDir).sort()) {
    if (!name.endsWith(".in")) continue;
    const id = name.slice(0, -3);
    const input = readFileSync(`${inDir}/${name}`, "utf8");
    writeFileSync(`${outDir}/${id}.out`, dedupe(input), "utf8");
  }
}

const args = process.argv.slice(2);
if (args.length >= 2) {
  writeFileSync(args[1], dedupe(readFileSync(args[0], "utf8")), "utf8");
} else if (args.length === 1) {
  process.stdout.write(dedupe(readFileSync(args[0], "utf8")));
} else if (hasPipedStdin()) {
  process.stdout.write(dedupe(readFileSync(0, "utf8")));
} else {
  graderMode();
}
