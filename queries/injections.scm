; YAML injection for front matter
((yaml_front_matter) @injection.content
 (#set! injection.language "yaml")
 (#set! injection.include-children))

; String literals that might contain expressions
((string_literal) @injection.content
 (#match? @injection.content "^['\"`].*\\$\\{.*\\}.*['\"`]$")
 (#set! injection.language "javascript"))

; Template literals with expressions
((string_literal) @injection.content
 (#match? @injection.content "^`.*`$")
 (#set! injection.language "javascript"))