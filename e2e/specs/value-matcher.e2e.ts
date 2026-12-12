import { browser, expect } from '@wdio/globals'

// Order of the items of a folder as displayed in the File Explorer
const getFileExplorerOrder = async (folderPath: string): Promise<Array<string>> => {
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

describe('with-metadata: ... matching: value(...)', function() {
    it('should have the custom sorting enabled', async function() {
        const suspended = await browser.executeObsidian(({app}) => {
            return (app as any).plugins.plugins['custom-sort']?.settings?.suspended
        })
        expect(suspended).toBe(false)
    })

    it('should group the books by the value of the status property', async function() {
        const expectedOrder = [
            // value(reading)
            'Charlie.md',
            'Echo.md',
            // value(unread) - the matching is case-insensitive
            'Bravo.md',
            'Foxtrot.md',
            // value(complete)
            'Alpha.md',
            // not matching any group, at the end in alphabetical order:
            'Delta.md',     // no status property
            'Golf.md',      // 'reading ' - trailing space is significant
            'Hotel.md',     // a list - value() doesn't match lists
            'sortspec.md',
        ]
        // The custom sorting is applied asynchronously after the vault is loaded, hence the waiting
        await browser.waitUntil(
            async () => JSON.stringify(await getFileExplorerOrder('Books')) === JSON.stringify(expectedOrder),
            {timeout: 20000, interval: 500, timeoutMsg: 'The expected order did not appear in the File Explorer'}
        ).catch(() => {})
        expect(await getFileExplorerOrder('Books')).toEqual(expectedOrder)
    })
})
