# Plugin market index

`index.example.json` is a format-1 DSH plugin market index. Copy it to a public location as `index.json` after filling the placeholders. The fields below were verified against the DSH 0.3.0-rc.5 `dsh-plugin-market-index` validator.

## Fill before publishing

- `plugins[0].name`: exact npm package name in `package.json` (including scope). It must be a valid npm package name and unique in the index.
- `author`, `homepage`, `repository.url`: your details (optional in the schema, recommended for a public listing).
- `icon`: for an HTTPS-hosted index, `icon.svg` is allowed as a same-origin relative URL (or use an absolute HTTPS URL). For a Git index, the icon must be an absolute HTTPS URL or a base64 data URL. The plugin package also ships `icon.svg`.
- `versions[0].version`: exact package version.
- `versions[0].publishTimestamp`: publication time as an **integer number of Unix seconds** (replace the example value).
- `versions[0].engines.dsh`: the same compatibility range you actually tested, currently `^0.3.0-rc.5`.
- `metadata.category`: if you change/remove it, update the `metadata.categories` declarations accordingly (a declared id must exist; an undeclared category is rejected).

## Publishing flow

1. Make sure the npm package has been published (or push the repository and use a Git source below).
2. Copy `index.example.json` to a public HTTPS location as `index.json` (for example a `gh-pages`/docs folder or a release asset) beside `icon.svg`.
3. In DSH, open the plugin market's Discover/index settings and add the index URL. Search for the plugin and install it.
4. On each new release, bump `package.json` version, republish, then add/replace the version entry and update `publishTimestamp`. Old versions may stay listed.

## Git-index alternative

If the index lives at the root of a public Git repository (e.g. `git+https://github.com/you/your-index.git`), set the version source to a pinned commit instead of npm:

```json
"source": {
  "type": "git",
  "url": "https://github.com/you/your-package-repo",
  "commit": "0123456789abcdef0123456789abcdef01234567",
  "path": "packages/dsh-video-ad-script-generator"
}
```

`url` is the canonical HTTPS repository URL (no credentials/query/fragment), `commit` is a full lowercase 40-hex SHA, and `path` is a POSIX-style directory inside that repository if the package is not at the root. For Git indexes, `icon` must be an absolute HTTPS URL or an inline base64 data URL.

## Official curated catalog

The installed DSH documentation describes **user-configured market indexes** and install by npm/Git spec. It also mentions an official on-demand catalog, but does not document a public self-service submission endpoint in the installed package. If “上架官方插件市场” means the official curated/recommended catalog, confirm the submission/review channel with the DeepSeek Harness team; a third-party index alone does not place the plugin there.
