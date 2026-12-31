# Start Investing

Source for [startinvesting.guide](https://startinvesting.guide), a plain, picture-led guide to picking an account, picking a brokerage and buying a first index fund.

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/X1N62D7GIT)

## Build

Needs Node 18 or newer. No packages to install.

    node build.mjs

This writes the site to `docs/`, which GitHub Pages serves. Commit `docs/` along with your changes. Browsers keep files for ten minutes, so the build stamps each address (`style.css?v=...`) and visitors get new styles and code with the new page.

## Add or update a brokerage

1. Copy a file in `data/` and fill it in.
2. Check every step on the brokerage's own site, then set `checked` to today's date.
3. Say in `unsure` which steps came from somewhere else.
4. Add its id to `order` in `build.mjs`, and take it out of `soon`.
5. Run the build.

## Edit the pages

- `accounts.mjs` holds the Account types section: its menu (`groups`), and a page for each account. The bar under the menu shows the other accounts in the same group.
- `pages.mjs` holds the Learn pages, plus the cash page.
- `build.mjs` holds the home page, the brokerage pages, cards and words.
- `kit.mjs` holds the drawings and page parts they share.
- On the $10 a day page, readers can change the $10. Wrap the amount in `each`, and any total worked out for $10 in `sum()`, so it follows along.

To add an account, add its page and put it in `groups`. Keep that menu to accounts. A page about choosing or using one goes in `learn`, in `pages.mjs`. Which accounts each brokerage has is under `has` in its file in `data/`.

## Visits

Cloudflare Web Analytics counts visits without cookies, and the footer says so. The code for it is `VISITS` in `build.mjs`. The numbers are in the Cloudflare dashboard, under Observability, then Analytics, then Web analytics. If you swap it for something that sets cookies, change the footer too.

## Search

Search runs in the visitor's browser, so it works on GitHub Pages and nothing they type leaves their device. It loads the first time someone opens it: about 60 KB for the index, then about 1 MB for the part that understands meaning.

- `search.mjs` cuts the finished pages into sections and writes `docs/search.json`. It also gives every heading its own link.
- `data/search-questions.json` lists everyday ways to ask for each section. This is what makes it good, so add to it whenever someone searches for something and doesn't find it.
- `src/find.js` does the searching. `src/search.js` is the box.
- `data/search-model.json` turns words into numbers, so that words with similar meanings land close together. It's a smaller copy of [potion-base-8M](https://huggingface.co/minishlab/potion-base-8M) by MinishLab (MIT licensed), made by `scripts/search-model.mjs`. You only need to remake it to change its size.

If you reword a heading, its link changes too. The build stops and tells you which lines in `data/search-questions.json` to update.

After a change, run `node scripts/search-test.mjs`. It asks 260 questions and shows which ones miss.

## Refresh the $10-a-day numbers

1. Download `data/data.csv` from https://github.com/datasets/s-and-p-500.
2. Change `START` and `END` in `scripts/ten-a-day.mjs` if you want a different period.
3. Add the new year to `STOCKS` and `BONDS` in the same script.
4. Run `node scripts/ten-a-day.mjs path/to/data.csv`, then the build.
5. Reread the page. The years and the March 2009 story in `pages.mjs` are written by hand.

## Refresh the cash rates

The rates on the cash page live in `data/cash.json`. They move whenever the Federal Reserve changes its rate, so check them every few months, and change `checked` when you do. Averages come from the FDIC. Brokerage rates come from each one's own page.

## Yearly update

The IRS announces new limits each November. Change these:

- `data/limits.json`: most of the Account types pages read from here.
- `src/app.js`: the income limits (`LIMITS`), and `JOB` and `TOTAL` for the profit slider.
- `accounts.mjs`: the Saver's Match table, the Roth IRA small print, and any deadline with a year in it.
- `pages.mjs`: the income line on "Roth or pre-tax", and `TOTAL` and `OWN` on the super back door page. On the mutual fund page, check the share of funds that passed on gains and the two real examples.
- `build.mjs`: the brokerage steps name a tax year.

Trump accounts are new, so reread that page against the IRS instructions for Form 4547 every few months.

## The tip jar

The footer's tip jar opens Ko-fi's own panel, and only loads it when someone clicks. The address is `TIPS` in `build.mjs`. The amount it starts at, $1, is set on Ko-fi, not here.

## Search engines

The build writes `docs/robots.txt` and `docs/sitemap.xml`. Each page's date in the sitemap changes only when that page's own words do. `data/changed.json` keeps track, so commit it. The titles that show in search results are in `data/titles.json`, and a new page needs one.

## License

MIT, see `LICENSE`. The search model in `data/search-model.json` and `docs/search-model.json` is by MinishLab, also under MIT, and its license is inside the file.

General education only. Not financial, tax or legal advice.
