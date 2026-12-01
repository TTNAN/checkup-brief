<p align="center">
  <img src="docs/assets/banner.png" alt="checkup-brief: your checkup report, in plain words" width="100%">
</p>

<p align="center">
  <a href="https://checkupbrief.ggff.net/"><b>Live demo</b></a> ·
  <a href="https://checkup-brief.pages.dev/">Mirror</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#five-features">Five features</a> ·
  <a href="README.md">中文</a>
</p>

<p align="center">
  <a href="https://github.com/TTNAN/checkup-brief/actions/workflows/ci.yml"><img src="https://github.com/TTNAN/checkup-brief/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/dependencies-0-2f9e6b" alt="zero dependencies">
  <img src="https://img.shields.io/badge/data-100%25%20local-0f3d3e" alt="100% local">
  <img src="https://img.shields.io/badge/offline-ready-e59a0b" alt="works offline">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a>
</p>

> [!IMPORTANT]
> **For health education only. Not a diagnosis, and not a substitute for a doctor.** The reference ranges on your report and your doctor's reading always come first.

**checkup-brief** turns the checkup report your hospital gave you — **PDF, photo, screenshot or text** — into a one-page brief you can actually read: a score, red / yellow / green lights, one plain sentence per abnormal result — plus what to check next time, which department to see, and what to change over the next 30 days.

Everything runs in your browser — PDF parsing and Chinese OCR included. No upload, no sign-up, works offline.

## 30-second tour

<p align="center">
  <img src="docs/assets/demo.gif" alt="Paste a report → build the brief → five modules → language switch" width="100%">
</p>

## Why

After every checkup, most people stare at numbers they can't interpret:

- **Is a total cholesterol of 6.12 bad? Does uric acid 452 matter?** The report is all jargon.
- **Every hospital writes it differently.** ALT, 谷丙转氨酶 and 丙氨酸氨基转移酶 are the same test.
- **Nobody tells you which department to book, or what to ask.**
- **"Lipids high" — and then what, exactly, for the next 30 days?**
- **The report goes in a drawer**, and next year nobody remembers what to add or skip.

You could paste it into a chatbot, but it may invent reference ranges, answer differently each time, and needs the whole report uploaded. checkup-brief takes a different route:

| | Ask a chatbot | checkup-brief |
| --- | --- | --- |
| Traffic lights | From ranges the model "remembers" — may be made up | Uses the **ranges printed on your report** first; deterministic |
| Score | Changes every time | Open rules in code; same report, same score |
| Privacy | Whole report sent to the cloud | **100% local**, even PDFs and photos |
| OCR mistakes | You never know | Common OCR slips (lost decimal points…) auto-corrected and **flagged for you to check** |
| Next steps | One long answer | Package, departments, questions, a 30-day check-in — ready to use |

## Five features

### 1. One-page plain-language brief

- **Score** out of 100 ([open rules](#scoring)) plus a one-line summary
- **Traffic lights** with a gauge showing where your value sits in the reference range
- **One plain sentence** per abnormal result
- **Share image** in one click; or print / save as PDF for your doctor
- **Family archive**: keep one for your parents too. Reports and 30-day check-ins are stored per member (Dad, Mom, Me…), and age, sex and family history fill in the next-checkup planner automatically. Export the whole archive as one JSON file and import it on another phone; it still lives only on the device

<p align="center">
  <img src="docs/assets/brief-en.png" alt="Brief" width="72%">
  <img src="docs/assets/share-card.png" alt="Share image" width="24%">
</p>

### 2. Chinese checkup parser · PDF / photo import

Most Chinese hospitals hand out PDFs, so import comes first:

- **Text PDFs**: read the text layer and rebuild one-row-per-test from coordinates; also fixes the look-alike "radical" characters common in Chinese PDFs
- **Scanned PDFs, phone photos, screenshots**: in-browser Chinese OCR (PaddleOCR.js, PP-OCRv6_small, ≈53 MB, downloaded from this site only when recognition actually runs, then kept in the site cache) — **images never leave your device**
- **OCR repair**: "6.12" read as "612", "↑" read as "1", garbled units — corrected against the reference range and **highlighted for you to verify**
- Or paste text, drop a `.txt`, or Ctrl+V a screenshot
- **Alias normalisation**: 30 common indicators, 120+ spellings — see [`src/aliases.js`](src/aliases.js)
- **Tolerant**: full-width brackets, `↑ ↓ H L` flags, `3.9-6.1 / 3.9~6.1 / 0.00--1.70 / ≤5.2` range formats
- **Report ranges first**, built-in ranges as fallback ([`src/reference-ranges.js`](src/reference-ranges.js))
- Structured JSON output

<p align="center"><img src="docs/assets/import-photo.gif" alt="Import a photo of a report, recognised on-device" width="80%"></p>
<p align="center"><img src="docs/assets/parser-en.png" alt="Parser" width="80%"></p>

### 3. What to check next time

Based on age, sex, family history, budget and this report's gaps:

- **Add**: targeted rechecks, with rough prices and total vs budget
- **Optional**: baseline screening by age / sex / family history, with age and sex thresholds from China NHC's Adult Health Checkup Item Guideline (2025), each item citing its source
- **Skip**: tumor-marker panels "just in case", repeating normal tests, premium imaging beyond your budget

<p align="center"><img src="docs/assets/package-en.png" alt="Next checkup" width="80%"></p>

### 4. Clinic guide

One card per issue: **which department**, **what to bring**, **what to ask** — copy the questions in one tap. Related results share one card (systolic + diastolic = "blood pressure").

<p align="center"><img src="docs/assets/clinic-en.png" alt="Clinic guide" width="80%"></p>

### 5. 30-day plan

Eat, move, sleep — **no medication, no doses**:

- **Three small things a day**, one theme a week: write it down → swap one meal → get moving → review
- Extra tips matched to your results
- **30-day check-in calendar** with a streak; stored only in your browser

<p align="center"><img src="docs/assets/plan-checkin.gif" alt="30-day check-in and share image" width="80%"></p>

> Also: one-click 中文 / English, mobile layout.

## Quick start

### Live demo

Open **<https://checkupbrief.ggff.net/>** and drop in your PDF / photo, or try "sample PDF" / "sample photo". Or jump straight to the result: [`/#demo`](https://checkupbrief.ggff.net/#demo).

### Run locally

Nothing to install. For pasted text, just double-click `web/index.html`; PDF / photo import needs a local server (browsers block loading the OCR model from `file://`):

```bash
git clone https://github.com/TTNAN/checkup-brief.git
cd checkup-brief
python3 -m http.server 8000
# open http://localhost:8000
```

### Command line

```bash
node bin/checkup-brief.js examples/sample-report.txt --age 32 --sex male --lang en > brief.md
node bin/checkup-brief.js examples/sample-report.txt --json
```

### As a library

Zero-dependency pure functions; work with a browser `<script>` or Node `require`:

```js
const { parseReportText } = require('./src/parser.js');
const { buildBriefing } = require('./src/briefing.js');

const items = parseReportText(reportText);
const brief = buildBriefing(items, { age: 32, sex: 'male' }, 'en');
console.log(brief.score, brief.level); // 68 'A few things to watch'
```

| Function | What it does |
| --- | --- |
| `parseReportText(text)` | text → `[{ id, name, en, value, unit, range, status, flag }]` |
| `buildBriefing(items, profile, lang)` | score, level, summary, plain-language explanations |
| `recommendPackage({ items, profile, budget, lang })` | add / optional / skip + cost estimate |
| `buildClinicGuide(items, lang)` | department, what to bring, what to ask |
| `buildPlan30d(items, profile, lang)` | 4 weekly themes, 3 tasks a day, 30-day checklist |
| `renderMarkdown(text, profile, lang)` | the whole brief as Markdown |

Full example: [input](examples/sample-report.txt) → [parsed JSON](examples/sample-report.json) → [brief](examples/sample-brief.md).

## Scoring

Open and reproducible — **not a medical score**:

- Start at 100; **−7** per out-of-range result, **−2** per borderline; floor 0
- Systolic + diastolic count **once** as blood pressure (the worse of the two)
- Borderline = inside the range but within 10% of its width from an edge; blood pressure uses clinical cut-offs (120–139 / 80–89)
- 90+ looking good · 75–89 mostly good · 60–74 a few things to watch · below 60 talk to a doctor soon

Sample (32-year-old male): 4 out of range −28, fasting glucose and blood pressure borderline −4 → **68**.

## Privacy

- Parsing, scoring and recommendations all happen locally; nothing is uploaded
- No analytics, no tracking, no third-party requests; PDF.js, the OCR model and fonts ship in the repo ([web/vendor](web/vendor/README.md)), no CDN
- The family archive lives only in your browser: members and check-ins in `localStorage`, reports as recognised text and scores in IndexedDB, **never the original photos / PDFs**; delete any report or member at any time
- Archive export is a JSON file generated on your device, and import happens on-device too, with no network
- Please never post a real report in issues, PRs or screenshots. See [docs/PRIVACY.md](docs/PRIVACY.md)

## Roadmap

- [x] Five modules, 中 / EN, share image, print
- [x] Parser tests, CLI
- [x] PDF / photo / screenshot import with on-device OCR and auto-repair
- [ ] More hospital report layouts
- [ ] Optional LLM explanations — send only the already-judged abnormal values; off by default

See [docs/ROADMAP.md](docs/ROADMAP.md). Out of scope: multi-year trend heatmaps, diagnosis, prescriptions, accounts, cloud sync.

## Contributing

Most useful: indicator aliases, reference ranges, hospital report formats, parser fixes, better plain-language copy. Use anonymised or obviously made-up data only — see [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

```bash
npm test   # node --test tests/*.test.js, nothing to install
```

## Disclaimer

Health education only. Not a diagnosis and not a substitute for a doctor or proper tests. Results depend on sex, age, reagents and each hospital's ranges; your report and your doctor come first. For anything about medication or recheck intervals, see a doctor.

## Buy me a coffee

If this project saved you some time, you're welcome to buy me a coffee. ☕

| WeChat Pay |
| -------- |
| <img src="docs/assets/wechat-pay.png" width="220" alt="WeChat Pay tip code"> |

## License

[MIT](LICENSE) © TTNAN
