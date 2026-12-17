# Vitest reference

Read this file when the tests of the task use Vitest. The facts in this file apply to Vitest 5. Vitest calls a data-driven test a "`test.for`" or a "`test.each`".

## When you scan the project files

Each of these items shows that the project uses Vitest:

- `vitest` in `devDependencies` or `dependencies` of `package.json`.
- A file `vitest.config.ts`, `vitest.config.js`, or `vitest.config.mts`.
- A file `vite.config.*` with a `test` key.
- A test file that imports from `vitest`.

## When you write a data-driven test

Write `test.for` with object rows, as this example shows:

```ts
const sums = [
  { name: 'two positives', a: 1, b: 2, expected: 3 },
  { name: 'negative and positive', a: -1, b: 2, expected: 1 },
] as const

test.for(sums)('add: $name', ({ a, b, expected }) => {
  expect(add(a, b)).toBe(expected)
})
```

- Keep `test.each` in existing tests, but do not write `test.each` in a new test. `test.each` gives the test body no `TestContext`.
- Do not write a template-literal table, for example `a | b | expected`. The test body then gets the type `any`.

## When you name a row

- When a row has 1 field, put the value in the test name with `%s`. For example, write `test.for(['', ' '])('rejects blank %s', ...)`.
- When a row has 2 or more fields, give the row a `name` field. Put `$name` in the test name.
- The test output shows one line for each row, for example `✓ add: two positives`.

## When 2 tests use the same rows

- Put the rows in one `const` in the `describe` block. 2 tests of that `describe` block can use the same `const`.
- When a function gives the rows, write `Array.from(rows())`. Vitest accepts only an array, not a generator.

## When you give the rows a type

Keep `as const`, or give the table a type. TypeScript then infers the types of the test body from the rows.

## When a row fails

Run the failed row again with its row name, as this command shows:

```sh
npx vitest run path/to/file.test.ts -t 'add: two positives'
```

`-t` reads the row name as a regular expression. In the row name, escape `(`, `)`, `[`, and `]`.

