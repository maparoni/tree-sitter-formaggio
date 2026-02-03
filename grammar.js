/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'formaggio',

  externals: $ => [
    $._yaml_content,
    $._expression_content,
  ],

  extras: $ => [
    /\s+/,
    $.line_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => seq(
      optional($.yaml_front_matter),
      optional($.body),
    ),

    // ─── YAML Front Matter ────────────────────────────────────────────
    yaml_front_matter: $ => seq(
      '---',
      optional($._yaml_content),
      '---',
    ),

    // ─── Body ─────────────────────────────────────────────────────────
    // The body is a flat sequence of statements and section headers.
    // Sections are not nested — a section_header just marks a boundary.
    body: $ => repeat1(choice(
      $.section_header,
      $.directive,
      $._statement,
    )),

    // ─── Sections ─────────────────────────────────────────────────────
    section_header: $ => token(seq(
      '###',
      /[^\n]*/,
    )),

    // ─── Directives ──────────────────────────────────────────────────
    directive: $ => token(seq(
      '@',
      /[a-zA-Z_][a-zA-Z0-9_-]*/,
      optional(seq(
        /[ \t]*/,
        ':',
        /[^\n]*/,
      )),
    )),

    // ─── Statements ──────────────────────────────────────────────────
    _statement: $ => choice(
      $.variable_assignment,
      $.pipeline,
    ),

    variable_assignment: $ => seq(
      field('name', $.variable),
      '=',
      field('value', $.pipeline),
    ),

    // ─── Pipelines ───────────────────────────────────────────────────
    pipeline: $ => prec.left(seq(
      $._pipeline_step,
      repeat(choice(
        seq('|>', $._pipeline_step),
        seq('+', $.variable),
      )),
    )),

    _pipeline_step: $ => choice(
      $.operation,
      $.variable,
      $.map_operation,
      $.if_operation,
    ),

    // ─── Operations ──────────────────────────────────────────────────
    operation: $ => choice(
      // name(params) { expr }  — e.g., sort(order: .descending) { expr }
      prec(3, seq(
        field('name', $.identifier),
        field('parameters', $.parameter_list),
        field('body', $.expression_block),
      )),
      // name(params) — e.g., parse_json(path: "...", location: [...])
      prec(2, seq(
        field('name', $.identifier),
        field('parameters', $.parameter_list),
      )),
      // name { expr } — e.g., fetch { "url" }, filter { expr }
      prec(1, seq(
        field('name', $.identifier),
        field('body', $.expression_block),
      )),
      // name — e.g., all, parse_geojson, input_data
      prec(0, field('name', $.identifier)),
    ),

    // map { param -> inner_pipeline }
    map_operation: $ => seq(
      'map',
      '{',
      field('parameter', $.identifier),
      '->',
      field('body', $.pipeline),
      '}',
    ),

    // if { expr } then { param -> pipeline } else { param -> pipeline }
    if_operation: $ => seq(
      'if',
      field('condition', $.expression_block),
      'then',
      '{',
      field('then_parameter', $.identifier),
      '->',
      field('then_body', $.pipeline),
      '}',
      optional(seq(
        'else',
        '{',
        field('else_parameter', $.identifier),
        '->',
        field('else_body', $.pipeline),
        '}',
      )),
    ),

    // ─── Expression Blocks ───────────────────────────────────────────
    // Opaque content between { }, delegated to maparoni via injection
    expression_block: $ => seq(
      '{',
      optional($._expression_content),
      '}',
    ),

    // ─── Parameter Lists ─────────────────────────────────────────────
    parameter_list: $ => seq(
      '(',
      optional(seq(
        $._parameter,
        repeat(seq(',', $._parameter)),
        optional(','),
      )),
      ')',
    ),

    _parameter: $ => choice(
      $.named_parameter,
      $._parameter_value,
    ),

    named_parameter: $ => seq(
      field('name', $.identifier),
      ':',
      field('value', $._parameter_value),
    ),

    _parameter_value: $ => choice(
      $.string_literal,
      $.number_literal,
      $.boolean_literal,
      $.enumeration,
      $.array_literal,
      $.identifier,
    ),

    // ─── Array Literals (for location specs, etc.) ───────────────────
    array_literal: $ => seq(
      '[',
      optional(seq(
        $._array_element,
        repeat(seq(',', $._array_element)),
        optional(','),
      )),
      ']',
    ),

    _array_element: $ => choice(
      $.location_entry,
      $.key_value_pair,
      $._parameter_value,
    ),

    // [path: "lat", mode: "latitude", geometry: "Point"]
    location_entry: $ => seq(
      '[',
      $.named_parameter,
      repeat(seq(',', $.named_parameter)),
      ']',
    ),

    // "key": "value" — used in property maps and arrays
    key_value_pair: $ => seq(
      field('key', $.string_literal),
      ':',
      field('value', choice($.string_literal, $.identifier)),
    ),



    // ─── Literals ────────────────────────────────────────────────────
    string_literal: $ => choice(
      seq('"', repeat(choice(/[^"\\\n]/, $.escape_sequence)), '"'),
      seq("'", repeat(choice(/[^'\\\n]/, $.escape_sequence)), "'"),
    ),

    escape_sequence: $ => token(seq(
      '\\',
      choice(
        /[^xu0-7]/,
        /[0-7]{1,3}/,
        /x[0-9a-fA-F]{2}/,
        /u[0-9a-fA-F]{4}/,
      ),
    )),

    number_literal: $ => token(seq(
      optional(choice('-', '+')),
      /[0-9]+/,
      optional(seq('.', /[0-9]+/)),
    )),

    boolean_literal: $ => choice('true', 'false'),

    enumeration: $ => seq('.', $.identifier),

    // ─── Identifiers ────────────────────────────────────────────────
    variable: $ => /\$[a-zA-Z_][a-zA-Z0-9_]*/,
    identifier: $ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    // ─── Comments ────────────────────────────────────────────────────
    // # comment (but not ### which is a section header)
    line_comment: $ => token(prec(-1, seq('#', /[^#\n][^\n]*|/))),
  },
});
