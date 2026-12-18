# Go reference

When the tests of the task use the Go `testing` package, read this file. The facts in this file apply to Go 1.27. Go calls a data-driven test a "table-driven test".

## When you scan the project files

Each of these items shows that the project uses the Go `testing` package. One item is sufficient:

- A file `go.mod`.
- A file with a name that ends in `_test.go` and that imports `testing`.

## When you write a data-driven test

Write a slice of structs with a `name` field. Call `t.Run` one time for each row, as this example shows:

```go
func TestAdd(t *testing.T) {
	tests := []struct {
		name     string
		a, b     int
		expected int
	}{
		{name: "two positives", a: 1, b: 2, expected: 3},
		{name: "negative and positive", a: -1, b: 2, expected: 1},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := Add(tt.a, tt.b); got != tt.expected {
				t.Errorf("Add(%d, %d) = %d, want %d", tt.a, tt.b, got, tt.expected)
			}
		})
	}
}
```

- The `if` in the example is the assertion. It compares the result with the expected value. It is not a branch on a row field.
- In an existing test, keep a map table with the row name as the key. In a new test, do not write a map table, because Go runs the rows of a map in a random sequence.
- When the `go` line of `go.mod` gives Go 1.22 or later, do not write `tt := tt` in the loop. Go then gives each loop iteration a new variable.
- Do not give the rows through an `iter.Seq` iterator. A slice shows all rows next to the test.

## When you name a row

- When a row has 1 field, write a slice of the values. Give the value to `t.Run` as the row name. For a value that is not a string, give `fmt.Sprint(value)`.
- When a row has 2 or more fields, give the struct a `name` field. Give `tt.name` to `t.Run`.
- The test output shows the test name and the row name with a `/` between them, for example `TestAdd/two_positives`. Go changes each space to `_`. Go shows an empty row name as `#00`.

## When 2 tests use the same rows

Write the 2 tests as 2 `t.Run` calls in one test function. Put the rows in one variable at the start of that test function, as this example shows:

```go
func TestParse(t *testing.T) {
	tests := []struct {
		name  string
		input string
	}{
		{name: "integer", input: "42"},
		{name: "negative number", input: "-7"},
	}
	t.Run("parses the number", func(t *testing.T) {
		for _, tt := range tests {
			t.Run(tt.name, func(t *testing.T) { /* first behavior */ })
		}
	})
	t.Run("formats the number again", func(t *testing.T) {
		for _, tt := range tests {
			t.Run(tt.name, func(t *testing.T) { /* second behavior */ })
		}
	})
}
```

Do not put the rows in a package-level variable, because each file of the package can use a package-level variable.

## When you give the rows a type

Give the slice an anonymous struct type with one field for each value. Write each row with the field names, for example `{name: "two positives", a: 1}`. The compiler then rejects a row with a wrong field type. Do not use `any` as a field type, because the compiler then does not check that field.

## When a row fails

Run only the failed row again. Give its row name to `-run`, as this command shows:

```sh
go test ./path/to/package -run '^TestAdd$/^two_positives$'
```

- In the row name, write `_` in place of each space, as the test output shows.
- A row can be in one of the 2 `t.Run` calls of a test function. For that row, give the test name, the name of the `t.Run` call, and the row name to `-run`. For example, write `-run '^TestParse$/^parses_the_number$/^integer$'`.
- `-run` reads each part between 2 `/` as a regular expression. In the row name, escape `(`, `)`, `[`, `]`, `.`, and `+` with `\`.
