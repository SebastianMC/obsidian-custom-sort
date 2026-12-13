# End-to-end tests

The tests run in a real Obsidian, using [wdio-obsidian-service](https://github.com/jesse-r-s-hines/wdio-obsidian-service) and [WebdriverIO](https://webdriver.io).

```bash
yarn test:e2e
```

The command builds the plugin and runs all `e2e/specs/*.e2e.ts` files. The first run downloads Obsidian into `.obsidian-cache` (about 500 MB).

## How it works

- `wdio.conf.mts` assembles the plugin folder `e2e/.plugin` from `manifest.json`, `styles.css`, `dist/main.js` and the plugin settings `plugin-data.json` (custom sorting enabled)
- each spec file opens its own test vault from `e2e/vaults` in a separate, sandboxed Obsidian instance. A copy of the vault is used, the original files are not modified
- the tests read the order of items in the File Explorer and compare it with the expected order, see `helpers.ts`

## Adding a test

1. Create a folder with notes and a `sortspec.md` in one of the vaults in `e2e/vaults`, or a new vault
2. Add a test to `e2e/specs`, open the vault with `openVault(...)` and check the order with `expectFileExplorerOrder(...)`
