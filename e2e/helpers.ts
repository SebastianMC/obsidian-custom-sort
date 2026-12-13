import { browser, expect } from '@wdio/globals'
import * as path from 'path'
import { fileURLToPath } from 'url'

const e2eDir = path.dirname(fileURLToPath(import.meta.url))

export const vaultPath = (vaultName: string): string => path.join(e2eDir, 'vaults', vaultName)

// Opens Obsidian with a fresh copy of the vault (the original files are not modified by the tests)
//    The tests verify the grouping and sorting, not the timing of the initial application of the custom sorting
//    at Obsidian start, hence the sorting is requested again when Obsidian has read the metadata of all notes
export const openVault = async (vaultName: string): Promise<void> => {
    await browser.reloadObsidian({vault: vaultPath(vaultName)})
    await browser.waitUntil(
        async () => browser.executeObsidian(({app}) =>
            app.vault.getMarkdownFiles().every((file) => !!app.metadataCache.getFileCache(file))
        ),
        {timeout: 20000, interval: 200, timeoutMsg: 'Obsidian did not read the metadata of all notes'}
    )
    await browser.executeObsidian(({app}) => {
        (app.workspace.getLeavesOfType('file-explorer')[0]?.view as any)?.requestSort?.()
    })
}

// Order of the items of a folder as displayed in the File Explorer, as names relative to the folder
export const getFileExplorerOrder = async (folderPath: string): Promise<Array<string>> => {
    return browser.executeObsidian(({app}, folderPath) => {
        const folder = app.vault.getAbstractFileByPath(folderPath)
        const fileExplorer: any = app.workspace.getLeavesOfType('file-explorer')[0]?.view
        const folderItem = fileExplorer?.fileItems?.[folderPath]
        if (!folder || !folderItem) return []
        folderItem.setCollapsed?.(false)  // Expand the folder to have its children rendered
        const childrenEl: HTMLElement|undefined = folderItem.childrenEl
        return Array.from(childrenEl?.querySelectorAll(':scope > .tree-item > .tree-item-self[data-path]') ?? [])
            .map((el) => (el as HTMLElement).dataset.path!.substring(folderPath.length + 1))
    }, folderPath)
}

// The custom sorting is applied asynchronously after the vault is loaded, hence the waiting for the expected order
export const expectFileExplorerOrder = async (folderPath: string, expectedOrder: Array<string>): Promise<void> => {
    await browser.waitUntil(
        async () => JSON.stringify(await getFileExplorerOrder(folderPath)) === JSON.stringify(expectedOrder),
        {timeout: 20000, interval: 500}
    ).catch(() => {})  // On timeout the assertion below reports the difference
    expect(await getFileExplorerOrder(folderPath)).toEqual(expectedOrder)
}

export const isCustomSortingEnabled = async (): Promise<boolean> => {
    return browser.executeObsidian(({app}) => {
        return (app as any).plugins.plugins['custom-sort']?.settings?.suspended === false
    })
}
