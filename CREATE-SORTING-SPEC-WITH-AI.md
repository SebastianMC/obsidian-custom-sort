# Creating sorting specifications with AI

This is a self-contained guide for an AI assistant (a chat or an agent). From it, the assistant writes sorting
specifications for the Obsidian plugin **Custom File Explorer sorting** (`custom-sort`) based on a plain-language
description of the order the user wants.

The guide contains the complete syntax, the rules and the limits. The assistant needs no other document, link or web access.

## Table of contents

1. [How to use this file](#1-how-to-use-this-file)
2. [The mental model](#2-the-mental-model)
3. [Where a specification lives](#3-where-a-specification-lives)
4. [Sections and target-folder:](#4-sections-and-target-folder)
5. [Sorting groups](#5-sorting-groups)
6. [Sorting orders](#6-sorting-orders)
7. [Grouping by metadata: with-metadata:](#7-grouping-by-metadata-with-metadata)
8. [Sorting by metadata: by-metadata:](#8-sorting-by-metadata-by-metadata)
9. [Cascading values](#9-cascading-values)
10. [Sorting by the part of the title: by-sorting-symbol](#10-sorting-by-the-part-of-the-title-by-sorting-symbol)
11. [Rules and limits](#11-rules-and-limits)
12. [Error catalogue](#12-error-catalogue)
13. [Recipes](#13-recipes)
14. [Checklist for the AI before answering](#14-checklist-for-the-ai-before-answering)

---

## 1. How to use this file

**For the human:** give this whole file to the AI chat or agent (paste it, or attach it), then describe in your own words
how the items in your folders should be ordered. For example: _"In my Projects folder show active projects first,
sorted by due date, then the rest alphabetically, and push the Archive folder to the bottom."_
It helps to tell the AI the names of your folders and files, a few example names, and the metadata (properties) you use.
If there are problems after applying the specification (an error is reported or the sorting isn't as desired),
continue in the same chat: paste the error message or describe what's wrong.

**For the AI:**
- Use only the syntax described in this file. Don't invent keywords. If something can't be expressed, say so and offer the closest alternative.
- Ask before writing when the essential facts are unknown: which folder(s), example names of the items, the names and
  the format of the metadata (properties) used, whether folders and files are to be mixed or separated.
  When the facts are not essential, make a reasonable assumption and state it.
- Output a complete, ready to paste YAML front matter block (see [section 3](#3-where-a-specification-lives)),
  tell the user where to put it, and explain each line briefly.
- Go through the [checklist](#14-checklist-for-the-ai-before-answering) before answering.
- The plugin is the final judge: after the user applies the specification, a syntax error is shown in a notice
  with the line number and a problem code. The [error catalogue](#12-error-catalogue) explains each code.
  When the user reports an error or an unexpected order, find the cause using this guide and give the corrected specification.

---

## 2. The mental model

- The plugin changes only the **order of items in the File Explorer** of Obsidian. It never renames, moves or modifies files.
- A **sorting specification** is text written in a small language (described here), stored in the YAML front matter
  of notes under the key `sorting-spec:`.
- The specification consists of **sections**. Each section applies to one or more **target folders**.
- Within a target folder, each item (a file or a direct sub-folder) is assigned to one **sorting group**.
  The groups are checked in the order they are written; the first group that matches takes the item.
  Groups with a **priority** are checked before the others.
- The groups are displayed **in the order they are written** in the specification (top to bottom).
  This is how manual order is achieved: list the names in the desired order.
- Items which don't match any group go to the **"outsiders" group**: by default at the very bottom.
  Its position can be set explicitly with `%` (see [section 5](#5-sorting-groups)).
- Inside each group, items are sorted by the **order** of the group (e.g. `< a-z`, `> modified`).
  A group without its own order uses the folder-level order of the section, and if there is none either, the alphabetical order.
- The order is applied only to the direct children of a target folder. Sub-folders get their own sorting only when
  they are targeted too (directly or via wildcards like `/*`).
- Folders not targeted by any specification keep the standard Obsidian sorting.

---

## 3. Where a specification lives

The specification is the value of the `sorting-spec:` key in the YAML front matter of one of these notes:
- any note named `sortspec` (the file `sortspec.md`) in any folder, the root folder included
- a **folder note**: a note named exactly as its parent folder, e.g. `Projects/Projects.md`
- a note configured in the plugin settings (by name or path), and the index note configured in the settings for folder notes

All specifications found in the vault are combined. The order in which they are found doesn't matter.

**Always use the multi-line YAML syntax `sorting-spec: |`**, followed by the lines of the specification, each indented
by the same number of spaces (two is customary). The front matter has to be at the very top of the note, between two `---` lines:

```yaml
---
sorting-spec: |
  target-folder: Projects
  < a-z
---
```

YAML rules which matter:
- Indentation is made of **spaces only**, tabs are not allowed.
- All lines of the specification have to be indented at least as much as its first line. The indentation beyond
  that is meaningful for the specification (see [section 11](#11-rules-and-limits)).
- Empty lines inside the specification are ignored. They don't start a new section.
- Lines starting with `//` (after the indentation) are comments.
- A one-line form is possible for trivial cases, e.g. `sorting-spec: \< a-z`. The `\<` and `\>` are the variants of `<` and `>`
  which don't conflict with YAML. In case of doubt use the multi-line form.

**Applying a specification:** after creating or changing a specification, the user has to click the plugin's ribbon icon
(or run the command `sort-on`) so that the specification is parsed and applied. A notice confirms the success or shows the error.
Changes in metadata (properties) of notes are also not picked up automatically: re-apply the sorting the same way.

---

## 4. Sections and target-folder:

A section starts with one or more `target-folder:` lines, followed by the sorting instructions for these folders.
The next `target-folder:` line after some sorting instructions starts a new section.

```yaml
---
sorting-spec: |
  target-folder: /
  Projects
  Areas
  Resources
  Archive

  target-folder: Projects
  target-folder: Areas
  > modified

  target-folder: Archive
  > a-z
---
```

- The `target-folder:` can be omitted in the very first section of a `sorting-spec:`. Then the section applies to the folder
  which contains the note with the specification.
- Several `target-folder:` lines in a row apply the same instructions to all these folders.
- A `target-folder:` line can't be indented (it always starts a section at the base indentation).
- The shorter alias of `target-folder:` is `::::`.

### Forms of the target folder

| Form | Meaning |
|---|---|
| `target-folder: /` | the root folder of the vault |
| `target-folder: Projects/2024` | the folder with this exact path (relative to the vault root, no leading `/`) |
| `target-folder: .` | the folder containing the note with this specification |
| `target-folder: ./Drafts` | the sub-folder `Drafts` of the folder containing the note with this specification |
| `target-folder: Books/...` | the folder `Books` and its direct sub-folders (one level down) |
| `target-folder: Books/*` | the folder `Books` and all its sub-folders at any depth |
| `target-folder: /*` | all folders of the vault |
| `target-folder: /...` | the root folder and its direct sub-folders |
| `target-folder: name: Attachments` | every folder named exactly `Attachments`, wherever it is |
| `target-folder: regexp: <regexp>` | every folder whose full path matches the JavaScript regular expression (expert feature) |

Regexp variants (can be combined, in any order, before the expression):
- `for-name:` matches against the folder name instead of the full path: `target-folder: regexp: for-name: ^Archive \d{4}$`
- `debug:` logs the matches to the developer console
- `/!:`, `/!!:`, `/!!!:` set the priority of the regexp among other regexps (`/!!!:` is the highest)

Badly written regexps can freeze Obsidian (catastrophic backtracking). Prefer the other forms.

### When a folder is matched by more than one section

The precedence, from the strongest:
1. the exact path (`target-folder: Projects/2024`)
2. the folder name (`target-folder: name: ...`)
3. the regexp (`target-folder: regexp: ...`), by priority, then in the order of definition
4. the wildcards (`/...` and `/*`): the deeper path wins; at equal depth `/...` wins over `/*`

The same exact path, the same `name:` or the same wildcard path in two sections is an error.

### Excluding folders

`sorting: standard` returns the folder(s) to the standard Obsidian sorting. Typical use: exclude a folder from a wildcard rule:

```yaml
---
sorting-spec: |
  target-folder: /*
  < a-z

  target-folder: Attachments
  target-folder: Daily notes/*
  sorting: standard
---
```

---

## 5. Sorting groups

Each line which is neither a `target-folder:` line, nor an order line (see [section 6](#6-sorting-orders)), nor a comment,
defines a sorting group. Group lines are written at the base indentation. The order of the group (optional) goes in the
next line, **indented deeper** than the group line.

### Matching by name

| Group line | Matches the items whose name ... |
|---|---|
| `Inbox` | is exactly `Inbox` |
| `Focus...` | starts with `Focus` |
| `...draft` | ends with `draft` |
| `Chapter...end` | starts with `Chapter` and ends with `end` |
| `...` | anything: all items not taken by previous groups |

- The name of a note is matched **without** the `.md` extension, the name of any other file without its extension
  (e.g. `photo` for `photo.png`), the name of a folder as it is. To match the full file name with the extension use the
  `/:files.` or `/folders:files.` prefixes (below).
- Matching of plain text is **case-sensitive**. Matching of lines with sorting symbols or `\d` and similar (below) is case-insensitive.
- The `...` wildcard can be used only once in a line. Any characters next to it, spaces included, are literal:
  `Notes ...` requires a space after `Notes`.
- A line which is not recognized as anything else is treated as an exact name. Hence a typo in a keyword silently becomes
  an exact-name group which matches nothing.

### Restricting the group to files or to folders

The prefix goes at the beginning of the group line, followed by a space:

| Prefix | Short form | The group matches |
|---|---|---|
| `/:files` | `/:` | files only |
| `/:files.` | `/:.` | files only, matched by the full name with extension |
| `/folders` | `/` | folders only |
| `/folders:files` | `%` or `/%` | files and folders (the default, for clarity) |
| `/folders:files.` | `/%.` | files and folders, files matched by the full name with extension |

A prefix **alone** (nothing after it) has a special meaning: the outsiders group of that kind,
i.e. the items of that kind which aren't matched by any other group, placed at that position:
- `%` (or `/folders:files`) alone: all items not matched by other groups
- `/:files` alone: all files not matched by other groups
- `/folders` alone: all folders not matched by other groups

Compare: `...` takes every item which reaches it (groups below it get nothing, unless they have a priority),
while `%` collects the leftovers after all other groups, wherever it is written.

```yaml
---
sorting-spec: |
  target-folder: /
  Inbox
  /folders
    < a-z
  /:files
    > modified
  Archive
---
```

Here `Inbox` goes first, then the folders alphabetically, then the files from the most recently modified, and `Archive` at the very bottom.

### Sorting symbols: extracting a number, a date or a word from the name

A sorting symbol in a group line matches a part of the name and the items of the group are then sorted by the value
of that part (by number, by date), when the order of the group is alphabetical (`< a-z`, `> a-z`, which is the default).

| Symbol | Matches | Example name |
|---|---|---|
| `\d+` | a number | `Chapter 12` |
| `\.d+` | a compound number with `.` | `Section 1.2.10` |
| `\-d+` | a compound number with `-` | `Part 3-12` |
| `\R+` | a Roman number (uppercase or lowercase) | `Book XIV` |
| `\.R+` | a compound Roman number with `.` | `iv.vii` |
| `\-R+` | a compound Roman number with `-` | `IV-VII` |
| `\a+` | a word of ASCII letters | `Topic Alpha` |
| `\A+` | a word of letters of any language | `Thema Äpfel` |
| `\[yyyy-mm-dd]` | a date | `2024-03-15 Meeting` |
| `\[yyyy-dd-mm]` | a date | `2024-15-03 Meeting` |
| `\[dd-mm-yyyy]` | a date | `15-03-2024 Meeting` |
| `\[mm-dd-yyyy]` | a date | `03-15-2024 Meeting` |
| `\[dd-Mmm-yyyy]` | a date with an English month abbreviation | `15-Mar-2024 Meeting` |
| `\[Mmm-dd-yyyy]` | a date with an English month abbreviation | `Mar-15-2024 Meeting` |
| `\[dd.mm.yyyy]` | a date with `.` as the separator | `15.03.2024 Meeting` |
| `\[yyyy_mm_dd]` | a date with `_` as the separator | `2024_03_15 Meeting` |
| `\[Mmm dd yyyy]` | a date with a space as the separator | `Mar 15 2024 Meeting` |
| `\[dd.mm.yy]` | a date with a two-digits year | `15.03.24 Meeting` |
| `\[yymmdd]` | a date without a separator | `240315 Meeting` |
| `\[yyyymmdd]` | a date without a separator | `20240315 Meeting` |
| `\[yyyy-Www]` | a week of year, U.S. week numbering | `2024-W11` |
| `\[yyyy-WwwISO]` | a week of year, ISO-8601 week numbering | `2024-W11` |
| `\[yyyy-Www (mm-dd)]` | a week of year with the date of a day in it | `2024-W11 (03-15)` |

Rules:
- At most **one** sorting symbol per line.
- A sorting symbol can't be directly adjacent to the `...` wildcard. Put a separator in between, e.g. a space:
  `... \d+` (correct) instead of `...\d+` (error).
- A sorting symbol can be at the beginning, in the middle (with `...` on one side) or at the end of the line:
  `\d+ ...`, `Chapter \d+ ...`, `... part \d+`, `Week \[yyyy-Www]`.
- ISO dates (`2024-03-15`) also sort correctly as plain text: `> a-z` on names starting with them gives the newest first.
- Date formats in general: the year `yyyy` or `yy`, the month `mm` or `Mmm` (English abbreviation, any letter case), the day `dd`.
  The year goes first or last. The same separator between all components: `-`, `.`, `_`, `/` or a space; or no separator at all,
  then each component has a fixed width (`yyyy` 4 digits, the others 2). Mixed separators (`\[dd.mm-yyyy]`) are not a sorting symbol.
- A two-digits year `yy` is `20yy` for `00`-`69` and `19yy` for `70`-`99`.
- The `/` can't be in file and folder names: don't use it in date sorting symbols, only in the `date(...)` extractor.
- Dates in different formats are converted to one common form, so they sort correctly together, also across groups.
- The week formats (`\[yyyy-Www]`, `\[yyyy-WwwISO]`, `\[yyyy-Www (mm-dd)]`) exist only with the `-` separator.

### Inline wildcards (match only, no sorting by them)

| Symbol | Matches exactly one |
|---|---|
| `\d` or `\[0-9]` | digit |
| `\[0-3]` | digit from 0 to 3 |
| `\C` | uppercase letter (makes the line case-sensitive) |
| `\l` | lowercase letter (makes the line case-sensitive) |

Example: `/folders Notes of \d\d\d\d` matches `Notes of 2022`, not `Notes of 22`. They can be combined with a sorting symbol
in the same line, but not on both sides of the `...` at the same time.

### Priority of groups

The groups are matched in the written order, unless they have a priority. The prefixes `/!`, `/!!`, `/!!!` (the highest)
make the group checked before the groups without a priority. The priority doesn't change where the group is **displayed**:
the display position is still the written position.

```yaml
---
sorting-spec: |
  target-folder: Notes
  /:files ...
    < a-z
  /! /:files Archive...
    > modified
---
```

Without `/!` the files starting with `Archive` would be taken by `/:files ...`. With it, they go to their own group, displayed below.

- The priority prefix goes **before** the type prefix (`/! /:files ...`, not `/:files /! ...`).
- At most one priority prefix per group. Not allowed on a group alone (`/! %` is an error).

### Combining groups

The prefix `/+` on adjacent group lines merges them into one group: their items are displayed together and sorted together.
The order is written only once, after the **last** of the combined lines.

```yaml
---
sorting-spec: |
  /+ Notes \d\d\d\d
  /+ Notes \d\d\d\d-\d\d
    > advanced modified
---
```

- `/+` goes before the type prefix: `/+ /:files Beta`. Priority and combining can be used together: `/! /+ ...`.
- Two separate sets of combined groups directly one after another need a separator group line between them which matches nothing, e.g. `---+---`.

### Hiding items

`/--hide: <exact name with extension>` (short form `--% <name>`) hides a file or a folder from the File Explorer.
The exact name is required (no `...`, no sorting symbols), e.g. `/--hide: sortspec.md` or `--% Attachments`.

### Other special groups

| Group line | Matches |
|---|---|
| `bookmarked:` | items bookmarked in the configured group of the core **Bookmarks** plugin |
| `with-icon:` | items with an icon set by the community plugin **Iconize**, any icon |
| `with-icon: <IconName>` | items with that particular icon (Iconize) |
| `with-metadata: ...` | items by metadata, see [section 7](#7-grouping-by-metadata-with-metadata) |

All of them accept the type, priority and combine prefixes, e.g. `/:files bookmarked:`.

Not supported: `starred:` (the integration with the removed Starred core plugin no longer exists). Such a line would be treated as an exact name.

---

## 6. Sorting orders

An order line consists of a direction and an order name: `< a-z`, `> modified`, `order-asc: created`.

| Direction | Aliases |
|---|---|
| ascending | `<`, `order-asc:`, `\<` (for one-line YAML) |
| descending | `>`, `order-desc:`, `\>` (for one-line YAML) |
| not specified (for orders where it doesn't matter, e.g. `standard`, `files-first`) | `sorting:` |

The direction lexeme has to be followed by a space: `< a-z` (correct), `<a-z` (error).

### Where an order line goes

- **Folder level:** written at the base indentation, in a section, before or between the groups (typically right after the
  `target-folder:` lines). It applies to all groups without their own order and to the outsiders. At most one per section.
- **Group level:** in the line right after the group line, indented deeper. At most one per group.
- An order line can contain two levels separated by `,`: the second one sorts the items equal by the first one.
  E.g. `< a-z by-metadata: series, < a-z by-metadata: volume`. In the second level the direction can also be written after
  the order name: `< a-z, created desc`. Without any direction the second level is ascending.
- When the group order and the secondary order give equal results, the folder-level order is used, then its secondary order,
  then the default alphabetical order.

### The order names

| Order | Ascending `<` | Descending `>` |
|---|---|---|
| `a-z` | natural alphabetical: numbers compared as numbers (`2` before `11`), case-insensitive. The same as the Obsidian "A-Z" | reverse |
| `true a-z` | strictly character by character (`11` before `2`) | reverse |
| `a-z.` / `true a-z.` | as above, comparing the names **with** the file extension (e.g. `.jpg` before `.png` for the same name) | reverse |
| `created` | oldest file first; folders go to the top, alphabetically | newest file first; folders go to the bottom |
| `modified` | least recently modified first; folders to the top, alphabetically | most recently modified first; folders to the bottom |
| `advanced created` | as `created`, folders included: the date of a folder is taken from its direct child files | reverse |
| `advanced modified` | as `modified`, folders included: the date of a folder is taken from its direct child files | reverse |
| `advanced recursive created` | as `advanced created`, but scanning all descendants (slow on large vaults) | reverse |
| `advanced recursive modified` | as `advanced modified`, but scanning all descendants (slow on large vaults) | reverse |
| `vsc-unicode` (alias `unicode-charcode`) | by Unicode code points, like VS Code: uppercase before lowercase | reverse |
| `vsc-unicode-natural` (alias `unicode-charcode-natural`) | by Unicode code points, numbers compared as numbers | reverse |
| `excel-base26` | like Excel column names: `a`...`z`, `aa`...`zz`, `aaa`...`zzz`. Case-insensitive, only the first 3 characters count | reverse |
| `files-first` | files before folders | (same) |
| `folders-first` | folders before files | (same) |
| `by-bookmarks-order` | the order of the items in the configured group of the Bookmarks core plugin | reverse |
| `standard` (alias `ui selected`) | the order currently selected in the Obsidian File Explorer UI | (same) |

- `sorting: standard` at folder level returns the folder to the standard Obsidian sorting (see [section 4](#4-sections-and-target-folder)).
- In a group with a sorting symbol, `< a-z` / `> a-z` (and the default) sort by the value matched by the sorting symbol
  (number, date), then by the name.
- `files-first` / `folders-first` are typically combined with a second level: `< folders-first, < a-z`.
- For the bookmarks: when the Bookmarks integration is enabled in the plugin settings, folders without any specification
  are automatically ordered by bookmarks. An explicit equivalent: `bookmarked:` group with `< by-bookmarks-order`.

---

## 7. Grouping by metadata: with-metadata:

`with-metadata: <name>` groups the notes having the metadata (property) `<name>` in their front matter, whatever its value.
`with-metadata: <name> matching: <matcher>` groups the notes whose metadata value matches.
For folders, the metadata of their folder note is used (`Projects/Alpha/Alpha.md` for the folder `Projects/Alpha`,
or the index note when configured in the settings).

```yaml
---
sorting-spec: |
  target-folder: Books
  with-metadata: status matching: value(reading)
  with-metadata: status matching: value(unread)
  with-metadata: status matching: value(complete)
---
```

- The metadata name can contain spaces: `with-metadata: biblio status matching: value(unread)`.
- `with-metadata:` without a name uses the default name `sort-index-value`.
- Prefixes work as for other groups: `/:files with-metadata: status`, `/! with-metadata: pinned matching: valueB(true)`.
- The matcher has to be the only content after `matching:`: no comments in that line.
- The names of matchers are **case-sensitive**: `valueN(...)` is correct, `valuen(...)` is an error.
- `...` inside a `with-metadata:` line is not a wildcard.

### Single value matchers

| Matcher | Matches if the metadata value is |
|---|---|
| `value(text)` | equal to `text`, case-insensitive, numbers inside compared as numbers (`001` equals `1`) |
| `valueS(text)` | the same as `value(text)` |
| `valueE(text)` | equal to `text`, case-insensitive, compared character by character (`001` is not `1`) |
| `valueD(text:default)` | as `value(text)`; when the metadata is missing or has no value, `default` is used as its value |
| `valueED(text:default)` | as `valueE(text)`, with a default |
| `valueN(5)` | the integer 5; decimals in the metadata are cut off (`5.7` matches `valueN(5)`) |
| `valueF(5.0)` | the number 5.0; the decimal part is required in the spec (`valueF(5)` is an error) |
| `valueB(true)` | the boolean; accepted `true`, `false`, `yes`, `no`, `1`, `0` in any case |

- `value()` matches an empty text `""`. `0` and `false` are regular values.
- Spaces are ignored around numbers and booleans: `valueN( 1000 )`, also `valueN(1e3)`.

### Range matchers

| Matcher | Comparison |
|---|---|
| `range[a,b]` | text, case-insensitive, numbers inside compared as numbers |
| `rangeE[a,b]` | text, character by character |
| `rangeN[1,10]` | integers (decimals in the metadata cut off) |
| `rangeF[1.0,10.0]` | decimal numbers, decimal part required in the spec |

- `[` `]` are inclusive edges, `(` `)` exclusive: `range[123,456)`.
- An empty edge means no limit: `rangeN[20,)`, `range(,m)`.
- For negative numbers use `rangeN` / `rangeF` (in text ranges `-` is just a character).
- Spaces around text range edges are ignored.

### List matchers

For list metadata like `tags` or `aliases` (a single value is treated as a one-element list):

| Matcher | Matches if the list |
|---|---|
| `contains(x)` | contains `x` |
| `containsAny(x,y)` | contains `x` or `y` |
| `containsAll(x,y)` | contains both, in any order |

They have the same variants as `value`: `E`, `D`, `ED`, `N`, `F`, `B`, e.g. `containsE(x)`, `containsAnyD(a,b:inbox)`, `containsAllN(1,2)`.
The `value(...)` and `range...` matchers never match lists. Empty elements are not allowed (`containsAny(a,)` is an error).

### Any non-empty value

`not-empty-value` matches when the metadata exists and has a value. Empty are: no value (`status:`), `""` and `[]`.
`0`, `false` and a text of spaces are not empty.

### Missing values, at a glance

| Metadata in the note | `value(a)` | `valueD(a:a)` | `not-empty-value` | no `matching:` |
|---|---|---|---|---|
| `status: a` | yes | yes | yes | yes |
| `status: 0`, `false`, `""` | no | no | yes, except `""` | yes |
| `status:` (no value) | no | yes (default) | no | yes |
| no `status` at all | no | yes (default) | no | no |
| `status: [a]` (a list) | no | no | yes, except `[]` | yes |

A default value applies also to items which can't have metadata (folders without folder notes, images, canvases).
Use a prefix to restrict such a group: `/:files with-metadata: status matching: valueD(unread:unread)`.

### Special characters in matcher values

- `\` is the escape character: `\` followed by any character gives that character.
- `)` and `\` always have to be escaped: `value(Done \(2024\))`, `value(C:\\notes)`.
- In matchers with a default (`valueD` etc.) the first not escaped `:` separates the default: `valueD(10\:30:none)`.
- In range edges also `,` and `]` have to be escaped, in `containsAny` / `containsAll` also `,`.
- Leading and trailing spaces in text values are significant: `value( a )` matches ` a `.
- In metadata names, `\` is an escape character too: `with-metadata: Smith\, John`.

---

## 8. Sorting by metadata: by-metadata:

`by-metadata: <name>` in an order line sorts by the value of that metadata instead of the name:

```yaml
---
sorting-spec: |
  target-folder: Reading notes
  < a-z by-metadata: Pages
---
```

The full form, with the elements in this exact order (all except `by-metadata:` optional):

`<direction> <order> by-metadata: <name> using-extractor: <extractor> default(<value>)`

- The order has to be one of `a-z`, `a-z.`, `true a-z`, `true a-z.`, `vsc-unicode`, `vsc-unicode-natural`, `excel-base26`
  (or their aliases). Other orders with `by-metadata:` are an error.
- Without the name, the default metadata `sort-index-value` is used: `< a-z by-metadata:`.
- The name can contain spaces. `\` escapes characters in it, e.g. `,` has to be written as `\,`.
- Items without the metadata go **after** the ones with it (before them for `>`), sorted among themselves by the
  next sorting level (secondary order, then folder-level order, then alphabetically).
- Values are compared as text with the given order; numbers inside are compared as numbers for `a-z` (`5` before `10`),
  as text for `true a-z` (`10` before `5`).
- For folders the folder note metadata is used.
- Works at folder level and at group level, at both sorting levels: `< a-z by-metadata: priority, > a-z by-metadata: rating`.

### Extractors

`using-extractor:` takes a date out of the metadata value and converts it to a sortable form, e.g.:
- `date(dd/mm/yyyy)`, e.g. for `created: 15/03/2024`
- `date(mm/dd/yyyy)`, e.g. for `created: 03/15/2024`
- `date(dd.mm.yyyy)`, `date(Mmm dd yyyy)`, `date(dd.mm.yy)`, `date(yymmdd)`, `date(yyyymmdd)`, ...

The date formats are the same as for the date sorting symbols in titles. Differences:
- write the format in lowercase, except `Mmm`: `date(dd/mm/yyyy)`, not `date(DD/MM/YYYY)` (an error)
- with a separator, the day and the month need two digits: `05/03/2024`, not `5/3/2024`
- the first date found anywhere in the value is used; without a separator or with a two-digits year `yy`
  it doesn't match a part of a longer number: `date(dd.mm.yy)` finds no date in `15.03.2024`, use `date(dd.mm.yyyy)`

Example: `> a-z by-metadata: created using-extractor: date(dd/mm/yyyy)`.
Dates in the ISO format (`2024-03-15`) don't need an extractor.

### Default values

`default(<value>)` at the end: items without the metadata (or with no value, e.g. `priority:`) are sorted as if they had this value.

```yaml
---
sorting-spec: |
  order-asc: a-z by-metadata: priority default(5)
---
```

- The default value is treated as a raw metadata value: the extractor is applied to it too, so write it in the metadata's format:
  `> a-z by-metadata: created using-extractor: date(dd/mm/yyyy) default(01/01/2000)`.
- An empty text `""` is a value, the default isn't used for it.
- `default(...)` without a name applies to `sort-index-value`: `< a-z by-metadata: default(5)`.
- The default can't be empty and can't contain `//` (comment). `)` and `\` have to be escaped, and `,` too (as `\,`),
  otherwise `,` separates the sorting levels: `< a-z by-metadata: author default(Smith\, John)`.
- Nothing may follow `default(...)` in its sorting level.
- `default(` is recognized only at the start or after a space: in `by-metadata: mydefault(5)` the whole text is the name.
- The default applies to all items of the group, also to folders without folder notes and to non-note files.

---

## 9. Cascading values

When the metadata used for sorting is missing, the value can come from another source: another metadata, the part of the
title matched by the sorting symbol, the title, or a constant. These fallbacks, called **cascade steps**, are written in the lines
right below the `by-metadata:` (or `by-sorting-symbol`) order line, **each one indented deeper than the line above it** (a staircase):

```yaml
---
sorting-spec: |
  target-folder: Library
  order-asc: a-z by-metadata: title-override
    order-asc: a-z by-metadata: alt-title
      order-asc: a-z
---
```

Each note is sorted by `title-override`; if missing, by `alt-title`; if that is missing too, by its title.
All items are sorted **together** by the value found (a note with `title-override: m` goes between notes titled `Lemon` and `Nectarine`).
This differs from the secondary order after `,`, which only orders items that are equal by the first level.

A cascade step can be:
- another metadata: `< a-z by-metadata: alt-title`, optionally with `using-extractor:` and `default(...)`
- the part of the title matched by the sorting symbol: `< a-z by-sorting-symbol` ([section 10](#10-sorting-by-the-part-of-the-title-by-sorting-symbol))
- the title: `< a-z` (or `< a-z.` for the title with the extension)
- a constant: `default(zzz)` (can be written without the direction and order)

Rules:
- Each step has to be indented **deeper** than the line before it, by at least one space. A step at the same indentation as the previous step is an error.
- Steps go directly below the order line. Empty lines and comments in between are allowed.
- Only `by-metadata:` and `by-sorting-symbol` orders can be cascaded. An indented order line under e.g. `> modified` is an error.
- The direction and the order name in a step are optional; if written, they have to be **the same** as in the order line.
  Under `> a-z by-metadata: rank` write `> a-z by-metadata: alt-rank`, `> by-metadata: alt-rank`, `sorting: by-metadata: alt-rank` or `> a-z`.
  (`a-z` and `a-z.` count as the same order.)
- A step that always gives a value ends the cascade: the title, `default(...)` alone, or `by-metadata:` with `default(...)`.
  Any step after it is an error.
- A step written only as `by-metadata: x` (without a direction) is not recognized; start it with the direction, e.g. `< by-metadata: x`.
  Only `,` and `default(` may start a step without a direction.
- This works at folder level and at group level.

**Important consequence:** an indented order line directly below a folder-level order line is a cascade step, not the order of a group.
Group order lines go below group lines.

### Cascading the secondary level

Each level of a two-level order line is cascaded separately. A step starting with `,` (empty first level) cascades only the second level:

```yaml
---
sorting-spec: |
  /:files
    < a-z by-metadata: series, > a-z by-metadata: volume
      < by-metadata: collection, > by-metadata: part
        , default(0)
---
```

Files are sorted by `series` (or `collection` when missing); within equal values by `volume` descending,
then by `part` when `volume` is missing, then as `0` when both are missing.

---

## 10. Sorting by the part of the title: by-sorting-symbol

`by-sorting-symbol` sorts by the part of the name matched by the sorting symbol of the group (e.g. `\d+`, `\[dd-Mmm-yyyy]`),
compared like a metadata value. A group without a sorting symbol gives no value (like missing metadata),
so `by-sorting-symbol` doesn't end a cascade.

Its main use: put items with the date (or number) in the title and items with the date in the metadata into one combined group, sorted together:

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

- Allowed orders: as for `by-metadata:` (alphabetical, unicode, excel-base26). With `a-z.` the value includes the file extension.
- `using-extractor:` and `default(...)` can't follow `by-sorting-symbol`. For a fallback, add a `default(...)` cascade step.
- Without a cascade, items without the matched part go after the others (before them for `>`).
- Combined groups share the order; the value comes from the sorting symbol of the group that matched the item.
- Dates from title symbols and from the `date(...)` extractor have the same internal format, so they compare correctly with each other.

---

## 11. Rules and limits

Indentation (inside the `sorting-spec: |` text, relative to its first line):
- `target-folder:` lines: base indentation, never indented.
- Group lines: base indentation.
- Folder-level order line: base indentation.
- Group order line: indented deeper than its group line, directly below it.
- Cascade steps: each deeper than the line above.
- Comments (`//`) and empty lines can be anywhere (comments have to keep at least the base indentation).

Other rules:
- One folder-level order per section, one order per group.
- In combined groups (`/+`) only the last one may have an order.
- At most one sorting symbol per group line; not adjacent to `...`; `...` at most once.
- Prefix order in a group line: priority (`/!`) and combine (`/+`) first, then the type prefix (`/:files` etc.), then the pattern.
- `matching:` matchers: case-sensitive names, alone in the rest of the line.
- Metadata-based sorting and grouping is refreshed only when the sorting is re-applied (ribbon icon or `sort-on`).
- The plugin sorts the File Explorer only. It doesn't affect search, graph, Bookmarks view or other views.

Behaviors that often surprise:
- `...` as a group takes everything below it; use `%` for "the rest, wherever written" or give the later groups a priority.
- `Notes ...` (with a space) doesn't match the exact name `Notes`.
- `created` / `modified` don't apply to folders (they're alphabetical, at the top or bottom); use `advanced created` / `advanced modified`.
- An unknown keyword becomes an exact-name group that matches nothing, without an error.
- The `sortspec` note itself is a file in the folder and is sorted with the others; hide it (`/--hide: sortspec.md`) or place it (`sortspec` as an exact name group).

---

## 12. Error catalogue

When the specification is invalid, the plugin shows a notice like:

```text
Parsing custom sorting specification FAILED. Suspending the plugin.
File: Projects/sortspec.md
Specification line #3: "<a-z"
Problem: 6:NoSpaceBetweenAttributeAndValue
Details: Space required after attribute name "<"
```

The line number counts the lines of the `sorting-spec:` value (the first line after `sorting-spec: |` is line 1).

| Code | Name | Typical cause | Fix |
|---|---|---|---|
| 0 | SyntaxError | a line not matching any syntax | check the keyword and the indentation |
| 1 | SyntaxErrorInGroupSpec | `...` used more than once, e.g. `A...B...C` | use `...` once per line |
| 2 | DuplicateSortSpecForSameFolder | the same `target-folder:` path in two sections | merge the sections |
| 3 | DuplicateOrderAttr | two order lines for the same group or section | keep one; a fallback goes in a cascade step (deeper) or after `,` |
| 4 | DanglingOrderAttr | an indented order line with no group above it | un-indent it (folder level) or add the group line |
| 5 | MissingAttributeValue | `target-folder:` or `<` with nothing after | add the value |
| 6 | NoSpaceBetweenAttributeAndValue | `<a-z`, `target-folder:Notes` | add a space after the lexeme |
| 7 | InvalidAttributeValue | unknown order name, `by-metadata:` with `modified`, text after `default(...)`, a cascade under a non-metadata order, an inconsistent cascade step | use the correct order syntax |
| 8 | TargetFolderNestedSpec | an indented `target-folder:` | un-indent it |
| 9 | TooManySortingSymbols | two sorting symbols in a line, e.g. `\d+ ... \d+` | keep one; use `\d` for the others |
| 10 | SortingSymbolAdjacentToWildcard | `...\d+` or `\d+...` | add a separator: `... \d+` |
| 11 | ItemToHideExactNameWithExtRequired | `/--hide:` with nothing after | give the exact name with extension |
| 12 | ItemToHideNoSupportForThreeDots | `/--hide:` with `...` or a sorting symbol | give the exact name |
| 13 | DuplicateWildcardSortSpecForSameFolder | the same wildcard path in two sections | merge the sections |
| 15 | PriorityNotAllowedOnOutsidersGroup | `/! %`, `/! /:files` alone | remove the priority |
| 16 | TooManyPriorityPrefixes | `/! /!! ...` | keep one |
| 17 | CombiningNotAllowedOnOutsidersGroup | `/+ %` | remove `/+` |
| 18 | TooManyCombinePrefixes | `/+ /+ ...` | keep one |
| 20 | OnlyLastCombinedGroupCanSpecifyOrder | an order below a non-last `/+` line | move the order below the last `/+` line |
| 21 | TooManyGroupTypePrefixes | `/:files /folders ...` | keep one |
| 22 | PriorityPrefixAfterGroupTypePrefix | `/:files /! ...` | write `/! /:files ...` |
| 23 | CombinePrefixAfterGroupTypePrefix | `/:files /+ ...` | write `/+ /:files ...` |
| 24 | InlineRegexInPrefixAndSuffix | `\d` etc. on both sides of `...` | keep them on one side |
| 25 | DuplicateByNameSortSpecForFolder | the same `target-folder: name:` twice | merge the sections |
| 26 | EmptyFolderNameToMatch | `target-folder: name:` with no name | add the name |
| 27 | InvalidOrEmptyFolderMatchingRegexp | invalid JavaScript regexp | fix the regexp |
| 28 | UnrecognizedMetadataValueMatcher | unknown or malformed matcher, e.g. `valuen(5)`, `valueF(5)` | use the exact matcher syntax |
| 29 | CascadeStepNotNested | a cascade step not deeper than the previous step | indent it deeper |

Examples of invalid specifications (each followed by the fix):

```yaml invalid:NoSpaceBetweenAttributeAndValue
---
sorting-spec: |
  target-folder: Projects
  <a-z
---
```

```yaml
---
sorting-spec: |
  target-folder: Projects
  < a-z
---
```

```yaml invalid:CascadeStepNotNested
---
sorting-spec: |
  < a-z by-metadata: title-override
    < a-z by-metadata: alt-title
    < a-z
---
```

```yaml
---
sorting-spec: |
  < a-z by-metadata: title-override
    < a-z by-metadata: alt-title
      < a-z
---
```

```yaml invalid:InvalidAttributeValue
---
sorting-spec: |
  > modified
    > a-z by-metadata: updated
---
```

A cascade from metadata to a file date doesn't exist either. To sort the notes with the `updated` metadata by it,
and the other items by the modification date, separate them into groups:

```yaml
---
sorting-spec: |
  with-metadata: updated
    > a-z by-metadata: updated
  %
    > modified
---
```

```yaml invalid:DuplicateOrderAttr
---
sorting-spec: |
  /:files
    < a-z
    > modified
---
```

```yaml
---
sorting-spec: |
  /:files
    < a-z, > modified
---
```

```yaml invalid:SortingSymbolAdjacentToWildcard
---
sorting-spec: |
  Chapter...\d+
---
```

```yaml
---
sorting-spec: |
  Chapter ... \d+
---
```

```yaml invalid:PriorityPrefixAfterGroupTypePrefix
---
sorting-spec: |
  /:files ...
  /:files /! Archive...
---
```

```yaml
---
sorting-spec: |
  /:files ...
  /! /:files Archive...
---
```

```yaml invalid:UnrecognizedMetadataValueMatcher
---
sorting-spec: |
  with-metadata: rating matching: valueF(5)
---
```

```yaml
---
sorting-spec: |
  with-metadata: rating matching: valueF(5.0)
---
```

---

## 13. Recipes

Each recipe: the request in plain language, then the specification.

**1. Reverse alphabetical in this folder, files and folders mixed.**

```yaml
---
sorting-spec: |
  > a-z
---
```

**2. A fixed order of the top-level folders (P.A.R.A.), everything else below, alphabetically.**

```yaml
---
sorting-spec: |
  target-folder: /
  < a-z
  Projects
  Areas
  Resources
  Archive
---
```

**3. Pin a note to the top and push the archive to the bottom; the rest in between.**

```yaml
---
sorting-spec: |
  target-folder: /
  Focus...
  Inbox
  %
    < a-z
  Archive
  sortspec
---
```

**4. Folders first (alphabetically), then notes from the most recently modified.**

```yaml
---
sorting-spec: |
  target-folder: Notes
  /folders
    < a-z
  /:files
    > modified
---
```

**5. The same, shorter: folders first, everything alphabetically.**

```yaml
---
sorting-spec: |
  target-folder: Notes
  < folders-first, < a-z
---
```

**6. The whole vault: newest modified first, folders included.**

```yaml
---
sorting-spec: |
  target-folder: /*
  > advanced modified
---
```

**7. The whole vault alphabetically, but the Journal subtree by newest created, and Attachments untouched.**

```yaml
---
sorting-spec: |
  target-folder: /*
  < a-z

  target-folder: Journal/*
  > created

  target-folder: name: Attachments
  sorting: standard
---
```

**8. Chapters by number in the middle of the name (`Chapter 2 - Intro`, `Chapter 10 - End`), preface first, appendices last.**

```yaml
---
sorting-spec: |
  target-folder: Book
  Preface
  Chapter \d+ ...
    < a-z
  Appendix ...
    < a-z
---
```

**9. Roman-numbered parts at the end of the name (`Part IV`), in numeric order.**

```yaml
---
sorting-spec: |
  target-folder: Book
  ... \R+
    < a-z
---
```

**10. Sections numbered `1.2.10` at the start of the name.**

```yaml
---
sorting-spec: |
  \.d+ ...
    < a-z
---
```

**11. Daily notes named `2024-03-15`, newest first, other notes below.**

```yaml
---
sorting-spec: |
  target-folder: Daily
  /:files \[yyyy-mm-dd]
    > a-z
  %
    < a-z
---
```

**12. Meeting notes with the date at the end, `Standup 15-Mar-2024`, oldest first.**

```yaml
---
sorting-spec: |
  ... \[dd-Mmm-yyyy]
    < a-z
---
```

**13. Weekly notes `2024-W11` (ISO weeks), newest first.**

```yaml
---
sorting-spec: |
  \[yyyy-WwwISO]
    > a-z
---
```

**14. Images grouped by extension: JPGs before PNGs, notes first.**

```yaml
---
sorting-spec: |
  target-folder: Attachments
  /:files. ....md
    < a-z
  /:files. ....jpg
    < a-z
  /:files. ....png
    < a-z
---
```

(`....md` is the wildcard `...` followed by the literal `.md`.)

**15. Books by status: reading, then unread, then completed, each alphabetically.**

```yaml
---
sorting-spec: |
  target-folder: Books
  < a-z
  with-metadata: status matching: value(reading)
  with-metadata: status matching: value(unread)
  with-metadata: status matching: value(complete)
---
```

**16. Tasks: urgent work first, then any urgent, then home or garden, then the rest by due date.**

```yaml
---
sorting-spec: |
  target-folder: Tasks
  with-metadata: tags matching: containsAll(urgent,work)
  with-metadata: tags matching: contains(urgent)
  with-metadata: tags matching: containsAny(home,garden)
  %
    < a-z by-metadata: due
---
```

**17. Notes by `priority` (1 = top), notes without priority treated as 5.**

```yaml
---
sorting-spec: |
  < a-z by-metadata: priority default(5)
---
```

**18. Notes with a high rating (8 or more) first, best first; the rest alphabetically.**

```yaml
---
sorting-spec: |
  with-metadata: rating matching: rangeN[8,)
    > a-z by-metadata: rating
  %
    < a-z
---
```

**19. Sort by the `created` property in the `dd/mm/yyyy` format, newest first; notes without it as if from 2000.**

```yaml
---
sorting-spec: |
  > a-z by-metadata: created using-extractor: date(dd/mm/yyyy) default(01/01/2000)
---
```

**20. Sort by a display title in the metadata, falling back to the note's title.**

```yaml
---
sorting-spec: |
  < a-z by-metadata: display-title
    < a-z
---
```

**21. Sort by `sort-order` metadata, then by `alias-order`, the rest at the end (as `zzz`).**

```yaml
---
sorting-spec: |
  < a-z by-metadata: sort-order
    < a-z by-metadata: alias-order
      default(zzz)
---
```

**22. Series and volumes: by `series`, within a series by `volume`; missing volume as 0.**

```yaml
---
sorting-spec: |
  /:files
    < a-z by-metadata: series, < a-z by-metadata: volume default(0)
---
```

**23. Dates from the title (`2024-03-15 Review`) or from the `timestamp` metadata (`15/03/2024`), all together, newest first.**

```yaml
---
sorting-spec: |
  /+ \[yyyy-mm-dd] ...
  /+ with-metadata: timestamp
    > a-z by-sorting-symbol
      > by-metadata: timestamp using-extractor: date(dd/mm/yyyy)
---
```

Dates from titles and from the `date(...)` extractor share one internal format, hence they compare correctly with each other.
A metadata date without an extractor (e.g. ISO `2024-03-15`) is compared as plain text and doesn't mix reliably with title dates
in one cascade: put such notes in a separate group instead.

**24. Project folders by the `order` property of their folder notes, others after them.**

```yaml
---
sorting-spec: |
  target-folder: Projects
  /folders
    < a-z by-metadata: order
  /:files
    < a-z
---
```

**25. Archived notes (metadata `archived: true`) at the bottom, even if they match other groups.**

```yaml
---
sorting-spec: |
  target-folder: Notes
  Readme
  ...
    < a-z
  /! with-metadata: archived matching: valueB(true)
    < a-z
---
```

**26. Bookmarked items first, in the order of Bookmarks, then the rest by newest modified.**

```yaml
---
sorting-spec: |
  target-folder: Inbox
  bookmarked:
    < by-bookmarks-order
  %
    > modified
---
```

**27. Merge two naming conventions into one sorted group: `Notes 2023` and `Notes 2023-05`.**

```yaml
---
sorting-spec: |
  /+ Notes \d\d\d\d
  /+ Notes \d\d\d\d-\d\d
    > a-z
---
```

**28. Hide the sortspec note and a folder of templates.**

```yaml
---
sorting-spec: |
  target-folder: /
  /--hide: sortspec.md
  /--hide: Templates
  < a-z
---
```

**29. Names in a strict character order (e.g. hex codes `0x01FF`, `0x0200`).**

```yaml
---
sorting-spec: |
  target-folder: Codes
  < true a-z
---
```

**30. Values like Excel columns in the `column` property (`a`, `b`, ..., `z`, `aa`, `ab`).**

```yaml
---
sorting-spec: |
  < excel-base26 by-metadata: column
---
```

**31. Uppercase names before lowercase ones (code-like ordering).**

```yaml
---
sorting-spec: |
  < vsc-unicode
---
```

**32. Several folders, one note with all specifications.**

```yaml
---
sorting-spec: |
  target-folder: /
  Inbox
  Projects
  %
  Archive

  target-folder: Projects/...
  > advanced modified

  target-folder: Archive/*
  > a-z
---
```

**33. Notes with dates in various formats in the titles (`240315 Standup`, `Report 15.03.2024`, `Mar 16 2024 Retro`), all together, newest first.**

```yaml
---
sorting-spec: |
  /+ \[yymmdd] ...
  /+ ... \[dd.mm.yyyy]
  /+ \[Mmm dd yyyy] ...
    > a-z
---
```

**34. Sort by the `published` property in the `dd.mm.yy` format (`published: 15.03.24`), oldest first.**

```yaml
---
sorting-spec: |
  < a-z by-metadata: published using-extractor: date(dd.mm.yy)
---
```

---

## 14. Checklist for the AI before answering

1. Is the YAML front matter complete: `---`, `sorting-spec: |`, the lines indented with spaces, `---`?
2. Is each `target-folder:` correct for the user's folder (exact path from the vault root, `/` for the root, wildcards as needed)?
   Or is the `target-folder:` intentionally omitted (the folder of the note with the spec)?
3. Are the groups in the display order the user wants? Does any `...` group swallow items meant for later groups (use `%` or a priority)?
4. Are the order lines of groups indented deeper than their group lines, and is there at most one order per group and per section?
5. Are the keywords spelled exactly as in this guide (`/:files`, `/folders`, `by-metadata:`, `with-metadata:`, matcher names in the right case)?
6. Are sorting symbols used at most once per line and separated from `...`?
7. For metadata: is the property name exact? Does its format need an extractor? What happens with notes without it (default, cascade, group)?
8. For cascades: is each step deeper than the previous one, with the same direction and order, and nothing after a step which always gives a value?
9. Does any keyword not in this guide appear? (e.g. `starred:` is not supported.)
10. Did you tell the user where to put the note, to click the ribbon icon (or run `sort-on`) to apply it, and what assumptions you made?
