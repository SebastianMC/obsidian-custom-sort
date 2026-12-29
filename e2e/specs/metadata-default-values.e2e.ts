import { expect } from '@wdio/globals'
import { expectFileExplorerOrder, isCustomSortingEnabled, openVault } from '../helpers'

// Items with equal sorting values (e.g. the default one) are sorted alphabetically, folders and files together
describe('by-metadata: ... default(...)', function() {
    before(async function() {
        await openVault('default-values')
        expect(await isCustomSortingEnabled()).toBe(true)
    })

    it('items without the metadata are sorted as if they had the default value', async function() {
        await expectFileExplorerOrder('Priorities', [
            'Empty text priority.md',   // "" - an empty text is a value, the default is not used
            'P1.md',                    // 1
            'P3.md',                    // 3
            // 5 - explicit or default
            'Empty priority.md',        // no value (priority:) - default 5
            'Five.md',                  // 5
            'No priority.md',           // no priority property - default 5
            'sortspec.md',              // no priority property - default 5
            'P7.md',                    // 7
            'P10.md',                   // 10 - numbers compared numerically with a-z
        ])
    })

    it('the default value is applied also in the reverse order', async function() {
        await expectFileExplorerOrder('Priorities desc', [
            'P7.md',                    // 7
            'No priority.md',           // default 5
            'sortspec.md',              // default 5
            'P1.md',                    // 1
        ])
    })

    it('without the default value the items without the metadata go last (for comparison)', async function() {
        await expectFileExplorerOrder('Without default', [
            'P1.md',                    // 1
            'P7.md',                    // 7
            'No priority.md',           // no priority property
            'sortspec.md',              // no priority property
        ])
    })

    it('the value extractor is applied to the default value', async function() {
        await expectFileExplorerOrder('Dates', [
            'Jan 2020.md',              // 01/01/2020
            'No date.md',               // default 15/06/2020
            'sortspec.md',              // default 15/06/2020
            'Dec 2020.md',              // 31/12/2020
            'Mar 2021.md',              // 10/03/2021
        ])
    })

    it('the default values work at both sorting levels of a group', async function() {
        await expectFileExplorerOrder('Groups', [
            'A.md',                     // status a
            'B.md',                     // status b, rank 1
            'D.md',                     // status b, rank default 2
            'sortspec.md',              // status default b, rank default 2
            'C.md',                     // status default b, rank 3
            'E.md',                     // status c
        ])
    })

    it('the default value can contain spaces and escaped parentheses', async function() {
        await expectFileExplorerOrder('Text', [
            'Done.md',                  // done
            'New.md',                   // new
            'sortspec.md',              // default "to (re)read"
            'Unknown.md',               // default "to (re)read"
            'Waiting.md',               // waiting
        ])
    })

    it('folders without folder notes get the default value', async function() {
        await expectFileExplorerOrder('Folders', [
            'Alpha',                    // folder note: 1
            // 5 - folders and files together, alphabetically
            'Beta',                     // no folder note - default 5
            'Delta.md',                 // 5
            'sortspec.md',              // default 5
            'Gamma',                    // folder note: 9
        ])
    })
})
