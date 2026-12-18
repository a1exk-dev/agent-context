# PHPUnit reference

When the tests of the task use PHPUnit, read this file. The facts in this file apply to PHPUnit 13. PHPUnit calls a row a "data set". PHPUnit also uses the term "data provider", for a method that gives the rows.

## When you scan the project files

Each of these items shows that the project uses PHPUnit. One item is sufficient:

- `phpunit/phpunit` in `require-dev` of `composer.json`.
- A file `phpunit.xml` or `phpunit.xml.dist`.
- A test class that extends `PHPUnit\Framework\TestCase`.

## When you write a data-driven test

Write a data provider that returns a `Generator`. To connect the data provider to the test method, put `#[DataProvider]` on the test method, as this example shows:

```php
use Generator;
use PHPUnit\Framework\Attributes\DataProvider;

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

- Make the data provider `public` and `static`. PHPUnit accepts no other data provider. Do not start its name with `test`, because PHPUnit then warns that the data provider is also a test method.
- In an existing test, keep a data provider that returns an array. In a new data provider, write `yield`, because PHP projects use `yield` rows the most.
- In an existing test, keep `#[TestWith]` and `#[TestWithJson]`. In a new test, do not write these attributes, because the test then has a second form for its rows.
- Do not write `#[DataProviderExternal]`, because the rows then are not in the test class.
- Do not make a mock in a data provider. PHPUnit runs each data provider before `setUp()`, so a data provider cannot use the test object.

## When you name a row

- Give each row a string key: `yield '<row name>' => [...]`. Do this also for a row with 1 field, because PHPUnit shows a row without a string key only as a number, for example `testAdd#0`.
- The test output shows `testAdd@two positives`. A failure shows `testAdd@two positives with data (1, 2, 3)`.

## When 2 tests use the same rows

Give the name of the same data provider to `#[DataProvider]` of each test method. Keep the 2 test methods in one test class.

## When you give the rows a type

- Give each parameter of the test method a type. PHPUnit then gives a `TypeError` for a row with a value of a different scalar type.
- Do not set `validateArgumentCount` to `false`. With the default value `true`, PHPUnit warns when a row has more values than the test method has parameters.

## When a row fails

Run only the failed row again with its row name, as this command shows:

```sh
vendor/bin/phpunit --filter 'testAdd@two positives'
```

`--filter` reads the text after `@` as a regular expression, and ignores the case of the letters. In the `--filter` value, escape each special character of a regular expression in the row name with `\`, for example `.`, `*`, `(`, and `[`. Do not change the row name in the data provider.
