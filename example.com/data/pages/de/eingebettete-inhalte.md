---
id: 20261231-2
type: page
variantGroup: 20261231-1
synchronized: true
title: "Eingebettete Inhalte"
status: published
lastModified: 2026-12-31T14:55:00+01:00
firstPublished: 2026-12-31T14:55:00+01:00
displayPublished: 2026-12-31T14:55:00+01:00
seoDescription: "Hier kannst du ausprobieren, wie Videos, Beiträge und Karten von anderen erst nach einem Klick laden."
embeds:
  - what: "Two videos from YouTube"
    kinds: [html]
    hosts: [www.youtube-nocookie.com]
    confirmed: 2026-12-31T14:55:00+01:00
  - what: "A post from X with its script"
    kinds: [html, script]
    hosts: [platform.x.com]
    confirmed: 2026-12-31T14:55:00+01:00
  - what: "A map from OpenStreetMap"
    kinds: [html]
    hosts: [www.openstreetmap.org]
    confirmed: 2026-12-31T14:55:00+01:00
---

Videos, Beiträge und Karten von anderen verraten ihrem Anbieter, wer eine Seite besucht. Hier steht an ihrer Stelle ein Platzhalter, bis du sie einschaltest.

## Zwei Videos von einem Anbieter

Für beide genügt ein Schalter, hier und auf jeder anderen Seite. Die erste Vorschau ist ein Text, die zweite ein Bild.

<iframe data-preview="Das erste Video auf YouTube: 19 Sekunden vor den Elefanten." data-link="https://www.youtube.com/watch?v=jNQXAC9IVRw" width="560" height="315" src="https://www.youtube-nocookie.com/embed/jNQXAC9IVRw" title="Video: Me at the zoo" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>

<iframe data-preview-image="video-preview.svg" data-link="https://www.youtube.com/watch?v=aqz-KE-bpKQ" width="560" height="315" src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ" title="Video: Big Buck Bunny" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>

## Ein Beitrag mit Script

Dieser Anbieter hat einen eigenen Schalter.

<blockquote class="twitter-tweet" data-preview="Der erste Beitrag im damaligen Twitter, vom März 2006." data-height="230"><p lang="en" dir="ltr">just setting up my twttr</p>&mdash; jack (@jack) <a href="https://x.com/jack/status/20">March 21, 2006</a></blockquote>
<script async src="https://platform.x.com/widgets.js" charset="utf-8"></script>

## Eine Karte ohne Platzhalter

Dieser Anbieter ist eine Ausnahme, für die sich der Betreiber der Webseite entschieden hat. Die Karte lädt deshalb mit der Seite.

<iframe width="560" height="300" src="https://www.openstreetmap.org/export/embed.html?bbox=13.36%2C52.51%2C13.40%2C52.525&amp;layer=mapnik" title="Karte der Mitte von Berlin" loading="lazy"></iframe>

## Was eingeschaltet ist

Sobald etwas eingeschaltet ist, erscheint am Ende dieser Seite eine Liste. Sie steht auch auf der Seite [Datenschutz](datenschutz.md).
