# Jest reference

When the tests of the task use Jest, read this file. The facts in this file apply to Jest 30. Jest calls a data-driven test a "`test.each`".

## When you scan the project files

Each of these items shows that the project uses Jest. One item is sufficient:

- `jest` in `devDependencies` or `dependencies` of `package.json`.
- A `jest` key in `package.json`.
- A file `jest.config.ts`, `jest.config.js`, `jest.config.mjs`, `jest.config.cjs`, or `jest.config.json`.
- A test file that imports from `@jest/globals`.

## When you write a data-driven test

Write `test.each` with an array of object rows, as this example shows:

```ts
const sums = [
  { name: 'two positives', a: 1, b: 2, expected: 3 },
  { name: 'negative and positive', a: -1, b: 2, expected: 1 },
]

test.each(sums)('add: $name', ({ a, b, expected }) => {
  expect(add(a, b)).toBe(expected)
})
```

- In an existing test, keep rows that are arrays, for example `[1, 2, 3]`. In a new test, do not write a row that is an array, because the row then has no `name` field.
- Do not write a template-literal table, for example `` test.each`a | b | expected` ``. TypeScript does not examine the values in a template-literal table.
- When a function gives the rows, write `Array.from(rows())`. Jest accepts only an array, not a generator.

## When you name a row

- When a row has 1 field, put the value in the test name with `%p`. For example, write `test.each(['', ' '])('rejects blank %p', ...)`. `%p` shows a string in quotes, so an empty string also gets a visible row name.
- When a row has 2 or more fields, give the row a `name` field. Put `$name` in the test name.
- Do not put a `%` placeholder and a `$` placeholder in one test name. Jest does not replace a `$` placeholder in a test name that has a `%` placeholder.
- The test output shows one line for each row, for example `✓ add: two positives`.

## When 2 tests use the same rows

Put the rows in one `const` in the `describe` block of the 2 tests. Each of the 2 tests gives that `const` to `test.each`.

## When you give the rows a type

Write each row as an object. TypeScript then infers the types of the test body from the rows. When the type of a row field is not correct, give the `const` of the rows a type, for example `const sums: { name: string; a: number; b: number; expected: number }[] = [...]`.

## When a row fails

Run only the failed row again. Give its test name from the test output to `-t`, as this command shows:

```sh
npx jest path/to/file.test.ts -t 'add: two positives'
```

`-t` reads the test name as a regular expression. Jest compares this expression with the full test name. The full test name is the names of the `describe` blocks and the test name, with a space between each 2 names. In the `-t` value, escape `(`, `)`, `[`, and `]` with `\`.
