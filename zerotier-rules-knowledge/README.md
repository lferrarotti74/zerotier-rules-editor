# ZeroTier Rules Engine Knowledge Base

This knowledge base provides comprehensive documentation for building a ZeroTier rules translator and validator web application.

It is now integrated into the **ZeroTier Rules Editor** project, providing the foundational knowledge for the Visual Builder and validation logic.

## Purpose

Enable developers and LLMs to:
1. **Translate** human-readable network requirements into ZeroTier rule definition language
2. **Explain** existing ZeroTier rules in plain English
3. **Validate** rulesets for common mistakes and logic errors
4. **Test** rules before deployment

> These are working notes, not ZeroTier documentation, and the examples are not all verified.
> Check rules in the editor, and see the [official rules documentation](https://docs.zerotier.com/rules/).
> The compiler reads `accept;` written without a space as the start of a block, so write
> `accept ;` when more rules follow.

## Structure

- `01-core-concepts/`: rule evaluation, stateless filtering
- `02-syntax-reference/`: actions and matches
- `04-patterns/`: TCP whitelisting
- `06-json-mapping/`: rule language to JSON
- `07-validation/`: common mistakes
- `09-prompts/`: LLM translation prompt

## Quick Start

1. Start with `01-core-concepts/rule-evaluation.md` to understand the fundamentals
2. Review `02-syntax-reference/` for complete syntax documentation
3. Study `04-patterns/` for common use cases
4. Use `09-prompts/` as templates for LLM integration

## For Web App Development

This knowledge base is designed to be:
- **Parseable**: Structured markdown for easy extraction
- **LLM-friendly**: Optimized for AI consumption

## Contributing

When adding new content:
1. Follow the existing structure
2. Include examples for every concept
3. Cross-reference related topics
4. Check examples in the editor

## Version

Knowledge base version: 1.0.0  
Based on ZeroTier documentation as of January 2025  
Compatible with ZeroTier 1.14.x and later
