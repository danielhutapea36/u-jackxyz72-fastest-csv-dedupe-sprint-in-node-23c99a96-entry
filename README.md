# Fast CSV Dedupe Sprint in Node

One short Node program (`main.ts`, zero dependencies) that deduplicates CSV
rows: the header is printed once unchanged, exact duplicate data rows are
removed keeping the first occurrence in original order.

## Run

```sh
node main.ts in.csv out.csv   # file mode
node main.ts < in.csv          # piped stdin -> stdout
node main.ts                   # grader mode: /input/<id>.in -> /output/<id>.out
```

Requires Node 22+ (runs on type stripping, no build step, no dependencies).

## Behaviour

- Rows are compared as whole raw lines: no CSV parsing, no trimming, no
  per-line regex. A data row identical to the header counts as a duplicate.
- A single trailing empty line is ignored; interior empty lines are real
  rows and are kept once.
- Every output line ends with `\n`, even if the input's last line did not.
- Lines are kept byte-for-byte, including any trailing `\r`, so CRLF files
  stay CRLF.

## Decisions

- One `indexOf("\n")` scan with one `Set` lookup per line: no intermediate
  array of lines, no regex, single pass. 100k rows dedupe in ~0.2s.
- Whole-file read/write: the brief's files fit in memory and this keeps the
  program short and fast; stdin is read the same way.
- Grader mode is detected by stdin type (pipe or redirected file means
  stdin mode; TTY or `/dev/null` with no args means grader mode), so the
  same entrypoint serves the judge and the command line.

## Tests

```sh
./test_entry   # 10 checks: header/dups/order, trailing empty line, missing
               # final newline, empty input, header only, CRLF, header-equal
               # row, interior empty line, argv file mode, whitespace rows
```

[![make.fun](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![rank](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/danielhutapea36/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96-entry/rank.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![reward](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/danielhutapea36/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96-entry/reward.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
