import { expect } from '@wdio/globals'
import { expectFileExplorerOrder, isCustomSortingEnabled, openVault } from '../helpers'

// Cascade steps are the nested order lines below the by-metadata: or by-sorting-symbol order line,
//    consulted in sequence until a value is found. Items with equal sorting values are sorted alphabetically
describe('cascading values for sorting (nested order lines)', function() {
    before(async function() {
        await openVault('cascades')
        expect(await isCustomSortingEnabled()).toBe(true)
    })

    it('the value comes from the first metadata available, then from the title, all items sorted together', async function() {
        await expectFileExplorerOrder('Title fallback', [
            'Banana.md',                // title-override a (alt-title z not used)
            'Lemon.md',                 // title Lemon
            'Zebra.md',                 // title-override m
            'Nectarine.md',             // title Nectarine
            'sortspec.md',              // title sortspec
            'Apple.md',                 // alt-title zz
        ])
    })

    it('the cascade ends with default(...) alone, also in the reverse order', async function() {
        await expectFileExplorerOrder('Default fallback desc', [
            'P7.md',                    // priority 7
            'None.md',                  // default 5
            'sortspec.md',              // default 5
            'R3.md',                    // rank 3
            'Both.md',                  // priority 1 (rank 9 not used)
        ])
    })

    it('the secondary sorting level can be cascaded alone', async function() {
        await expectFileExplorerOrder('Secondary', [
            'S1 part 5.md',             // series s1, part 5
            'S1 volume 2.md',           // series s1, volume 2
            'S1 nothing.md',            // series s1, default 0
            'S2.md',                    // series s2
            // no series - after the items with series, then default 0
            'No series.md',
            'sortspec.md',
        ])
    })

    it('folders get the values from their folder notes or their names', async function() {
        await expectFileExplorerOrder('Folders', [
            'Delta.md',                 // m1 a
            'Beta',                     // no folder note - the name Beta
            'Alpha',                    // folder note: m2 c
            'sortspec.md',              // title sortspec
        ])
    })

    it('the date from the title wins, the date from metadata is used when the title has no date', async function() {
        await expectFileExplorerOrder('Dates in titles', [
            'Plain B.md',               // timestamp 2024-04-01
            'Meeting Mar-05-2024.md',   // title 2024-03-05
            'Plain A.md',               // timestamp 2024-02-20
            'Mixed Feb-01-2024.md',     // title 2024-02-01 (timestamp 2024-12-01 not used)
            '12-Jan-2024 Notes.md',     // title 2024-01-12
            'sortspec.md',              // no date and no timestamp - outsiders group, after the combined groups
        ])
    })
})
