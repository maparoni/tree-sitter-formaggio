; YAML Front Matter
(yaml_front_matter) @text.literal

; Comments
(line_comment) @comment.line

; Keywords and operators
"|>" @operator
"->" @operator
"." @operator
":" @operator

; Brackets and delimiters
["(" ")" "[" "]" "{" "}"] @punctuation.bracket
[","] @punctuation.delimiter

; Literals
(string_literal) @string
(template_literal) @string
(number_literal) @constant.numeric
(boolean_literal) @constant.builtin.boolean
(null_literal) @constant.builtin
(color_literal) @constant.other.color

; Built-in functions (Formaggio-specific)
((identifier) @function.builtin
 (#match? @function.builtin "^(fetch|add_header|post_body|refresh_every)$"))

((identifier) @function.builtin
 (#match? @function.builtin "^(parse_geojson|parse_json|parse_csv|parse_xml)$"))

((identifier) @function.builtin
 (#match? @function.builtin "^(filter|sort|group|prefix|map|all)$"))

((identifier) @function.builtin
 (#match? @function.builtin "^(set|add|if|then|else)$"))

; Function calls
(function_call
  name: (identifier) @function)

; Object fields
(object_field
  key: (identifier) @property)

(object_field
  key: (string_literal) @property)

; Lambda parameters
(lambda_expression
  parameter: (identifier) @variable.parameter)

; Regular identifiers
(identifier) @variable

; Binary operators
["+" "-" "*" "/" "==" "!=" "<" "<=" ">" ">=" "&&" "||"] @operator

; Unary operators
["!" "-" "+"] @operator

; Error highlighting for common mistakes
(ERROR) @error