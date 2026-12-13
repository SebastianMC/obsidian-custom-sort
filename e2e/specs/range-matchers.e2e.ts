import { expect } from '@wdio/globals'
import { expectFileExplorerOrder, isCustomSortingEnabled, openVault } from '../helpers'

describe('with-metadata: ... matching: range...(...)', function() {
    before(async function() {
        await openVault('range-matchers')
        expect(await isCustomSortingEnabled()).toBe(true)
    })

    it('range(...) - the sample from PR #196, text ranges with digits compared as numbers', async function() {
        await expectFileExplorerOrder('Numbers', [
            // range(,123)
            'Small.md',         // 122
            'Zero.md',          // 0
            // range[123,456] - both edges inclusive
            'Edge high.md',     // 456
            'Edge low.md',      // 123
            'Middle.md',        // 300
            // range(456,)
            'Large.md',         // 1000
            // not matching any group
            'None.md',          // no n n property
            'sortspec.md',
        ])
    })

    it('rangeN(...) - integer ranges, decimals cut off towards zero', async function() {
        await expectFileExplorerOrder('Temperatures', [
            // rangeN(,0)
            'Arctic.md',        // -5
            // rangeN[0,20)
            'Chilly.md',        // -0.5 is cut off to 0
            'Mild.md',          // 15
            'Warm.md',          // 19.9 is cut off to 19
            // rangeN[20,)
            'Desert.md',        // 45
            'Hot.md',           // 20
            // not matching any group
            'sortspec.md',
            'Unknown.md',       // n/a - not a number
        ])
    })
})
