---
id: 20261224-5
type: article
variantGroup: 20261224-5
synchronized: true
title: "How a page is made"
slug: how-a-page-is-made
abstract: "The path from the Markdown text through the HTML template to the finished file on the web server."
authors: [jane-doe]
searchIntent: "How does a Markdown text become a finished web page?"
sources:
  - title: "CommonMark Spec"
    url: "https://spec.commonmark.org/0.31.2/"
    author: "John MacFarlane"
    year: 2024
    accessed: 2026-12-25T14:55:22+01:00
recheck: P6M
recheckFrom: 2026-12-25T15:04:03+01:00
recheckNote: "Is there a newer version of the CommonMark specification?"
status: published
version: "1.1"
lastModified: 2026-12-25T15:04:03+01:00
firstPublished: 2026-12-24T15:26:00+01:00
displayPublished: 2026-12-24T15:26:00+01:00
changes:
  - date: 2026-12-25T14:10:44+01:00
    type: update
    version: "1.1"
    note: "Section on the history added."
changeInfo: list
primaryCategory: static-websites
tags: [html, markdown]
hashtags: [nocms, staticsite]
leadImage: pages.png
leadImageShow: [credit]
custom:
  readingTime: 1
---

{{block:key-points}}
- The text is in a Markdown file.
- A template defines the header, navigation and footer.
- The result is an HTML file for any web server.
{{/block}}

It starts with a Markdown file. It contains the text and some metadata such as the title and date.

![](../../../media/workflow.svg){show=all}

## Template

The template defines the header, navigation and footer. When it changes, all pages are generated again.

## Result

The result is an HTML file that any web server can deliver. There is more on the page [About this website](../about.md).

## History

Every change is recorded with its time and reason. Earlier versions can be restored.

{{block:project-box name="NoCMS" url="https://github.com/alexmerz/NoCMS" license="MIT"}}
