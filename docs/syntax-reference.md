# Syntax reference

A compact list of all elements of the sorting specification, each with a short description.
Follow the links for details and examples: the [manual](./manual.md), the [advanced README](./advanced-README.md) and [wildcards.md](./wildcards.md).

> Want an AI chat to write the sorting specification for you? Give it the self-contained
> [CREATE-SORTING-SPEC-WITH-AI.md](../CREATE-SORTING-SPEC-WITH-AI.md) and describe the desired order in your own words.

The syntax is described informally (instead of a formal grammar) to keep it understandable to non-technical persons.

# Table of contents

- [The structure](#the-structure)
- [Sorting specification](#sorting-specification)
- [Section](#section)
- [target-folder:](#target-folder)
- [Comments](#comments)
- [Sorting groups](#sorting-groups)
  - [Matching by name](#matching-by-name)
  - [Group type prefixes and the outsiders](#group-type-prefixes-and-the-outsiders)
  - [Sorting symbols](#sorting-symbols)
  - [Inline wildcards](#inline-wildcards)
  - [Priority, combining, hiding](#priority-combining-hiding)
  - [Special groups](#special-groups)
  - [Metadata value matchers](#metadata-value-matchers)
- [Sorting instructions](#sorting-instructions)
  - [Where they go](#where-they-go)
  - [Supported sorting methods](#supported-sorting-methods)
  - [Two levels of sorting](#two-levels-of-sorting)
  - [Sorting by metadata](#sorting-by-metadata)
  - [Cascading values](#cascading-values)
  - [Sorting by the part of the title matched by the sorting symbol](#sorting-by-the-part-of-the-title-matched-by-the-sorting-symbol)
- [Indentation](#indentation)
- [Alternate tokens](#alternate-tokens)
- [Errors](#errors)

# The structure

![Visual idea of the syntax 1](./svg/syntax-1.svg)

![Visual idea of the syntax 2](./svg/syntax-2.svg)

![Visual idea of the syntax 3](./svg/syntax-3.svg)

![Visual idea of the syntax 4](./svg/syntax-4.svg)

# Sorting specification

- The `sorting specification` is text, typically multi-line, stored in the YAML front matter of notes under the key `sorting-spec:`
  - because indentation matters, use the multi-line YAML syntax `sorting-spec: |`, indented with spaces (YAML doesn't allow tabs)
  - a one-line form is possible for trivial cases, e.g. `sorting-spec: \< a-z`
- The following notes are scanned for `sorting-spec:`:
  - `sortspec` notes (the `sortspec.md` files) in any folder, the root folder included (also `sortspec.md.md` is accepted)
  - folder notes: notes named exactly as their parent folder, e.g. `Inbox/Inbox.md`, with or without any folder notes plugin
  - the note(s) configured in the plugin settings, by name or by path
  - the index notes, when the name of the index note for folder notes is configured in the plugin settings
- All found specifications together make the sorting specification of the vault. The order in which they are found doesn't matter
- The specification consists of one or more [sections](#section)
- Empty lines are ignored. They don't start a new section
- After a change of the specification, click the ribbon icon of the plugin (or use the command `sort-on`) to parse and apply it

```yaml
---
sorting-spec: |
  target-folder: Projects
  < a-z
---
```

# Section

- A section specifies sorting for one or more folders
- It starts with one or more [target-folder:](#target-folder) lines, followed by the [sorting groups](#sorting-groups) and [sorting instructions](#sorting-instructions) for these folders
  - the `target-folder:` is optional in the very first section of a `sorting-spec:`. Then the section applies to the folder containing the note
  - consecutive `target-folder:` lines (empty lines and comments in between are allowed) apply the same sorting to all these folders
  - a `target-folder:` line without any sorting instructions is allowed only at the very end. The default alphabetical order applies then
- A `target-folder:` line after sorting instructions starts a new section

```yaml
---
sorting-spec: |
  target-folder: /
  Projects
  Areas
  Archive

  target-folder: Projects
  target-folder: Areas
  > modified
---
```

# target-folder:

| Form | Applies to |
|---|---|
| `target-folder: /` | the root folder of the vault |
| `target-folder: Some/Path` | the folder with the exact path, relative to the vault root |
| `target-folder: .` | the folder containing the note with the specification |
| `target-folder: ./Sub` | a sub-folder of the folder containing the note with the specification |
| `target-folder: Some/Path/...` | the folder and its direct sub-folders |
| `target-folder: Some/Path/*` | the folder and all its sub-folders at any depth (`/*` = all folders of the vault) |
| `target-folder: name: Some name` | all folders with exactly this name, anywhere in the vault |
| `target-folder: regexp: <regexp>` | all folders whose path matches the regular expression (expert feature, can hurt performance) |

- Modifiers of `regexp:`, in any order before the expression: `for-name:` (match the name, not the path), `debug:` (log matches to the console), `/!:` `/!!:` `/!!!:` (priority among regexps)
- Precedence when a folder is matched by more than one section: the exact path, then `name:`, then `regexp:`, then the wildcards (the deeper path wins, at equal depth `/...` wins over `/*`)
- Duplicate exact paths, names or wildcard paths are reported as errors
- `sorting: standard` returns the target folder(s) to the standard Obsidian sorting, e.g. to exclude them from a wildcard rule

Details: [Options for target-folder: matching](./manual.md#options-for-target-folder-matching), [Excluding folders from custom sorting](./manual.md#excluding-folders-from-custom-sorting)

# Comments

- Lines starting with `//` are ignored
- The comment lines have to keep at least the indentation of the very first line of `sorting-spec: |`, as all other lines (a YAML rule)
- Text after `//` in a sorting instruction line is ignored too. In group lines and `matching:` lines it isn't, put comments in separate lines

# Sorting groups

Each line which is not a `target-folder:`, a sorting instruction or a comment defines a sorting group.
Each item of the folder (a file or a direct sub-folder) goes to the first group which matches it, and the groups are displayed in the order they are written.
Items matched by no group go to the outsiders group, by default at the bottom.

## Matching by name

| Group line | Matches the names |
|---|---|
| `Inbox` | exactly `Inbox` |
| `Focus...` | starting with `Focus` |
| `...ive` | ending with `ive` |
| `A...s` | starting with `A` and ending with `s` |
| `...` | all names (all items which reach this group) |

- Notes and other files are matched by the name without the extension, folders by their name
- Plain text is matched case-sensitively. The `...` can be used only once in a line, the characters next to it (also spaces) are literal
- A line not recognized as any other syntax is treated as an exact name

## Group type prefixes and the outsiders

| Prefix | Alternate | The group matches |
|---|---|---|
| `/:files` | `/:` | only files |
| `/:files.` | `/:.` | only files, matching the name with the extension |
| `/folders` | `/` | only folders |
| `/folders:files` | `%`, `/%` | files and folders (the default) |
| `/folders:files.` | `/%.` | files and folders, matching file names with the extension |

A prefix alone defines the outsiders group of that kind (the items not matched by any other group), displayed at its position:
`%` all of them, `/:files` the files, `/folders` the folders.

## Sorting symbols

A sorting symbol in a group line matches a part of the name. The group is then sorted by the value of that part (with the alphabetical order, also the default).

| Symbol | Matches |
|---|---|
| `\d+`, `\.d+`, `\-d+` | a number, a compound number with `.` or `-` (e.g. `1.2.10`) |
| `\R+`, `\.R+`, `\-R+` | a Roman number, a compound Roman number with `.` or `-` |
| `\a+`, `\A+` | a word of ASCII letters, a word of letters in any language |
| `\[yyyy-mm-dd]`, `\[yyyy-dd-mm]`, `\[dd-mm-yyyy]`, `\[mm-dd-yyyy]` | a date |
| `\[dd-Mmm-yyyy]`, `\[Mmm-dd-yyyy]` | a date with an English month abbreviation, e.g. `15-Mar-2024` |
| `\[dd.mm.yyyy]`, `\[yyyy_mm_dd]`, `\[Mmm dd yyyy]`, `\[dd.mm.yy]`, ... | a date with another separator (`-` `.` `_` `/` space) or with a two-digits year `yy` |
| `\[yymmdd]`, `\[yyyymmdd]`, `\[ddMmmyy]`, ... | a date without a separator, fixed width components, e.g. `240315` |
| `\[yyyy-Www]`, `\[yyyy-WwwISO]`, `\[yyyy-Www (mm-dd)]` | a week of year (U.S. or ISO numbering), optionally with the date of a day |

- At most one sorting symbol per line
- A sorting symbol must not be directly adjacent to `...`: write `... \d+`, not `...\d+`
- Matching of lines with sorting symbols is case-insensitive
- Date formats: year `yyyy` or `yy` (`00`-`69` is `20yy`, `70`-`99` is `19yy`), month `mm` or `Mmm`, day `dd`;
  the year first or last; the same separator `-` `.` `_` `/` or space between all components, or no separator at all.
  Dates in different formats are sorted correctly together. Details in the [manual](manual.md#dates-in-titles-and-in-metadata)

```yaml
---
sorting-spec: |
  target-folder: Book
  Preface
  Chapter \d+ ...
    < a-z
  ... \R+
    < a-z
---
```

## Inline wildcards

Match exactly one character, no sorting by them: `\d` or `\[0-9]` a digit, `\[0-3]` a digit from 0 to 3, `\C` an uppercase letter, `\l` a lowercase letter.
`\C` and `\l` make the matching case-sensitive. They can't be used on both sides of `...`.

## Priority, combining, hiding

- `/!`, `/!!`, `/!!!` (the highest): the group is matched before the groups without priority. It is still displayed at its position. Example: `/! /:files Archive...`
- `/+`: combine adjacent groups into one, sorted together. The sorting instruction goes below the last of them
- The priority and combine prefixes go before the group type prefix: `/! /+ /:files Beta`
- `/--hide: <name.ext>`, alternate `--% <name.ext>`: hide the item with this exact name (files with the extension)

Details: [Priorities of sorting groups](./manual.md#priorities-of-sorting-groups), [Combining sorting groups](./manual.md#combining-sorting-groups)

## Special groups

| Group line | Matches |
|---|---|
| `bookmarked:` | items bookmarked in the Bookmarks core plugin (the group set in the plugin settings) |
| `with-icon:` | items with any icon of the Iconize plugin |
| `with-icon: <icon name>` | items with that icon |
| `with-metadata: <name>` | notes having the metadata, whatever its value (folders: via their folder notes) |
| `with-metadata: <name> matching: <matcher>` | notes whose metadata value matches, see [below](#metadata-value-matchers) |
| `with-metadata:` | as above, for the default metadata `sort-index-value` |

All of them accept the prefixes, e.g. `/:files with-metadata: status`.

## Metadata value matchers

The matcher has to be the only text after `matching:`. The names of matchers are case-sensitive.

| Matcher | Matches |
|---|---|
| `value(x)`, `valueS(x)` | the text, case-insensitive, numbers inside compared as numbers |
| `valueE(x)` | the text, case-insensitive, true alphabetical |
| `valueD(x:default)`, `valueED(x:default)` | as above, `default` is used for missing or empty metadata |
| `valueN(5)`, `valueF(5.0)`, `valueB(true)` | an integer, a decimal number, a boolean |
| `range[a,b]`, `rangeE[a,b]`, `rangeN[1,10]`, `rangeF[1.0,10.0]` | a range; `[ ]` inclusive, `( )` exclusive, empty edge = no limit |
| `contains(x)`, `containsAny(x,y)`, `containsAll(x,y)` | lists, with the same `E`, `D`, `ED`, `N`, `F`, `B` variants |
| `not-empty-value` | any value except none, `""` and `[]` |

`\` is the escape character in values and in metadata names: `)` and `\` have to be escaped, in some places also `:` and `,`.

Details: [Grouping by metadata values](./manual.md#grouping-by-metadata-values)

```yaml
---
sorting-spec: |
  target-folder: Books
  with-metadata: status matching: value(reading)
  with-metadata: tags matching: containsAny(fiction,poetry)
  with-metadata: rating matching: rangeN[8,)
---
```

# Sorting instructions

## Where they go

- **folder level**: at the base indentation, anywhere in the section. It applies to the groups without their own sorting instruction. At most one per section
- **group level**: in the line directly below the group line, indented deeper. At most one per group (in combined groups only the last one)
- When the group level sorting gives equal results, the folder level sorting is used, then the alphabetical order

## Supported sorting methods

The direction `<` (ascending) or `>` (descending) followed by the name of the order, e.g. `< a-z`, `> modified`.

| Order | Description |
|---|---|
| `a-z` | alphabetical, natural: numbers compared as numbers (`2` before `11`) |
| `true a-z` | true alphabetical: character by character (`11` before `2`) |
| `a-z.`, `true a-z.` | as above, comparing the names with the file extension |
| `created`, `modified` | by the file dates. Folders are not dated: they go first (`<`) or last (`>`), alphabetically |
| `advanced created`, `advanced modified` | as above, also for folders: their dates come from their direct child files |
| `advanced recursive created`, `advanced recursive modified` | as above, scanning all the descendants of folders. Use with care in large vaults |
| `vsc-unicode` | by Unicode code points, e.g. uppercase before lowercase |
| `vsc-unicode-natural` | by Unicode code points, numbers compared as numbers |
| `excel-base26` | like Excel column names: `a`...`z`, `aa`...`zz`, `aaa`...`zzz`. Case-insensitive, only the first 3 characters matter |
| `files-first`, `folders-first` | files before folders or vice versa, the direction doesn't matter |
| `by-bookmarks-order` | the order of items in the Bookmarks core plugin |
| `standard`, `ui selected` | the order selected in the Obsidian UI. At folder level `sorting: standard` returns the folder to the standard Obsidian sorting |

Details: [Alphabetical, Natural and True Alphabetical sorting orders](./advanced-README.md#alphabetical-natural-and-true-alphabetical-sorting-orders)

## Two levels of sorting

A `,` separates two levels of sorting: the second one sorts the items equal by the first one.
In the second level the direction can also go after the order name (`asc`, `desc`, `order-asc`, `order-desc`), or be omitted (ascending).
Combining the folder level and the group level this gives up to 4 levels.

```yaml
---
sorting-spec: |
  target-folder: Notes
  < folders-first, < a-z
  /:files
    > a-z by-metadata: priority, modified desc
---
```

## Sorting by metadata

| Element | Description |
|---|---|
| `by-metadata: <name>` | sort by the value of the metadata instead of the name. Without the name: `sort-index-value` |
| `using-extractor: date(<format>)`, e.g. `date(dd/mm/yyyy)`, `date(yyyy-mm-dd)`, `date(dd.mm.yy)`, `date(yymmdd)` | use the date from the metadata value. The same date formats as for the date sorting symbols, in lowercase (except `Mmm`) |
| `default(<value>)` | the value for items without the metadata (or without a value) |

- The elements go in this order: `< a-z by-metadata: <name> using-extractor: <extractor> default(<value>)`. Only `by-metadata:` is required
- Supported orders: `a-z`, `a-z.`, `true a-z`, `true a-z.`, `vsc-unicode`, `vsc-unicode-natural`, `excel-base26`
- Items without the metadata (and without a default) go after the others (before them for `>`)
- For folders, the metadata of their folder notes is used
- A `,` in the default value or in the metadata name has to be escaped as `\,`

Details: [Default values for sorting by metadata](./manual.md#default-values-for-sorting-by-metadata), [Example 14 of advanced README](./advanced-README.md#example-14-grouping-and-sorting-by-metadata-value)

## Cascading values

Fallback values for `by-metadata:` (and `by-sorting-symbol`) in the lines below the sorting instruction, each line indented deeper than the line above.
A step can be another `by-metadata:`, `by-sorting-symbol`, the title (`< a-z`) or `default(<value>)`.
The direction and the order name of a step are optional, if given they have to be the same as in the sorting instruction.
A step starting with `,` cascades only the second level.

```yaml
---
sorting-spec: |
  < a-z by-metadata: title-override
    < a-z by-metadata: alt-title
      < a-z
---
```

Details: [Cascading values for sorting by metadata](./manual.md#cascading-values-for-sorting-by-metadata)

## Sorting by the part of the title matched by the sorting symbol

`by-sorting-symbol` sorts by the part of the name matched by the sorting symbol of the group, e.g. `> a-z by-sorting-symbol`.
Mostly useful in combined groups and in cascades with `by-metadata:`.

Details: [The part of the title matched by the sorting symbol](./manual.md#the-part-of-the-title-matched-by-the-sorting-symbol)

# Indentation

Relative to the very first line of `sorting-spec: |`:
- `target-folder:` lines, group lines and folder level sorting instructions: not indented
- group level sorting instructions: indented deeper than the group line above
- cascade steps: each indented deeper than the line above

For practical notes and examples see [wildcards.md](./wildcards.md#indentation-matters).

# Alternate tokens

| Token | Alternates | Example |
|---|---|---|
| `target-folder:` | `::::` | `:::: /` |
| `order-asc:` | `<`, `\<` | `< modified` |
| `order-desc:` | `>`, `\>` | `> a-z` |
| (no direction) | `sorting:` | `sorting: standard` |
| `/:files` | `/:` | `/: Chapter \.d+ ...` |
| `/:files.` | `/:.` | `/:. ... \-D+.md` |
| `/folders` | `/` | `/ Archive...` |
| `/folders:files` | `%`, `/%` | `% Chapter...` |
| `/folders:files.` | `/%.` | `/%. ...md` |
| `/--hide:` | `--%` | `--% sortspec.md` |
| `vsc-unicode` | `unicode-charcode` | `< unicode-charcode` |
| `vsc-unicode-natural` | `unicode-charcode-natural` | `< unicode-charcode-natural` |
| `standard` | `ui selected` | `sorting: ui selected` |

The `\<` and `\>` allow one-line YAML entries like `sorting-spec: \< a-z`.

# Errors

A syntax error is reported in a notice and in the developer console, with the file, the line number, the problem code and details.
The plugin is suspended until the specification is fixed. The list of problem codes with causes and fixes is in the
[error catalogue of CREATE-SORTING-SPEC-WITH-AI.md](../CREATE-SORTING-SPEC-WITH-AI.md#12-error-catalogue).
