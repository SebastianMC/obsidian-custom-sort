import { expect } from '@wdio/globals'
import { expectFileExplorerOrder, isCustomSortingEnabled, openVault } from '../helpers'

describe('with-metadata: ... matching: folders, prefixes and escaping', function() {
    before(async function() {
        await openVault('folders-and-syntax')
        expect(await isCustomSortingEnabled()).toBe(true)
    })

    it('should group folders by the metadata of their folder notes', async function() {
        await expectFileExplorerOrder('Projects', [
            // value(active)
            'Alpha',            // folder note Alpha/Alpha.md
            'Notes.md',
            // value(done)
            'Beta',             // folder note Beta/Beta.md
            // not matching any group
            'Gamma',            // no folder note
            'sortspec.md',
        ])
    })

    it('should support /:files, escaped characters and ... in values', async function() {
        await expectFileExplorerOrder('Quotes', [
            // /:files ... value(Done \(2024\))
            'Q1.md',
            // value(wait...)
            'Q2.md',
            // value(10:30)
            'Q3.md',
            // value(C:\\notes)
            'Q4.md',
            // not matching any group
            'Q5.md',            // wait
            'sortspec.md',
            'Sub',              // a folder with the matching folder note, excluded by /:files
        ])
    })
})
