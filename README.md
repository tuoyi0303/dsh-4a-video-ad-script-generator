# Video Ad Script Generator · DSH plugin skeleton

A Host-only DeepSeek Harness bundle that registers the **视频广告脚本生成** skill (`video-ad-script-generator`, skill v2.2.1) for sessions that load skills.

> **This is a publish-ready skeleton.** The package name `@your-scope/dsh-video-ad-script-generator`, author `Your Name`, copyright holder, npm scope, and repository URL are placeholders. Replace them before publishing. `scripts/check.mjs` prints warnings while placeholders remain.

## What the skill does

It turns a short product or brand request into:

1. a Brief confirmation card;
2. a Gate 2A check for the user's own creative idea, then either a user-led creative deepening or 2–3 alternative directions;
3. an asset anchor card, followed by a Gate 3B asset reference image pack: image-level IDs, what each image contains, where it is used (shot, timecode, position, reference vs literal on-screen use), and a copy-ready image-generation prompt per image;
4. a storyboard and a copy-ready video prompt per shot (default: **one video per shot**);
5. a review checklist, including compliance and asset-image reference closure.

It writes scripts, image prompts, and video prompts only. It does not generate images or video itself, call an external service, or guarantee ad approval.

## What is in this package

```text
dsh-video-ad-script-generator/
├─ package.json               ← npm manifest + dsh.bundle.patch + engines.dsh
├─ cordis.patch.yml           ← inserts the plugin row
├─ index.js                   ← reads bundled SKILL.md and registers the skill via ctx.skills.register
├─ icon.svg                   ← original placeholder icon (replace or refine if desired)
├─ locale/
│  ├─ en.json                 ← plugin manager title/description (English)
│  └─ zh.json                 ← plugin manager title/description (中文)
├─ skills/video-ad-script-generator/
│  ├─ SKILL.md                ← skill entry (front matter + body), synced from source
│  └─ references/*.md         ← 9 reference documents, synced from source
├─ scripts/
│  ├─ sync-skill.mjs          ← re-copy SKILL.md + references from the source skill
│  └─ check.mjs               ← dependency-free manifest, locale, icon, skill and import checks
├─ market/
│  ├─ index.example.json      ← plugin-market index template (format 1)
│  └─ README.md               ← how to fill it and host it
├─ CHANGELOG.md
├─ LICENSE                    ← MIT placeholder
└─ README.md
```

## Local trial in DSH

1. In DeepSeek Harness open **Plugins → Add plugin** and choose this directory (`E:\ai\skill制作\dsh-video-ad-script-generator`). Or point the plugin manager's `install_bundle` at this absolute local directory.
2. Enable **Video ad script generator / 视频广告脚本生成** in Plugins.
3. Start a new session and ask, for example: “用视频广告脚本生成帮我给 XX 做一条 15 秒竖屏信息流广告”.
4. Confirm the skill appears and loads, and that its `references/...` files can be read.

> **Testing note:** remove or temporarily move a manually installed copy of `video-ad-script-generator` (for example `~/.dsh/skills/视频广告脚本生成/`) while testing the plugin. Runtime registration and the user-level filesystem copy use the same skill name. In a DSH 0.3.0-rc.5 local test, while that manual copy was present the loaded skill still resolved to the user-directory copy; after moving it out of the skill roots, the plugin's own bundled skill loaded (its resource base was the plugin's `skills/video-ad-script-generator/` directory). Remove the old manual copy if you want the plugin version to be the active one.

The intended compatibility range is written in `package.json` as `"engines": { "dsh": "^0.3.0-rc.5" }` (tested against the installed running version 0.3.0-rc.5). After testing another DSH release, widen the range deliberately.

## Validate locally

```powershell
node scripts\check.mjs
```

Checks include: JSON manifest fields, bundle patch, locale files, icon file type/size, bundled skill files, the `index.js` import and mock registration (`ctx.skills.register`), the registered name/description/content, resourceBase path, and reference closure. While the source skill lives next door at `..\视频广告脚本生成`, it also verifies that the bundled skill files are identical to the source.

## Updating the skill

Edit the source skill folder, then:

```powershell
node scripts\sync-skill.mjs
node scripts\check.mjs
```

`sync-skill.mjs` accepts an optional source directory argument. Bump the plugin's SemVer version in `package.json`, add a `CHANGELOG.md` entry, and update the market index version/publish timestamp after republishing.

## Before publishing

1. Replace the placeholders:
   - `package.json` → `name` (npm name/scope; must be unique), `author`, optionally `repository` / `homepage`
   - `cordis.patch.yml` → row `name` must exactly match the new `package.json` name; choose a unique row `id`
   - `locale/en.json`, `locale/zh.json` → adjust title/description if desired
   - `LICENSE` → replace `Your Name`; choose another license if you prefer
   - `market/index.example.json` → package name, author, title/description, homepage, repository, icon URL, version and `publishTimestamp`
2. Run `node scripts\check.mjs`; no placeholder warnings should remain.
3. Review the actual packed file list (`npm pack --dry-run` or `pnpm pack`) and make sure `files` in `package.json` includes every runtime file, locale, icon and README you want to ship.
4. Publish the package to npm (a scoped package needs `npm publish --access public`) or push it to a public Git repository.
5. Update the market index and serve it at a stable HTTPS URL (or commit `index.json` at a Git repository root). In DSH's plugin discovery, add that index URL, then search for the plugin and install it.
6. Test the installed plugin in a clean profile/session: enable it, verify the skill loads, exercise a small request, disable it, and confirm the skill disappears.

`market/README.md` has the index-field explanation and a Git variant. See the in-package `README` in `market` for the official-directory caveat: the current installed DSH docs describe user-configured market indexes; they do not document a public submission endpoint for the official curated catalog.

## Privacy and safety

- The plugin is a Host-only code file executed in-process by DSH. It reads only its own bundled `SKILL.md` at activation; it makes no network requests, writes no files, stores no configuration or credentials, and collects no data.
- The skill itself is instructional text. It tells the model how to produce scripts and prompts; it does not include executable tools beyond DSH's ordinary read/skill capabilities.
- After enabling, if the user's existing instructions or local files contradict the skill, the model should still follow higher-priority instructions and treat unknown facts as `[待补]`.
- Some presets (for example a minimal preset without skill discovery/loading) may not expose skills; the plugin is useful in sessions where the skill tool is available.

## License

MIT — replace the placeholder copyright holder in `LICENSE` before redistribution.
