# PHPUnit reference

<!-- cspell:ignore phpunit pytest -->

Read this file when the tests of the task use PHPUnit. The facts in this file apply to PHPUnit 13. PHPUnit calls the source of the rows a "data provider".

## When you scan the project files

Each of these items shows that the project uses PHPUnit:

- `phpunit/phpunit` in `require-dev` of `composer.json`.
- A file `phpunit.xml` or `phpunit.xml.dist`.
- A test class that extends `PHPUnit\Framework\TestCase`.

## When you write a data-driven test

Write a data provider that returns a `Generator`. Connect the data provider to the test method with `#[DataProvider]`, as this example shows:

```php
#[DataProvider('sums')]
public function testAdd(int $a, int $b, int $expected): void
{
    $this->assertSame($expected, add($a, $b));
}

public static function sums(): Generator
{
    yield 'two positives' => [1, 2, 3];
    yield 'negative and positive' => [-1, 2, 1];
}
```

- Make the data provider `public` and `static`. Do not start its name with `test`. PHPUnit does not accept a different data provider.
- Keep `#[TestWith]` in existing tests, but do not write `#[TestWith]` in a new test.
- Do not write `#[DataProviderExternal]`, because the rows stay in the test class.
- Do not make a mock in a data provider. PHPUnit runs each data provider before `setUp()`, so a data provider cannot use the test object.

## When you name a row

- Give each row a string key: `yield '<row name>' => [...]`. Do this also for a row with 1 field, because PHPUnit shows an integer key only as `#0`.
- The test output shows `testAdd@two positives`. A failure shows `testAdd@two positives with data (1, 2, 4)`.

## When 2 tests use the same rows

Give the name of the same data provider to `#[DataProvider]` of each test method. The 2 test methods stay in one test class.

## When you give the rows a type

- Give each parameter of the test method a type. PHPUnit then gives a `TypeError` for a row with a value of a different scalar type.
- Do not set `validateArgumentCount` to `false`. PHPUnit then warns when a row has more values than the test method has parameters.

## When a row fails

Run the failed row again with its row name, as this command shows:

```sh
vendor/bin/phpunit --filter 'testAdd@two positives'
```

`--filter` reads the text after `@` as a regular expression, and ignores the case of the letters.

