# DealLens Deal Screen (prototype)

Pre-LOI deal screening for searchers. One deal, four lenses: lender, investor, buyer, seller.

**Try it:** https://yashu-babson.github.io/DealLens/

## Two versions

| Version | Link | For |
|---|---|---|
| Trial | https://yashu-babson.github.io/DealLens/ | Anyone screening a deal, with neutral sample deals |
| Babson simulation edition | https://yashu-babson.github.io/DealLens/babson/ | The live search simulation in Babson's ETA course: the 16 fictional listings, the investor's tests and the lender's terms are loaded |

The listings, people and companies in the simulation edition are fictional and were written for the course.

## What it does

- **Your buy box first.** Each deal is tested against your own criteria, not an industry average.
- **Four lenses.** The same numbers, read the way a lender, an investor, the buyer and the seller will each read them.
- **Your earnings, not the seller's.** An add-back table reruns every check on the earnings you accept.
- **A source on every claim.** Memorandum, broker, owner, lender or your own estimate.
- **A deal brief.** Two pages, exported as a PDF, to send to an investor or a lender.
- **A journal.** Every deal you screened and why you moved on or went deeper.

## How to use it

1. Open the page and choose whether you already have a buy box.
2. Load a sample deal, or type in revenue, earnings and asking price from a listing.
3. Read the four lenses, then export the deal brief.

## Your data

The page runs entirely in your browser. Nothing you type is sent to a server. Inputs are saved in your browser's local storage, and you can export or clear them at any time.

## Status

This is a working prototype (version 1.2), not a finished product. The sample deals use illustrative numbers. The loan terms and tests are simplified, and nothing here is financial, legal or tax advice.

## How the code is laid out

| File | What it holds |
|---|---|
| `index.html` | The page: the buy box, the deal form and the result panels |
| `css/style.css` | How it looks |
| `js/app.js` | The model and the logic: loan sizing, the four lenses, the journal, the deal brief |
| `babson/` | The simulation edition: its own page, styles and logic |
| `vendor/` | Two libraries used for the PDF export, [html2canvas](https://html2canvas.hertzen.com/) and [jsPDF](https://github.com/parallax/jsPDF), under their own licences |

There is no build step and no server. Open `index.html` in a browser, or use the link above.

## About

Designed and tested by Yashu Huang (HEC Paris MBA 2027, on exchange at Babson College), and built with an AI coding assistant.

Feedback is very welcome: yhuang7@babson.edu

© 2026 Yashu Huang. All rights reserved.
