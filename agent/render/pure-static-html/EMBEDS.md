# Embeds behind an overlay

[embedding.md](../../skills/create-page/references/embedding.md) says when an embed gets an overlay. This is how it is output. If `design/embeds.js` is missing, copy it from `assets/`, and add the rules for `.embed`, `.embed-overview` and `[role="switch"]` from
`assets/style.css` to `design/style.css`.

One embed is everything between two empty lines in the text, together with its scripts. It gets no overlay if `embedOverlay` in `data/site.json` is `false`, or if all servers it contacts have `overlay` set to `false` in `data/third-party.json`. If `service` or `privacyUrl` is missing, ask. Never invent them.
If an embed belongs to several services, ask how to separate it.

```html
<div class="embed" data-embed="YouTube" role="group" aria-label="Video: Me at the zoo">
<div class="embed-cover" style="min-height:315px">
<p class="embed-preview">The first video on YouTube.</p>
<p class="embed-notice">{{strings.embedNotice}} <a href="https://policies.google.com/privacy?hl=en" target="_blank" rel="noopener">{{strings.embedPrivacy}}</a></p>
<p class="embed-link"><a href="https://www.youtube.com/watch?v=jNQXAC9IVRw" target="_blank" rel="noopener">{{strings.embedLink}}</a></p>
</div>
<button type="button" role="switch" aria-checked="false" hidden>{{strings.embedSwitch}}</button>
<template><iframe src="https://www.youtube-nocookie.com/embed/jNQXAC9IVRw" …></iframe></template>
</div>
```

- `data-embed` is exactly the `service`. It also takes the place of `{provider}` in all texts. `aria-label` is the `title` of the frame, otherwise the `service`.
- `min-height` is `data-height`, otherwise the height of the frame in pixels. Roughly is enough. Leave out `style` if neither is known.
- The preview is a `<figure>` like every image for `data-preview-image`, then `embed-preview` for `data-preview`. Leave out what does not exist.
- The privacy policy is `privacyUrl`, in the language of the page if there are several. Both links follow `externalLinksNewTab`.
- The link to the content is `data-link`, otherwise `data-href`, the address of the frame, or the last link in the embed. Leave the line out if there is none.
- `<template>` contains the code of the provider unchanged, but without `data-preview`, `data-preview-image`, `data-height` and `data-link`. Nothing outside of it may contact the provider, not even for the preview.
- Do not put the overlay into a `<p>`.

Every page with an overlay ends with this once, as the last thing in `<main>`. Nothing for it is in the `<head>`:

```html
<details class="embed-overview" data-embed-overview hidden>
<summary>{{strings.embedOverview}}</summary>
<p hidden>{{strings.embedNone}}</p>
<ul data-label="{{strings.embedSwitch}}"></ul>
</details>
<script src="{{root}}embeds.js" defer></script>
```

Here, `{provider}` stays in `data-label`: the script fills it in. The `embedOverviewPage` has it even without an embed, with `data-embed-overview="always" open` instead of `data-embed-overview`.
