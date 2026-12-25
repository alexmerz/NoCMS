---
id: 20261225-6
type: block
mode: fields
title: "Software project"
blockCategories: [boxes]
useWhen: "The article presents a software project that readers can try themselves."
use: manual
placement: end
fields:
  - name: name
    label: "Name"
    type: text
    required: true
  - name: url
    label: "Address"
    type: url
    required: true
  - name: license
    label: "License"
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
