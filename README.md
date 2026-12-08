# College Gym site

A free website for our college gym. Plain HTML, CSS and JavaScript. No server, no database, no login.
The words and numbers come from a Google Sheet. Each visitor's progress (ticks, XP, streak) stays on their own phone.

## What is in this folder

| File or folder | What it is |
|---|---|
| `index.html`, `levels.html`, `session.html`, `bmi.html`, `diet.html`, `about.html`, `404.html` | The pages |
| `css/style.css` | All the styling |
| `js/config.js` | **The one file you edit.** Your Google Sheet links and the visitor counter address |
| `js/defaults.js` | Built-in content, used if the sheet cannot be reached. Normally leave it alone |
| `js/core.js` and the other `js/*.js` | The page code |
| `img/` | Icons, social preview image, and (you add) your UPI QR |
| `tools/set-site.py` | Sets your site address and gym name in every page in one go |
| `manifest.webmanifest`, `robots.txt`, `sitemap.xml` | Phone "add to home screen", and search engine files |

## 1. Put the site on GitHub Pages (free)

1. Make a free account at github.com.
2. Click **New repository**. Name it, for example, `gym-site`. Choose **Public** (free GitHub Pages needs a public repository). Create it.
3. Click **uploading an existing file**. Drag in everything from this folder (the files and the folders, not the folder itself). Click **Commit changes**.
4. Open **Settings, Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch `main`, folder `/ (root)`. Save.
5. Wait a minute or two. GitHub shows your address, like `https://yourname.github.io/gym-site/`.

Free limits that matter: site up to 1 GB, about 100 GB of traffic a month, and 10 builds an hour. A college gym will not come near these.

## 2. Set your address and gym name

The pages have a placeholder address. Replace it once, with Python 3 installed on your laptop:

```
python3 tools/set-site.py --url https://yourname.github.io/gym-site/ --name "Your Gym Name"
```

The address must end with a slash. This fixes the page titles, the social preview links, the sitemap and the 404 page.
If you cannot run Python, search and replace `https://YOUR-USERNAME.github.io/gym-site/` in all the `.html` files, `robots.txt` and `sitemap.xml`.
Upload the changed files again.

## 3. Connect the Google Sheet

1. Upload `Gym-Site-Content.xlsx` to Google Drive. Open it with Google Sheets, then **File, Save as Google Sheets**.
2. Fill the **yellow** cells: gym name, college name, notice, WhatsApp group link, "Made by", and the foods in the diet plan if you want to change them.
3. For each of the five tabs (Settings, Levels, Exercises, DietPlans, DietMeals): **File, Share, Publish to web**. Pick that tab, choose **Comma-separated values (.csv)**, click **Publish**, and copy the link.
4. Paste the five links into `js/config.js`, one per line, between the quotes.
5. Upload the changed `config.js` to GitHub.

Do **not** share the sheet as "anyone can edit". Publishing to the web is read-only.

**Changing the content later:** edit the Google Sheet. That is all. You do **not** touch GitHub. Google updates the published copy within a few minutes. A visitor sees the new text the next time they open or reload the site.
You only go back to GitHub to change the code, the pictures or `config.js`.

If the sheet cannot be reached, the site shows its built-in content or the last copy it saved on that phone, so it never goes blank.

## 4. Your UPI QR code

Save your QR as a PNG named `upi-qr.png` and upload it into the `img/` folder (replace if present). Until the file is there, the support card stays hidden on its own.
To hide the card on purpose, set `show_support` to `no` in the Settings tab.

## 5. Count visitors (optional, free, no cookies)

1. Sign up at goatcounter.com and choose a site code, for example `campusgym`.
2. In `js/config.js` set: `goatcounter: "https://campusgym.goatcounter.com/count"`
3. Upload `config.js`. The GoatCounter dashboard shows page views per page, devices and countries.

Leave it empty to switch counting off. The About page tells visitors about the counter only when it is switched on.

## 6. Make an update show up on phones that have the site cached

Browsers keep old copies of CSS and JS files. When you change `style.css` or any `js/` file, change the `?v=1` at the end of its link in the `.html` files to `?v=2`, then `?v=3`, and so on. Changes in the Google Sheet do not need this.

## 7. Self-host the fonts (optional)

By default the fonts (Big Shoulders Display and Hind) load from Google Fonts. That works, but it means Google sees each visitor's address. To serve them from your own site:

1. Download the two families from fonts.google.com ("Get font", "Download all").
2. Copy these files into the `fonts/` folder, with exactly these names:
   `BigShouldersDisplay.ttf` (the variable font, rename `BigShouldersDisplay[wght].ttf`), `Hind-Regular.ttf`, `Hind-Medium.ttf`, `Hind-SemiBold.ttf`, `Hind-Bold.ttf`
3. Run `python3 tools/set-site.py --self-host-fonts` and upload everything again.

## 8. Test checklist before you share the link

- Open it on a real phone, in Chrome and one other browser. Check every page fits without sideways scrolling.
- Tick all five exercises. You should see "Session completed", your XP, and the streak go up.
- Open the BMI page. Type 172 and 62, and press + and -. Check that nonsense like 5 or 9999 is refused.
- Open `/some-wrong-page` on your site. You should see the 404 page.
- Turn off mobile data and reload. The site should still open from the saved copy.
- Edit a cell in the sheet, wait a few minutes, reload. The change should appear.
- Paste your link into WhatsApp. The red GYM preview card should appear (WhatsApp may take a while to refresh old previews).

## Privacy in one paragraph

No accounts, no cookies, no names or phone numbers collected. Progress is saved only in the visitor's browser. The About page explains this in plain words. Read it and change it to match what you really do (for example, if you add a different counter). It is a plain summary, not legal advice.
