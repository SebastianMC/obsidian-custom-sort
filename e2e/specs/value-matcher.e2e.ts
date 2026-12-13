import { expect } from '@wdio/globals'
import { expectFileExplorerOrder, isCustomSortingEnabled, openVault } from '../helpers'

describe('with-metadata: ... matching: value(...)', function() {
    before(async function() {
        await openVault('value-matcher')
    })

    it('should have the custom sorting enabled', async function() {
        expect(await isCustomSortingEnabled()).toBe(true)
    })

    it('should group the books by the value of the status property', async function() {
        await expectFileExplorerOrder('Books', [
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
        ])
    })
})
