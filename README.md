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

## Files

```
public/          the website (this folder is published)
  data/          courses.json (names, streams, entry rules), one file per district, course names in Sinhala and Tamil
  assets/        app.js (logic and page), style.css
build/words.py   English text; words_si.py and words_ta.py: Sinhala and Tamil, formal written style with the UGC's own terms
build/names.py   course and university names from the Sinhala and Tamil handbooks
build/pages.py   writes the three pages: python build/pages.py
tests/           node --test tests/logic.test.mjs
netlify.toml     hosting, caching and security headers
```

Change words in `build/words.py`, run `python build/pages.py`, run the tests, then push. Every push to `main` goes live. On the free Netlify plan a live deploy costs 15 of 300 monthly credits, so test locally and push several changes together. This project has no preview deploys.

## Saved searches

Every search is sent to the Netlify form `searches`: language, stream, district, the three A/L subjects, Z-score with two decimals, rank ranges (never the exact rank) and the size of the groups. Grades are never sent. No name, phone or email. Netlify adds the IP address itself. Form detection must be switched on in Netlify (Forms).

## Data and thanks

- UGC cut-off sheets and handbooks: https://www.ugc.ac.lk
- 2016 and 2018 to 2025 tables: [sri-lanka-ugc-cutoffs-dataset](https://github.com/madukamalruk/sri-lanka-ugc-cutoffs-dataset) by Maduka Malruk, MIT licence. A/L 2021 uses the final figures (after re-scrutiny) from the 2022/2023 handbook.
- 2017 was read from the 2018/2019 handbook, which is a scan.
- Seats by district: UGC Statistics 2024, table 02-04.
- Fonts: Clash Grotesk and Satoshi (Fontshare), Noto Sans Sinhala and Tamil (Google Fonts, OFL).
