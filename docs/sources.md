# Sources

Every rule text in this repo comes from the source below, fetched on the stated date. None of it was written from memory. Each `.txt` file in `docs/sources/` starts with a header that gives its URL, retrieval date, method and any changes made to whitespace.

All retrievals: November 15, 2026.

## Fetched

| Law | Saved as | URL | Method |
|---|---|---|---|
| 16 CFR Part 453, sections 453.1 to 453.9 | `sources/16-cfr-453_2026-11-15.xml` (raw), `.txt` (derived) | https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453 | curl with `Accept-Encoding: gzip, deflate`. HTTP 200, `application/xml`. |
| California Labor Code 432.3 (as amended by SB 642, effective Jan 1, 2026) | `sources/ca-lab-432.3_2026-11-15.txt` | https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3 | Kiro web_fetch tool. curl and Invoke-WebRequest got HTTP 403. No raw HTML saved. |
| New York Labor Law 194-b (revision of 2023-09-22) | `sources/ny-lab-194-b_2026-11-15.txt` | https://www.nysenate.gov/legislation/laws/LAB/194-B | Kiro web_fetch tool. curl got a JavaScript shell page. No raw HTML saved. |
| New York City Local Law 59 of 2022, restating Admin. Code 8-107(32) | `sources/nyc-local-law-59-2022_2026-11-15.pdf` (raw), `.txt` (derived) | https://nyc.gov/assets/cchr/downloads/pdf/amendments/Local-Law-59.pdf | curl. HTTP 200, `application/pdf`. |
| Washington RCW 49.58.110 (history: 2025 c 383 s 1; 2022 c 242 s 1; 2019 c 345 s 3) | `sources/wa-rcw-49.58.110_2026-11-15.html` (raw), `.txt` (derived) | https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110 | curl. HTTP 200. |
| Colorado Session Laws 2023, ch. 347 (SB 23-105), amending C.R.S. 8-5-201 | `sources/co-session-law-2023-ch347-sb23-105_2026-11-15.pdf` (raw), `.txt` (derived) | https://leg.colorado.gov/laws/session-laws/SB23-105/347/download | curl. HTTP 200, `application/pdf`. |
| Colorado Session Laws 2019, ch. 247 (SB 19-085), Equal Pay for Equal Work Act | `sources/co-session-law-2019-ch247-sb19-085_2026-11-15.pdf` (raw), `.txt` (derived) | https://leg.colorado.gov/laws/session-laws/SB19-085/247/download | curl. HTTP 200, `application/pdf`. |

The eCFR versioner reported Title 16 as up to date as of 2026-11-12 (https://www.ecfr.gov/api/versioner/v1/titles.json), so that is the point-in-time date in the request.

## Could not fetch

- **New York City Administrative Code, consolidated text of 8-107(32) and the 8-102 definition of "employer".** The city's code publisher, American Legal Publishing (https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-5289), returned HTTP 403 to curl, Invoke-WebRequest and web_fetch. We saved Local Law 59 of 2022 instead, which restates subdivision 32 in full. The employer-size threshold sits in 8-102, which we do not have.
- **Colorado Revised Statutes, consolidated text of 8-5-201 and 8-5-101.** The legislature's statutes page (https://leg.colorado.gov/laws/colorado-revised-statutes) links only to LexisNexis (http://www.lexisnexis.com/hottopics/colorado/sendSearch.asp?source=4900&tocdisplay=on), which redirects to an interactive app at advance.lexis.com. We did not fetch it. We saved the session laws instead. In them, capitals mark added text and strikethrough marks deleted text; the strikethrough is lost in the `.txt` extraction, so quote Colorado clauses from the PDF.
- **New York Open Legislation API** (https://legislation.nysenate.gov/api/3/laws/LAB/194-B?view=json) returned HTTP 401 without an API key.
- **An earlier signed copy of SB 23-105** (https://leg.colorado.gov/sites/default/files/2023a_105_signed.pdf) was fetched but is a scan with poor OCR. Not saved.

## Checked for later changes, not saved

- **NYC Int. 0114-2026**, which would amend 8-107(32) to add benefits and non-salary compensation. Legistar shows it introduced and referred to the Committee on Civil and Human Rights on 1/29/2026, with no enactment date: https://legistar.council.nyc.gov/ViewReport.ashx?Extra=WithText&GID=61&GUID=92E5ADDC-DC85-47AF-9228-CE25F1E52890&ID=7861688&M=R&N=Master&Title=Legislation%20Details%20(With%20Text). Its text describes 8-107(32) as "amended by local law 59 for the year 2022", which suggests no later enacted amendment as of January 2026.
- **NYC Int. 0808-2024** appeared in search results as another amending bill. Its status was not checked.

## Other URLs

- Apache License 2.0 text for `LICENSE`: https://www.apache.org/licenses/LICENSE-2.0.txt
