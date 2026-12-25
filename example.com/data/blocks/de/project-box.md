---
id: 20261225-7
type: block
mode: fields
title: "Softwareprojekt"
blockCategories: [boxes]
useWhen: "Der Artikel stellt ein Softwareprojekt vor, das Leser selbst ausprobieren können."
use: manual
placement: end
fields:
  - name: name
    label: "Name"
    type: text
    required: true
  - name: url
    label: "Adresse"
    type: url
    required: true
  - name: license
    label: "Lizenz"
    type: text
    required: true
synchronized: true
status: published
lastModified: 2026-12-25T14:22:09+01:00
firstPublished: 2026-12-25T14:22:09+01:00
displayPublished: 2026-12-25T14:22:09+01:00
---

**[{name}]({url})**

{license.label}: {license}
