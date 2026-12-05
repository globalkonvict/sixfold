# Changelog

All notable changes to Sixfold are recorded here. Both extensions share one version number.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-05

First release candidate.

### Added
- Six themes: Soft Serve, Blockprint, Hardwire, Noble Gas, Afterglow and Liquid. Every workbench color key is set,
  syntax covers 20 languages plus semantic tokens, and all 16 terminal colors are tuned per theme.
- Sixfold Icons, a product icon theme for the most visible glyphs.
- Sixfold: Full Makeover, an opt-in extension that adds per-theme fonts, shape, depth and motion, with a consent page,
  a byte-exact Remove, update detection with one-click re-apply, and an uninstall hook.
- `npx sixfold` installer with `--dry-run`, `uninstall` and `rollback`, plus `install.sh` and `install.ps1` wrappers.
- Landing site (static, for Cloudflare Workers) with a live replica of the workbench.

### Tested
- VS Code 1.149.0 (macOS, Linux, Windows zip and User installer), VS Code Insiders 1.150 (macOS), VSCodium 1.143 (macOS, Windows) and Antigravity IDE 2.8.0 (macOS): all three install routes and the one-click re-apply after an editor update, with a
  byte-identical Remove. See `docs/COMPATIBILITY.md` for the full matrix and what is not tested yet.
