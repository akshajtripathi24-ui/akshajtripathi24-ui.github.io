# Akshaj Tech: standing rules

These are Akshaj's standing instructions for working on this site and on his projects. Follow them without being asked.

## Keep the projects page up to date, every time
Whenever a project **starts**, **changes status**, hits a **milestone**, or a **bug is found or fixed**:
1. Update `projects.json` (status, milestones, highlights, `page`, `github`, and `updated`). The main page, the "Project pages" section
   and every page's "Every project page" strip are all built from it.
2. If the project has a page (`<project>/index.html`), add the problem and the fix to its **Build log**.
3. Update the same project on the monday.com **My Projects** board (board 18442674130; the project page link is the `link_mm9pa0b2` column).
4. Commit, push, and check that the GitHub Pages deploy succeeded (`gh run list -R akshajtripathi24-ui/akshajtripathi24-ui.github.io -L 1`).

## Raspberry Pi projects
- Each one has its own GitHub repo with all the instructions and a build log of every problem.
- Deliver code to the Pi with `git pull` from that repo.

## Every project has its own repo
- The code's home is the project's own repo (the `github` link in `projects.json`), with a README, the instructions and a build log.
- The Automatic Trash Can's repo is `akshajtripathi24-ui/automatic-trash-can`. `automatic-trash-can/code/` on this site is a copy for the page:
  change the repo first, copy the `.ino` files over, run `automatic-trash-can/tools/embed.py`, and re-run the parity check.

## Project pages
- Use the shared look: `assets/project.css` and `assets/project.js`.
- Be honest: build logs only list real problems, and demos say what is simulated or recorded.
- Before pushing, test with Playwright at desktop and phone width: no console errors and no sideways scrolling.

## The Akshaj Tech app (Base44)
- A web app version of the main page that people can add to their home screen: https://akshaj-tech-cfd95968.base44.app
  (Base44 app "Akshaj Tech", id `6b1875ae592688ebcfd95968`). Change it with the Base44 code tools, not the builder AI (that uses credits).
- It loads `projects.json` live from this site, so project updates show up in the app by themselves.
- Its page (`public/index.html` in the app) is a copy of `index.html` plus app extras. When `index.html` changes, rebuild it in the app's
  sandbox: download the new `index.html` and `projects.json` from the live site, run `tools/make-app-page.js <index.html> public/index.html`,
  copy `projects.json` to `public/` (the offline copy), then checkpoint and publish.
- Base44 serves its own `/apple-touch-icon.png`, so the app's home-screen icon is `/akshaj-tech-icon-180.png`.
