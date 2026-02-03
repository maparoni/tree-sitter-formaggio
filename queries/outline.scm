; Front matter sections
(yaml_front_matter) @context

; Function definitions and major pipeline stages
(function_call
  name: (identifier) @name
  (#match? @name "^(fetch|parse_geojson|parse_json|parse_csv|parse_xml|map|filter|sort|group)$")) @item

; Lambda expressions in map operations
(lambda_expression
  parameter: (identifier) @name) @item

; Pipeline stages
(pipeline_expression) @context