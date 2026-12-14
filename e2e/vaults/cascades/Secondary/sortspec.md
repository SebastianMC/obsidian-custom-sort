---
sorting-spec: |
  // The secondary level only is cascaded: volume, then part, then 0
  /:files ...
    < a-z by-metadata: series, > a-z by-metadata: volume
      , > by-metadata: part
        , default(0)
---

Sorting specification for this folder
