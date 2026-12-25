---
id: 20261225-1
type: article
variantGroup: 20261224-5
synchronized: true
title: "So entsteht eine Seite"
slug: so-entsteht-eine-seite
abstract: "Der Weg vom Markdown-Text über die HTML-Vorlage bis zur fertigen Datei auf dem Webserver."
authors: [jane-doe]
searchIntent: "Wie wird aus einem Markdown-Text eine fertige Webseite?"
sources:
  - title: "CommonMark Spec"
    url: "https://spec.commonmark.org/0.31.2/"
    author: "John MacFarlane"
    year: 2024
    accessed: 2026-12-25T14:55:22+01:00
recheck: P6M
recheckFrom: 2026-12-25T15:04:03+01:00
recheckNote: "Gibt es eine neuere Version der CommonMark-Spezifikation?"
status: published
version: "1.1"
lastModified: 2026-12-25T15:04:03+01:00
firstPublished: 2026-12-25T13:34:02+01:00
displayPublished: 2026-12-24T15:26:00+01:00
changes:
  - date: 2026-12-25T14:10:44+01:00
    type: update
    version: "1.1"
    note: "Abschnitt über den Verlauf ergänzt."
changeInfo: list
primaryCategory: static-websites
tags: [html, markdown]
hashtags: [nocms, webseite]
leadImage: pages.png
leadImageShow: [credit]
custom:
  readingTime: 1
---

{{block:key-points}}
- Der Text steht in einer Markdown-Datei.
- Eine Vorlage legt Kopf, Navigation und Fuß fest.
- Das Ergebnis ist eine HTML-Datei für jeden Webserver.
{{/block}}

Am Anfang steht eine Markdown-Datei. Sie enthält den Text und einige Metadaten wie Titel und Datum.

![](../../../media/workflow.svg){show=all}

## Vorlage

Die Vorlage legt Kopf, Navigation und Fuß fest. Ändert sie sich, werden alle Seiten neu erzeugt.

## Ergebnis

Das Ergebnis ist eine HTML-Datei, die jeder Webserver ausliefern kann. Mehr dazu steht auf der Seite [Über diese Webseite](../ueber.md).

## Verlauf

Jede Änderung wird mit Zeitpunkt und Grund festgehalten. Frühere Fassungen lassen sich wiederherstellen.

{{block:project-box name="NoCMS" url="https://github.com/alexmerz/NoCMS" license="MIT"}}
