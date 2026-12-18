# Vitest reference

When the tests of the task use Vitest, read this file. The facts in this file apply to Vitest 5. Vitest calls a data-driven test a "`test.for`" or a "`test.each`".

## When you scan the project files

Each of these items shows that the project uses Vitest. One item is sufficient:

- `vitest` in `devDependencies` or `dependencies` of `package.json`.
- A file `vitest.config.ts`, `vitest.config.js`, or `vitest.config.mts`.
- A file `vite.config.ts` or `vite.config.js` with a `test` key.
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

- In an existing test, keep `test.each`. In a new test, do not write `test.each`, because `test.each` gives the test body no test context.
- When a function gives the rows, write `Array.from(rows())`. Vitest accepts only an array. When you give a generator to `test.for`, Vitest runs no row and gives no error.
- Do not write a template-literal table, for example `` test.each`a | b | expected` ``. The test body then gets the type `any`.

## When you name a row

- When a row has 1 field, put the value in the test name with `%s`. For example, write `test.for(['', ' '])('rejects blank %s', ...)`.
- When a row has 2 or more fields, give the row a `name` field. Put `$name` in the test name.
- The test output shows one line for each row, for example `✓ add: two positives`.

## When 2 tests use the same rows

Put the rows in one `const` in the `describe` block of the 2 tests. Each of the 2 tests gives that `const` to `test.for`.

## When you give the rows a type

Write `as const` after the array of the rows. TypeScript then infers the types of the test body from the rows.

## When a row fails

Run only the failed row again. Give its test name from the test output to `-t`, as this command shows:

```sh
npx vitest run path/to/file.test.ts -t 'add: two positives'
```

`-t` reads the test name as a regular expression. Vitest compares this expression with the full test name. The full test name is the names of the `describe` blocks and the test name, with ` > ` between each 2 names. In the `-t` value, escape `(`, `)`, `[`, and `]` with `\`.
