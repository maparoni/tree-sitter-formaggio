#include "tree_sitter/parser.h"
#include <stdbool.h>
#include <string.h>

// Token types that the external scanner can produce.
// These must match the order in the `externals` array in grammar.js.
enum TokenType {
  YAML_FRONT_MATTER_CONTENT,
  EXPRESSION_BLOCK_CONTENT,
};

// State: just whether we're at the start of the file (for YAML detection)
// We don't need persistent state since the grammar structure handles context.

void *tree_sitter_formaggio_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_formaggio_external_scanner_destroy(void *payload) {
}

unsigned tree_sitter_formaggio_external_scanner_serialize(void *payload, char *buffer) {
  return 0;
}

void tree_sitter_formaggio_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
}

// Skip whitespace (not newlines)
static void skip_spaces(TSLexer *lexer) {
  while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
    lexer->advance(lexer, true);
  }
}

// Scan YAML front matter content (everything between opening --- and closing ---)
// Called after the opening '---\n' has been consumed by the grammar.
// We need to scan until we find '\n---' followed by newline or EOF.
static bool scan_yaml_front_matter(TSLexer *lexer) {
  bool has_content = false;

  while (lexer->lookahead != 0) {
    // Check for \n--- pattern (closing delimiter on its own line)
    if (lexer->lookahead == '\n') {
      lexer->advance(lexer, false);
      has_content = true;

      // Check if next chars are ---
      if (lexer->lookahead == '-') {
        lexer->mark_end(lexer);
        lexer->advance(lexer, false);
        if (lexer->lookahead == '-') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == '-') {
            lexer->advance(lexer, false);
            // Verify it's followed by newline or EOF (not more dashes)
            if (lexer->lookahead == '\n' || lexer->lookahead == '\r' || lexer->lookahead == 0) {
              // Don't consume the closing ---; let the grammar handle it
              lexer->result_symbol = YAML_FRONT_MATTER_CONTENT;
              return true;
            }
          }
        }
      }
    } else {
      lexer->advance(lexer, false);
      has_content = true;
    }
  }

  // Reached EOF without closing ---
  return false;
}

// Scan expression block content: everything between { and } with balanced nesting.
// Called after the opening '{' has been consumed by the grammar.
// Scans until the matching '}', handling:
//   - Nested { } pairs
//   - String literals (single and double quoted) — braces inside don't count
//   - Backtick-escaped identifiers
// Does NOT consume the closing '}'.
static bool scan_expression_block_content(TSLexer *lexer) {
  int depth = 0;

  // Skip leading whitespace
  while (lexer->lookahead == ' ' || lexer->lookahead == '\t' || lexer->lookahead == '\n' || lexer->lookahead == '\r') {
    lexer->advance(lexer, false);
  }

  // Check if this is empty: immediate }
  if (lexer->lookahead == '}') {
    // Empty block — don't produce a token; let the grammar handle it
    return false;
  }

  // Peek ahead to see if this is a lambda block (identifier ->)
  // We need to check if the content starts with an identifier followed by ->
  // If so, this is NOT an expression block; it's an inner_block.
  // Save position and scan ahead.
  // Actually, the grammar handles this via rule priority - we only get called
  // when the grammar expects expression_block_content, not inner_block.
  // So we just scan balanced content.

  lexer->mark_end(lexer);

  while (lexer->lookahead != 0) {
    switch (lexer->lookahead) {
      case '}':
        if (depth == 0) {
          // End of expression block - mark end BEFORE the }
          lexer->result_symbol = EXPRESSION_BLOCK_CONTENT;
          return true;
        }
        depth--;
        lexer->advance(lexer, false);
        lexer->mark_end(lexer);
        break;

      case '{':
        depth++;
        lexer->advance(lexer, false);
        lexer->mark_end(lexer);
        break;

      case '"':
        // Scan double-quoted string
        lexer->advance(lexer, false);
        while (lexer->lookahead != 0 && lexer->lookahead != '"') {
          if (lexer->lookahead == '\\') {
            lexer->advance(lexer, false); // skip escape char
          }
          if (lexer->lookahead != 0) {
            lexer->advance(lexer, false);
          }
        }
        if (lexer->lookahead == '"') {
          lexer->advance(lexer, false);
        }
        lexer->mark_end(lexer);
        break;

      case '\'':
        // Scan single-quoted string
        lexer->advance(lexer, false);
        while (lexer->lookahead != 0 && lexer->lookahead != '\'') {
          if (lexer->lookahead == '\\') {
            lexer->advance(lexer, false);
          }
          if (lexer->lookahead != 0) {
            lexer->advance(lexer, false);
          }
        }
        if (lexer->lookahead == '\'') {
          lexer->advance(lexer, false);
        }
        lexer->mark_end(lexer);
        break;

      case '`':
        // Scan backtick-escaped identifier
        lexer->advance(lexer, false);
        while (lexer->lookahead != 0 && lexer->lookahead != '`') {
          lexer->advance(lexer, false);
        }
        if (lexer->lookahead == '`') {
          lexer->advance(lexer, false);
        }
        lexer->mark_end(lexer);
        break;

      default:
        lexer->advance(lexer, false);
        lexer->mark_end(lexer);
        break;
    }
  }

  // Reached EOF without closing } - still produce what we have
  if (depth == 0) {
    lexer->result_symbol = EXPRESSION_BLOCK_CONTENT;
    return true;
  }
  return false;
}

bool tree_sitter_formaggio_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid_symbols
) {
  if (valid_symbols[YAML_FRONT_MATTER_CONTENT]) {
    return scan_yaml_front_matter(lexer);
  }

  if (valid_symbols[EXPRESSION_BLOCK_CONTENT]) {
    return scan_expression_block_content(lexer);
  }

  return false;
}
