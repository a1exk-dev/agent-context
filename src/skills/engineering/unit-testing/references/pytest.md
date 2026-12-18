# pytest reference

When the tests of the task use pytest, read this file. The facts in this file apply to pytest 9. pytest calls a data-driven test a "parametrized test".

## When you scan the project files

Each of these items shows that the project uses pytest. One item is sufficient:

- `pytest` in the dependencies of `pyproject.toml`, `requirements.txt`, or `setup.cfg`.
- A section `[tool.pytest.ini_options]` or `[tool.pytest]` in `pyproject.toml`.
- A file `pytest.ini` or `conftest.py`.
- A test file that imports `pytest`.

## When you write a data-driven test

Write `@pytest.mark.parametrize` with a list of `pytest.param` rows. Give each row a row name in the `id=` argument of `pytest.param`, as this example shows:

```python
@pytest.mark.parametrize(
    ("a", "b", "expected"),
    [
        pytest.param(1, 2, 3, id="two positives"),
        pytest.param(-1, 2, 1, id="negative and positive"),
    ],
)
def test_add(a: int, b: int, expected: int) -> None:
    assert add(a, b) == expected
```

- Do not give the rows through a generator, an iterator, or a function that yields. pytest 9.1 deprecates these rows, because pytest reads them only one time. When a function gives the rows, write `list(rows())`.
- When an existing test has tuple rows and `ids=[...]`, keep the tuple rows and `ids=[...]`. In a new test, do not write `ids=[...]`, because the row names are then far from their rows.
- In a new test, do not write tuple rows with 2 or more fields and no `id`. pytest then makes row names such as `a0-b0-expected0`.
- Do not write `pytest_generate_tests` or a `pytestmark` that parametrizes the module. The rows are then not next to the test.

## When you name a row

- When a row has 1 field and the value is a number, a string, a boolean, or `None`, write the value alone. pytest uses the value as the row name, for example `@pytest.mark.parametrize("text", ["", " "])`.
- When a row has 2 or more fields, write `pytest.param(..., id="...")`.
- The test output shows the row name in brackets after the test name, for example `test_add[two positives]`.

## When 2 tests use the same rows

Put the rows in one list variable in the test class of the 2 tests, above the 2 tests. Give that variable to the `@pytest.mark.parametrize` of each test, as this example shows:

```python
class TestParse:
    NUMBERS = [
        pytest.param("42", 42, id="integer"),
        pytest.param("-7", -7, id="negative number"),
    ]

    @pytest.mark.parametrize(("text", "expected"), NUMBERS)
    def test_parses_the_number(self, text: str, expected: int) -> None: ...

    @pytest.mark.parametrize(("text", "expected"), NUMBERS)
    def test_formats_the_number_again(self, text: str, expected: int) -> None: ...
```

When the 2 tests are functions outside a class, put the list variable directly above the 2 tests in their test file.

## When you give the rows a type

pytest does not compare the types of the values with the parameters of the test function. pytest checks only the parameter names and the number of values in each row. Give each parameter of the test function a type hint, as the example shows. The type hint tells the reader the type of each field.

## When a row fails

Run only the failed row again. Give its node ID to `pytest`, as this command shows:

```sh
pytest 'tests/test_calc.py::test_add[two positives]'
```

- For a test in a class, write the class name between the file and the test name, for example `tests/test_parse.py::TestParse::test_parses_the_number[integer]`.
- To see the node ID of each row, run `pytest --collect-only -q`.

## When the project uses an older version

pytest 8 and older accept a generator for the rows and give no warning. Also in these versions, write a list, not a generator. A generator gives its rows only one time. A second test with the same generator then runs no rows.
