# Go comments

<!-- cspell:ignore gofmt -->

Read this file before you write or change a comment in Go code. The forms come from these sources:

- Go Doc Comments, https://go.dev/doc/comment: official. It gives the form of a documentation comment.
- Effective Go, https://go.dev/doc/effective_go#commentary: official. It gives the form of a descriptive comment.
- Google Go best practices, https://google.github.io/styleguide/go/best-practices: company guide. It tells which parameters and errors to name.

## When you look for the project style

Go has one official form, and `gofmt` applies it to documentation comments. Do not search the linter configuration for a different form.

## When you write a descriptive comment

```go
// The payment API rejects a second call within 2 seconds.
time.Sleep(2 * time.Second)

// The API returns 200 also for errors, so read "status".
// An empty body is normal for a deleted order.
```

- Use `//` also for 2 or more lines. Do not use `/* */`.

## When you write a documentation comment

Put `//` lines directly above the `package`, `const`, `func`, `type`, or `var` line, with no blank line between them.

```go
// FindOrders returns the open orders of a customer, newest first.
// If states is empty, FindOrders includes all states.
//
// If the customer does not exist, FindOrders returns [ErrCustomerNotFound].
func FindOrders(customerID int, states []State) ([]Order, error)
```

- Start with the name of the item. Write full sentences.
- Go has no tags. Name a parameter, a result, or an error in a sentence.
- For a boolean result, write "reports whether".

## When you apply the Setting `Documentation comments`

- Public code: names that start with a capital letter.
- Full comment: name a parameter only when the parameter is not obvious. Do not list all parameters.
