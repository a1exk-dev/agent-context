# PHP comments

<!-- cspell:ignore phpcs phpdoc -->

Read this file before you write or change a comment in PHP code. The forms come from these sources:

- PSR-5, https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc.md: draft. It gives the form of a docblock.
- PSR-19, https://github.com/php-fig/fig-standards/blob/master/proposed/phpdoc-tags.md: draft. It gives the tags.
- WordPress PHP documentation standards, https://developer.wordpress.org/coding-standards/inline-documentation-standards/php/: guide of one project. It gives the form of a descriptive comment with 2 or more lines.

## When you look for the project style

Read `phpcs.xml`, `phpcs.xml.dist`, `.php-cs-fixer.php`, and `.php-cs-fixer.dist.php`. The rules with `phpdoc` in the name and the `Commenting` sniffs show the form of a docblock.

## When you write a descriptive comment

```php
// The payment API rejects a second call within 2 seconds.
sleep(2);

/*
 * The API returns 200 also for errors, so read "status".
 * An empty body is normal for a deleted order.
 */
```

- Do not open a descriptive comment with `/**`. Tools read `/**` as a docblock.
- Do not use `#` for a new comment.

## When you write a documentation comment

Put a docblock directly above the class, function, property, or constant. Put the docblock above the attributes.

```php
/**
 * Finds the open orders of a customer.
 *
 * @param list<string> $states Order states to include. An empty list means all states.
 *
 * @return list<Order> Newest order first.
 *
 * @throws CustomerNotFound When the customer does not exist.
 */
public function findOrders(int $customerId, array $states = []): array
```

- Open with `/**`, not with `/***`. A docblock with 3 asterisks is not a docblock.
- Give the summary first, then the description, then the tags.
- Write a type in each `@param` tag.
- For a property, use `@var`.
- Write no `@return` tag for a constructor or for a function that returns nothing.

## When you apply the Setting `Documentation comments`

- Public code: `public` and `protected` items.
- Full comment: a parameter with a clear name and type gets only the type and the name, for example `@param int $customerId`.
- `off`: when a tool such as PHPStan reads a type that PHP cannot give, write only the type, for example `@param list<string> $states`.
