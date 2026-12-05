# Releasing

A release is one tag. Pushing `vX.Y.Z` runs `.github/workflows/release.yml`:

1. **build** checks that the tag matches every package version and both installer scripts, then runs the tests, packages both VSIX files with `SHA256SUMS`, and builds the site.
2. **publish** waits for approval on the protected `release` environment, then, in this order:
   1. creates the GitHub release with the two VSIX files and `SHA256SUMS`;
   2. publishes to the Visual Studio Marketplace, themes first because the makeover depends on them. Only when `VSCE_PAT` is set; otherwise it skips this step with a notice (D22);
   3. publishes to Open VSX;
   4. publishes the `sixfold` installer to npm, with provenance;
   5. deploys the site to Cloudflare Workers.

The order matters. The installers download from the GitHub release, and the site links to all of the above.

## One-time setup

**GitHub**

1. Create the public repository `globalkonvict/sixfold` and push `main`.
2. Settings › Code security: enable **Private vulnerability reporting**, which [SECURITY.md](../SECURITY.md) relies on.
3. Settings › Environments: create `release`, add yourself as a required reviewer, and add these environment secrets:

| Secret | Where to get it | Scope |
|---|---|---|
| `VSCE_PAT` (optional) | Azure DevOps › User settings › Personal access tokens | Organization: **All accessible organizations**; Scopes: **Marketplace › Manage** |
| `OVSX_PAT` | open-vsx.org › Settings › Access Tokens (sign in with GitHub, then sign the Eclipse publisher agreement) | Publish |
| `NPM_TOKEN` | npmjs.com › Access Tokens › Generate (granular) | Read and write, for the `sixfold` package, with **Bypass two-factor authentication** ticked. Without it, an account that requires 2FA to publish gets `E403` |
| `CLOUDFLARE_API_TOKEN` | Cloudflare dashboard › My Profile › API Tokens › "Edit Cloudflare Workers" template | Your account |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare dashboard › Workers & Pages › Account details | |

4. Settings › Variables: add the repository variable `SITE_URL`. Use the site's final origin, for example `https://sixfold-site.<your-subdomain>.workers.dev` or a custom domain. It makes the link-preview image URL absolute.

**Visual Studio Marketplace (optional).** Create the publisher `globalkonvict` at <https://marketplace.visualstudio.com/manage>. The ID must match `publisher` in both `package.json` files.

Without an Azure DevOps token, leave `VSCE_PAT` out: the release skips the Marketplace, and VS Code users install with the one-line installers, which download from the GitHub release. To list Sixfold anyway, sign in to the management page with a Microsoft account (no Azure DevOps needed), create the publisher, and upload the VSIX files from the GitHub release by hand: **New extension › Visual Studio Code**, `sixfold-themes-<version>.vsix` first, then `sixfold-<version>.vsix`. Upload each later release with **Update** on the extension's row. Once both are listed, put the Marketplace links back in `README.md` and `apps/site/src/index.html` (the VS Code and Insiders rows, and the hero button).

**Open VSX.** Create the namespace once:

```sh
npx ovsx create-namespace globalkonvict -p <OVSX_PAT>
```

Then claim it at <https://open-vsx.org> so the extensions show as verified.

**npm.** The name `sixfold` was free when this was written. Check with `npm view sixfold` before the first release. Once it's published, you can switch to npm trusted publishing (OIDC) and delete `NPM_TOKEN`.

**Cloudflare.** Nothing to create. The first `wrangler deploy` creates the Worker `sixfold-site` (from `apps/site/wrangler.jsonc`) and serves it at `sixfold-site.<subdomain>.workers.dev`. Add a custom domain afterwards under the Worker's Settings › Domains & Routes if you want one, then update `SITE_URL`.

## Each release

1. Set the same version in:
   - `packages/themes/package.json`
   - `packages/makeover/package.json`
   - `packages/installer/package.json`
   - `VERSION=` in `packages/installer/install.sh`
   - `$Version =` in `packages/installer/install.ps1`
2. In `CHANGELOG.md`, rename the version's heading from `unreleased` to today's date and start a new `[Unreleased]` section. The release notes are taken from this section.
3. `npm run build && npm test && npm run package`, and `npm run test:roundtrip` on at least one desktop OS.
4. Commit, then tag and push:

   ```sh
   git tag v0.1.0 && git push origin main v0.1.0
   ```

5. Approve the `publish` job when GitHub asks.

**Without Actions**, the same steps by hand from a clean checkout of the tag:

```sh
npm ci && npm run package && SITE_URL=https://… npm run site
gh release create v0.1.0 dist/*.vsix dist/SHA256SUMS --title "Sixfold 0.1.0" --notes-file <notes> --verify-tag
npx @vscode/vsce@3 publish --packagePath dist/sixfold-themes-0.1.0.vsix   # VSCE_PAT in the environment
npx @vscode/vsce@3 publish --packagePath dist/sixfold-0.1.0.vsix
npx ovsx publish dist/sixfold-themes-0.1.0.vsix -p "$OVSX_PAT"
npx ovsx publish dist/sixfold-0.1.0.vsix -p "$OVSX_PAT"
npm publish ./packages/installer --access public
npx wrangler@4 deploy --cwd apps/site
```

## If something goes wrong

- **A step fails because of a token or account setting:** fix it, then rerun the failed job: `gh run rerun <run-id> --failed`. Every publish step skips what is already out (the GitHub release, Open VSX and npm versions), and the job waits for approval again.
- **A registry rejects the package itself:** fix the problem, bump the patch version, and tag again. No registry accepts the same version twice.
- **npm shows `0.0.0-stage` right after publishing:** npm is still processing the upload. The real version appears within a few minutes.
- **A bad release is out:** the Marketplace and Open VSX can unpublish a version, and `npm deprecate sixfold@X.Y.Z "<reason>"` marks a bad installer. Users recover with **Sixfold: Remove Full Makeover** or `npx sixfold rollback`. See [TROUBLESHOOTING.md](TROUBLESHOOTING.md).
- **The site isn't deployed:** the site step runs last, so any earlier failure skips it. Rerun the failed job, or deploy from your machine: `npx wrangler login`, then `SITE_URL=https://… npm run site` and `npx wrangler@4 deploy --cwd apps/site`. Earlier steps don't depend on it.
