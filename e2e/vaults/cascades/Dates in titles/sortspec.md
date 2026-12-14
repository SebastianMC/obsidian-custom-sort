---
sorting-spec: |
  // The date from the title, if not matched then from the timestamp metadata
  /+ ... \[Mmm-dd-yyyy]
  /+ \[dd-Mmm-yyyy] ...
  /+ with-metadata: timestamp
    > a-z by-sorting-symbol
      > by-metadata: timestamp using-extractor: date(dd/mm/yyyy)
---

Sorting specification for this folder
