---
'@eventuras/historia': minor
---

The footer can be shaped per website. Under Site settings → Footer an editor sets a tagline under the site name, the columns, a copyright line with `{year}`, and small links in the bottom bar. A column is links, text (such as an address or opening hours) or the publisher, in the order the editor puts them. The publisher shows only where its column is; websites that have a publisher get it as their first column, so their footer looks as before. Under Appearance the footer gets a fill: default, transparent, primary, secondary, accent or dark. The footer is built from ratio-ui's Footer parts, and the publisher's organisation number reads "Org.nr." on Norwegian pages.

Navigation texts in the header and the footer are now per language: section titles and link texts. Existing texts are kept in the default language and shown in the others until they are translated. A link's text can be left empty; it then shows the title of what it links to, or the address. An internal link can now point to an article, a course or a product, not only a page, and footer links to nested pages go to their full path.

Pages now know their language above the `[locale]` segment: `<html lang>`, the website's title in the browser tab, the header and the footer follow the page's language instead of the default.
