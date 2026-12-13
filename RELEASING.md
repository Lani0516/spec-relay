# Build and release Spec Relay

Use Python 3, Node.js 24, npm, and the `zip` command. Start at the repository root.

```sh
python3 -B check.py
python3 -B -m unittest discover -s tests
cd obsidian-plugin
npm ci --ignore-scripts
npm run release
```

The release script runs the Node tests, checks TypeScript, bundles the plugin with esbuild, and writes a ZIP under the repository’s `dist/`. It publishes nothing. Run `npm test` or `npm run build` for individual checks. The Python checks cover skill structure and URI resolution. [Agent evaluations](skills/planning-with-file/evals/README.md) are separate.

## GitHub release

1. Keep the root `manifest.json` and `versions.json` aligned with the plugin package and lockfile. Check the declared minimum Obsidian version. Keep vault contents, user settings, evaluation runs, and generated bundles out of Git.
2. Build from the intended commit. In a disposable desktop vault, check creation, cancellation, duplicate names, selection scope, keyboard access, drag and drop, and clipboard failures.
3. Tag the tested commit with the exact manifest version, such as `0.2.1` without a leading `v`. Attach root `manifest.json`, `obsidian-plugin/main.js`, and `obsidian-plugin/styles.css` individually. Include the ZIP for manual installation.
4. Check the published tag and download the assets. Verify that the ZIP has the same three files at its root.

## Obsidian Community directory

Follow the [submission guide](https://docs.obsidian.md/plugins/releasing/submit-plugin), [developer policies](https://docs.obsidian.md/community-directory/developer-policies), and [plugin requirements](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins). Confirm the ID is unique and the public default branch contains the source plus root README, license, and manifest.

For the first submission, sign in to the [Community directory](https://community.obsidian.md), link the GitHub account that owns the repository, and add the plugin. Review scanner feedback and resolve errors with a new version and release. Publishing a GitHub release alone does not list the plugin in Obsidian.
