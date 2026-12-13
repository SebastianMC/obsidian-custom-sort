Test vault for the end-to-end tests of the `with-metadata: ... matching: value(...)` syntax (issue #195).

The `Books` folder contains notes with different values of the `status` property and a `sortspec.md`
which groups them by the value. The expected order is verified in `e2e/specs/value-matcher.e2e.ts`.
