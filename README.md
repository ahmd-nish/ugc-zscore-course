# NerdByte Z-score course finder

Helps Sri Lankan A/L students see which state university courses their Z-score can reach. English, Sinhala and Tamil.
Live: https://ugc-zscore-course.netlify.app

**Not a UGC website.** The groups are guidance, never a promise.

## How it works

A student enters a Z-score, district, stream and three A/L subjects (A/L grades, O/L grades and ranks are optional). The page compares the Z-score with ten years of official UGC cut-offs (A/L 2016 to 2025, 260 course options, 25 districts, 47,521 numbers) and sorts the courses open to that stream into three groups.

1. Expected line = the last three years for that district, newest year first (60%, 30%, 10%).
2. A safety distance is added above and below. It is bigger for courses that jumped a lot in the last ten years.
3. Above the band = very likely. Inside = possible. Below = unlikely. If nobody was selected from the district last year, a course is never shown as very likely.

The rule was fitted on 2020 to 2023 and tested on 2024 and 2025, with Z-scores spread evenly from 0.3 to 2.4: "very likely" got in 99.4%, "possible" 33.3%, "unlikely" 0.2%. Exactly at the edge of "very likely" it was right 93%. For the live site the distances were then fitted again on 2022 to 2025, which makes "very likely" a little stricter.

## Entry rules

Every course is also checked against the entry rules of the UGC handbook 2025/2026 (sections 1.2 and 2.2): subject combinations, A/L grades, O/L grades and the Arts baskets. A course the student cannot apply for moves to "Not open to you" with the reason. If a grade was not given, the course stays open and shows what it needs. The 24 courses with an aptitude or practical test (handbook page 151) have their own box.

## Island merit

Outside most Arts courses, 40% of the seats go to the best Z-scores of the whole island and the rest to the districts (handbook 1.1). The UGC does not publish where the merit seats end, so it is worked out:

1. The merit line of a course is the Z-score that gives 40 merit seats for every 60 district seats over the cut-offs of the 25 districts. Checked against the merit students per district in UGC Statistics 2022 to 2024 (table 02-04): within about 0.05. A popular university fills up in Z-score order, so its common cut-off is used when that is higher.
2. The line is turned into an island rank of A/L 2026 with totals of the Western Province Department of Education (students per Z-score band, students in the island top 100 and top 1,000). No student data is used.
3. A rank safely inside gives "Island merit: very likely", near the line "possible". On 2024 and 2025 the edge of "very likely" was wrong in 0.5% and 2.7% of the courses.

A safe merit rank also lifts a course that has no recent cut-off in the district. If the rank and the Z-score cannot belong together, the page says so and leaves merit out. In `courses.json` the 7th item of a course is `[places, merit seats, {stream: [inside, usual end, outside]}]`, and `curve` holds Z-score x 100 and island rank.

## Files

```
public/          the website (this folder is published)
  data/          courses.json (names, streams, entry rules), one file per district, course names in Sinhala and Tamil
  assets/        app.js (logic and page), style.css
build/words.py   English text; words_si.py and words_ta.py: Sinhala and Tamil, formal written style with the UGC's own terms
build/names.py   course and university names from the Sinhala and Tamil handbooks
build/pages.py   writes the three pages: python build/pages.py
build/videos.py  our videos: the one for the stream shows on top of the results, all of them show under the results. Add a new video here
public/img/v/    one cover per video, <video id>.webp, 720 x 405
public/guide/    aptitude-test-guide.pdf: the free guide to the 24 courses with a test, linked in the results box and at the bottom of each page
public/img/      card-en.jpg, card-si.jpg, card-ta.jpg: the picture shown when a link is shared (1200 x 630)
tests/           node --test tests/logic.test.mjs
netlify.toml     hosting, caching and security headers
```

Change words in `build/words.py`, run `python build/pages.py`, run the tests, then push. Every push to `main` goes live, but Netlify runs the tests first (`netlify.toml`): if one fails, the deploy stops and the last good version stays live. On the free Netlify plan a live deploy costs 15 of 300 monthly credits, so test locally and push several changes together. This project has no preview deploys.

## Saved searches

Netlify Forms was turned off on Dec 25 2026: every search was one submission, and the free plan allows 100 a month for the whole team. Going over pauses every project of the team.

Searches can go to a Google Sheet instead (free): set up `build/sheet.gs` as described at its top, put the web app URL in `SHEET` in `build/pages.py`, run `python build/pages.py`, push. With `SHEET` empty nothing is sent, and the privacy line and the "What do you save" question are left out of the pages. What is sent: language, stream, district, the three A/L subjects, Z-score with two decimals, rank ranges (never the exact rank) and the size of the groups. Grades are never sent. Google receives the IP address with each request.

## Data and thanks

- UGC cut-off sheets and handbooks: https://www.ugc.ac.lk
- 2016 and 2018 to 2025 tables: [sri-lanka-ugc-cutoffs-dataset](https://github.com/madukamalruk/sri-lanka-ugc-cutoffs-dataset) by Maduka Malruk, MIT licence. A/L 2021 uses the final figures (after re-scrutiny) from the 2022/2023 handbook.
- 2017 was read from the 2018/2019 handbook, which is a scan.
- Seats by district: UGC Statistics 2024, table 02-04. Places per course: UGC handbook 2025/2026, Annex (b).
- Z-score bands and island top 100 / 1,000 totals, A/L 2025 and 2026: [Western Province Department of Education](https://wpedu.lk/al/dashboard). Candidates per stream: Department of Examinations, Performance of Candidates 2025.
- Fonts: Clash Grotesk and Satoshi (Fontshare), Noto Sans Sinhala and Tamil (Google Fonts, OFL).
