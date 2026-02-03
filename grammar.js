const PREC = {
  PIPE: 1,
  CALL: 2,
  MEMBER: 3,
  UNARY: 4,
  MULTIPLICATIVE: 5,
  ADDITIVE: 6,
  COMPARATIVE: 7,
  LOGICAL_AND: 8,
  LOGICAL_OR: 9,
};

module.exports = grammar({
  name: 'formaggio',

  extras: $ => [
    /\s+/,
    $.line_comment,
  ],

  rules: {
    source_file: $ => seq(
      optional($.yaml_front_matter),
      optional($.formaggio_content)
    ),

    // Simple YAML front matter - just treat as raw text between ---
    yaml_front_matter: $ => seq(
      '---',
      repeat(/[^\n]/),
      '\n',
      repeat(seq(
        repeat(/[^\n-]/),
        optional(seq('-', repeat(/[^\n-]/))),
        optional(seq('--', repeat(/[^\n-]/))),
        '\n'
      )),
      '---',
      optional('\n')
    ),

    // Main formaggio content
    formaggio_content: $ => $.pipeline_expression,

    // Pipeline is the core construct
    pipeline_expression: $ => prec.left(PREC.PIPE, seq(
      $.primary_expression,
      repeat(seq('|>', $.primary_expression))
    )),

    primary_expression: $ => choice(
      $.function_call,
      $.literal,
      $.identifier
    ),

    // Function calls: name { block } or name(args)
    function_call: $ => choice(
      // Block syntax: fetch { "url" }
      seq(
        field('name', $.identifier),
        field('body', $.block)
      ),
      // Parentheses syntax: parse_json(args)
      seq(
        field('name', $.identifier),
        '(',
        optional($.argument_list),
        ')'
      )
    ),

    block: $ => seq(
      '{',
      optional($.block_content),
      '}'
    ),

    block_content: $ => choice(
      $.pipeline_expression,
      $.lambda_expression,
      $.expression
    ),

    lambda_expression: $ => seq(
      field('parameter', $.identifier),
      '->',
      field('body', $.block_content)
    ),

    argument_list: $ => seq(
      $.argument,
      repeat(seq(',', $.argument))
    ),

    argument: $ => choice(
      // Named argument: key: value
      seq(
        field('name', $.identifier),
        ':',
        field('value', $.expression)
      ),
      // Positional argument
      $.expression
    ),

    expression: $ => choice(
      $.primary_expression,
      $.binary_expression,
      $.unary_expression,
      $.member_expression,
      $.parenthesized_expression
    ),

    binary_expression: $ => choice(
      prec.left(PREC.MULTIPLICATIVE, seq($.expression, '*', $.expression)),
      prec.left(PREC.MULTIPLICATIVE, seq($.expression, '/', $.expression)),
      prec.left(PREC.ADDITIVE, seq($.expression, '+', $.expression)),
      prec.left(PREC.ADDITIVE, seq($.expression, '-', $.expression)),
      prec.left(PREC.COMPARATIVE, seq($.expression, '==', $.expression)),
      prec.left(PREC.COMPARATIVE, seq($.expression, '!=', $.expression)),
      prec.left(PREC.COMPARATIVE, seq($.expression, '<', $.expression)),
      prec.left(PREC.COMPARATIVE, seq($.expression, '<=', $.expression)),
      prec.left(PREC.COMPARATIVE, seq($.expression, '>', $.expression)),
      prec.left(PREC.COMPARATIVE, seq($.expression, '>=', $.expression)),
      prec.left(PREC.LOGICAL_AND, seq($.expression, '&&', $.expression)),
      prec.left(PREC.LOGICAL_OR, seq($.expression, '||', $.expression))
    ),

    unary_expression: $ => prec(PREC.UNARY, seq(
      choice('!', '-', '+'),
      $.expression
    )),

    member_expression: $ => prec(PREC.MEMBER, seq(
      $.expression,
      choice(
        seq('.', $.identifier),
        seq('[', $.expression, ']')
      )
    )),

    parenthesized_expression: $ => seq('(', $.expression, ')'),

    // Literals
    literal: $ => choice(
      $.string_literal,
      $.number_literal,
      $.boolean_literal,
      $.null_literal,
      $.array_literal,
      $.color_literal,
      $.template_literal
    ),

    string_literal: $ => choice(
      seq('"', repeat(choice(/[^"\\\n]/, $.escape_sequence)), '"'),
      seq("'", repeat(choice(/[^'\\\n]/, $.escape_sequence)), "'")
    ),

    template_literal: $ => seq(
      '`',
      repeat(choice(/[^`\\\n]/, $.escape_sequence)),
      '`'
    ),

    escape_sequence: $ => token(seq(
      '\\',
      choice(
        /[^xu0-7]/,
        /[0-7]{1,3}/,
        /x[0-9a-fA-F]{2}/,
        /u[0-9a-fA-F]{4}/
      )
    )),

    number_literal: $ => {
      const decimal_digits = /\d+/;
      const signed_integer = seq(optional(choice('-', '+')), decimal_digits);
      const exponent_part = seq(choice('e', 'E'), signed_integer);

      return token(seq(
        decimal_digits,
        optional(seq('.', decimal_digits)),
        optional(exponent_part)
      ));
    },

    boolean_literal: $ => choice('true', 'false'),
    null_literal: $ => 'null',
    color_literal: $ => /#[0-9a-fA-F]{6}/,

    // Collections - let's make array the default and handle object specially
    array_literal: $ => seq(
      '[',
      optional(seq(
        choice($.expression, $.object_field),
        repeat(seq(',', choice($.expression, $.object_field))),
        optional(',')
      )),
      ']'
    ),

    object_field: $ => seq(
      field('key', choice($.identifier, $.string_literal)),
      ':',
      field('value', $.expression)
    ),

    // Identifiers and special tokens
    identifier: $ => /[a-zA-Z_$][a-zA-Z0-9_$]*/,

    // Comments
    line_comment: $ => token(seq('//', /.*/)),
  }
});