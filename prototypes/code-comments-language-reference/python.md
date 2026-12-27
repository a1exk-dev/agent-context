# Python comments

<!-- cspell:ignore pyproject numpy -->

Read this file before you write or change a comment in Python code. The forms come from these sources:

- PEP 8, https://peps.python.org/pep-0008/#comments: official. It gives the form of a descriptive comment.
- PEP 257, https://peps.python.org/pep-0257/: official. It gives the form of a docstring, but no layout for parameters.
- Google Python Style Guide, https://google.github.io/styleguide/pyguide.html: company guide. It gives the layout for parameters.

## When you look for the project style

Read `ruff.toml`, `.ruff.toml`, `pyproject.toml`, and `setup.cfg`. The key `convention` shows the docstring layout: `google`, `numpy`, or `pep257`.

## When you write a descriptive comment

```python
# The payment API rejects a second call within 2 seconds.
time.sleep(2)

# The API returns 200 also for errors, so read "status".
# An empty body is normal for a deleted order.

width = width + 1  # The border has 1 column.
```

- Python has only `#` comments. Do not use a string as a comment.
- Put 2 spaces before a `#` that is on a code line.

## When you write a documentation comment

Make the docstring the first statement of the module, class, function, or method. Always use `"""`.

```python
def find_orders(customer_id: int, states: list[str]) -> list[Order]:
    """Find the open orders of a customer.

    Args:
        customer_id: ID from the billing system, not from the shop.
        states: Order states to include. An empty list means all states.

    Returns:
        The orders, newest first.

    Raises:
        CustomerNotFoundError: The customer does not exist.
    """
```

- When the summary is sufficient, write one line: `"""Close the handle."""`.
- Write a type in the docstring only when the code has no annotation.
- Write no `Returns:` section for a function that returns only `None`.

## When you apply the Setting `Documentation comments`

- Public code: names with no underscore at the start.
- Full comment: a parameter with a clear name and type gets a short description, for example `url: The page to read.`
- `useful`: when one parameter needs a line, give each parameter of that function a line. The Google layout lists all parameters or none.
