# Better Decisions, Every Day — web edition

A practical, everyday guide to decision-making in five languages:
English (`en/`), Türkçe (`tr/`), Русский (`ru/`), Français (`fr/`) and Español (`es/`).

It is a plain static site — HTML, CSS and JavaScript only. No build step or server code is needed to host it.

## Publish on GitHub Pages

1. Create a repository and upload **all files in this folder** to it (keep the folder structure, including the empty `.nojekyll` file).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select your branch (e.g. `main`) and the **/ (root)** folder, then **Save**.
4. After a minute the guide is live at `https://<your-user>.github.io/<repository>/`.

The root `index.html` sends visitors to their browser's language (or the last language they chose). Add `?choose` to the address to always show the language picker.

## Preview locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit <http://localhost:8000>.

## What's inside

```
index.html          language picker / redirect
assets/style.css    all styles (screen and print)
assets/app.js       menu, search, section highlighting, fill-in templates
assets/favicon.svg
en/ tr/ ru/ fr/ es/ one folder per language, same file names in each:
  index.html        home: start here + contents
  howto.html  finder.html  system.html  protocol.html
  ch1.html … ch8.html  toolkit.html
  search-index.js   search data for that language
```

## Notes

- **Templates** in the toolkit can be filled in on screen. Entries are stored only in the visitor's own browser (`localStorage`); nothing is sent anywhere. Each template has its own *Print* button.
- **Fonts** (Lora and Source Sans 3) load from Google Fonts. Without a connection, the browser falls back to system fonts.
- **Printing**: any page prints cleanly on A5 or A4; navigation is hidden automatically.
