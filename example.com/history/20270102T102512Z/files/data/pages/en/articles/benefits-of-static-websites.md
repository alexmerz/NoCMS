---
id: 20270102-2
type: article
variantGroup: 20270102-1
synchronized: true
title: "The benefits of a static website for a football fixture list"
slug: benefits-of-static-websites
abstract: "You can check the fixture list before publishing, serve the same file to every fan and restore the previous version if something goes wrong."
authors: [jane-doe]
searchIntent: "How can a static website help my football club?"
status: published
version: "1.0"
lastModified: 2027-01-02T11:25:12+01:00
firstPublished: 2027-01-02T11:25:12+01:00
displayPublished: 2027-01-02T11:25:12+01:00
primaryCategory: static-websites
tags: [html, markdown]
hashtags: [nocms, staticsite]
leadImage: pages.png
custom:
  readingTime: 1
---

On Friday evening, the kick-off time changes. You update your club’s fixture list. On Saturday morning, fans flock to the website to check the time.

## Check the page before publishing

Change the time in the Markdown file and [generate the page](how-a-page-is-made.md). Open the finished HTML file in your browser. Are the date, time and pitch correct? You can upload the very file you just checked.

## One file for every fan

The web server can send the same fixture list to every visitor. It doesn’t have to look up the fixtures in a database each time. If your host caches the page, it can serve the file directly from the cache. Clear it for that page if kick-off changes again.

## Undo a mistake

Keep a copy of the current fixture list before uploading the new one. Did you accidentally upload next week’s matches? You can put the saved file straight back. If you use a cache, clear it for that page after restoring the file.

This process would be awkward for live scores. If you want to show every goal as it happens, you can add a live scores service to the static fixture list.
