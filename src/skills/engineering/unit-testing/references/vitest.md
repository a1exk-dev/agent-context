# Vitest reference

## Before you use this file

When the tests of the task use Vitest, read this file. The facts in this file apply to Vitest 5. Vitest calls a data-driven test a "`test.for`" or a "`test.each`".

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

- `it.for` is the same function as `test.for`. In a file that uses `it`, write `it.for`. In a file that uses `test`, write `test.for`.
- When a merge or a breach fix rewrites a `test.each` test or an `it.each` test, change that test to `test.for` or `it.for`. In an existing test that the task does not rewrite, keep `test.each`. In a new test, do not write `test.each`, because `test.each` gives the test body no test context.
- When a function gives the rows, write `Array.from(rows())`. Vitest accepts only an array. When you give a generator to `test.for`, Vitest runs no row and gives no error.
- Do not write a template-literal table, for example `` test.each`a | b | expected` ``. Each row field in the test body then gets the type `any`.
- When a test makes a temporary folder, call `onTestFinished` from `vitest` directly after the call that makes the folder. In the function that you give to `onTestFinished`, delete the folder. Vitest runs that function also when the test fails. This example shows the 2 calls:

  ```ts
  const folder = await mkdtemp(join(tmpdir(), 'check-'))
  onTestFinished(() => rm(folder, { recursive: true, force: true }))
  ```

## When you name a row

- When a row has 1 field, put the value in the test name with `%j`. For example, write `test.for(['', ' '])('rejects blank %j', ...)`. `%j` shows the value as JSON, so a string gets quotes. An empty string then also gets a visible row name. `%s` shows an empty string as no text.
- When a row has 2 or more fields, give the row a `name` field. Put `$name` in the test name.
- The test output shows one line for each row, for example `✓ add: two positives`.

## When 2 tests use the same rows

Put the rows in one `const` in the `describe` block of the 2 tests. In each of the 2 tests, give that `const` to `test.for`.

## When you give the rows a type

Write `as const` after the array of the rows. TypeScript then infers the type of each row field in the test body from the rows.

## When a row fails

Run only the failed row again. Give its test name from the test output to `-t`, as this command shows:

```sh
npx vitest run path/to/file.test.ts -t 'add: two positives'
```

Vitest reads the `-t` value as a regular expression, and compares the `-t` value with the full test name. The full test name is the names of the `describe` blocks and the test name, with ` > ` between each 2 names. In the `-t` value, escape `(`, `)`, `[`, and `]` with `\`.
