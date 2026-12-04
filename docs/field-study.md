# Field study: Shall on real public documents

Run on Dec 3, 2026, with this project's own code. Everything a judge had seen before ran on made-up samples. This study runs each App, unchanged, on real public documents and counts what it finds. The counts are in `docs/field-study/pay-range.json` and `docs/field-study/funeral.json`, written by the run itself.

What the counts are: how Shall read the text of each document. They are not findings about any business, and they do not say what an agency or a court would decide. This is information, not legal advice.

No business, person, address, board name or sampled address is in this repository, in a log or on a page. The lists of boards and addresses (the frames) and every downloaded file were kept in `.field-study/`, which git ignores, and deleted with `node scripts/field-study.mjs clean` after the run.

## Results

| App | Documents | Found | Not found | Needs a look | Could not read |
|---|---|---|---|---|---|
| Pay range: a pay range in a Washington job posting | 300 postings | 206 of 300 (69%) | 7 of 300 (2%) | 87 of 300 (29%) | 0 |
| Funeral: the FTC's embalming statement on a California price list | 100 price lists | 16 of 77 read (21%) | 14 of 77 read (18%) | 47 of 77 read (61%) | 23 of 100 |

"Found" means Shall found exactly what it looks for: one pay range with 2 amounts, or the statement word for word. "Not found" means it found nothing like it ("no pay range found"). "Needs a look" means the text has something close that a person needs to read.

### Pay range

- Law: RCW 49.58.110(1)(a)(i) asks each posting for "The wage scale or salary range" (or a fixed wage when that is all the employer offers). Text checked against https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110 on Dec 3, 2026; it matches the saved `docs/sources/wa-rcw-49.58.110_2026-11-15.txt`.
- A pay range was found in 206 of 300 postings (69%). No pay range was found in 7 of 300 (2%). Shall could not tell in 87 of 300 (29%).
- Of the 87 "needs a look", by a plain pattern on the text: 46 show more than one range (often one per city or zone), 6 use a shorthand amount such as "$85k", 31 show a dollar amount but no range Shall could read, and 4 show none of these.
- By board: Greenhouse 149 found, 7 not found, 58 needs a look, of 214; Lever 57 found, 0 not found, 29 needs a look, of 86.
- 0 of 300 postings stated the employer's size on a labelled line. The law covers employers with 15 or more employees (RCW 49.58.110(3)), so for every posting the Washington pay card said "needs human review": 300 of 300. The App asks a person to confirm the size because the posting does not show it.

### Funeral

- Law: 16 CFR 453.3(a)(2)(ii) asks the general price list for a set statement that begins "Except in certain special cases, embalming is not required by law." Text checked against the eCFR on Dec 3, 2026; it matches `docs/sources/16-cfr-453_2026-11-15.txt`.
- Why California: Cal. Bus. & Prof. Code 7685(b)(1) says "Each licensed funeral establishment that maintains an Internet Web site shall post on its Internet Web site the list of funeral goods and services that are required to be included in the establishment's general price list, pursuant to federal rule, and a statement that the general price list is available upon request." Saved as `docs/sources/ca-bpc-7685_2026-12-03.txt`.
- Of 100 sampled addresses, Shall read 77 (71 PDFs, 6 pages). It could not read 23: 17 did not answer or refused the request, 2 hosts had a robots.txt that did not load (so the study did not fetch from them), and 4 PDFs had no text layer.
- Of the 77 read, the statement was found word for word in 16 (21%), not found in 14 (18%), and close but not word for word in 47 (61%). One close list says "some special cases" for "certain special cases", one says "certain cases", and others change "that" to "which" or reorder a clause. 75 of the 77 showed the caption "general price list".
- The Word_Check (spec 08 R13), measured on Dec 4, 2026 by a one-off script (not kept) that ran the funeral App's own check on the same downloaded files before they were deleted: on 46 of the 47 close lists it lined up the 59-word statement with the closest words of the list, and in 39 of those at least 90% of the words matched in order; on the other 1 it lined up the caption. A person can see in one read which words differ.
- The embalming card on the 77: 10 pass, 3 possible violation, 64 needs human review. 6 of the 16 lists with the statement still went to needs human review, because the embalming price line was unclear to Shall.

## Method

### Pay range

1. Frame: 87 public job boards (59 Greenhouse, 28 Lever) of employers with openings in Washington, found by 60 web searches for job board addresses with Washington city names and industries (listed below). No search named a business. One search had the words "pay range" in it, so no board found only through it was kept.
2. Robots.txt: allowed on boards-api.greenhouse.io and api.lever.co for the paths used; api.lever.co asks for a 1 second crawl delay, which the study meets.
3. Requests: one per board, 89 in all with robots.txt, at most one per second, with a User-Agent that names this project and this page. 83 boards answered; 79 had at least one Washington posting; 1,286 Washington postings in all.
4. Sample: at most 10 postings per employer, then at most 300, drawn with seed 20261203. 300 postings from 76 employers.
5. Text: the posting's title, a "Location:" line, its description as text, and any pay range the board shows in its own pay field, written as a line of 2 amounts.
6. Check: the pay-range App's own extractor and the Washington pack, in headline scan mode, which never uses a person's answers.

### Funeral

1. Frame: 110 addresses of price lists posted by California funeral homes on their own websites (84 PDFs, 26 pages, in 67 cities), found by 62 web searches (listed below), one address per home. Price comparison sites, directories and cemetery-only lists were left out. The Cemetery and Funeral Bureau reports "about 1,089 currently licensed locations" (Sunset Review Report 2024, p. 39, https://cfb.ca.gov/about_us/sunsetreview_2024.pdf).
2. Sample: 100 of the 110, drawn with seed 20261203.
3. Requests: robots.txt for each host, then the document, 149 requests in all, at most one per second.
4. Text: PDF text with `pdfjs-dist`, page text with the tags removed. A document with fewer than 200 letters or digits counts as "could not read".
5. Check: the funeral App's own extractor and pack, in headline scan mode.

## Scope

- Small convenience samples, from what two job boards and one search tool showed on one day. They are not a random sample of all postings or all funeral homes, and the shares may not hold elsewhere.
- The counts measure Shall's reading of the text. "Not found" can mean the words are on the page in a form Shall does not read, such as an image, a table that breaks the sentence apart in PDF text, or a range in words.
- California's law asks a website for the list of goods and services and a statement that the price list is available on request. It does not say the online copy must carry every federal statement. A statement missing from an online list does not show it is missing from the printed list the home gives a family.
- Many postings list one range per city. Shall sends those to a person, so "needs a look" is large by design.
- Duplicate documents are possible where 2 homes of one owner post the same list.

## Rerun

You need Node.js 24 and `npm install`. Build your own frame files in `.field-study/`, in the formats the runner reads:

```
# .field-study/pay-boards.txt: one board per line
greenhouse <board token>
lever <company slug>

# .field-study/funeral-candidates.txt: one address per line, a tab, then the city
https://<price list address>	<city>
```

Then:

```
node scripts/field-study.mjs pay-range --seed 20261203 --max 300 --per 10
node scripts/field-study.mjs funeral --seed 20261203 --max 100
node scripts/field-study.mjs clean
```

Postings change every day, so a rerun gives new counts. `--offline` reruns the check on the files of the last run and only prints.

## Search queries used

Pay range (60): "boards.greenhouse.io" Seattle, WA; "jobs.lever.co" Bellevue, Washington; "job-boards.greenhouse.io" Bellevue, WA; "jobs.lever.co" Seattle WA; and site searches of boards.greenhouse.io, job-boards.greenhouse.io and jobs.lever.co for "Seattle, WA", "Bellevue, WA", "Redmond, WA", "Kirkland, WA", "Spokane, WA", "Tacoma, WA", "Everett, WA", "Vancouver, WA", "Bothell, WA", "Olympia, WA", "Kent, WA", "Renton, WA", Yakima, Wenatchee, Bellingham, Pasco, Woodinville, Lynnwood, Lakewood, "Greater Seattle" and "Puget Sound", some with the words health, clinic, nurse, warehouse, driver, technician, nonprofit, retail, manufacturing, school, logistics, restaurant, biotech, construction, sales, software or finance.

Funeral (62, of which 3 looked for the license list): "general price list" with funeral home, mortuary or funeral chapel and one or more California cities or counties: Los Angeles, Fresno, Sacramento, San Diego, San Jose, San Francisco, Bakersfield, Long Beach, Oakland, Anaheim, Riverside, Stockton, Santa Rosa, Modesto, Redding, Eureka, Chico, Salinas, Santa Barbara, Ventura, Visalia, Merced, El Centro, Palm Springs, San Luis Obispo, San Bernardino, Orange County, Pasadena, Torrance, Escondido, Napa, Santa Cruz, Grass Valley, Yuba City, Lancaster, Hayward, Santa Maria, Temecula, Whittier, Hanford, Lodi, Ukiah, Clovis, Chula Vista, San Mateo, San Rafael, Woodland, Santa Clarita, Sonora, Ontario, Gilroy, Thousand Oaks, Huntington Beach, Victorville, Bishop, Arcata and nearby towns; "price list" cremation Sacramento, and Redding; and filetype:pdf "general price list" "California" funeral "7685".
