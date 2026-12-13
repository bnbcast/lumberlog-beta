# AGENT08 — anchors.json stats

Read-only snapshot via one small inline Python script (no `traced/` modifications).

- **File:** `studio/data/anchors.json`
- **File mtime:** 2026-12-13T16:17:59.507385+07:00
- **Read at:** 2026-12-13T17:50:49.158296+07:00
- **Records:** 3,798
- **anchors.json file size:** 775,913 bytes (757.7 KiB / 775.9 kB)
- Note: v7 rebuild in flight may refresh this file/count after this snapshot.

## Per-shot anchor counts

- Shots present: **111** (shot ids 0–110)
- Min: **3**
- Median: **31**
- Mean: **34.22** (3,798 / 111)
- Max: **103**
- Population SD: 20.32

Top 5 shots by anchor count:

| Shot | Anchors |
|---:|---:|
| 102 | 103 |
| 43 | 88 |
| 34 | 81 |
| 75 | 78 |
| 9 | 76 |

Bottom 5 shots by anchor count:

| Shot | Anchors |
|---:|---:|
| 12 | 3 |
| 78 | 5 |
| 41 | 6 |
| 69 | 6 |
| 13 | 7 |

## Batch vs per-frame (`kind`)

| Kind | Records | Share |
|---|---:|---:|
| `frame` (per-frame) | 3,465 | 91.23% |
| `batch` | 333 | 8.77% |

## Depicted-frame coverage

- Distinct `frame` values: **3,600 / 5,390 = 66.79%**
- Frame range: 0–5,389
- Uncovered frames (of 5,390): 1,790
- Duplicate frame records: 198 extra records beyond distinct frames; 193 frames appear more than once; max multiplicity = 3

## `nearestGap`

- n = 3,798
- Min: **1**
- Median: **1**
- Mean: **1.30**
- Max: **13**
- Population SD: 0.89
- Distribution (value: count): 1:3244, 2:238, 3:163, 4:102, 5:26, 6:9, 7:8, 8:2, 9:2, 10:2, 11:1, 13:1

## `jsonKB` total size

Sum of the per-record `jsonKB` field (not the `anchors.json` file size above):

- **Total: 828,432.7 KB**
- Mean per record: 218.12 KB
- Median: 192.0 KB
- Min: 69.3 KB
- Max: 1,066.1 KB
- By kind: `batch` sum 75,432.7 KB (n=333, mean 226.52 KB); `frame` sum 753,000.0 KB (n=3,465, mean 217.32 KB)
