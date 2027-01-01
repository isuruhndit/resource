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

## Database setup

Create a Supabase project and run database.sql once in its SQL editor. Set url and publishableKey in config.js using the project URL and public publishable key. Never put a secret or service role key in the site. Set the authentication Site URL to https://isuruhndit.github.io/resource/ and enable email/password sign-in. Deploy only after setup.

Each account owns one PostgreSQL row containing resources, categories and the Singlish preference. A revision check rejects stale writes. Refresh before repeating a conflicting edit. Sign in with the same account on each device. In the original browser profile, choose **Import from this browser** once. This copies missing records and the typing preference, preserves database records with matching IDs and leaves browser data intact. Repeating an import can restore deleted records. New writes require a connection. Browser storage retains the login session and any legacy records.
