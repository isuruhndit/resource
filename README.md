# Resource Library

Save web links and videos, write notes in English or Sinhala, and organize your library with custom categories. Search matches titles, URLs, categories, subcategories, types, and descriptions.

Use **Categories → Add** to save a top-level category, or choose a parent to save a subcategory. Both are available when adding or editing a resource. Select a category in the sidebar to see all its resources, or select a subcategory to narrow the list.

## Run locally

Open `index.html` in a modern browser to preview. For a consistent local origin, run `python -m http.server 8000` in this folder and open `http://localhost:8000/`.

## Type in Sinhala

Paste or type Unicode Sinhala directly into the Description field. To type phonetically, enable **Singlish to Sinhala**, type `ayubowan kohomada`, and press Space after each word to produce ආයුබෝවන් කොහොමද. You can also select text and use **Convert selection or current word**. Disable the toggle when typing English. Conversion uses a built-in word list and phonetic rules, so unfamiliar spellings may need manual correction.

## Deploy to GitHub Pages

1. Push these files to the root of your branch in [isuruhndit/resource](https://github.com/isuruhndit/resource).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select the branch you pushed to (typically `main`) and **/(root)**, then save.
4. Visit [isuruhndit.github.io/resource/](https://isuruhndit.github.io/resource/) once GitHub finishes deploying.

[GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Storage

Records are saved with browser local storage. Each browser profile and site origin has its own library. Clearing the site's browser data clears its saved resources. GitHub Pages hosts the app files, and saved records stay in the browser.
