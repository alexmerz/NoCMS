# Add a language

If the website has the same language already, or the user names a country, such as Austria, follow "Add or change" in [country-versions.md](country-versions.md) instead. Otherwise ask whether the language is for all countries or whether versions for several countries are planned.
That decides its key, which is part of every address.

1. Ask which language is the primary one, unless the user has already said so when the website got its second language. It is shown at `/`, see "The top level" in
   [addresses.md](addresses.md). Suggest the existing `defaultLanguage`.
2. Add an entry under `languages` in `data/site.json`, with all `strings` translated. Translate the
   labels in `data/categories.json`, `data/tags.json` and `config/fields.json` too, and add slugs. Translate
   the texts of the authors used in it and the labels in `data/block-categories.json`. Offer to translate the blocks too.
3. Ask whether there is a domain for this language. If so, follow [domains.md](domains.md).
4. Create `data/pages/<language>/index.md`. Ask the user for the content, or offer a translation.
5. Add the language to the `alt`, `title` and `description` of the images used in it.
6. Rules for texts in `config/editorial/` do not carry over to the new language. Say so if there are any, and ask whether the user has some for it, see the `editorial` skill.
7. Generate the whole website with the `render` skill.
