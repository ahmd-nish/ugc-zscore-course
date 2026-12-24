# UGC Z-score based course

A clean, static website that helps Sri Lankan A/L students find state university courses they may qualify for, based on their Z-score and stream.

## Features

- **Course finder**: enter a Z-score and stream to see courses within reach, and courses within 0.15 of the cut-off.
- **Z-score calculator**: estimate a Z-score from three subject marks, means and standard deviations.
- **Explainer**: a short guide to how Z-scores and cut-off marks work.

## Project structure

```
index.html          Page markup
assets/styles.css   Styles (light and dark mode)
assets/app.js       Finder and calculator logic
assets/courses.js   Course and cut-off data
netlify.toml        Netlify deploy config
```

## Updating cut-off data

The cut-off values in `assets/courses.js` are **indicative sample values** and are not official figures. Replace them with the official cut-off marks published by the [University Grants Commission](https://www.ugc.ac.lk) each year.

## Run locally

No build step. Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy

Live at https://ugc-zscore-course.netlify.app — deploys to Netlify automatically on every push to `main`.
