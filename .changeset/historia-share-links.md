---
'@eventuras/historia': patch
---

Better links when a page is shared. Shares now carry the site's name (`og:site_name`), the language (`og:locale`), and for an article `og:type` `article` with its publishing date; titles and descriptions lose the spaces editors leave at the end. The browser tab shows the site's own name after the page title instead of "Historia", and the front page is the site's name alone. Slugs no longer end in a hyphen, so a title ending in "?" or a space no longer gives an address with three hyphens before the ID; an article's address changes the next time it is saved, and the old address redirects to the new.
