# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Markdown to HTML Converter (v1.0.0)**: First release — 100% client-side,
  GitHub-flavored Markdown conversion with a live two-pane editor.
  - GFM support: tables, task lists, strikethrough, autolinks, fenced code
    blocks with language labels, blockquotes.
  - Heading anchors with GitHub-style ids and automatic deduplication.
  - Table of contents extraction with clickable anchors.
  - Document statistics: words, characters, lines, paragraphs, headings,
    code blocks, links, tables, task lists.
  - Always-sanitized live preview via DOMPurify; optional raw output for
    copy/download.
  - Copy HTML to clipboard; download standalone styled HTML document.
  - Three built-in sample documents (Getting Started, GFM Features,
    Release Notes).
  - Shareable compressed URLs, `.itsjust.json` import/export, autosave,
    undo/redo.
  - Keyboard shortcuts: `T` TOC, `D` Download, `L` Preview, `S` Sanitize.
