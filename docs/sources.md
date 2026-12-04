# Sources

Every rule text in this repo comes from the source below, fetched on the stated date. None of it was written from memory. Each `.txt` file in `docs/sources/` starts with a header that gives its URL, retrieval date, method and any changes made to whitespace. Guidance files also start with `Kind: GUIDANCE`.

All retrievals: November 15, 2026, except California Business and Professions Code 7685, retrieved December 3, 2026.

## Kinds

- **law**: a statute, an adopted regulation, or an enacted local law. A Clause of kind law may support any Verdict. Adopted regulations have `Kind: REGULATION` in their header.
- **guidance**: agency FAQs, fact sheets, policies and proposed rules. Guidance may be quoted as a reason for Needs_Human_Review. It never supports Possible_Violation. File names start with `guidance-`, and only guidance file names do.

## Scope of this version

| Jurisdiction | Status | Reason |
|---|---|---|
| Federal, 16 CFR Part 453 | in scope | Funeral app. |
| California | in scope | First pay-range pack. |
| New York State | in scope | Pay-range pack `ny-lab-194-b`, added Dec 3, 2026 in spec 07 with the `add-a-law` power. It quotes 194-b(1)(a)(i) and 194-b(6)(b)(i) from the saved file below. |
| Washington | in scope | First pay-range pack. |
| New York City | **out of scope for this version** | New York State's law (Labor Law 194-b) already covers postings for jobs performed in New York City. The city's consolidated code text could not be fetched. The saved file is kept. |
| Colorado | **out of scope for this version** | Colorado's current consolidated statute text is not fetchable; only session laws are saved, and their struck-through text is lost in extraction. The saved files are kept. |

## Laws fetched

| Law | Kind | Saved as | URL | Method |
|---|---|---|---|---|
| 16 CFR Part 453, sections 453.1 to 453.9 | law | `sources/16-cfr-453_2026-11-15.xml` (raw), `.txt` (derived) | https://www.ecfr.gov/api/versioner/v1/full/2026-11-12/title-16.xml?part=453 | curl with `Accept-Encoding: gzip, deflate`. HTTP 200, `application/xml`. |
| California Labor Code 432.3 (as amended by SB 642, effective Jan 1, 2026) | law | `sources/ca-lab-432.3_2026-11-15.txt` | https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3 | Kiro web_fetch tool. curl and Invoke-WebRequest got HTTP 403. No raw HTML saved. |
| New York Labor Law 194-b (revision of 2023-09-22) | law | `sources/ny-lab-194-b_2026-11-15.txt` | https://www.nysenate.gov/legislation/laws/LAB/194-B | Kiro web_fetch tool. curl got a JavaScript shell page. No raw HTML saved. |
| Washington RCW 49.58.110 (history: 2025 c 383 s 1; 2022 c 242 s 1; 2019 c 345 s 3) | law | `sources/wa-rcw-49.58.110_2026-11-15.html` (raw), `.txt` (derived) | https://app.leg.wa.gov/RCW/default.aspx?cite=49.58.110 | curl. HTTP 200. |
| California Business and Professions Code 7685 (amended by Stats. 2016, Ch. 86) | law | `sources/ca-bpc-7685_2026-12-03.html` (raw), `.txt` (derived) | https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=BPC&sectionNum=7685 | curl.exe with a browser User-Agent, Dec 3, 2026. HTTP 200. Not a clause of any pack: subdivision (b)(1) defines the frame of the funeral field study (`docs/field-study.md`). |
| New York City Local Law 59 of 2022, restating Admin. Code 8-107(32) | law, out of scope | `sources/nyc-local-law-59-2022_2026-11-15.pdf` (raw), `.txt` (derived) | https://nyc.gov/assets/cchr/downloads/pdf/amendments/Local-Law-59.pdf | curl. HTTP 200, `application/pdf`. |
| Colorado Session Laws 2023, ch. 347 (SB 23-105), amending C.R.S. 8-5-201 | law, out of scope | `sources/co-session-law-2023-ch347-sb23-105_2026-11-15.pdf` (raw), `.txt` (derived) | https://leg.colorado.gov/laws/session-laws/SB23-105/347/download | curl. HTTP 200, `application/pdf`. |
| Colorado Session Laws 2019, ch. 247 (SB 19-085), Equal Pay for Equal Work Act | law, out of scope | `sources/co-session-law-2019-ch247-sb19-085_2026-11-15.pdf` (raw), `.txt` (derived) | https://leg.colorado.gov/laws/session-laws/SB19-085/247/download | curl. HTTP 200, `application/pdf`. |
| WAC 296-123-010, Definitions | law (adopted regulation) | `sources/wa-wac-296-123-010_2026-11-15.html` (raw), `.txt` (derived) | https://app.leg.wa.gov/WAC/default.aspx?cite=296-123-010 | curl. HTTP 200. |
| WAC 296-123-060, Disclosure of wage or salary range by employer | law (adopted regulation) | `sources/wa-wac-296-123-060_2026-11-15.html` (raw), `.txt` (derived) | https://app.leg.wa.gov/WAC/default.aspx?cite=296-123-060 | curl. HTTP 200. WSR 26-09-116, effective 5/22/26. Says a range must have a minimum and maximum dollar amount, and counts employees outside Washington toward the size threshold. |
| WAC 296-123-105, Resolving the violation, disclosure of wage or salary range | law (adopted regulation) | `sources/wa-wac-296-123-105_2026-11-15.html` (raw), `.txt` (derived) | https://app.leg.wa.gov/WAC/default.aspx?cite=296-123-105 | curl. HTTP 200. |

The WAC files were first saved as guidance (`guidance-wa-wac-296-123-*`) and renamed in spec 01 revision 2. Their raw HTML bytes did not change; only the `.txt` header lines for kind, notes and raw file name did.

The eCFR versioner reported Title 16 as up to date as of 2026-11-12 (https://www.ecfr.gov/api/versioner/v1/titles.json), so that is the point-in-time date in the request.

## Guidance fetched

All by curl with `Accept-Encoding: gzip, deflate`, HTTP 200. Each has a raw file and a derived `.txt`.

| Jurisdiction | Document | Saved as (`sources/` + name) | URL | Notes |
|---|---|---|---|---|
| California | Labor Commissioner's Office, California Equal Pay Act and Pay Transparency Law FAQ | `guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.html` | https://www.dir.ca.gov/dlse/california_equal_pay_act.htm | Page dated August 24, 2026. Covers remote positions ("if the position may ever be filled in California"), how employees are counted, and what a pay scale must include. |
| New York State | DOL, Pay Transparency Law FAQs (P689) | `guidance-ny-dol-p689-pay-transparency-faqs_2026-11-15.pdf` | https://dol.ny.gov/pay-transparency-law-faqs-p689 | Covers remote positions and what counts as a range. |
| New York State | DOL, Pay Transparency Law for Employers (P687) | `guidance-ny-dol-p687-pay-transparency-employers_2026-11-15.pdf` | https://dol.ny.gov/system/files/documents/2023/10/p687-pay-transparency-law-for-employers_0.pdf | Fact sheet. |
| New York State | DOL, proposed 12 NYCRR Subpart 194-2 | `guidance-ny-dol-proposed-12-nycrr-194-2_2026-11-15.pdf` | https://dol.ny.gov/pay-transparency-proposed-regulatory-text | **Proposed** rule (NYS Register, Sept 13, 2023). No notice of adoption found on 2026-11-15. Treated as not in force. |
| Washington | L&I Administrative Policy ES.E.2, Job Posting Requirements | `guidance-wa-lni-es-e-2-job-posting-requirements_2026-11-15.pdf` | https://lni.wa.gov/workers-rights/_docs/ES.E.2.pdf | Issued 12/3/2025. Covers remote postings and employer size. |

Seen but not saved: L&I policy ES.E.1 (https://lni.wa.gov/workers-rights/_docs/ese1.pdf, revised 2/18/2026), which points to ES.E.2 for postings; L&I fact sheet F700-225-000 (https://www.lni.wa.gov/forms-publications/F700-225-000.pdf), a summary of ES.E.2; WSR 26-05-087 (https://lawfilesext.leg.wa.gov/law/WSRPDF/2026/05/26-05-087.pdf), the notice for ES.E.1.

## Could not fetch

- **New York City Administrative Code, consolidated text of 8-107(32) and the 8-102 definition of "employer".** American Legal Publishing (https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-5289) returned HTTP 403 to curl, Invoke-WebRequest and web_fetch.
- **Colorado Revised Statutes, consolidated text of 8-5-201 and 8-5-101.** The legislature's statutes page (https://leg.colorado.gov/laws/colorado-revised-statutes) links only to LexisNexis (http://www.lexisnexis.com/hottopics/colorado/sendSearch.asp?source=4900&tocdisplay=on), which redirects to an interactive app at advance.lexis.com. Not fetched.
- **New York Open Legislation API** (https://legislation.nysenate.gov/api/3/laws/LAB/194-B?view=json) returned HTTP 401 without an API key.
- **An earlier signed copy of SB 23-105** (https://leg.colorado.gov/sites/default/files/2023a_105_signed.pdf) was fetched but is a scan with poor OCR. Not saved.

## Checked for later changes, not saved

- **NYC Int. 0114-2026**, which would amend 8-107(32). Legistar shows it introduced and referred to committee on 1/29/2026, with no enactment date: https://legistar.council.nyc.gov/ViewReport.ashx?Extra=WithText&GID=61&GUID=92E5ADDC-DC85-47AF-9228-CE25F1E52890&ID=7861688&M=R&N=Master&Title=Legislation%20Details%20(With%20Text)
- **NYC Int. 0808-2024** appeared in search results. Its status was not checked.

## Integrity

`.gitattributes` marks `docs/sources/** -text`, so Git never converts line endings in these files. The hashes below are SHA-256 of the bytes on disk on 2026-11-15. The Repository_Check in spec 01 (R2.6, R2.7) fails if any listed file is missing or its hash differs, or if a file in `docs/sources/` is not listed. The block uses the `sha256sum` format.

```sha256
52bee28207bdf41da8610a75c00c06af5dfc7376fcf929cf6e4252add942babd  docs/sources/16-cfr-453_2026-11-15.txt
87b8a00150c0b96a0a54d0e30962c6056b88c536464843f18cec7a4d0f6490e3  docs/sources/16-cfr-453_2026-11-15.xml
ef1e8de29994cd52f6f437641ca312e19d0cedadec0a64d55dca6b38d2175239  docs/sources/ca-bpc-7685_2026-12-03.html
4d66d7cd07a091a67535cdc4b2311236987ef1026f350e0b2dea97e677af11c7  docs/sources/ca-bpc-7685_2026-12-03.txt
3f58c726ece92ae007930082577dadd2d01d1ed0d6cbceabdd977182d1b0986e  docs/sources/ca-lab-432.3_2026-11-15.txt
b3e5b5c4a45ab4ef179449f292db5bd1466c83edbfbb3f1cc7e1df7154c1ce74  docs/sources/co-session-law-2019-ch247-sb19-085_2026-11-15.pdf
fd9efa49aeac4503b0cf006aadcca4e16784ae6a4822fcd18aebad913242bcfe  docs/sources/co-session-law-2019-ch247-sb19-085_2026-11-15.txt
1844b94f72a8540cbe59a266c50e614f855a386687f1c47ddeec60d3c7d015c1  docs/sources/co-session-law-2023-ch347-sb23-105_2026-11-15.pdf
afaedb54c8df8b5cbb81a4c557e0b386826b9aa09c8e3cac1df1b456ebbfea6c  docs/sources/co-session-law-2023-ch347-sb23-105_2026-11-15.txt
c2d564baa83379a631880c82d88ddefd37c388b345ac2c28dbd10bc16c56f142  docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.html
540d74ee0902b0e8ced1cf6f9d72d2084600004deeef9f6127e3d8099aa31b76  docs/sources/guidance-ca-dlse-equal-pay-and-pay-transparency-faq_2026-11-15.txt
ac09fb8a11711001dbc79e97504dcc022225b2c54bec6780f1f5b53ffc838867  docs/sources/guidance-ny-dol-p687-pay-transparency-employers_2026-11-15.pdf
a0ce99a4ef2b99ba47bf6c9a2b49cccfbbf5c4197e6983e847a3746cb16dea17  docs/sources/guidance-ny-dol-p687-pay-transparency-employers_2026-11-15.txt
be056ef4482f3f651ddc3ba92afcfee85f95823f128dccd709ea21d35ae5ad77  docs/sources/guidance-ny-dol-p689-pay-transparency-faqs_2026-11-15.pdf
5a2ad15ca6dc924d3d6cf7407c61d784efe6d42ee40b47e160f5b0f602fa30eb  docs/sources/guidance-ny-dol-p689-pay-transparency-faqs_2026-11-15.txt
d91938355eb3e1a5a5fcc642b7637aa9671c7df177f65a1489b254ed0de5d223  docs/sources/guidance-ny-dol-proposed-12-nycrr-194-2_2026-11-15.pdf
5e116a85365151ffeb3e16097d336d0ec79780f22fa9622c51a1568444a4869b  docs/sources/guidance-ny-dol-proposed-12-nycrr-194-2_2026-11-15.txt
4df1c0f970d90ab9a2cb1123344d12383476915f6b92da4bf708be639701aa05  docs/sources/guidance-wa-lni-es-e-2-job-posting-requirements_2026-11-15.pdf
9955187151bf00f22bda9a4256dd6ffa59fef0ebf57651735a24fe263cd84133  docs/sources/guidance-wa-lni-es-e-2-job-posting-requirements_2026-11-15.txt
4b375fcf3101e556acdae1095e9be7006be4d9944ebe32669efb0923abff28f3  docs/sources/ny-lab-194-b_2026-11-15.txt
be3b51e9509893ccb47198986e8d3b9224d6b06b41486b62ccc99605789ff05d  docs/sources/nyc-local-law-59-2022_2026-11-15.pdf
d5a8583d4880433306d18c94b45157c21ad6c4c96072f67cbc4a49a37972d7b9  docs/sources/nyc-local-law-59-2022_2026-11-15.txt
5bde8eda715f2d72ff9ba8e682e71ba4aec0cd64ef8f6faca9c098721e7eb864  docs/sources/wa-rcw-49.58.110_2026-11-15.html
261bce3c2e93010b3632258ddb02afade9147a8a8723818ca3339969ef113fc8  docs/sources/wa-rcw-49.58.110_2026-11-15.txt
7a7dc4158529d0689c73326ef0c75b3826bf8004607aa96ce7a14c3e7ecceda7  docs/sources/wa-wac-296-123-010_2026-11-15.html
8f709bb94712f26bb6387af7ed4e44b8c8c1c1f89e562fd95de590bc189defa0  docs/sources/wa-wac-296-123-010_2026-11-15.txt
2d02b63f681b6c3fbd383c7972a975618d359cbe0d6c50556c5de9a061460224  docs/sources/wa-wac-296-123-060_2026-11-15.html
233d2e7ec3f7d5e1c3eab8dbfd1446cceeb13a97fa36db7ce887819a39105496  docs/sources/wa-wac-296-123-060_2026-11-15.txt
d839f638c4969de49dbb62d129e2807a88c90c44fe515d237858bde3403e3eb5  docs/sources/wa-wac-296-123-105_2026-11-15.html
a97c3e27f13928690d3922132672294c3d22ac817a25e14b4d219ec090dd32c9  docs/sources/wa-wac-296-123-105_2026-11-15.txt
```

## Facts shown on the pages

Figures the pages show, with their source. They are not clauses, so no file is saved for them in `docs/sources/`, and no check rests on them.

| Figure | Source | URL | Retrieved |
|---|---|---|---|
| FTC staff called 278 randomly selected funeral providers from February 2023 through December 2023; staff could not get price information after business hours from 73 of them (26%); at least 33% gave package pricing for at least one service without itemized price information for that service. | FTC press release on the staff report on the undercover Funeral Rule phone sweep, Nov 20, 2024 | https://www.ftc.gov/news-events/news/press-releases/2024/11/ftc-staff-issues-report-undercover-funeral-rule-phone-sweep | December 3, 2026, with the Kiro web_fetch tool. `docs/brief.md` gives the same source with "250+" providers; the press release gives 278, which the funeral App shows. |
| "A total of 221 funeral providers (79.5% of all funeral providers called) did not tell the caller about at least one additional fee until the caller asked about the fee in question or whether there are additional fees generally." Staff called 278 randomly selected funeral providers, February to December 2023. | FTC staff report "Calling for Information About Funeral Pricing", Nov 20, 2024, p. 20 (the 278 on p. 1) | https://www.ftc.gov/system/files/ftc_gov/pdf/staff-report_-calling-for-funeral-services.pdf | December 3, 2026, with Playwright Chromium; the PDF was read, not saved here. |
| "Number of deaths: 3,072,666" in the United States in 2024. | CDC National Center for Health Statistics, FastStats "Deaths and Mortality", last reviewed Sep 29, 2026 | https://www.cdc.gov/nchs/fastats/deaths.htm | December 3, 2026, with Playwright Chromium. |
| Annual hires, total nonfarm, 2025: 62,972 thousand in the United States and 1,223 thousand in Washington (Table 13). | BLS State Job Openings and Labor Turnover, Annual 2025, released July 22, 2026 | https://www.bls.gov/news.release/jltst.t13.htm | December 3, 2026, with Playwright Chromium. |
| "No state law requires routine embalming for every death." The owner's opening line on the root page quotes it. | FTC Consumer Advice, "The FTC Funeral Rule" | https://consumer.ftc.gov/articles/ftc-funeral-rule | December 4, 2026, with the Kiro web_fetch tool. |
| The field study figures. | Measured by this project's own code on public documents, Dec 3, 2026 | https://github.com/usv240/shall/blob/main/docs/field-study.md | December 3, 2026. |

## Other URLs

- Apache License 2.0 text for `LICENSE`: https://www.apache.org/licenses/LICENSE-2.0.txt
