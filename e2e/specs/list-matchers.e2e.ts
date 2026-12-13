import { expect } from '@wdio/globals'
import { expectFileExplorerOrder, isCustomSortingEnabled, openVault } from '../helpers'

describe('with-metadata: ... matching: contains...(...) and not-empty-value', function() {
    before(async function() {
        await openVault('list-matchers')
        expect(await isCustomSortingEnabled()).toBe(true)
    })

    it('contains(...), containsAny(...), containsAll(...) and containsD(...) on tags', async function() {
        await expectFileExplorerOrder('Tasks', [
            // containsAll(urgent,work)
            'Call client.md',       // [urgent, work]
            'Fix bug.md',           // [work, urgent, backend]
            // contains(urgent)
            'Pay bills.md',         // [urgent]
            'Renew passport.md',    // urgent - a single value is a one-element list
            // containsAny(home,garden)
            'Clean kitchen.md',     // [home, later]
            'Plant tomatoes.md',    // [garden]
            // containsD(inbox:inbox) - the default applies to all items without tags
            'Archive',              // a folder without a folder note
            'Diagram.canvas',       // not a markdown note
            'Random idea.md',       // no tags property
            'sortspec.md',          // no tags property
            // not matching any group
            'Empty tags.md',        // [] - an empty list is a value, the default doesn't apply
            'Someday.md',           // [later]
        ])
    })

    it('not-empty-value', async function() {
        await expectFileExplorerOrder('Reviews', [
            // matching: not-empty-value
            'Omega.md',     // 0 is not empty
            'Zeta.md',      // 5
            // with-metadata: rating - the property is present, any value
            'Beta.md',      // []
            'Delta.md',     // ""
            'Kappa.md',     // no value
            // not matching any group
            'Alpha.md',     // no rating property
            'sortspec.md',
        ])
    })
})
