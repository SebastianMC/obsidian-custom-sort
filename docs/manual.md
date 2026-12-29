> Document is partial, creation in progress
> Please refer to [README.md](https://github.com/SebastianMC/obsidian-custom-sort/blob/master/README.md) and [advanced-README.md](https://github.com/SebastianMC/obsidian-custom-sort/blob/master/docs/advanced-README.md) for more usage examples
> Check also [syntax-reference.md](https://github.com/SebastianMC/obsidian-custom-sort/blob/master/syntax-reference.md)

---
Some sections added ad-hoc, to be integrated later

## Table of Contents

- [Hints, tips & tricks](#hints-tips--tricks)
  - [Adding visual separators in File Explorer](#adding-visual-separators-in-file-explorer)
- [Advanced features](#advanced-features)
  - [Priorities of sorting groups](#priorities-of-sorting-groups)
  - [Simple wildcards](#simple-wildcards)
    - [A single digit (exactly one)](#a-single-digit-exactly-one)
  - [Combining sorting groups](#combining-sorting-groups)
    - [An edge case: two adjacent combined sorting groups](#an-edge-case-two-adjacent-combined-sorting-groups)
  - [Bookmarks plugin integration](#bookmarks-plugin-integration)
  - [Matching starred items](#matching-starred-items)
  - [Options for target-folder: matching](#options-for-target-folder-matching)
    - [By folder path (the default)](#by-folder-path-the-default)
    - [By folder name](#by-folder-name)
    - [By regexp (expert feature)](#by-regexp-expert-feature)
    - [By wildcard](#by-wildcard)
  - [Excluding folders from custom sorting](#excluding-folders-from-custom-sorting)
  - [Grouping by metadata values](#grouping-by-metadata-values)
    - [Matching a single value](#matching-a-single-value)
    - [Matching a range of values](#matching-a-range-of-values)
    - [Matching lists of values](#matching-lists-of-values)
    - [Matching any not empty value](#matching-any-not-empty-value)
    - [Missing and empty values, defaults](#missing-and-empty-values-defaults)
    - [Special characters and spaces in text values](#special-characters-and-spaces-in-text-values)
    - [Folders](#folders)
  - [Default values for sorting by metadata](#default-values-for-sorting-by-metadata)
  - [Cascading values for sorting by metadata](#cascading-values-for-sorting-by-metadata)
    - [Cascading the secondary sorting order](#cascading-the-secondary-sorting-order)
    - [The part of the title matched by the sorting symbol](#the-part-of-the-title-matched-by-the-sorting-symbol)

# Hints, tips & tricks

## Adding visual separators in File Explorer

Do you want to have a nice-looking horizontal separators in File Explorer like this?

![separators](https://raw.githubusercontent.com/SebastianMC/obsidian-custom-sort/master/docs/img/separators-by-replete.png)

If so, head on to [Instruction and more context](https://github.com/SebastianMC/obsidian-custom-sort/discussions/57#discussioncomment-4983763)
by [@replete](https://github.com/replete)

This feature is not dependent on the Custom Sorting plugin.
At the same time I'm mentioning it here because it is a side effect of a discussion with [@replete](https://github.com/replete).
We were considering a direct support of the Separators in the plugin. Eventually this boiled down to a very
concise and smart CSS-snippet based solution, independent of the plugin. Go, see, copy to the CSS-snippets in Obsidian
and enjoy the more grouped look

# Advanced features

## Priorities of sorting groups

At run-time, when the custom sorting is triggered (explicitly or automatically) each folder item (a file or a sub-folder) is evaluated against the sorting groups.
The evaluation (matching) is done in the order in which the sorting groups are defined in `sorting-spec: |` for the folder.

That means, for example, that the sorting group `/:files ...` will match _all_ files - in turn, none of files has a chance to match further rule

Consider the below example:
```yaml
---
sorting-spec: |
  target-folder: Some folder
       // The below sorting group captures (matches) all files
  /:files ...
       // The below sorting group should (theoretically) capture files with names starting with 'Archive' word
       //   yet none of files will have a chance to reach the rule, because the previous sorting group will match all files
       //   Hence, the below sorting group is void
  /:files Archive...
---
```

The resulting order of notes would be:

![Order of notes w/o priorites](./svg/priorities-example-a.svg)

However, a group can be assigned a higher priority in the sorting spec. In result, folder items will be matched against them _before_ any other rules. To impose a priority on a group use the prefix `/!` or `/!!` or `/!!!`

The modified example would be:
```yaml
---
sorting-spec: |
  target-folder: Some folder
       // The below sorting group captures (matches) all files
  /:files ...
       // The below sorting group captures files with names starting with 'Archive' word
       //   and thanks to the priority indicator prefix '/!' folder items are matched against it
       //   before matching the previous sorting group
  /! /:files Archive...
---
```

and it would result in the expected order of items:

![Order of notes with group priorites](./svg/priorities-example-b.svg)

For clarity: the three available prefixes `/!` and `/!!` and `/!!!` allow for futher finetuning of sorting groups matching order, the `/!!!` representing the highest priority value

> A SIDE NOTE
> 
> In the above simplistic example, correct grouping of items can also be achieved in a different way:
> instead of using priorities, the first sorting group could be expressed differently as `/:files` (no following `...` wildcard):
> ```yaml
> ---
> sorting-spec: |
>   target-folder: Some folder
>   /:files
>   /:files Archive...
> ---
> ```
> The sorting group expressed as `/:files` alone acts as a sorting group 'catch-all-files, which don't match any other sorting rule for the folder' 

## Simple wildcards

Currently, the below simple wildcard syntax is supported for sorting group:

For practical notes and examples (including common `...` gotchas and indentation), see [wildcards.md](./wildcards.md).

### A single digit (exactly one)

An expression like `\d` or `\[0-9]` matches a single digit (exactly one)

**Example 1**:

A group specification of `/:files Section \d\d`\
matches notes with names `Section 23` or `Section 01`, yet not a note like `Section 5`

An opposite example:

A group specification of `/:files Section \d`\
matches the note with name `Section 5` and doesn't match notes `Section 23` or `Section 01`

However, be careful if used in connection with a wildcard `...` - the behavior could be surprising:

A group specification of `/:files Section \d...`\
matches all notes like `Section 5`, `Section 23` or `Section 015`

**Example 2**:

As described above, the `\d` is equivalent to `\[0-9]` and can be used interchangeably\
A group specification of `/folders Notes of \[0-9]\[0-9]\[0-9]\[0-9]`\
matches the notes with titles like `Notes of 2022` or `Notes of 1999`

## Combining sorting groups

A prefix of `/+` used in sorting group specification tells the sorting engine
to combine the group with adjanced groups also prefixed with `/+`

**Example:**

The below sorting spec:
```yaml
---
sorting-spec: |
  Notes \d\d\d\d
   > advanced modified
  Notes \d\d\d\d-\d\d
   > advanced modified
---
```
defines two sorting groups:
- first go the notes or folders with title like `Notes 2022` or `Notes 1999`
- then go notes or folders like `Notes 2022-12` or `Notes 1999-11`

Both groups sorted by recent modification date, the newest go first\
Implicitly, all other files or folders go below these two groups

Using the `/+` prefix you can combine the two groups into a logical one:
```yaml
---
sorting-spec: |
  /+ Notes \d\d\d\d
  /+ Notes \d\d\d\d-\d\d
   > advanced modified
---
```
the result is that:
- notes or folders with title like `Notes 2022` or `Notes 1999`
- **AND**
- notes or folders like `Notes 2022-12` or `Notes 1999-11`

will be pushed to the top in File Explorer, sorted by most recent modification date

> NOTE: the sorting order is specified only once after the last of combined groups
> and it applies to the whole superset of items of all combined groups

### An edge case: two adjacent combined sorting groups

If you want to define two combined groups one after another
you should add a separator line with some artificial value not matching
any of your folders or files. The text `---+---` was used in the below example:

```yaml
---
sorting-spec: |
  /+ Zeta
  /+ % Gamma
  /+ /:files Beta
  /+ Alpha
    < a-z
  ---+--- 
  /+ Notes \d\d\d\d
  /+ Notes \d\d\d\d-\d\d
    > advanced modified
---
```

The artificial separator `---+---` defines a sorting group, which will not match any folders or files
and is used here to logically separate the series of combined groups into to logical sets

## Bookmarks plugin integration

Integration with the __Bookmarks core plugin__ allows for ordering of items via drag & drop in Bookmarks view and reflecting the same order in File Explorer automatically

TODO: the simple scenario presented on movie

A separate group of bookmarks is designated by default, to separate from ...

If at least one item in folder is bookmarked and the auto-enabled, the order of the items becomes managed by the custom sort plugin

Auto-integration works without any need for sorting configuration files. Under the hood it is equivalent to applying the following global sorting specification:
```yaml
---
sorting-spec: |
  target-folder: /*
  bookmarked:
    < by-bookmarks-order
  sorting: standard
---
```

Auto-integration doesn't apply to folders, for which explicit sorting specification is defined in YAML.
In that case, if you want to employ the grouping and/or ordering by bookmarks order, you need to use explicit syntax:

```yaml
---
sorting-spec: |
  target-folder: My folder
  bookmarked:
    < by-bookmarks-order
---
```

TODO: more instructions plus movie of advanced integration, where bookmarks reflect the folders structure

Also hints for updating

A folder is excluded from auto-integration if:
- has custom sorting spec
  - you can (if needed) enable the auto-integration for part of the items
- has explicitly applied 'sorting: standard'

## Matching starred items

The Obsidian core plugin `Starred` allows the user to 'star' files\
The keyword `starred:` allows matching such items. A folder is considered _starred_ if at least one immediate child file is starred

**Example**

Consider the below sorting spec:
```yaml
---
sorting-spec: |
  //       Example sorting configuration showing
    //     how to push the starred items to the top
    //
    // the line below applies the sorting specification
    //  to all folders in the vault
  target-folder: /*
    // the sorting order specification for the target folder(s)
  > advanced created 
    // the first group of items captures the files and folders which
    // are 'starred' in Obsidian core 'Starred' plugin.
    // Items in this group inherit the sorting order of target folder
  starred:
    // No further groups specified, which means all other items follow the
    // starred items, also in the order specified
---
```

The above sorting specification pushes the _starred_ items to the top
To achieve the opposite effect and push the starred items to the bottom, use the below sorting spec:

```yaml
---
sorting-spec: |
  //       Example sorting configuration showing
    //     how to push the starred items to the bottom
    //
    // the line below applies the sorting specification
    //  to all folders in the vault
  target-folder: /*
    // the sorting order specification for the target folder(s)
  > a-z
    // the first group of items captures all of the files and folders which don't match any other sorting rule
    // Items in this group inherit the sorting order of target folder
  /folders:files
    // the second group of items captures the files and folders which
    // are 'starred' in Obsidian core 'Starred' plugin.
    // Items in this group also inherit the sorting order of target folder
  starred:
---
```

> **ADDITIONAL INFO**
> 
> Because of UX concerns and additional performance considerations, the order of items in File Explorer  
> is not updated automatically after starring or un-starring an item. Please click-click the ribbon
> icon or use the `sort-on` command to refresh and re-apply the sorting rules 

For a broader view, the same effect (as in previous example) can be achieved using the priorities
of sorting rules:

```yaml
---
sorting-spec: |
  //       Example sorting configuration showing
    //     how to push the starred items to the bottom
    //
    // the line below applies the sorting specification
    //  to all folders in the vault
  target-folder: /*
    // the sorting order specification for the target folder(s)
  > a-z
    // the first group of items captures all of the files and folders
    // Items in this group inherit the sorting order of target folder
  ...
    // the second group of items captures the files and folders which
    // are 'starred' in Obsidian core 'Starred' plugin.
    // Items in this group also inherit the sorting order of target folder
    // The priority '/!' indicator tells to evaluate this sorting rule before other rules
    // If it were not used, the prevoius rule '...' would eat all of the folders and items
    // and the starred items wouldn't be pushed to the bottom
  /! starred:
---
```

## Options for target-folder: matching

The `target-folder:` has the following variants, listed in the order of precedence:

1. match by the **exact folder path** (the default)
2. match by the **exact folder name**
3. match by **regexp** (for experts, be careful!)
4. match by **wildcard suffix** (aka match folders subtree)

If a folder in the vault matches more than one `target-folder:` definitions,
the above list shows the precedence, e.g. 1. has precedence over 2., 3. and 4. for example.
In other words, match by exact folder path always wins, then goes the match by folder exact name,
and so on.

If a folder in the vault matches more than one `target-folder:` definitions of the same type,
see the detailed description below for the behavior

### By folder path (the default)

If no additional modifiers follow the `target-folder:`, the remaining part of the line
is treated as an exact folder path (leading and trailing spaces are ignored,
infix spaces are treated literally as part of the folder path)

Within the same vault duplicate definitions of same path in `target-folder:` are detected
and error is raised in that case, indicating the duplicated path

Examples of `target-folder:` with match by the exact folder path:

- `target-folder: My Folder`
  - this refers to the folder in the root of the vault and only to it
- `target-folder: Archive/My Folder`
  - matches the `My Folder` sub-folder in the `Archive` folder (a sub-folder of the root)
- `target-folder: .`
  - this refers to path of the folder where the sorting specification resides (the specification containing the line,
    keep in mind that the sorting specification can reside in multiple locations in multiple notes) 
- `target-folder: ./Some Subfolder`
  - this refers to path of a sub-folder of the folder where the sorting specification resides (the specification containing the line,
    keep in mind that the sorting specification can reside in multiple locations in multiple notes)

### By folder name

The modifier `name:` tells the `target-folder:` to match the folder name and not the full folder path

This is an exact match of the full folder name, no partial matching

Within the same vault duplicate definitions of same name in `target-folder: name:` are detected
and error is raised in that case, indicating the duplicated folder name in sorting specification

Examples of `target-folder:` with match by the exact folder name:

- `target-folder: name: My Folder`
  - matches all the folders with the name `My Folder` regardless of their location within the vault

### By regexp (expert feature)

> WARNING!!! This is an EXPERT FEATURE.
> 
> Involving and constructing the regexp-s requires at least basic knowledge about the potential pitfalls.\
> If you introduce a heavy _regexp-backtracking_ it can **kill performance of Obsidian and even make it unresponsive**\
> If you don't know what the _regexp-backtracking_ is, be careful when using regexp for `target-folder:`

The modifier `regexp:` tells the `target-folder:` to involve the specified regular expressions in matching

Additional dependent modifiers are supported for `regexp:`:
- `for-name:`
  - tells the matching to be done against the folder name, not the full path
- `debug:`
  - tells the regexp to report its match in the developer console, so that you can easily investigate
    why the regexp matches (or why it doesn't match) as expected 
- `/!:` `/!!:` `/!!!:`
  - sets the priority of the regexp

By default, the regexp is matched against the full path of the folder, unless the `for-name:` modifiers tells otherwise.

By default, the regexp-es have no priority and are evaluated in the order of their definition.\
If you store `sorting-spec:` configurations in notes spread all over the vault,
consider the order of `target-folder: regexp:` to be undefined and - if needed - use
explicit priority modifiers (`/!:` `/!!:` `/!!!:`) to impose the desired order of matching.
  - a regexp with modifier `/!!!:` if evaluated before all other regexps, regardless of where they are configured
    - if two or more regexps are stamped with `/!!!:`, they are matched in the order in which they were defined.\
      Within a single YAML section of a note the order is obvious.\
      For sorting specifications spread over many notes in the vault consider the order to be undefined.
  - a regexp with modifier `/!!:` if evaluated after any `/!!!:` and before all other regexps
    - the same logic as described above applies when multiple regexps have the `/!!:` stamp
  - a regexp with modifier `/!:` indicates the lowest of explicitly defined priorities.\
    Such a regexp is matched after all priority-stamped regexps, before the regexps not having 
    any explicit priority stamp  

The escape character is \ - the standard one in regexp world.

Examples of `target-folder:` with match by regexp:

- `target-folder: regexp: reading`
  - matches any folder which contains the word `reading` in its path or name
- `target-folder: regexp: \d?\d-\d?\d-\d\d\d\d$`
  - matches any folder which ends with date-alike numerical expression, e.g.:
    - `1-1-2023`
    - `Archive/Monthly/12/05-12-2022`
    - `Inbox/Not digested notes from 20-7-2019`
- `target-folder: regexp: for-name: I am everywhere`
  - matches all folders which contain the phrase `I am everywhere` in their name, e.g.:
    - `Reports/Not processed/What the I am everywhere report from Paul means?`
    - `Chapters/I am everywhere`
- `target-folder: regexp: for-name: ^I am (everyw)?here$`
  - matches all folders with name exactly `I am everywhere` or `I am here` 
- `target-folder: regexp: for-name: debug: ^...$`
  - matches all folders with name comprising exactly 3 character
  - when a folder is matched, a diagnostic line is written to the console - `debug:` modifiers enables the logging
- `target-folder: regexp: debug: ^.{13,15}$`
  - matches all folders with path length between 13 and 15 characters
  - diagnostic line is written to the console due to `debug:`
- `target-folder: regexp: for-name: /!: ^[aA]`
  - matches all folders with name starting with `a` or `A`
  - the priority `/!:` modifier causes the matching to be done before all other regexps
    which don't have any priority 
- `target-folder: regexp: /!!!: debug: for-name: abc|def|ghi`
  - matches all folders with name containing the sequence `abc` or `def` or `ghi`
  - the modifier `/!!!:` imposes the highest priority of regexp matching
  - `debug:` tells to report each matching folder in the console
- `target-folder: regexp: ^[^/]+/[^/]+$`
  - matches all folders which are at the 2nd level of vault tree, e.g.:
    - `Inbox/Priority input`
    - `Archive/2021`
- `target-folder: regexp: ^[^\/]+(\/[^\/]+){2}$`
  - matches all folders which are at the 3rd level of vault tree, e.g.:
  - `Archive/2019/05`
  - `Aaaa/Bbbb/Test test`

### By wildcard

In the default usage of `target-folder:` with the exact full folder path, if the path contains
the `/...` or `/*` suffix its meaning is extended to:
- match the folder and all its immediate (child) subfolders - `/...` suffix
- match the folder and all its subfolders at any level (all descendants, the entire subtree) - `/*` suffix

For example:

- `target-folder: /*`
  - matches all folders in the vault (the root folder and all its descendants)
- `target-folder: /...`
  - matches the root folder and its immediate children (aka immediate subfolders of the root)

If the sorting specification contains duplicate wildcard-ed path in `target-folder:`
an error is raised, indicating the duplicate path

If a folder is matched by two (or more) wildcarded paths, the one with more path segments
(the deeper one) wins. For example:
- a folder `Book/Chapters/12/a` is matched by:
  - (a) `target-folder: Book/*`, and
  - (b) `target-folder: Book/Chapters/*`
  - In this case the (b) wins, because it contains a deeper path

If the depth of matches specification is the same, the `/...` takes precedence over `/*`
- a folder `Book/Appendix/III` is matched by:
  - (a) `target-folder: Book/Appendix/...`, and
  - (b) `target-folder: Book/Appendix/*`
  - In this case the (a) wins

## Excluding folders from custom sorting

Having the ability to wildard- and regexp-based match of `target-folder:` in some cases
you might want to exclude folder(s) from custom sorting.

This can be done by combination of the `target-folder:` (in any of its variants)
and specification of the sort order as `sorting: standard`

An example piece of YAML frontmatter could look like:

```yaml
---
sorting-spec: |

  // ... some sorting specification above
 
  target-folder: Reviews/Attachments
  target-folder: TODOs
  sorting: standard
 
  // ... some sorting specification below 
  
---
```

## Grouping by metadata values

The `with-metadata:` keyword alone groups notes (and folders, via their folder notes) which have the specified metadata, whatever its value.
With the `matching:` keyword you can also specify which value(s) of the metadata are expected.
For example, to show books being read first, then the unread ones, then the completed ones:

```yaml
---
sorting-spec: |
  target-folder: Books
  with-metadata: status matching: value(reading)
  with-metadata: status matching: value(unread)
  with-metadata: status matching: value(complete)
---
```

The syntax is `with-metadata: <metadata name> matching: <matcher>`:
- the metadata name can contain spaces, e.g. `with-metadata: biblio status matching: value(unread)`
- the prefixes like `/:files`, `/folders`, `/!` or `/+` can be used as for other sorting groups, e.g. `/:files with-metadata: status matching: value(unread)`
- the matcher has to be the only content after `matching:`, no other text is allowed. Comments go in a separate line, above
- the names of matchers are case-sensitive, e.g. `valueN(...)` is correct while `valuen(...)` is a syntax error
- the sorting within the group is specified as usual, in the lines below, e.g. `< a-z` or `< a-z by-metadata: status`

### Matching a single value

| Matcher | Matches if the metadata value is ... |
|---|---|
| `value(text)` | equal to `text`, case-insensitive, numbers inside are compared as numbers (`001` equals `1`) |
| `valueS(text)` | same as `value(text)` |
| `valueE(text)` | equal to `text`, case-insensitive, true alphabetical (`001` is not equal to `1`) |
| `valueD(text:default)` | as `value(text)`, the `default` value is used if the metadata is missing or empty |
| `valueED(text:default)` | as `valueE(text)`, the `default` value is used if the metadata is missing or empty |
| `valueN(5)` | the integer `5`, decimals in metadata are cut off towards zero (`5.7` matches `valueN(5)`) |
| `valueF(5.0)` | the number `5.0`, the value in spec requires the decimal part, e.g. `valueF(5.0)` and not `valueF(5)` |
| `valueB(true)` | the boolean `true`. Accepted are `true`, `false`, `yes`, `no`, `1`, `0` in any case |

Examples:
- `value()` matches an empty text value, e.g. `status: ""`
- `value(0)`, `valueN(0)` and `valueB(false)` match the values `0` and `false`, they are regular values
- `valueN(1e3)` and `valueN( 1000 )` match `1000`, spaces are ignored for numbers and booleans

### Matching a range of values

| Matcher | Comparison |
|---|---|
| `range[a,b]` | text, case-insensitive, numbers inside are compared as numbers |
| `rangeE[a,b]` | text, case-insensitive, true alphabetical |
| `rangeN[1,10]` | integers, decimals in metadata are cut off towards zero |
| `rangeF[1.0,10.0]` | numbers with the decimal part required in spec |

- `[` and `]` mean an inclusive edge, `(` and `)` an exclusive one, e.g. `range[123,456)`
- an empty edge means no limit on that side, e.g. `range(,123)` or `rangeN[20,)`
- a reversed range, e.g. `rangeN[10,1]`, is valid but never matches anything
- for negative numbers use `rangeN` or `rangeF`. In text ranges the `-` is a character, hence `range[-1,1]` matches `-10`
- the spaces around the edges of text ranges are ignored: `range[ aaa , bbb )` is the same as `range[aaa,bbb)`

The example from [PR #196](https://github.com/SebastianMC/obsidian-custom-sort/pull/196), with separators visualized by notes named `separator ...`:

```yaml
---
sorting-spec: |
  separator top
  with-metadata: n n matching: range(,123)
  separator 123
  with-metadata: n n matching: range[123,456]
  separator 456
  with-metadata: n n matching: range(456,)
  separator end
---
```

### Matching lists of values

For metadata being lists, e.g. `tags` or `aliases`:

| Matcher | Matches if the list ... |
|---|---|
| `contains(x)` | contains `x` |
| `containsAny(x,y)` | contains `x` or `y` (or both) |
| `containsAll(x,y)` | contains `x` and `y`, in any order, other elements are allowed |

Each of them has the same variants as `value(...)`: `E` (true alphabetical), `D` and `ED` (with default value), `N` (integers), `F` (decimals) and `B` (booleans).
For example `containsE(x)`, `containsAnyD(x,y:default)`, `containsAllN(1,2)`.

- a single value (not a list) is treated as a one-element list, e.g. `tags: urgent` is matched by `contains(urgent)`
- in `containsAny(...)` and `containsAll(...)` the `,` separates the values. Empty values are not allowed, e.g. `containsAny(a,)` is a syntax error
- in `containsAnyD(...)` and `containsAllD(...)` the default value is a list in the same format, e.g. `containsAnyD(a,b:inbox,later)`
- the `value(...)` and `range(...)` matchers never match lists, use `contains(...)` instead
- nested lists are ignored

```yaml
---
sorting-spec: |
  target-folder: Tasks
  with-metadata: tags matching: containsAll(urgent,work)
  with-metadata: tags matching: contains(urgent)
  with-metadata: tags matching: containsAny(home,garden)
---
```

### Matching any not empty value

`not-empty-value` matches if the metadata is present and has a value. Empty are: no value at all (e.g. `status:`), an empty text `""` and an empty list `[]`.
`0`, `false` and a text containing only spaces are not empty.

Compare with `with-metadata: status` without `matching:`, which matches if the metadata is present, whatever its value, also empty.

### Missing and empty values, defaults

| Metadata in note | `value(a)` | `valueD(a:a)` | `not-empty-value` | `with-metadata:` without `matching:` |
|---|---|---|---|---|
| `status: a` | matches | matches | matches | matches |
| `status: 0`, `false`, `""` | no (other value) | no (other value) | matches, except `""` | matches |
| `status:` (no value) | no | matches (default) | no | matches |
| no `status` metadata | no | matches (default) | no | no |
| a list, e.g. `status: [a]` | no | no | matches, except `[]` | matches |

> NOTE
>
> The default value is applied to all items without the metadata: notes, folders without folder notes and non-markdown files like images or canvases.
> Hence the order of sorting groups matters. Use the prefixes to restrict a group, e.g. `/:files with-metadata: status matching: valueD(unread:unread)`

### Special characters and spaces in text values

- the `\` is an escape character: `\` followed by any character gives that character
- the `)` and the `\` have to be escaped: `\)` and `\\`, e.g. `value(Done \(2024\))` matches `Done (2024)` and `value(C:\\notes)` matches `C:\notes`
- in `valueD(...)` and similar, the first not escaped `:` separates the default value. A `:` which is part of the value has to be escaped, e.g. `valueD(10\:30:none)`. Elsewhere escaping of `:` is optional, e.g. `value(10:30)`
- in range edges also `,` and `]` have to be escaped, in `containsAny(...)` and `containsAll(...)` also `,`
- leading and trailing spaces are significant in text values and default values: `value( a )` matches ` a ` and not `a`. To keep a leading or trailing space in a range edge, escape it: `range[\ a, b]`
- the `...` inside of `with-metadata:` lines is not a wildcard, e.g. `value(wait...)` matches `wait...`
- the `\` is an escape character also in the metadata name of `with-metadata:` and `by-metadata:`, e.g. `with-metadata: Smith\, John` or `< a-z by-metadata: C:\\notes`. A `\` which is part of the metadata name has to be escaped: `\\`

### Folders

For folders, the metadata of their folder note is used: the note with the same name as the folder, inside of it (e.g. `Projects/Alpha/Alpha.md`).
If the index-based folder notes are configured in the plugin settings, the metadata of the index note takes priority.

> NOTE
>
> As for other metadata-based grouping and sorting, the order is not refreshed automatically after the metadata is changed.
> Click the ribbon icon of the plugin, issue the command `sort on`, or reopen the vault to refresh it.

[🔼 Back To Top](#table-of-contents)

## Default values for sorting by metadata

By default, items without the metadata used for sorting go after the items with the metadata (or before them, for the reverse order).
With `default(...)` at the end of the `by-metadata:` order specification, such items are sorted as if they had the specified value:

```yaml
---
sorting-spec: |
  order-asc: a-z by-metadata: priority default(5)
---
```

Notes with `priority: 1` ... `priority: 4` go first, then the notes with `priority: 5` together with the notes without `priority`, then the notes with higher priorities.

- the default value is used if the metadata is missing or has no value (e.g. `priority:`). An empty text `""` is a value, the default is not used for it
- the elements of the order specification go in this order: `by-metadata:`, the metadata name, `using-extractor:` with the extractor, `default(...)`. Any text after `default(...)` is reported as an error:
  `> a-z by-metadata: created using-extractor: date(dd/mm/yyyy) default(01/01/2000)`
- the default value is treated as a raw metadata value, hence the value extractor is applied to it as well. Write it in the same format as the actual metadata values
- each sorting level has its own default value, e.g. `< a-z by-metadata: priority default(5), < a-z by-metadata: title default(zzz)`
- `default(...)` can be used without the metadata name, it then applies to the default metadata `sort-index-value`: `< a-z by-metadata: default(5)`
- `default(...)` is recognized only at the beginning of the text after `by-metadata:` or after a not escaped space, e.g. in `by-metadata: mydefault(5)` and in `by-metadata: my\ default(5)` the `mydefault(5)` and `my default(5)` are the metadata names
- in the metadata name the `\` is an escape character, the same as in the default value, e.g. a `,` in the name has to be escaped: `< a-z by-metadata: Smith\, John default(x)`
- the default value can't be empty. The same rules for special characters and spaces apply as for [text values in matchers](#special-characters-and-spaces-in-text-values): `\` is an escape character, `)` and `\` have to be escaped, leading and trailing spaces are significant
- a `,` in the default value has to be escaped as `\,`, otherwise it separates the sorting levels, e.g. `< a-z by-metadata: author default(Smith\, John)`
- limitation: the default value can't contain `//` (it starts a comment)
- the default value is applied to all items of the group sorted by the metadata: notes, folders without folder notes and non-markdown files like images or canvases

> NOTE
>
> The default value is compared in the same way as the actual metadata values: with `a-z` numbers inside of values are compared numerically (`5` before `10`), with `true a-z` the values are compared as text (`10` before `5`)

[🔼 Back To Top](#table-of-contents)

## Cascading values for sorting by metadata

When the metadata used for sorting is missing, the value can be taken from another metadata, from the title of the item or from a default value.
Such fallback values, called cascade steps, are specified in the lines below the `by-metadata:` order line, each line indented deeper than the line before it:

```yaml
---
sorting-spec: |
  order-asc: a-z by-metadata: title-override
    order-asc: a-z by-metadata: alt-title
      order-asc: a-z
---
```

Each note is sorted by its `title-override`. If a note doesn't have it, its `alt-title` is used, and if that one is missing too, the title of the note.
All notes are sorted together, by the values found: a note with `title-override: m` goes between notes titled `Lemon` and `Nectarine`.
This is different from the secondary sorting order (after `,`), which only sorts the items with equal values.

A cascade step can be:
- another metadata: `< a-z by-metadata: alt-title`, with optional `using-extractor:` and `default(...)`, as for the order line
- the part of the title matched by the sorting symbol: `< a-z by-sorting-symbol`, see [below](#the-part-of-the-title-matched-by-the-sorting-symbol)
- the title of the item: `< a-z`, or `< a-z.` for the title with the file extension
- a constant value: `default(zzz)`. Items without any of the metadata are sorted as if they had this value

The rules:
- each cascade step has to be indented deeper than the line before it, at least by one space. A cascade step with the same indentation as the previous step is reported as an error
- the cascade steps go directly below the order line, at folder level and at group level. Empty lines and comments in between are allowed
- only the `by-metadata:` and `by-sorting-symbol` orders can be cascaded. A cascade under e.g. `> modified` is reported as an error
- the order name and the direction in a cascade step are optional. They can be specified, yet they have to be the same as in the order line, e.g. under `> a-z by-metadata: rank` use `> a-z by-metadata: alt-rank`, `> by-metadata: alt-rank`, `sorting: by-metadata: alt-rank` or `> a-z`. The `a-z` and `a-z.` are treated as the same order
- the items are compared in the same way regardless of where their value comes from, as specified by the order line
- a step which always provides a value ends the cascade: the title, `default(...)` alone or `by-metadata:` with `default(...)`. Any cascade step after it would never be used and is reported as an error
- a cascade step starting with `default(` is recognized without the order lexeme, the same as when written as e.g. `< default(zzz)` or `< a-z default(zzz)`

### Cascading the secondary sorting order

An order line can specify two sorting levels, separated by `,`. Each cascade step can also specify two levels and each level is cascaded independently.
To cascade only the secondary level, start the cascade step with `,` (empty primary level):

```yaml
---
sorting-spec: |
  /:files
    < a-z by-metadata: series, > a-z by-metadata: volume
      < by-metadata: collection, > by-metadata: part
        , default(0)
---
```

Notes are sorted by `series` (or by `collection` when missing). Notes with equal values are sorted by `volume` in reverse order, then by `part` when `volume` is missing, and by `0` when both are missing.

### The part of the title matched by the sorting symbol

With `by-sorting-symbol` the value used for sorting is the part of the title matched by the sorting symbol of the group, e.g. by `\d+` or `\[dd-Mmm-yyyy]`.
If the group has no sorting symbol, there is no value, the same as for missing metadata. Hence `by-sorting-symbol` doesn't end a cascade and can be followed by other cascade steps.

For example, to sort notes by the date in the title, and the notes without a date in the title by the date in the `timestamp` metadata, all together:

```yaml
---
sorting-spec: |
  /+ ... \[Mmm-dd-yyyy]
  /+ \[dd-Mmm-yyyy] ...
  /+ with-metadata: timestamp
    > a-z by-sorting-symbol
      > by-metadata: timestamp using-extractor: date(dd/mm/yyyy)
---
```

The notes like `Meeting Mar-05-2024` and `12-Jan-2024 Notes` are sorted by the date in the title, even if they have `timestamp` in metadata.
The notes matched only by `with-metadata: timestamp` are sorted by the `timestamp`. The dates from the title and from the `date(...)` extractor have the same format, hence they are compared correctly.

- `by-sorting-symbol` can be used in the order line and as a cascade step, at both sorting levels, with the same orders as `by-metadata:`: alphabetical, unicode or excel-base26
- with `a-z.` the value includes the file extension
- without a cascade, the items without the matched part go after the others (or before them, for the reverse order)
- `using-extractor:` and `default(...)` can't follow `by-sorting-symbol`. For a fallback value use a `default(...)` cascade step
- the [combined sorting groups](#combining-sorting-groups) share the sorting order, cascade included. The value comes from the sorting symbol of the group which matched the item

> NOTE
>
> In a `sorting-spec: |` YAML entry the indentation is made of spaces, tabs are not allowed by YAML

[🔼 Back To Top](#table-of-contents)
