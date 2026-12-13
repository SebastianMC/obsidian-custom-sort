---
sorting-spec: |
  with-metadata: tags matching: containsAll(urgent,work)
  with-metadata: tags matching: contains(urgent)
  with-metadata: tags matching: containsAny(home,garden)
  // The default applies to all items without tags, also folders w/o folder note and non-markdown files
  with-metadata: tags matching: containsD(inbox:inbox)
---

Sorting specification for this folder
