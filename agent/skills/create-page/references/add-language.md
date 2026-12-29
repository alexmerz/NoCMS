# Add a language

1. Ask which language is the primary one, unless the user has already said so when the website got its second language. It is shown at `/`, see "The top level" in
   [addresses.md](addresses.md). Suggest the existing `defaultLanguage`.
2. Add an entry under `languages` in `data/site.json`, with all `strings` translated. Translate the
   labels in `data/categories.json`, `data/tags.json` and `config/fields.json` too, and add slugs. Translate
   the texts of the authors used in it and the labels in `data/block-categories.json`. Offer to translate the blocks too.
3. Create `data/pages/<language>/index.md`. Ask the user for the content, or offer a translation.
4. Add the language to the `alt`, `title` and `description` of the images used in it.
5. Generate the whole website with the `render` skill.
