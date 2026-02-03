# Tree-sitter Grammar for Formaggio

A tree-sitter grammar for the Formaggio geospatial data pipeline language, with support for YAML front matter.

## Features

- **YAML Front Matter**: Full support for YAML metadata sections
- **Pipeline Syntax**: Native support for `|>` pipeline operators
- **Function Calls**: Both block syntax `fetch { "url" }` and parentheses syntax `parse_json(...)`
- **Lambda Expressions**: Support for `item -> item |> set(.title) { "value" }` syntax
- **Built-in Functions**: Highlighting for Formaggio-specific functions
- **Literals**: Strings, numbers, colors (`#ff0000`), database references (`$countries`)
- **Collections**: Arrays and object literals with proper bracket matching

## Installation

### For Tree-sitter CLI

```bash
npm install tree-sitter-formaggio
```

### For Zed Editor

1. Clone this repository
2. Build the grammar: `tree-sitter generate`
3. Install the Zed extension from the `zed-formaggio-extension/` directory

## Grammar Structure

The grammar supports the following major constructs:

### YAML Front Matter
```yaml
---
name: "Collection Name"
note: "Description"
schemas:
  field_name:
    title: "Field Title"
    formula: "expression"
---
```

### Pipeline Expressions
```formaggio
fetch { "https://api.example.com/data.json" }
|> add_header("Accept") { "application/json" }
|> parse_json(path: "$.results[*]", location: [[path: "lat", mode: "latitude"]])
|> map { item ->
  item
  |> set(.title) { `name` }
  |> set(.style) { markerColor(marker("📍"), #ff0000) }
}
```

### Built-in Functions

The grammar recognizes these Formaggio-specific functions:

- **Data Sources**: `fetch`, `add_header`, `post_body`, `refresh_every`
- **Parsing**: `parse_geojson`, `parse_json`, `parse_csv`, `parse_xml`
- **Processing**: `filter`, `sort`, `group`, `prefix`, `map`, `all`
- **Transformation**: `set`, `add`, `if`, `then`, `else`
- **Utilities**: `lookup`, `format`, `distance`, `uppercase`, `lowercase`, `join`
- **Styling**: `marker`, `markerColor`, `alpha`, `switch`, `case`, `default`

## File Extensions

- `.formaggio`
- `.🧀` (cheese emoji extension)

## Syntax Highlighting

The grammar provides detailed syntax highlighting for:

- Keywords and operators
- Function names (built-in vs user-defined)
- String and numeric literals
- Property access (`.title`, `.style`, etc.)
- Database references (`$countries`, `$user`)
- Lambda parameters
- Comments (`//`)

## Development

```bash
# Generate the parser
tree-sitter generate

# Run tests
tree-sitter test

# Test on a file
tree-sitter parse example.formaggio
```

## Contributing

This grammar is part of the GeoLogicKit project. Contributions are welcome!

## License

MIT License