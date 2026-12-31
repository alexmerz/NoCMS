---
id: 20261231-1
type: page
variantGroup: 20261231-1
synchronized: true
title: "Embedded content"
status: published
lastModified: 2026-12-31T14:55:00+01:00
firstPublished: 2026-12-31T14:55:00+01:00
displayPublished: 2026-12-31T14:55:00+01:00
seoDescription: "Try out how videos, posts and maps from others are only loaded after a click."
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

Videos, posts and maps from others tell their provider who visits a page. Here, a placeholder stands in their place until you turn them on.

## Two videos from one provider

One switch is enough for both, here and on every other page. The first preview is a text, the second one an image.

<iframe data-preview="The first video on YouTube: 19 seconds in front of the elephants." data-link="https://www.youtube.com/watch?v=jNQXAC9IVRw" width="560" height="315" src="https://www.youtube-nocookie.com/embed/jNQXAC9IVRw" title="Video: Me at the zoo" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>

<iframe data-preview-image="video-preview.svg" data-link="https://www.youtube.com/watch?v=aqz-KE-bpKQ" width="560" height="315" src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ" title="Video: Big Buck Bunny" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>

## A post with a script

This provider has a switch of its own.

<blockquote class="twitter-tweet" data-preview="The first post on what was then Twitter, from March 2006." data-height="230"><p lang="en" dir="ltr">just setting up my twttr</p>&mdash; jack (@jack) <a href="https://x.com/jack/status/20">March 21, 2006</a></blockquote>
<script async src="https://platform.x.com/widgets.js" charset="utf-8"></script>

## A map without a placeholder

This provider is an exception the operator of the website has decided on, so the map loads with the page.

<iframe width="560" height="300" src="https://www.openstreetmap.org/export/embed.html?bbox=13.36%2C52.51%2C13.40%2C52.525&amp;layer=mapnik" title="Map of the centre of Berlin" loading="lazy"></iframe>

## What is turned on

As soon as something is turned on, a list appears at the end of this page. It is also on the page [Privacy](privacy.md).
