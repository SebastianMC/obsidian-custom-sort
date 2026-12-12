import * as path from "path"
import * as fs from "fs"
import { fileURLToPath } from "url"

const e2eDir = path.dirname(fileURLToPath(import.meta.url))

// The plugin files are expected by the service in a single folder: manifest.json, main.js, styles.css and optionally data.json
// The build puts main.js in dist/, hence the plugin folder for the tests is assembled here
const rootDir = path.resolve(e2eDir, "..")
const pluginDir = path.resolve(e2eDir, ".plugin")

const assemblePlugin = () => {
    fs.rmSync(pluginDir, {recursive: true, force: true})
    fs.mkdirSync(pluginDir)
    fs.copyFileSync(path.join(rootDir, "manifest.json"), path.join(pluginDir, "manifest.json"))
    fs.copyFileSync(path.join(rootDir, "styles.css"), path.join(pluginDir, "styles.css"))
    fs.copyFileSync(path.join(rootDir, "dist", "main.js"), path.join(pluginDir, "main.js"))
    // Plugin settings: custom sorting enabled and applied without the initial delay
    fs.copyFileSync(path.join(e2eDir, "plugin-data.json"), path.join(pluginDir, "data.json"))
}

export const config: WebdriverIO.Config = {
    runner: 'local',
    framework: 'mocha',
    specs: ['./specs/**/*.e2e.ts'],
    maxInstances: 1,

    capabilities: [{
        browserName: 'obsidian',
        // Obsidian app version to download
        browserVersion: "latest",
        'wdio:obsidianOptions': {
            installerVersion: "earliest",
            plugins: [pluginDir],
            // The vault is copied by the service, the original files are not modified by the tests
            vault: path.resolve(e2eDir, "vaults", "value-matcher"),
        },
    }],

    services: ["obsidian"],
    reporters: ['spec'],

    // Obsidian versions are downloaded into this folder
    cacheDir: path.resolve(rootDir, ".obsidian-cache"),
    mochaOpts: {
        ui: 'bdd',
        timeout: 60000,
    },
    logLevel: "warn",

    onPrepare: () => {
        if (!fs.existsSync(path.join(rootDir, "dist", "main.js"))) {
            throw new Error("dist/main.js not found, build the plugin first: yarn build")
        }
        assemblePlugin()
    },
}
