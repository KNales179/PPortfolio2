# Site content

These two files are the portfolio's content. Edit them in VS Code and save, and `npm run dev` shows the change right away. Nothing here talks to the backend.

| File | Holds |
|---|---|
| `content.json` | `skills`, `journey`, `awards`, `hobbies`, `certificates`, `contactLinks`, `strengths`, plus `text`: the hero and about wording |
| `projects.json` | every project, including its deep-dive (`descriptions`, `notes`) |

**Order.** Items show in the order they appear in the file. To move one, move its `{ … }` block.

**Adding an item.**
- Copy an existing item and change it.
- Give it a new `id`. Any short text works, such as `"cert-aws-2027"`, as long as no other item in the same list uses it.

**Removing an item.** Delete its `{ … }` block, along with the comma that separated it from its neighbour.

**Images.**
- A full Cloudinary link (`https://res.cloudinary.com/…`), or
- A file you put in `public/`, written without a leading slash: `projects/FiCo.jpg` for `public/projects/FiCo.jpg`.

**The résumé** is `public/Nales_Ivhel_Resume.pdf`. Replace that file to update it.

**The homepage.**
- `text.home.featured` lists project slugs. They lead "Selected work" in that order:
  - the first is the wide cover;
  - the second is the tall one;
  - the next three are the row;
  - every other project goes in the "Also built" list.
  - The first three also make the hero collage.
- `text.nav.bio` is the one line under your name in the side nav.

**Your photos** (files in `public/`, never on the homepage):
- `text.about.hobbiesPhoto` is the photo beside Hobbies on the About page.
- `text.contact.photo` is the photo under "Open to work" on the Contact page.
- Leave either one out to hide that photo.

**Project covers.** Covers are typographic until you add `"cover": "projects/FiCo-cover.jpg"` to a project; then that image fills its cover. The existing `image` is still what the project's deep-dive shows.

**Project status.**
- Each project's `"status"` is `"complete"`, `"incomplete"` or `"planned"`.
- It picks the project's marker everywhere the project appears:
  - a solid bronze dot for Finished;
  - a violet dot in a ring for In progress;
  - a dashed ring for Planned.
- It also sets the project's group on the Projects page.
- A missing or misspelled status counts as finished.

**Checking an edit.**
- `npm run build` checks both files before it builds.
- If something is wrong, it stops and names the file and the item: a missing comma, a missing `id`, or a project without a `name`.
- Fix it and build again.

**Going live.** Changes go live when they're pushed to the repo the site deploys from.
