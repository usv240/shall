# Run record: Kiro CLI cloud sessions, a judge on a fresh sandbox

Spec 07 task 6.1, Dec 3, 2026. Kiro CLI 3.8.1 on Windows. Each session ran with `kiro-cli chat --cloud --no-interactive "<prompt>"`. The local CLI printed the session id, then "Sandbox is on. Current network mode: allow all. Outbound network access is open." and "1 MCP server in ~/.kiro/settings/mcp.json not used: a cloud session uses its cloud config instead".

## What was tried

1. `kiro-cli chat --cloud --repo usv240/shall --no-interactive "Reply with one word: ready"` answered: "error: Attaching a repository (--repo) requires a connected source provider. Connect one at https://app.kiro.dev/settings/general, then re-run." This account has no connected GitHub, so no session started.
2. `kiro-cli chat --cloud --no-interactive "Reply with one word: ready"` ran (session 282901c8-4af7-4c8f-8890-04bf6abd616e) and answered "Ready".
3. Session 66d8d6f0-0bbd-4b2f-b255-6a2f61235254: clone https://github.com/usv240/shall and follow only "Judges: try it". The clone failed in the sandbox (report 1 below). From the development computer at the same time, `https://api.github.com/repos/usv240/shall` and `https://usv240.github.io/shall/` both answered HTTP 200, so the repository is public.
4. Session 66659c67-0bab-40fb-914a-99daccfb540f: the same job, with 3 fetch routes, a fallback to the live pages and Playwright. Every route failed with a proxy 403 (report 2 below).
5. Session f2e59cea-8e9a-458e-96ab-ba1d874dade9: the sandbox was given the exact text of the README section "Judges: try it" as it stood from commit 54aab77 until task 6.2, in the prompt, and asked to read it as a judge who must follow it with a browser and nothing else (report 3 below). This is a reading review, not a run of the pages.

## How the cloud session differed from the local CLI and the IDE

- It started empty: no copy of this folder, no `.kiro/` steering, hooks or agents, and no local MCP servers, as `chat --help` says.
- Despite "network mode: allow all", the sandbox reached github.com only through a Kiro gateway (`us-east-1.gateway.connections.autonomous-agents.kiro.dev/github/...`), which answers "not found" for a repository not connected to the account, and its proxy refused github.io, raw.githubusercontent.com, codeload.github.com and registry.npmjs.org with "CONNECT tunnel failed, response 403".
- It needed no tool approvals, and no hook of this repository ran in it.
- The local CLI and the IDE work on this folder, with its steering, hooks, agents and the `shall` MCP server.

## Report 1: clone attempt

I couldn't do the judging, because the clone failed. Without the repository I have no README, no "Judges: try it" section, no commit hash and no live pages to test. I didn't write a report, since any steps or app output in it would have been invented.

**What happened**
- `git clone https://github.com/usv240/shall judge-shall` failed twice with the same error: `fatal: repository '.../github/usv240/shall/' not found`. The sandbox sent the request through its own GitHub gateway, and the gateway returned "not found".
- `curl` requests to `https://github.com/usv240/shall` and `https://api.github.com/repos/usv240/shall` both returned HTTP code `000`. That means no response arrived, so the sandbox can't reach github.com directly.
- The sandbox's git is set up for repositories linked to this session. The gateway may not have access to `usv240/shall`, or the repository may be private, renamed or deleted. I can't tell which from here.

**What I need from you**
- Check that `https://github.com/usv240/shall` opens in a logged-out browser and that the name is spelled right.
- If it is public and correct, attach it to this session as a repository, or give me a different URL. Then I'll run the clone and the whole task again.

I didn't push anything, open a pull request or change anything. The only things on disk are a failed clone attempt and `/projects/sandbox`.

## Report 2: three fetch routes, the live pages and Playwright

# Judge report: usv240/shall

I could not complete the judging. This sandbox could not fetch the repository, the README or the live pages, so no 'Judges: try it' step was followed and no app output was seen.

## Run details

- Date and time: Thu Dec 3 16:31 UTC 2026 (from `date -u`).
- README source: none. I got no copy of the README, so I have no commit hash.
- Tools and versions:
  - git 2.50.1
  - curl 8.21.0 (libcurl 8.21.0, OpenSSL 3.5.8)
  - node v22.23.4
  - npm 11.4.2
  - Playwright 1.65.2: not installed (see Step 3).
- I changed no repository and pushed nothing. I opened no pull request. All traffic was page loads or package downloads.

## Step 1: fetch attempts

All three attempts failed.

1. `git clone https://github.com/usv240/shall`
   - Error: `fatal: repository 'https://us-east-1.gateway.connections.autonomous-agents.kiro.dev/github/usv240/shall/' not found`
   - The gateway rewrote the URL, and it reported the repository as not found.
2. `curl -sSL -o shall.tgz https://codeload.github.com/usv240/shall/tar.gz/refs/heads/main`
   - Error: `curl: (7) CONNECT tunnel failed, response 403`
   - Exit code 7, HTTP code 000.
3. `curl -sSL -o README.md https://raw.githubusercontent.com/usv240/shall/main/README.md`
   - Error: `curl: (7) CONNECT tunnel failed, response 403`
   - Exit code 7, HTTP code 000.

## Step 2: 'Judges: try it' section

I got no README, so I could not read the section. The fallback was to open https://usv240.github.io/shall/ and its 2 app pages, then press 'Use the sample' and the check button on each.

- Command: `curl -sSL -o index.html https://usv240.github.io/shall/`
  - Error: `curl: (7) CONNECT tunnel failed, response 403`
  - Exit code 7, HTTP code 000.
- Result for the fallback steps: failed, because the proxy blocks `github.io`.
- I could not discover the URLs of the 2 app pages, because the landing page never loaded.

## Step 3: live pages

- Command: `npx -y playwright@1.65.2 install --with-deps chromium`
  - Error: `npm error code E403` followed by `npm error 403 403 Forbidden - GET https://registry.npmjs.org/playwright`
  - Playwright and Chromium could not be installed, so I could not drive a headless browser.
- Curl fallback: the same 403 tunnel failure as in Step 2.

## What each app showed

Nothing. Neither app page loaded, so I have no summary line to quote for either one.

## Steps that failed or were unclear

| Step | README words | What would fix it |
|---|---|---|
| Clone | Not available. The task gave `git clone https://github.com/usv240/shall`. | Allow the Kiro GitHub gateway to serve `usv240/shall`, or confirm the repository is public and the name is spelled correctly. |
| Tarball | Not available. The task gave `curl -sSL https://codeload.github.com/usv240/shall/tar.gz/refs/heads/main`. | Allow `codeload.github.com` through the sandbox proxy. |
| README | Not available. The task gave `curl -sSL https://raw.githubusercontent.com/usv240/shall/main/README.md`. | Allow `raw.githubusercontent.com` through the sandbox proxy. |
| 'Judges: try it' | Not available, because I got no README. | Provide the README text, or allow one of the fetch routes above. |
| Open the live site | Not available. The task gave `https://usv240.github.io/shall/`. | Allow `usv240.github.io` through the sandbox proxy. |
| 'Use the sample' and check button on each app | Not available, because the pages never loaded. | Allow `usv240.github.io` through the sandbox proxy. |
| Playwright install | Not available. The task gave `npx -y playwright@1.65.2 install --with-deps chromium`. | Allow `registry.npmjs.org` and the Playwright browser download host, or preinstall Chromium in the sandbox image. |

## Report 3: the section read as a judge

# Review of README section "Judges: try it"

## Steps a judge would take, in order

1. Open https://usv240.github.io/shall/ (the start page).
2. Choose an app. Either follow a link from the start page, or open https://usv240.github.io/shall/funeral/ (funeral home price list) or https://usv240.github.io/shall/pay-range/ (job posting) directly.
3. Optionally read the "New here?" guide above the main button (3 steps) and close it.
4. Press "Use the sample" to load the made-up document.
5. Press the check button: "Check the price list" (funeral) or "Check the posting" (pay-range).
6. Read the cards. Each shows one of 4 verdicts: possible violation, needs human review, pass, not applicable.
7. Look at the read-only text beside the cards and match each quoted passage to its card number.
8. Press "Edit the text" to bring the box back.
9. Optionally paste your own text and check again.
10. Optionally open the 'i' buttons (hover, tab or tap), close them with Escape or a tap elsewhere.
11. Optionally press "Night reading" in the header.
12. Repeat on the other app.

## Unclear or ambiguous points

1. **"On either app, press 'Use the sample', then the check button"**
   The judge has not yet been told to open an app first, and "either" may be read as "both required". Fix: write "Open one app (or both), then press 'Use the sample'..."

2. **"Start here: https://usv240.github.io/shall/"**
   It does not say what the start page offers. A judge could wonder whether the start page itself has a sample or check button. Fix: add one sentence saying the start page only links to the two apps (if that is true).

3. **"the check button"**
   The two names are given in brackets, but the button's location and look are not described. Fix: say where it is (for example, "below the text box").

4. **"Use the sample" and an existing text box**
   It is not said what happens if the box already holds text. A judge may not know whether the sample replaces or appends to it. Fix: state that the sample replaces what is in the box.

5. **"New here?" guide: "above the main button"**
   "The main button" is undefined. It could be "Use the sample" or the check button. Fix: name the button.

6. **"3 steps" of the guide**
   The README does not say whether the steps are the same as the steps in this section. A closed guide cannot be reopened as far as the text says, so the judge may lose it. Fix: say whether it can be reopened, for example by reloading (session storage may keep it closed, so state this).

7. **"Every term, label, verdict, figure and heading has a small 'i' button"**
   "Every" is a strong claim. A judge who finds one without a button may count it as a defect. The text also does not say where the button sits or what it looks like. Fix: describe it as "a small circled i" and say it sits right after the item.

8. **"Hover over it, tab to it or tap it"**
   "Tab to it" could mean the Tab key, but a judge may not realize that. Also, it does not say whether a hover or a keyboard focus opens the text or whether Enter is needed. Fix: write "press the Tab key to focus it, then press Enter or Space" (or whatever is true).

9. **"Escape or a tap elsewhere closes it"**
   It does not say whether a click on a desktop counts as a "tap". Fix: write "press Escape, or click or tap anywhere else".

10. **"Every page opens in light colours. 'Night reading' in the header switches to darker colours for the rest of the tab."**
    "For the rest of the tab" is vague. It does not say whether the setting carries across the start page and both apps, or whether it survives a reload or a switch of the page within the same tab. It also does not say whether the setting can be switched back. Fix: say "stays on across all three pages and reloads in this tab, and the same button turns it off."

11. **"Header"**
    A judge may not know whether the header is the top bar of the page. Fix: say "at the top of the page".

12. **Verdict "not applicable: ... for example the job is in another state"**
    This applies to the pay-range app only. The funeral sample may never show it, and the sample may not produce all 4 verdicts. A judge may expect to see all four and think something is broken. Fix: state which verdicts the sample produces on each app, and how to trigger the others.

13. **"needs human review ... for example the scope or a price is unclear"**
    "Scope" is not defined here. Fix: add a short phrase, or point to the 'i' button.

14. **"gives a step you can take yourself"**
    A judge may not see which part of the card is "What you can do". Fix: say it is a labelled heading on the card.

15. **"your text appears read-only beside the cards"**
    On a narrow screen or a phone, "beside" may become "above" or "below". Fix: say "beside the cards (or below them on a narrow screen)".

16. **"Each quoted passage is marked with its card's number"**
    It does not say how the mark looks (highlight, superscript, badge). It also does not say whether clicking a mark or a card jumps to the match. Fix: describe the mark and any click behavior.

17. **"'Edit the text' brings the box back"**
    It is not clear whether the earlier text and results stay, or whether the cards disappear until the next check. Fix: say what happens to the cards.

18. **"You can also paste your own text"**
    It does not say that the text should be a funeral price list or a job posting, whether there is a length limit, or what the language must be. Fix: add the supported kind of text and any limits.

19. **"Nothing you paste leaves the page. The pages make no network request"**
    A judge cannot verify this without developer tools. The text does not say how to check it. The claim "blocks any connection" may also look odd if the page itself loads from the network. Fix: add one line on how to check (for example, the browser's Network tab shows no requests after the page loads) and say the claim applies after the page has loaded.

20. **"2 flags in the tab's session storage"**
    Jargon. A judge who is not technical will not know what session storage is or where to see it. Fix: add "(browser storage that is cleared when the tab closes; visible under Application in developer tools)".

21. **"There is no login and nothing to install."**
    Clear, but the section does not name the browser requirements (for example JavaScript on, and which browsers were tested). Fix: add one line on supported browsers.

22. **Link format**
    The three URLs are plain text, so a judge on some viewers may need to copy them. Also, the funeral and pay-range links have trailing slashes, and a version without one may not load on GitHub Pages. Fix: make them clickable links and say to use them exactly as written.

23. **"Start here" versus the two app links**
    It is not said which a judge should open first if time is short. Fix: say "if you only have a minute, open the funeral app and do steps 4 and 5".

## Summary of the main risks

- The order of actions is implied, not stated. Number the steps.
- The sample may not show all four verdicts, and the text implies it does.
- Several interface items (the 'i' button, the mark on quoted passages, the header, the main button) are named without being located or described.
- The privacy claims are not checkable by a non-technical judge as written.

## What was done with report 3

Fixed in README.md "Judges: try it" (spec 07 task 6.2): numbered steps that say to open an app first (items 1 and 23); the start page only explains and links (2); the check button is under the box (3); the sample replaces what is in the box (4); the guide sits above "Use the sample" and stays closed until the tab closes (5, 6); the Tab key, click or tap, and Escape or a click anywhere else (8, 9); "Night reading" at the top of each page, kept on every page until the tab closes, and pressed again to switch back (10, 11); which verdicts each sample gives (12); what text to paste on each app (18); "below them on a narrow screen" (15), checked in Chromium at 390 px, where the document view starts below the first card.

Not changed, with the reason: 7 (the "i" button's look is shown on the page itself, and a test checks every listed item has one); 13, 14, 16 and 17 (each has its own "i" text on the page); 19 to 21 (the privacy paragraph already names the Content-Security-Policy, and a browser's developer tools are the way to check it; the browser checks run in Chromium only, which the README says under "Run, test and build"); 22 (the addresses are plain text in Markdown, which GitHub shows as links, and both forms with the slash are the ones the tests load).