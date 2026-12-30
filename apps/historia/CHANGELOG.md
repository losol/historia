# @eventuras/historia

## 0.36.1

### Patch Changes

- f658597: Dependency updates: Next.js 16.5.3, Sentry 11.28, OpenTelemetry logs 3.2 and react-hook-form 7.94.

## 0.36.0

### Minor Changes

- 9fa642c: The footer can be shaped per website. Under Site settings → Footer an editor sets a tagline under the site name, the columns, a copyright line with `{year}`, and small links in the bottom bar. A column is links, text (such as an address or opening hours) or the publisher, in the order the editor puts them. The publisher shows only where its column is; websites that have a publisher get it as their first column, so their footer looks as before. Under Appearance the footer gets a fill: default, transparent, primary, secondary, accent or dark. The footer is built from ratio-ui's Footer parts, and the publisher's organisation number reads "Org.nr." on Norwegian pages.
  
  Navigation texts in the header and the footer are now per language: section titles and link texts. Existing texts are kept in the default language and shown in the others until they are translated. A link's text can be left empty; it then shows the title of what it links to, or the address. An internal link can now point to an article, a course or a product, not only a page, and footer links to nested pages go to their full path.
  
  Pages now know their language above the `[locale]` segment: `<html lang>`, the website's title in the browser tab, the header and the footer follow the page's language instead of the default.
- 7c7a823: Tests in courses. A lesson can be a test: set Completion to "A test: completed when passed", a pass mark in per cent (80 by default) and, if wanted, a number of attempts. Its questions are the question blocks in the story. The reader answers them all and hands the test in; the server grades it, all or nothing per question, and passing completes the lesson and counts towards the course. Every attempt is kept in the new Test attempts collection. Until the reader has passed or has no attempts left, they see only which questions were right, never the answers; then the right answers, the feedback and the explanations are shown. Handing in needs a signed-in member. Tests are marked "Test" in the syllabus, and the course's xAPI export now holds `answered`, `passed` and `failed` statements for each attempt.

### Patch Changes

- a2277d0: Dependency cleanup. Historia no longer installs `aws-crt`, a 45 MB native module the S3 media storage does not use. The OIDC plugin makes session ids with Node's own `crypto.randomUUID()` instead of the `uuid` package. Updates Sentry 11.27, jose 6.3.1, fflate 0.8.4, import-in-the-middle 3.7.2, Playwright 1.66, vite 8.4.2, Biome 2.6.11, changesets 3.2 and tsx 4.23.16.
- 27c0363: ratio-ui 2.46.0 and ratio-ui-next 1.0.3. The components take `ref` as a prop instead of through `forwardRef`, as React 19 does; nothing changes on the pages.
- Updated dependencies [a2277d0]
  - @eventuras/payload-oidc-auth@0.3.2
  - @eventuras/payload-vipps-auth@0.3.7

## 0.35.0

### Minor Changes

- b45ca0a: Members can keep their progress through a course. Under each lesson, a signed-in reader can mark it completed, and undo that. The course page then offers "Fortsett kurset" (continue the course) to the first lesson they have not completed, shows how many lessons they have done, and ticks the completed lessons in the syllabus. Opening a lesson enrols them in the course, and completing the last lesson marks the enrolment complete. Visitors get a link to log in that returns to the page. Enrolments and progress are new collections under Courses in the admin, readable only by the website's admins, and they are deleted with the user, course or lesson they belong to.

### Patch Changes

- 7b9c539: Use `@eventuras/fides-auth` 1.0.0, the stable release of beta.11, with newer `jose` and `openid-client`.
- fcd1b48: Courses follow three standards, written down in ADR 0012: WCAG, QTI 3.0 for questions and xAPI for learning records. A lesson's questions can be downloaded as a QTI 3.0 package (`/api/lessons/:id/qti`), with the right answers, feedback and explanations, for another learning platform. A course's enrolments and completed lessons can be downloaded as xAPI statements (`/api/courses/:id/xapi`), naming each reader by user id only. Both are linked from the sidebar in the admin. The questions go to the website's admins and editors, as lessons do through the API; the records to the website's admins only.
  
  Lessons are now readable through the API by the website's admins and editors only. A member of the website could read them, and so the answers to their questions; the course pages read lessons themselves and are not affected.
- a75f9cb: Lessons get a question block: a knowledge check with an optional case in rich text (with pictures the reader can open full screen, such as an ECG), one answer or all that fit, graded on the server, with feedback and an explanation after answering.
- Updated dependencies [7b9c539]
  - @eventuras/payload-oidc-auth@0.3.1
  - @eventuras/payload-vipps-auth@0.3.6

## 0.34.0

### Minor Changes

- 2f27ee6: Courses on the site. A course has a page at `/no/c/kurs/{slug}--{id}` (`/en/c/courses/…`) with its story, its syllabus and a button to start, and each lesson has a page below it, with previous and next. Lessons that are not published are left out. A course for enrolled participants shows its page and syllabus, and keeps its lessons closed until enrolment exists. Courses and lessons can be previewed from the admin, courses are in the sitemap and the search index (with a migration), and `/no/c/kurs` lists them.
- 5478f28: Courses and lessons in the admin, as two new collections with their migration. A small course is one document; a larger one has a syllabus of sections with lessons, made from the course page, and a lesson can be used in several courses. Published courses are in the API, lessons only for people with a role on the website. There are no course pages on the site yet: the routes, video and questions, enrolment and progress follow in the steps of ADR 0012.

### Patch Changes

- 77ceb1d: `@eventuras/fides-auth` 1.0.0-beta.11. A login with `openid` in the scope now sends a nonce, and the callback checks that the ID token carries it, so an ID token from another login is refused. The nonce is kept in a handshake cookie next to the PKCE verifier, and `OidcClient.exchangeCode` gets it with the verifier and state: a provider with a client of its own passes it on to fides-auth.
- 970ce79: `@eventuras/fides-auth` 1.0.0-beta.9. Vipps login now checks that the userinfo answer is about the person the ID token names, as the default client already did, and refuses a redirect from the Vipps userinfo endpoint. `idTokenSubject` from `payload-oidc-auth` reads that person off a token response, for a provider with a client of its own.
- e8f786c: `@eventuras/fides-auth` 1.0.0-beta.6, pinned to that version. Login through an identity provider now runs on its `createOidcClient`, one client per redirect URI so a provider is discovered once and not for every login. A provider on `http://localhost` works in development.
  
  `OidcClient`, the contract a provider with its own client implements, follows the new names: `createAuthorizationRequest`, `authorizationUrl` and `exchangeCode(callbackUrl, { codeVerifier, state })` replace `buildPKCEOptions`, `buildAuthorizationUrl` and `exchangeCodeForTokens`.
  
  The cart cookie is Historia's own again: fides-auth 1.0 only makes a session out of a login, so `@eventuras/fides-auth-next` is gone from the app. The cookie keeps its name, format and lifetime, and carts in browsers today still open. A cookie written from now on also expires inside, after the 30 days its browser keeps it.
- a42e8ca: The admin no longer crashes when Chrome translates it. A new article lost its form as soon as a title was typed, with `Failed to execute 'removeChild'` in the console: translation replaces the page's text with elements of its own, and React fails at its next render. The admin now asks browsers not to translate it, and comes in Norwegian for a browser set to Norwegian, so there is nothing to translate. Each user can still pick English in their account.
- 507201d: The byline under an article's lead shows its people: each with their picture, or their initials when there is none, their name, linked to their page, and what they did, from the contributor's role ("Tekst", "Foto"). The avatar is ratio-ui's `Avatar` (2.41), hidden from screen readers since the name is next to it. It was one line of names before, styled with a class the site's CSS did not have.
- 0e17ec6: Payload 3.94, Sentry 11.19 and other minor and patch updates, with the migration Payload 3.94 needs: it renames the foreign key from a programme session's contributors to persons. Two dependencies with security advisories, esbuild under drizzle-kit and terser under Sentry's build plugins, are overridden to fixed releases. Utility classes the site's stylesheet does not have are replaced by ones it does: muted text on course and lesson pages and under hero pictures, bullets inside their lists on term pages, and a wider frame, padding and spacing in forms.
- ca7a12f: Better links when a page is shared. Shares now carry the site's name (`og:site_name`) and the language (`og:locale`), and an article or a note is shared as `og:type` `article` with its publishing date; titles and descriptions lose the spaces editors leave at the end. The browser tab shows the site's own name after the page title instead of "Historia", and the home page is the site's name alone unless it has an SEO title.
- Updated dependencies [77ceb1d]
- Updated dependencies [970ce79]
- Updated dependencies [e8f786c]
  - @eventuras/payload-oidc-auth@0.3.0
  - @eventuras/payload-vipps-auth@0.3.5

## 0.33.0

### Minor Changes

- 47fee81: A poster front page, built on ratio-ui 2.40.
  
  - Pages: "Top of the page" can be "Poster": the title very large and light on a full-width field of the brand colour, with a cropped disc and the lead under it (`Hero surface="primary" disc`, `Hero.Title display`). A soft hyphen in a one-word title breaks it there and sets the second half in italic.
  - Archive block: three layouts. "Poster" is the first story on a large card that slides up over the field (`Teaser variant="feature"`); "Numbered" a very large heading over numbered titles (`Section.Title display`, `Teaser variant="numbered"`); "Band" one story on a full-width accent band (`Hero surface="accent"`). "Skip" leaves out the stories a block above already shows.
  - Website appearance: "Footer" can be "Display", a dark block with the site title very large (`Footer.Brand display`). "Classic" stays the default.
  - The teaser is now ratio-ui's `Teaser`; the local copy is gone.

### Patch Changes

- 74f5aa7: When the Vipps webhook and the return page create the order for a payment at the same time, the one that loses now uses the other's order instead of reporting a critical "payment may be authorized but order not created". The check for a lost race used `instanceof ValidationError`, which fails when Payload is bundled per route.
- 0a67f7a: The admin's live preview opens on a deployment without `PREVIEW_SECRET`. The secret is optional, but a link without it was refused all the same, so the preview never opened there. A refused preview now says why, on a page that can be read: the plain-text answer was white on the white preview frame in dark mode, which looked like an empty frame. The reason is also logged.

## 0.32.4

### Patch Changes

- f298fe8: "Create New" works again for articles, cases, pages and timelines in the admin. The view came up without a form: the sitemap hook treated every new draft as something the sitemaps list, and Next refuses to expire a cache while a page is rendering, which is when Payload creates the autosave draft.
- 5f7135f: Patched releases of five dependencies that come in through other packages: `dompurify`, `@modelcontextprotocol/sdk` (the MCP endpoint), `follow-redirects`, `happy-dom` and `zod` 4. `pnpm audit --prod` goes from 23 findings, one of them critical and nine high, to 6.

## 0.32.3

### Patch Changes

- Updated dependencies [d607b94]
  - @eventuras/vipps@0.3.1
  - @eventuras/payload-vipps-auth@0.3.4

## 0.32.2

### Patch Changes

- Updated dependencies [52b8fe8]
  - @eventuras/vipps@0.3.0
  - @eventuras/payload-vipps-auth@0.3.3

## 0.32.1

### Patch Changes

- f76beae: Forms, form submissions, redirects, imports, exports and the job queue were open to every logged-in user, since their plugins set no access for it and Payload then lets anyone logged in through. With signup on, that is anyone with an OIDC or Vipps account: they could read every form submission, change where a form's emails go, add redirects, and download the exports an admin had made, a users export included. These are not tied to a website, so they are now for system admins only; visitors still read forms and redirects and submit forms. Site admins and editors, who could use them before, no longer can.
  
  MCP API keys are now created only by users who can open the admin, and a key stops working once its user cannot.
  
  A new test builds the config with every plugin and fails if a logged-in user without a role may do more than a visitor, outside their own documents. CI now runs historia's unit tests.
- bc64e52: Preview needs a role on the website. `/next/preview` turns on draft mode, which reads past access control, and it let in any logged-in user with the preview secret; now signing up is open, being logged in says little. It now needs a system admin or a role on the website the host serves, and it refuses a path that leads to another site (`//host`). A person who is logged in without a role on any website is now called a signed-in visitor in the docs, so they are not confused with the `member` site role, the admin's read-only reader. ADR 0001's matrix no longer says the site roles read published content only: they read drafts too. The websites field on users no longer says that leaving it empty gives global access.

## 0.32.0

### Minor Changes

- d14bf2c: Logging in no longer opens the admin by itself: only system admins and users with a role on a website can use it. Anyone else who logs in, such as a person who signed up through the identity provider, is a member of the public site. That makes `OIDC_ALLOW_SIGNUP=true` safe to leave on. A login from the admin's button now also comes back to the deep link the person was trying to open. See `docs/OIDC_LOGIN_SETUP.md`.

### Patch Changes

- Updated dependencies [d14bf2c]
  - @eventuras/payload-oidc-auth@0.2.0
  - @eventuras/payload-vipps-auth@0.3.2

## 0.31.1

### Patch Changes

- 226ec5f: Only a system admin can add a user to a website or change their site roles. The `tenants` field on users had no field-level access, so a user could join any website as its admin by updating their own document, and a site admin could do the same for the users of their sites.

## 0.31.0

### Minor Changes

- a94812f: A "Happenings" block for pages: the site's upcoming happenings as a compact list, the next ones first, with a heading, a limit and the option to include past ones.
- 5123449: With `OIDC_SYSTEM_ADMIN_ROLE` set, the OIDC provider (Keycloak) is the source of the global roles: every login through it sets `roles` from its claims, so a user with the named role is a system admin and one without it is not, whatever was granted by hand. The roles of such users are read-only in the admin, and a first user the provider creates no longer becomes a system admin by being first (one created with a password still does). `OIDC_ROLES_CLAIM` says where the roles are in the userinfo (default `realm_access.roles`). See `docs/OIDC_LOGIN_SETUP.md`.
- 33a49f2: `PASSWORD_LOGIN_ENABLED=false` makes an identity provider the only way into the admin: the login page loses the email and password form, and login, forgot password and reset password answer 403 over REST and GraphQL. Sessions and API keys are unaffected. Ignored, with an error logged, unless OIDC or Vipps login is on. Setting it back to `true` is the break-glass; see `docs/OIDC_LOGIN_SETUP.md`.

### Patch Changes

- 8edae0e: Only a system admin can grant or take away the global `system-admin` role. The field's access let site admins through as well, so a site admin could make any user they may update, themselves included, a system admin. The first user on an empty install still becomes one.
- Updated dependencies [5123449]
  - @eventuras/payload-oidc-auth@0.1.1
  - @eventuras/payload-vipps-auth@0.3.1

## 0.30.0

### Minor Changes

- b5e6a19: Articles and other `/c/` pages show their contributors under the lead: "Av Kari Nordmann og Ola Nordmann" in Norwegian, "By … and …" in English. Contributors were stored but never shown.
- 6f20044: The Content block's editor has bulleted and numbered lists, block quotes and horizontal rules. The site already rendered them; now they can be written, and imported content that has them (from WordPress, say) opens in the admin.
- 3f54e1a: Happenings get an "External event" field: which system the event also lives in (Eventuras) and its uuid there, so a happening can be matched with the event it is about.
- d696ff5: A start on the magazine front page. The site settings have a header navigation, shown as links in a sticky top bar with a menu button on small screens. The Archive block has a heading, a link to the full list and a layout: a grid of cards, a featured story with the rest beside it, or a compact list. Its documents are teasers in the magazine look (picture, topic and date, serif title, lead); articles come newest first, and happenings from the next one on. Collection listings use the same teasers.
- e161801: Vipps Login goes through `@eventuras/payload-oidc-auth`, which serves the login routes as Payload endpoints and matches users by their Vipps subject (the new `identities` field on users). An email Vipps has not verified no longer links to an existing user. Ready for more identity providers.
- ca9bd62: Login through any OpenID Connect provider, such as Keycloak (Tessera), configured with `OIDC_LOGIN_ENABLED`, `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `OIDC_ALLOW_SIGNUP` and `OIDC_LOGIN_LABEL`. The routes are `/api/auth/oidc/*`, and a button appears on the admin login.
- 18e81f9: Redirects now work for any path, not only `/c/…`: a page that isn't found, or a first segment that isn't a locale (`/nyheter/<slug>` from an old site), is looked up in Redirects before the 404. These answer 308, so search engines move the old URL's ranking to the new one.

### Patch Changes

- 52ad16c: Follow-up to the search topics fix: the search collection's topics array no longer declares its own `id` field, so Payload's built-in row id (with its generated default) is used. Without it, a document with any topic failed to save with `null value in column "id"`.
- a759714: Saving an article, note or page with a topic that another document already had could be lost without an error: the search index stored the topic's id as the array row's id, the duplicate rolled back the save, and the search plugin only logged it. Search topics no longer reuse the topic's id.
- 9c72271: Sentry SDK 11. The SDK dropped the `sendDefaultPii` switch and now collects everything unless told otherwise, so `SENTRY_SEND_DEFAULT_PII` keeps its meaning by turning the new `dataCollection` options off when it is unset: no user info, cookies, headers, query strings, request bodies, stack frame variables or database queries leave the server. With it set, the SDK's defaults apply.
- edbd3c1: The image runs Node with jemalloc (`LD_PRELOAD`). With glibc's allocator, memory grew with every media upload and was never returned, so a run of ordinary images could get the process OOM-killed; sharp recommends jemalloc on glibc.
- Updated dependencies [e161801]
- Updated dependencies [e161801]
  - @eventuras/payload-oidc-auth@0.1.0
  - @eventuras/payload-vipps-auth@0.3.0

## 0.29.2

### Patch Changes

- 99598b8: Share images (og:image, twitter:image) use the website's own domain, like the canonical URL, instead of NEXT_PUBLIC_CMS_URL, which fell back to localhost where it was not set.

## 0.29.1

### Patch Changes

- 75027c5: Pages carry a canonical URL again: `<link rel="canonical">` and `og:url` are the website's first domain plus the path the document is served at. The old code depended on a `locale` property documents never have, so no page had one, and it would have built collection URLs without `/c/` and the collection name. The home page is canonical at the locale root, and a site reached on a secondary domain points at its first.
- 98a4354: The frontend serves only the site's own published content. The page, collection, resource and term routes and the archive block queried without a tenant filter, so another site's article or page rendered by URL on any domain (`www.losvikkommune.no/no/c/artikler/<other-site-slug>--<id>`), and a never-published page rendered at its URL. Every visitor-facing query now goes through `siteWhere`: the website of the request's host for collections with a tenant, every document for the shared ones (people, organizations), and published documents only, except in preview where the signed-in editor sees drafts. A URL that belongs to another site, or to an unpublished document, is a 404. The sitemaps use the same helper.
- f4b5267: Fix images not rendering in the built image. `next.config.js` builds `images.remotePatterns` from `CMS_ALLOWED_ORIGINS` and `NEXT_PUBLIC_CMS_URL`, and Next bakes the result into the build output. Both were declared as Dockerfile `ARG`s — under a comment stating they must be available at build time — but the Docker workflow never passed them. The shipped allowlist was therefore just `localhost`, which `dangerouslyAllowLocalIP` rejects outside development, so every `/_next/image` request for media returned 400.
  
  `ImageMedia` now reduces media URLs that point back at this site to a path. A local path is optimised without consulting `remotePatterns`, so media renders on any tenant domain without rebuilding the image for each one — which matters because the browser's own origin was being prepended to relative URLs, making every image depend on an allowlist keyed to per-site domains. A genuinely foreign host, such as a CDN or storage with Payload's access control disabled, is left absolute and still needs an entry; the match is anchored on a `/` boundary so a lookalike domain is not treated as our own.
  
  The two build args are now passed as well, from repository variables rather than secrets, since a public URL and a domain list are not secret. They are additive: unset, the behaviour is what it is today.
- 644e2c1: Unpublished documents are no longer readable over the API: pages, cases, products, terms and timelines listed never-published documents to visitors. Site editors see their drafts again: articles and instructions let only system admins past `_status: published`, which hid drafts in the admin. All seven collections now read with `authenticatedOrPublished` inside `siteScoped`.
- a2e9a73: `articles-sitemap.xml` is removed: `collections-sitemap.xml` lists the same articles, and the sitemap index never pointed at it. The unused `getHost` helper, which read a variable that does not exist, goes too.
- 9f98dbd: Each site gets a `robots.txt` and a `sitemap.xml` index on its own domain, pointing at its pages and collections sitemaps. Neither existed: the `next-sitemap` config that was meant to generate them never ran, and it is removed.
- e395caa: The search index is per site: `/api/search` listed every site's entries. Entries now carry the website of the document they index, visitors only get the entries of the site they are on, and a migration fills in the website for existing entries.
- 0ab13b0: Each site's API and sitemaps answer for that site only. One deployment serves every website, and the REST API read with the same public access on every domain: `GET /api/pages` on one site returned the pages of all of them, and `/api/websites` listed every website with its domains. Public reads of the content collections (pages, articles, notes, products, cases, happenings, instructions, quotes, sources, terms, timelines, topics) and of the websites are now constrained to the website whose `domains` include the request's host, the same lookup the frontend makes. A host no website is configured for gets a 403. Users signed in to the admin are unaffected: the multi-tenant plugin keeps scoping members to their websites, and system admins see everything. The Local API called without a request stays unscoped, so server code that reads for a visitor still filters by tenant itself.
  
  The sitemaps are built per site, for the host they are requested on. They used `NEXT_PUBLIC_CMS_URL` as the base, which is one URL for every site and in production was unset, so they listed `https://example.com/…`, and they listed every site's documents. The collection sitemaps now point at `/{locale}/c/{collection}/{slug}--{id}`, where those pages actually are (the `/c/` was missing), and use each locale's own slug. The pages sitemap lists the home page at the locale root and nested pages at their breadcrumb path, and no longer lists `/search`, which does not exist. Shared collections without a tenant (people, organizations) are listed on every site, as they are served on every site. The sitemaps are cached per site and rebuilt hourly, where before a collection sitemap was kept until the next restart.
- c881cec: Sitemaps update as soon as content is published, unpublished or deleted. One hook on every listed collection expires the sitemap caches; before, the article hook touched no sitemap, the case hook named a tag that did not exist, the other collections had no hook, and the `revalidateTag` profile in use served the old sitemap once more before refreshing. The redirects cache gets the same immediate expiry.

## 0.29.0

### Minor Changes

- 82c77a0: Sentry is configured at runtime instead of being baked into the image, so the published image can be run by anyone: with their own Sentry project or without Sentry. Set `SENTRY_DSN` (and `SENTRY_ENVIRONMENT`, optionally `SENTRY_SEND_DEFAULT_PII=true`) in the environment. The frontend hands the DSN to the browser in meta tags, so browser errors now also report the right environment. The build no longer takes `NEXT_PUBLIC_FEATURE_SENTRY`, `NEXT_PUBLIC_SENTRY_DSN` or `NEXT_PUBLIC_CMS_SENTRY_SEND_DEFAULT_PII`; those still work as a fallback where they are set at runtime. **Deployments that use Sentry must set `SENTRY_DSN`**, or Sentry is off after upgrading. Browser errors in the Payload admin are no longer reported; server errors from it still are.

### Patch Changes

- ab18fbf: Checkout: the cart is emptied on the server once the order is created, so it no longer comes back on the next visit. The confirmation page only shows the customer's email and address to the session that paid. When the payment status cannot be confirmed in time, the page says so instead of spinning. Aborted, expired or cancelled payments are reported at once from the Vipps API. Alerts about a paid payment without an order now reach the website's sales contacts, are sent once per payment, and raise a critical report when nobody could be notified.
- c4c9ad1: Cart: every component shares one cart, so the count in the header follows every change. Quantity clicks show at once and reach the server in order, so fast clicks are no longer lost, and "Kjøp nå med Vipps" waits until they have. Products that can no longer be bought are removed from the cart when it loads and when checkout opens, with a notice. The cart drawer and checkout show an error with a retry button when prices cannot be loaded, instead of an empty drawer, and older price answers no longer overwrite newer ones. In production the server refuses to start without a valid SESSION_SECRET.
- c7ea632: Checkout charges what the order contains. The Vipps amount was computed from the items the browser sent, while the order was built from the cart saved on the server, and the check after payment compared the authorized amount with the order total excluding VAT, so a payment up to the VAT short (or for a different cart, from another tab) became an order. Now the payment is priced from the cart as it is saved, the amount and payment reference are stored on that cart before Vipps is called, and order creation requires the authorized amount to equal that amount plus shipping. A mismatch no longer drops the order: it is created on hold, logged as CRITICAL and recorded as a `payment.amount_mismatch` business event. Payment events from the webhook do not release an order that is on hold or canceled.
  
  Cart lines are validated on the server: quantities must be whole numbers from 1 to 99, and only published, non-shipping products of the current website can be added or priced. The Carts hook rejects an invalid quantity instead of rounding it, the Vipps receipt carries each line's total VAT, and a product's 0% VAT is no longer turned into 25%. The session id used for the cart rate limit is kept between attempts.
  
  Errors are logged with their message and stack. `logger.error({ error })` wrote `"error": {}`, because pino only serializes errors under `err`; the logger now serializes both, and `@eventuras/logger` is a server external package so this configuration reaches every route. `SESSION_SECRET`, which the cart session needs, is documented in `.env.example` and set by the AppHost.
- 952b6d3: Checkout: functions only the server should call are no longer server actions. Before, anyone who knew their action id could call them from outside. They include creating an order from given payment details, sending the orphaned-payment alert, adding a payment reference to the session, and recording order events. Two unused actions are removed. The payment failure event records only a known reason, for a payment the session started. Customer email addresses in logs are masked, and shipping addresses are no longer logged. The cart drawer and checkout use Norwegian texts.
- dbcd5ec: One order per payment, and payment events only move statuses forward. The Vipps webhook and the return page both create the order for a payment, and each checked for an existing one before creating its own, so arriving together they made two orders and sent two confirmations. Orders now carry the payment's `paymentReference` with a unique index: the second insert fails and that caller uses the first order, and a user created from the Vipps profile at the same moment is handled the same way. Only an `AUTHORIZED` payment becomes an order; a cancelled (`TERMINATED`) or unfinished one used to be recorded as captured.
  
  Transaction and order statuses follow `canTransitionTransaction` and `canTransitionOrderFromPayment` in `lib/commerce/orderStatusRules.ts`. A late or retried event (a `CREATED` after `AUTHORIZED`, an `AUTHORIZED` after capture) no longer moves a payment or order back, a completed order is not reopened and its confirmation not resent, and orders on hold or canceled are left to a person. The return page no longer overwrites a status the webhook has moved further, and a transaction the webhook created is linked to the order.
- 42b2c5b: Turn Sentry on in the built image. `NEXT_PUBLIC_FEATURE_SENTRY` gates every `Sentry.init()` call, the Dockerfile defaults it to `false`, and the Docker workflow never passed it — so every image shipped with Sentry inert while the DSN, org, project and source-map upload were all wired up correctly. Nothing was reporting. The build arg is now passed, tied to whether a DSN is configured, since without one each Sentry config skips init anyway.
  
  Sending user PII from the server is now opt-in. `sentry.server.config.ts` fell back to `sendDefaultPii: true` when `NEXT_PUBLIC_CMS_SENTRY_SEND_DEFAULT_PII` was unset, unlike the client and edge configs, which fall back to `false` — and the runtime image never carried that variable, so the fallback was what the server actually used. Enabling Sentry without this would have started sending PII unasked. The runtime stage now carries the variable too, so the server reads the value that was configured rather than falling back at all.
- 3941398: Sentry: source maps are uploaded from the Docker build again. The build exported the auth token under a name Sentry does not read. Events carry the commit as release, and the server reports under `SENTRY_ENVIRONMENT` (e.g. staging or production), read at runtime. Server, edge and browser share one set of init options. The Payload error hook sends the IP address only with the PII opt-in. System admins can open `/api/sentry-check` to send a test event and see whether Sentry is on.
- 063c396: Select the Vipps environment with `VIPPS_API_URL` everywhere. The library and the app already did, but the CLI scripts each had their own flag: `packages/vipps/scripts` read `VIPPS_USE_TEST_MODE` and `apps/historia/scripts/vipps-get-payment.ts` read `VIPPS_IS_TEST`, both deriving the URL themselves. Three names for one setting, and the scripts ignored the `VIPPS_API_URL` sitting in the `.env` file they load with `--env-file`, so setting it to production left `webhook:setup`, `webhook:list`, `webhook:delete` and `payment:get` quietly talking to test. They now read `VIPPS_API_URL`, with the same `https://apitest.vipps.no` default as the app, so a forgotten variable still cannot reach production.
  
  **If you have `VIPPS_USE_TEST_MODE=false` or `VIPPS_IS_TEST=false` in a local `.env`, replace it with `VIPPS_API_URL=https://api.vipps.no`.** The old names are no longer read, so those scripts would otherwise fall back to the test environment. `webhook:setup` now prints the API URL it resolved rather than a TEST/PRODUCTION label derived from a separate flag that could disagree with it.
  
  Also drops two environment variables that were declared but never read: `VIPPS_CALLBACK_TOKEN` and `VIPPS_SUBSCRIPTION_KEY_SECONDARY`. Nothing consumed either one. Webhooks are authenticated by HMAC with `VIPPS_WEBHOOK_SECRET`, and the `callbackAuthorizationToken` the token's name suggests belongs to Vipps' dynamic shipping callback, which the checkout does not use — it sends `shipping.fixedOptions`. A declared but unread secret is worse than none, because it implies callbacks are verified by something that never verifies them.
  
  `VIPPS_API_URL` is now resolved through `resolveApiUrl()` in `@eventuras/vipps/vipps-core`, which trims the value and strips trailing slashes. Every caller builds endpoints as `${config.apiUrl}/...`, so a pasted `https://api.vipps.no/` produced `//accesstoken/get`; Vipps routes on the exact path, making that a 404 rather than a cosmetic difference. The app's own config read the variable verbatim too, so this closes it on the production path, not only in the scripts. The helper also replaces four copies of the `https://apitest.vipps.no` default, including the one in the startup log, so the logged URL can no longer disagree with the one the client calls.
  
  Removes `VIPPS_LOGIN_ENVIRONMENT`. Vipps Login had its own `'test' | 'production'` switch, mapped inside the plugin to `VippsEnvironments`, whose values are `https://apitest.vipps.no` and `https://api.vipps.no` — the same two URLs `VIPPS_API_URL` already carries. The OIDC issuer is that URL plus `/access-management-1.0/access/`, so it was a second way to express one setting, with its own silent test default, and it was never declared in `app.config.json` at all. The plugin now takes `apiUrl` instead of `environment`, and Login follows `VIPPS_API_URL` like payments do. It also picks up the trailing-slash normalisation, which the issuer's own `${apiUrl}/...` concatenation needed.
  
  > **Deployments must set `VIPPS_API_URL` before taking this.** Vipps Login now reads it. An environment that set `VIPPS_LOGIN_ENVIRONMENT=production` but left `VIPPS_API_URL` unset will fall back to the test environment, and real logins will fail against it. Check the startup log, which prints the resolved Vipps API URL and marks it `(test)`.
- fe0d986: The Vipps webhook no longer loses events. A payment event that failed to process was acknowledged with 200 and stored, so Vipps did not retry, and a retry would have been dropped as a duplicate anyway: a failed AUTHORIZED left its order pending for good. Now a failure is recorded on the event and answered with 500, and the retry processes the event again. A signed body that does not parse gets 400 instead of an endless retry, events reported with `success: false` (a failed capture or refund) are recorded without changing the payment, and events are identified by PSP reference, name, idempotency key and timestamp, so two operations sharing a key are no longer taken for one.
  
  An AUTHORIZED that arrives before the payment's CREATED now goes on to create the order instead of stopping after creating the transaction, and orders created from the webhook take their website from the cart rather than the webhook's host. The raw webhook body, with the customer's details, is no longer logged.
  
  Failures where a payment or order is at risk (a paid payment without an order, an amount mismatch, an event that could not be processed) are reported through `reportCritical`: logged as CRITICAL as before, and, when Sentry is configured with a DSN, sent to Sentry as an issue tagged with the payment reference, so they can raise an alert.
- Updated dependencies [063c396]
- Updated dependencies [fe0d986]
  - @eventuras/vipps@0.2.11
  - @eventuras/payload-vipps-auth@0.2.1

## 0.28.2

### Patch Changes

- 384d93d: Add the migration for `media._objectkey`, the column `@payloadcms/plugin-cloud-storage` contributes to the media collection. It had never been created, so every request that reached a media query in production failed with `column media._objectkey does not exist` — a 500 on any page carrying an image. The column is missing because `s3Storage` is enabled only when the `CMS_MEDIA_S3_*` vars are present, and the `migrate:create` that should have picked it up ran without them: the plugin was inert, so it contributed nothing to the diff and the snapshot never knew about the column. Generating the migration with the vars set produces exactly one statement, and a second `migrate:create` against the result is empty, so this was the only column outstanding.
  
  CI's existing schema check now runs with those vars set too. It is the step that compares the collections against the migrations, and without them it diffs an inert plugin — which is why it passed while prod was broken. Nothing contacts S3: the adapter has no `onInit` and builds its client lazily, so the values only have to be non-empty.
  
  The public site also gets its own error boundary at `app/(frontend)/error.tsx`. A throw under `(frontend)` previously climbed to `global-error.tsx`, which replaces the entire document, so one failing query looked like the whole site being down. The layout now stays mounted — header, navigation and footer keep working — and only the page body is replaced, with the error's digest shown so it can be matched against the server log and Sentry.

## 0.28.1

### Patch Changes

- 81a4512: Upgrade ratio-ui to 2.26.0. Its named themes are opt-in stylesheets now, so the frontend layout imports `themes/bureau.css` and `themes/ink.css`; without them a website set to Bureau or Ink would fall back to the default look.
- c1dcd2d: Upgrade ratio-ui to 2.27.0 and import its Bureau fonts (Pixelify Sans, Archivo and Space Mono), so websites on the Bureau theme get its typefaces instead of system fonts. The browser only downloads them on pages that use Bureau. 2.27.0 also gives Bureau hard shadows and square corners throughout.
- c6391ba: Remove `HeaderTheme`, left over from Payload's website template. It set `data-theme="dark"` or `"light"` on the `<header>` on some pages, which ratio-ui's `dark:` utilities read, so an article's header could be dark while the page was light. The header now follows the page's theme and color scheme like everything else.

## 0.28.0

### Minor Changes

- 6818e47: Websites get an Appearance section in their site settings: the ratio-ui theme (Default, Bureau or Ink) and the color scheme (Light, Dark, or Both, which follows the visitor's system setting and shows the light/dark toggle). The server renders them on `<html>` as `data-theme` and `data-color-scheme`, and the visitor's own choice is now stored as `data-color-scheme` under its own key instead of sharing `payload-theme` with the admin panel. Existing websites keep today's look: Default and Both.
  
  Site settings now live in `collections/Websites/siteSettings/`, one file per area, with the frontend helpers in `lib/site-settings/`.

### Patch Changes

- d9c91eb: Blocks follow the page's language. The archive block lists titles and links in the page's locale instead of the default one, and the products block's buttons, messages and "read more" link are in English on English pages.
- 5c9d2dc: Collection lists show each document's image and lead on its card, and names for persons and organizations, which the list no longer fetched. The "Showing 1 - 20 of 25" line under the pagination is in the page's language and names the collection, e.g. "Viser 1 - 20 av 25 artikler".
- 6a31c25: Collection lists and document pages show the requested language. They queried without a locale, so English pages listed Norwegian titles, linked to Norwegian slugs and showed Norwegian text. A document opened under the other language's slug is redirected to its own, and the redirects now keep the `/c/` in the path. A collection name from the other language (`/en/c/artikler/…`) is redirected too instead of failing with a 500, and an unknown one is a 404.
- 6fa0d17: `/api/health` reports the `version` and `revision` (commit SHA) of the running image, so a deploy can check that the new build is the one answering. Both are `null` outside the Docker image.
- d72be41: Image blocks render again when `NEXT_PUBLIC_CMS_URL` is set. Payload then returns absolute media URLs, and the image component put the site's URL in front of them once more (`https://sitehttps://site/api/media/…`), so any page with an image block failed with a 500. In development, cards and other optimized images from `localhost` load again: Next 16 refuses local addresses in the image optimizer, which is now allowed in development only.

## 0.27.0

### Minor Changes

- 646b77d: The public site is styled by ratio-ui throughout. Tailwind was never actually compiled for it, so many elements rendered unstyled; they now use ratio-ui components:
  
  - Form fields (text, email, number, textarea, select, country, state, checkbox) and the submit button.
  - Rich text: lists have bullets and numbers, and links are visibly links.
  - The instruction and resources blocks, the pending-payment notice at checkout, the cart's loading spinner, the payment status indicator and the hero lead.
  - The cart button shows the item count as a badge, and its label names the count for screen readers.
  
  The skip link now appears on keyboard focus and moves focus to the main content. Tailwind, the shadcn components, Radix and other unused dependencies are removed. Requires `@eventuras/ratio-ui` 2.25.

### Patch Changes

- 646b77d: Paging through a collection works. The Previous and Next buttons went to `/articles/page/N`, which does not exist, and the paged route always listed articles. Every collection now pages under its own localized URL (`/no/c/artikler/page/2`), with Norwegian labels on Norwegian pages.
- 646b77d: Form blocks: a required checkbox now shows "This field is required" when left unticked, and an invalid email address gets its own message ("Please enter a valid email address") instead of the required-field one, on optional fields too.
- 862f534: A failed Vipps payment is reported to the checkout page once, with its reason, instead of twice. It no longer logs an extra "unknown" payment-failure event.
- 1fb9dad: Draft preview now requires a signed-in user, not just the preview secret. Order emails set `<html lang>` for their locale.
- eb7f058: Addresses from Vipps Login are saved with street, postal code and city. The mapping used field names the user collection does not have, so only the label and country were stored.
- d2fe77a: Vipps Login no longer replaces a user's addresses. Only the address labelled "Vipps" is updated (or added if missing); addresses the user added themselves are kept. `mapVippsUser` now receives the existing user as a second argument, so mappers can merge instead of overwrite.
- 3066c30: When Vipps Login is not enabled (`VIPPS_LOGIN_ENABLED` is not `true`), the `/api/auth/vipps/*` routes answer 404 instead of failing with a 500, and the admin login page no longer shows the Vipps button.
- Updated dependencies [2239587]
- Updated dependencies [1fb9dad]
- Updated dependencies [d2fe77a]
  - @eventuras/notitia-templates@0.2.5
  - @eventuras/payload-vipps-auth@0.2.0

## 0.26.0

### Minor Changes

- 931b4b8: Release through a changesets pull request, and make CI a gate worth passing:
  typecheck, migrations against a real Postgres, a check that the schema still
  matches the collections, and a boot that renders the admin.

### Patch Changes

- f0be48a: Move to TypeScript 7.

## 0.25.22

### Patch Changes

- Updated dependencies [d2b4f73]
- Updated dependencies [7bcf252]
- Updated dependencies [7e4039e]
- Updated dependencies [0b2432a]
- Updated dependencies [7250e63]
  - @eventuras/fides-auth-next@0.3.0
  - @eventuras/fides-auth@0.9.0
  - @eventuras/ratio-ui@2.7.0
  - @eventuras/payload-vipps-auth@0.1.11
  - @eventuras/vipps@0.2.10
  - @eventuras/ratio-ui-next@0.1.29

## 0.25.21

### Patch Changes

- Updated dependencies [8e09062]
- Updated dependencies [a6ac019]
- Updated dependencies [7ccc38e]
  - @eventuras/core@0.4.0
  - @eventuras/ratio-ui@2.6.0
  - @eventuras/ratio-ui-next@0.1.28

## 0.25.20

### Patch Changes

- Updated dependencies [2fed638]
- Updated dependencies [e275a40]
- Updated dependencies [4939c3e]
- Updated dependencies [3b307db]
- Updated dependencies [c970894]
- Updated dependencies [23402a4]
- Updated dependencies [c3aa762]
  - @eventuras/fides-auth@0.8.0
  - @eventuras/fides-auth-next@0.2.0
  - @eventuras/ratio-ui@2.5.0
  - @eventuras/payload-vipps-auth@0.1.10
  - @eventuras/vipps@0.2.9
  - @eventuras/ratio-ui-next@0.1.27

## 0.25.19

### Patch Changes

- Updated dependencies [0457941]
  - @eventuras/ratio-ui@2.4.0
  - @eventuras/ratio-ui-next@0.1.26

## 0.25.18

### Patch Changes

- Updated dependencies [3b1c4fb]
- Updated dependencies [3796814]
  - @eventuras/ratio-ui@2.3.0
  - @eventuras/fides-auth@0.7.1
  - @eventuras/ratio-ui-next@0.1.25
  - @eventuras/fides-auth-next@0.1.12
  - @eventuras/payload-vipps-auth@0.1.9
  - @eventuras/vipps@0.2.8

## 0.25.17

### Patch Changes

- Updated dependencies [991b508]
- Updated dependencies [745a994]
- Updated dependencies [b399eb5]
  - @eventuras/ratio-ui@2.2.0
  - @eventuras/ratio-ui-next@0.1.24

## 0.25.16

### Patch Changes

- Updated dependencies [2842f02]
- Updated dependencies [ac349ed]
  - @eventuras/ratio-ui@2.1.0
  - @eventuras/core@0.3.1
  - @eventuras/ratio-ui-next@0.1.23

## 0.25.15

### Patch Changes

- da8ba03: Self-host the brand fonts (Source Serif 4 + Source Sans 3) and drop the Google Fonts CDN dependency.

  The fonts ship as variable WOFF2 in the published package, both axes (weight 200–900 + italic) covered. They're exposed as a separate opt-in stylesheet so the bundler keeps them as files rather than inlining them into the main CSS.

  ```ts
  // In your root layout — once
  import '@eventuras/ratio-ui/ratio-ui.css'
  import '@eventuras/ratio-ui/fonts.css' // new — adds Source Serif 4 + Source Sans 3
  ```

  Without the `fonts.css` import, the type tokens fall back to the system serif/sans stack defined in `tokens/typography.css` (`ui-serif, Georgia, serif` etc.). Existing apps using the Google Fonts CDN behavior will silently fall back to system fonts after upgrading without the new import.

  All apps in this repo (`apps/web`, `apps/historia`, `apps/idem-admin`, `apps/idem-idp`, `apps/dev-docs`) have been migrated to add the `fonts.css` import.

  ### License

  Source Serif 4 and Source Sans 3 are licensed under the SIL Open Font License 1.1. The full license text and copyright notices are bundled with the fonts at `src/fonts/OFL.txt` and ship with the published package.

  ### WOFF2

  The fonts are shipped as WOFF2 (variable). WOFF2 is supported in 97%+ of browsers and is roughly 60–75% smaller than the original variable TTFs (~1 MB total vs ~3 MB). The four files are roughly 137 KB / 168 KB (Sans italic / roman) and 343 KB / 424 KB (Serif italic / roman).

  ### Why a separate import

  Vite's library mode + Tailwind v4's CSS pipeline inline all `@font-face url()` references as base64 data URLs by default, which would have ballooned the bundled `ratio-ui.css`. Shipping `fonts.css` as a hand-written file outside the Vite bundle keeps the URLs intact, lets the consumer's bundler resolve them as separate cacheable assets, and keeps the main CSS small.

- Updated dependencies [c42ceff]
- Updated dependencies [90b83f5]
- Updated dependencies [9056263]
- Updated dependencies [f193007]
- Updated dependencies [0c33e7e]
- Updated dependencies [b2073e2]
- Updated dependencies [439d1bc]
- Updated dependencies [8d120ff]
- Updated dependencies [23bffe4]
- Updated dependencies [0026040]
- Updated dependencies [811526d]
- Updated dependencies [8c058ec]
- Updated dependencies [71d4644]
- Updated dependencies [212c407]
- Updated dependencies [6b4dc48]
- Updated dependencies [4df1e9b]
- Updated dependencies [67da869]
- Updated dependencies [22c3761]
- Updated dependencies [d2e3286]
- Updated dependencies [9e1c5e9]
- Updated dependencies [18c0976]
- Updated dependencies [2205b54]
- Updated dependencies [38f2ec7]
- Updated dependencies [47dc304]
- Updated dependencies [c403912]
- Updated dependencies [3522c1e]
- Updated dependencies [2382fb5]
- Updated dependencies [5775e95]
- Updated dependencies [2c509b0]
- Updated dependencies [71d4644]
- Updated dependencies [da8ba03]
- Updated dependencies [e941cf7]
- Updated dependencies [59474a4]
- Updated dependencies [294e31f]
- Updated dependencies [5220555]
- Updated dependencies [59fd88b]
- Updated dependencies [d86894a]
- Updated dependencies [a29b507]
  - @eventuras/ratio-ui@2.0.0
  - @eventuras/core@0.3.0
  - @eventuras/fides-auth@0.7.0
  - @eventuras/fides-auth-next@0.1.11
  - @eventuras/ratio-ui-next@0.1.22
  - @eventuras/notitia-templates@0.2.4
  - @eventuras/logger@0.8.1
  - @eventuras/app-config@0.1.4
  - @eventuras/payload-vipps-auth@0.1.8
  - @eventuras/vipps@0.2.7
  - @eventuras/core-nextjs@0.1.3

## 0.25.14

### Patch Changes

- Updated dependencies [7caaea2]
  - @eventuras/fides-auth@0.6.0
  - @eventuras/fides-auth-next@0.1.10
  - @eventuras/payload-vipps-auth@0.1.7
  - @eventuras/vipps@0.2.6

## 0.25.13

### Patch Changes

- Updated dependencies [135e60e]
- Updated dependencies [521eb30]
  - @eventuras/ratio-ui@1.3.0
  - @eventuras/ratio-ui-next@0.1.21

## 0.25.12

### Patch Changes

- Updated dependencies [a2e6ba0]
- Updated dependencies [0783155]
- Updated dependencies [b5de2d6]
- Updated dependencies [6dbc23a]
  - @eventuras/core@0.2.0
  - @eventuras/fides-auth@0.5.0
  - @eventuras/ratio-ui@1.2.0
  - @eventuras/fides-auth-next@0.1.9
  - @eventuras/payload-vipps-auth@0.1.6
  - @eventuras/vipps@0.2.5
  - @eventuras/ratio-ui-next@0.1.20

## 0.25.11

### Patch Changes

- Updated dependencies [839913f]
- Updated dependencies [0ec59ba]
  - @eventuras/ratio-ui@1.1.1
  - @eventuras/ratio-ui-next@0.1.19

## 0.25.10

### Patch Changes

- Updated dependencies [161ee7b]
  - @eventuras/ratio-ui@1.1.0
  - @eventuras/ratio-ui-next@0.1.18

## 0.25.9

### Patch Changes

- Updated dependencies [3543c98]
- Updated dependencies [ea5bb15]
- Updated dependencies [7d2b896]
- Updated dependencies [fc1f5dc]
  - @eventuras/ratio-ui@1.0.4
  - @eventuras/fides-auth@0.4.0
  - @eventuras/logger@0.8.0
  - @eventuras/ratio-ui-next@0.1.17
  - @eventuras/fides-auth-next@0.1.8
  - @eventuras/payload-vipps-auth@0.1.5
  - @eventuras/vipps@0.2.4

## 0.25.8

### Patch Changes

- 7c9fe79: chore: update dependencies
- Updated dependencies [7c9fe79]
  - @eventuras/app-config@0.1.3
  - @eventuras/core-nextjs@0.1.3
  - @eventuras/core@0.1.1
  - @eventuras/fides-auth-next@0.1.7
  - @eventuras/fides-auth@0.3.1
  - @eventuras/logger@0.7.1
  - @eventuras/notitia-templates@0.2.3
  - @eventuras/payload-vipps-auth@0.1.4
  - @eventuras/ratio-ui-next@0.1.16
  - @eventuras/ratio-ui@1.0.3
  - @eventuras/vipps@0.2.3

## 0.25.7

### Patch Changes

- Updated dependencies [e0b00a9]
  - @eventuras/ratio-ui@1.0.2
  - @eventuras/ratio-ui-next@0.1.15

## 0.25.6

### Patch Changes

- e073558: Rename component exports that shadow built-in globals (Error → ErrorBlock/FieldError, Number → NumberField), remove identical sub-expressions in Link, and fix duplicate CSS properties with missing font fallback
- b3d101f: Fix SonarCloud reliability issues: use locale-aware string sorting and replace unsafe `any` intersection type
- Updated dependencies [e073558]
- Updated dependencies [b3d101f]
- Updated dependencies [4b30339]
  - @eventuras/ratio-ui@1.0.1
  - @eventuras/notitia-templates@0.2.2
  - @eventuras/fides-auth-next@0.1.6
  - @eventuras/ratio-ui-next@0.1.14

## 0.25.5

### Patch Changes

- Updated dependencies [6e7d2d4]
- Updated dependencies [abaa171]
- Updated dependencies [202f819]
- Updated dependencies [7b0c54c]
  - @eventuras/logger@0.7.0
  - @eventuras/ratio-ui@1.0.0
  - @eventuras/fides-auth-next@0.1.5
  - @eventuras/payload-vipps-auth@0.1.3
  - @eventuras/vipps@0.2.2
  - @eventuras/ratio-ui-next@0.1.13

## 0.25.4

### Patch Changes

- Updated dependencies [d5634da]
  - @eventuras/ratio-ui@0.14.1
  - @eventuras/ratio-ui-next@0.1.12
  - @eventuras/toast@0.2.11

## 0.25.3

### Patch Changes

- Updated dependencies [bbb9111]
- Updated dependencies [0e1796e]
  - @eventuras/ratio-ui@0.14.0
  - @eventuras/ratio-ui-next@0.1.11
  - @eventuras/toast@0.2.10

## 0.25.2

### Patch Changes

- Updated dependencies [d752b18]
- Updated dependencies [0b4b869]
  - @eventuras/fides-auth@0.3.0
  - @eventuras/ratio-ui@0.13.0
  - @eventuras/fides-auth-next@0.1.4
  - @eventuras/payload-vipps-auth@0.1.2
  - @eventuras/vipps@0.2.1
  - @eventuras/ratio-ui-next@0.1.10
  - @eventuras/toast@0.2.9

## 0.25.1

### Patch Changes

- Updated dependencies [fce9a48]
- Updated dependencies [cc205db]
- Updated dependencies [21d0d6f]
  - @eventuras/ratio-ui@0.12.0
  - @eventuras/ratio-ui-next@0.1.9
  - @eventuras/toast@0.2.8

## 0.25.0

### Minor Changes

- 33c72c2: Add sales report feature for accounting
  - New admin view at `/admin/sales-report` for generating sales reports
  - Product summary grouped by product and VAT rate
  - Transaction summary showing authorized, captured, refunded, and pending totals
  - Receipt-style order cards with full transaction details
  - Date range presets: Last week, Previous month, Year to date, Custom
  - Print-optimized styling with page breaks between receipts
  - Extended standalone receipt route with transaction details

### Patch Changes

- Updated dependencies [c32e23c]
- Updated dependencies [39bd56b]
- Updated dependencies [c32e23c]
  - @eventuras/ratio-ui@0.11.0
  - @eventuras/ratio-ui-next@0.1.8
  - @eventuras/toast@0.2.7

## 0.24.0

### Minor Changes

- 61b3f06: Add Instructions Collection for procedural content

  Implements a new Instructions collection (slug: `instructions`) using a story-based block architecture for flexible procedural and instructional content:

  **New Blocks:**
  - **ResourcesBlock**: Unified block for materials and tools (differentiated by type field)
    - Supports localized names, descriptions, quantities, and units
    - Section-specific or top-level placement
  - **InstructionBlock**: Individual instruction steps
    - Optional images with rich text captions
    - Localized titles and content
  - **InstructionSection**: Hierarchical grouping of instructions and resources
    - Nested block support for organized multi-phase procedures

  **Features:**
  - Story-based architecture reusing proven `storyField()` pattern
  - Full localization support for all text fields
  - Live preview and draft/publish workflow
  - Automatic cache invalidation on publish
  - SEO metadata and Open Graph support
  - Import/export capability

  **Use Cases:**
  - Cooking recipes with ingredients and steps
  - Assembly instructions with required tools
  - IT procedures and test plans
  - How-to guides and tutorials

  The flexible block model allows editors to create flat instruction lists, nested sections, or mixed narrative + procedural content. Shopping list aggregation can be performed by filtering ResourcesBlocks by type.

  See ADR 0010 for architectural decisions and implementation details.

### Patch Changes

- b44822c: Upgrade dependencies across monorepo

  This update brings the latest stability improvements and bug fixes from upstream dependencies.

- Updated dependencies [4a6097f]
  - @eventuras/ratio-ui@0.10.1
  - @eventuras/ratio-ui-next@0.1.7
  - @eventuras/toast@0.2.6

## 0.23.0

### Minor Changes

- edca705: Adds publishedAt to notes
- fad550a: Add Timeline collection for chronological event management

  Implements a new Timeline collection (slug: `timelines`) for managing historical events with:
  - Flexible date precision (exact to century level, with circa support)
  - Event relationships (caused_by, led_to, part_of, concurrent_with)
  - Full versioning support for scholarly updates
  - Multi-tenant organization isolation
  - SEO optimization with schema.org Event markup

  Localized as "timelines" (English) / "tidslinjer" (Norwegian).

  See ADR 0008 for architectural decisions and rationale.

- 621d692: Add Media Collections for organizing media assets

  Implements a new Media Collections collection (slug: `media-collections`) for organizing media assets:
  - Named collections with localized names and descriptions
  - Optional hierarchical structure (collections can have parent collections)
  - Auto-generated slugs for URL-friendly references
  - Circular reference prevention to avoid invalid parent-child relationships
  - Backward compatible: existing media remains uncategorized

  Media now has an optional `collection` field to assign it to a collection.

  Enables better organization as media library grows, with support for folder-like structures (e.g., "Marketing > Social Media > 2025").

  See ADR 0009 for architectural decisions and future ACL implementation plans.

### Patch Changes

- d1b48c4: Add API key authentication support for programmatic access to Media and Notes collections.

  **Documentation:**
  - ADR 0011: API Keys for Media and Notes - architecture decision and rationale
  - Administrator guide with setup instructions and code examples

  This enables external services and automation scripts to authenticate with Historia's REST API using stable, non-expiring credentials while maintaining strict access control.

## 0.22.0

### Minor Changes

- 004280c: Add Terms/Glossary collection for knowledge management. A flexible glossary/terminology collection with hybrid structure supporting both nested and flat organization patterns.

## 0.21.0

### Features

- Add Quotes and Sources collections with schema.org JSON-LD support

  This release introduces two new Payload collections for managing quotations and bibliographic sources:

  **Quotes Collection:**
  - Single author (Person) with fallback to attributionText
  - Rich text quote content with localization
  - Source relationship with optional locator (page numbers, timestamps)
  - Context field for additional attribution details
  - Auto-generated titles from author + resourceId
  - ResourceId-based public URLs (`/[locale]/i/quote/[resourceId]`)
  - Schema.org Quotation JSON-LD for SEO

  **Sources Collection:**
  - Contributors array with roles (author, editor, translator, etc.)
  - Polymorphic contributors (Persons or Organizations)
  - CSL JSON-compatible source types (book, article-journal, webpage, etc.)
  - Publication context (journal, volume, issue, pages)
  - Multiple file uploads support
  - Identifiers array (ISBN, DOI, PMID, arXiv, ISSN)
  - Conditional fields based on source type
  - ResourceId-based public URLs (`/[locale]/i/source/[resourceId]`)
  - Schema.org CreativeWork JSON-LD with intelligent type mapping

  **Additional Features:**
  - Live preview support for both collections
  - Localized URL segments (quote/sitat, source/kilde)
  - XSS-safe JSON-LD injection
  - Polymorphic relationship handling throughout
  - Database migrations included

## 0.20.1

### Patch Changes

- 4c39083: Enhanced richText editor with inline formatting toolbar. Added Bold, Italic, and Link features with support for internal links to articles, cases, pages, and notes. Increased Server Actions body size limit to 10mb to support larger content.

## 0.20.0

### Minor Changes

- Rename "Projects" collection to "Cases" for modern case study UX

  **Breaking Changes:**
  - Collection slug changed from `projects` to `cases`
  - Database tables renamed (migration provided: `20260122_191632_cases`)
  - URLs changed from `/c/projects/*` to `/c/cases/*` (EN) and `/c/spor/*` (NO)
  - TypeScript types updated: `Project` → `Case`, `ProjectsSelect` → `CasesSelect`

  **Migration Required:**
  Run `pnpm payload migrate` to rename database tables and update relationships.

  **What Changed:**
  - Collection folder: `collections/Projects/` → `collections/Cases/`
  - Collection slug: `'projects'` → `'cases'`
  - Localized names: EN "Cases", NO "Spor" (tracks/traces)
  - Archive block and related content fields updated
  - All foreign key relationships maintained

## 0.19.3

### Patch Changes

- Add verified user fields with Vipps integration
  - Add `name_verified` field to Users collection for tracking verified name data from trusted identity providers
  - Implement field-level access control - only system-admin can edit verified fields
  - Update user name and phone from Vipps payment flow (verified data from Folkeregisteret)
  - Update user name and phone from Vipps Login flow
  - Create business events for audit trail when user data is verified
  - Add database migration to set `name_verified=false` for existing users
  - Add administrator documentation for Vipps Commerce and Vipps Login user data handling

## 0.19.2

### Patch Changes

- feat(historia): implement status-based order access control

  Introduces business rules for order editing based on order status:
  - **New module**: `lib/commerce/` with reusable business logic
    - `orderStatusRules.ts` - Pure status validation functions
    - `orderPermissions.ts` - Payload access control integration
    - Clean, testable API for order status rules
  - **Access control**:
    - Pending/Processing orders: Editable by commerce managers and admins
    - On-hold/Completed/Canceled orders: System admins only
    - Protects financial integrity and audit trails
  - **Documentation**: New administrator guide at `docs/administrator/orders.md`
    - Detailed permission matrices
    - Role-based access breakdown
    - Practical examples and troubleshooting

  This pattern can be reused for other commerce rules (refunds, shipments, etc.).

## 0.19.1

### Patch Changes

- Updated dependencies
  - @eventuras/ratio-ui@0.10.0
  - @eventuras/ratio-ui-next@0.1.6
  - @eventuras/toast@0.2.5

## 0.19.0

### Minor Changes

- ### 🧱 Features

  **historia:**
  - Implement site roles RBAC system (ADR 0001) for fine-grained access control
  - Add Vipps Login authentication plugin for Payload CMS
  - Implement dynamic allowed domains for images
  - Add square1080 media sizes for better image handling
  - Enhance product handling with dynamic rendering and showImage prop
  - Implement order status email notifications
  - Add tax exemption handling and order received email template
  - Add customer phone handling in order notifications
  - Add 'data' column to transactions table
  - Implement database storage for carts during payment initiation
  - Enhance webhook processing with tenant determination and improved logging
  - Handle transactions without orders better
  - Update media and SEO for sites
  - Update collections pages layout
  - Update shipping option names for clarity
  - Add Sentry integration for error tracking and monitoring
  - Enhance image handling and build configuration

  **notitia-templates:**
  - Support for order status notifications
  - Enhanced email templates for customer communication

  ### 🐞 Bug Fixes

  **historia:**
  - Update architecture decision links and role descriptions in RBAC guide
  - Correct image size handling
  - Remove unused ProductDetailClient import
  - Update order confirmation hook to fetch populated product relationships
  - Enhance Vipps payment fetching and logging
  - Log warning when transaction exists but order is not created
  - Improve webhook URL handling
  - Allow null values for order_id in transactions table
  - Fetch user email directly for sales contacts in order confirmation
  - Standardize Sentry DSN configuration
  - Update Sentry configuration for proper error tracking
  - Increase Node.js heap size for large builds
  - Update Sentry auth token handling
  - Update Sentry configuration to use NEXT_PUBLIC_CMS_SENTRY_DSN

  ### ♻️ Refactoring

  **historia:**
  - Streamline access control for system admins
  - Remove admin and user from global roles
  - Enhance image handling and build configuration for Next.js
  - Enhance payment validation and logging in checkout process
  - Implement hooks for auto-populating order item fields
  - Enhance tenant determination logic in payment processing
  - Code review fixes and improvements

  ### 📝 Documentation

  **historia:**
  - Accept ADR 0001 - Site Roles and Access Control
  - Add role-based auth specification
  - Update editor rights documentation

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @eventuras/ratio-ui@0.9.0
  - @eventuras/notitia-templates@0.2.1
  - @eventuras/logger@0.6.0
  - @eventuras/vipps@0.2.0
  - @eventuras/ratio-ui-next@0.1.5
  - @eventuras/toast@0.2.4
  - @eventuras/fides-auth@0.2.1
  - @eventuras/fides-auth-next@0.1.3
  - @eventuras/payload-vipps-auth@0.1.1

## 0.18.1

### Patch Changes

- fix: use norwegien shipping confirmation as default

## 0.18.0

### Minor Changes

- 830907b: ### 🧱 Features
  - feat(historia): integrate Sentry for error tracking (453bc9e) [@eventuras/historia]
  - feat(historia): add sentry (2837fa4) [@eventuras/historia]

- feat: adds shipping confirmation

### Patch Changes

- Updated dependencies
  - @eventuras/notitia-templates@0.2.0

## 0.17.2

### Patch Changes

- feat(historia): adds phone number to packing view

## 0.17.1

### Patch Changes

- ### 🐞 Bug Fixes
  - fix(historia): enhance customer name display and order total calculation (9c119fb) [@eventuras/historia]
  - fix(historia): display customer name in shipping address (e3102ab) [@eventuras/historia]

  ### ⚙️ CI/CD
  - ci(historia): optimize image build process (49c56a8) [@eventuras/historia]

## 0.17.0

### Minor Changes

- ### 🧱 Features
  - feat(historia): add packing queue functionality (9449285) [@eventuras/historia]

- chore: update deps

### Patch Changes

- Updated dependencies
  - @eventuras/ratio-ui-next@0.1.4
  - @eventuras/core-nextjs@0.1.2
  - @eventuras/app-config@0.1.2
  - @eventuras/ratio-ui@0.8.2
  - @eventuras/toast@0.2.3

## 0.16.3

### Patch Changes

- ### 🐞 Bug Fixes
  - feat(historia,vipps): handle orphaned payments (a1b2c3d) [@eventuras/historia]
  - fix(historia): callback to origin domain (9f51549) [@eventuras/historia]

## 0.16.2

### Patch Changes

- chore: update dependencies across frontend packages
- Updated dependencies
  - @eventuras/notitia-templates@0.1.1
  - @eventuras/fides-auth-next@0.1.2
  - @eventuras/ratio-ui-next@0.1.3
  - @eventuras/core-nextjs@0.1.1
  - @eventuras/app-config@0.1.1
  - @eventuras/ratio-ui@0.8.1
  - @eventuras/vipps@0.1.2
  - @eventuras/toast@0.2.2

## 0.16.1

### Patch Changes

- ### 🐞 Bug Fixes
  - fix(historia): add the missing migrations (bec19fe) [@eventuras/historia]

## 0.16.0

### Minor Changes

- ### 🧱 Features
  - feat(historia): add contact points with user relationships (638c432) [@eventuras/historia]
  - feat(historia): add ObfuscatedEmail in footer for email protection (b109673) [@eventuras/historia]
  - feat(historia): enhance locale handling in RootLayout component (359a936) [@eventuras/historia]
  - feat(historia): add skip to main content link for improved accessibility (a7455c3) [@eventuras/historia]
  - feat(historia): implement dynamic metadata generation for pages (e093e95) [@eventuras/historia]
  - feat(historia): upgrades footer with better styled links (e77d214) [@eventuras/historia]

## 0.15.0

### Minor Changes

- ### 🧱 Features
  - feat(historia): enhance layout with Container and Grid components for improved structure (494dbe9) [@eventuras/historia]
  - feat(historia): adds mcp server and import/export (a1a2bae) [@eventuras/historia]

## 0.14.2

### Patch Changes

- Updated dependencies
  - @eventuras/ratio-ui@0.8.0
  - @eventuras/ratio-ui-next@0.1.2
  - @eventuras/toast@0.2.1

## 0.14.1

### Patch Changes

- ### 🧹 Maintenance
  - chore(historia, eslint-config): deps (6239f22) [@eventuras/historia]

## 0.14.0

### Minor Changes

- 4f5eac8: ### 🧱 Features
  - feat(historia): implement order status update based on transaction status (00fa8ed) [@eventuras/historia]

  ### 🧹 Maintenance
  - chore(historia): add indexes and migrations (0d9de2e) [@eventuras/historia]

  ### ⚙️ CI/CD
  - ci(historia): enhance CI/CD workflow (87c2014) [@eventuras/historia]
  - ci(historia): implement health check endpoint for service status (5799169) [@eventuras/historia]

### Patch Changes

- ### 🐞 Bug Fixes
  - fix(historia): create ISR cache directory with correct permissions (9a925ec) [@eventuras/historia]
  - fix(historia): update Dockerfile to install sharp dependencies (b4bb94f) [@eventuras/historia]
  - fix(historia): ensure .next/server directory exists and is writable (cf88fed) [@eventuras/historia]

  ### ⚙️ CI/CD
  - ci(historia): remove obsolete CI workflow (3eccc8b) [@eventuras/historia]

## 0.13.0

### Minor Changes

- ### 🧱 Features
  - feat(historia): enhance page routing with breadcrumbs URL support (bbef557) [@eventuras/historia]
  - feat(historia): add Image block with media and caption support (915ced8) [@eventuras/historia]

## 0.12.0

### Minor Changes

- ### 🧱 Features
  - feat(historia): add payment cancellation and refund functionality (fc2b293) [@eventuras/historia]
  - feat(historia): implement order shipment (a2cf745) [@eventuras/historia]
  - feat(historia): enhance shipping details and address (bd84c9f) [@eventuras/historia]

## 0.11.0

### Minor Changes

- ### 🧱 Features
  - feat(historia): share persons, organisations and places across tenants (39ec11e) [@eventuras/historia]
  - feat(historia): add shipments collection (b96ca90) [@eventuras/historia]

## 0.10.0

### Minor Changes

### 🧱 Features

- feat(historia): add BusinessEvents collection (f414a2e) [@eventuras/historia]
- feat(historia): refactor pricing structure to handle VAT calculations (7947a93) [@eventuras/historia]
- feat(historia): add footer component (e1a3b37) [@eventuras/historia]
- feat(historia): add Nav block and enhance Organizations and Websites collections (d29b7c7) [@eventuras/historia]
- feat(historia): add ProductsBlock (d7539ce) [@eventuras/historia]
- feat(historia): add database migration step in Dockerfile build process (d572a21) [@eventuras/historia]
- feat(historia): add support for BuildKit secrets in Dockerfile (0619aa9) [@eventuras/historia]
- feat(historia): migrate to ePayment API (1775ed7) [@eventuras/historia]
- feat(historia): enhance Vipps payment integration (0687d9f) [@eventuras/historia]
- feat(historia): enhance product detail (ee04795) [@eventuras/historia]
- feat(historia): implement cart functionality in navbar (40fb8d6) [@eventuras/historia]
- feat(historia): implement Vipps Express payment flow and callback handling (a7ca655) [@eventuras/historia]
- feat(historia): add Vipps Express Checkout button (7c836df) [@eventuras/historia]
- feat(historia): implement cart functionality with localStorage (8324365) [@eventuras/historia]
- feat(historia): add transactions collection (442a3df) [@eventuras/historia]
- feat(historia): add orders collection with access control and hooks for price population (883d97e) [@eventuras/historia]
- feat(historia): add product collection (131f10c) [@eventuras/historia]
- feat(historia): update collection translations and URL formatting for slug and resourceId (6f891d8) [@eventuras/historia]

### ♻️ Refactoring

- refactor(historia): use common url field (550daab) [@eventuras/historia]
- refactor(historia): update user references (ce71d95) [@eventuras/historia]
- refactor(historia,vipps): add Vipps integration library with ePayment API and core utilities (53dfff5) [@eventuras/historia]
- refactor(historia): payment processing and integrate Vipps API (91d530d) [@eventuras/historia]
- refactor(historia): refactor Vipps checkout integration and enhance error handling (aa7f285) [@eventuras/historia]

### 🧹 Maintenance

- chore(historia): implement shipping options (60c2041) [@eventuras/historia]
- chore(historia): use standard button for paying (3ef995e) [@eventuras/historia]
- chore(historia,app-config): update app-config (2642b6b) [@eventuras/historia]
- chore(historia): update Dockerfile and payload config (e4b091b) [@eventuras/historia]
- chore(historia): do not require user relationship on orders (5b4e8a5) [@eventuras/historia]
- chore(historia): clean up code structure and remove unused code snippets (fee8a1a) [@eventuras/historia]
- chore(historia): add Node.js >=20.9.0 engine requirement (6a939c6) [@eventuras/historia]
- chore(web,historia): upgrade next js to v16 (0d5a7a8) [@eventuras/historia]

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @eventuras/logger@0.5.0
  - @eventuras/fides-auth@0.2.0
  - @eventuras/toast@0.2.0
  - @eventuras/ratio-ui@0.7.0
  - @eventuras/fides-auth-next@0.1.1
  - @eventuras/vipps@0.1.1
  - @eventuras/app-config@0.1.0
  - @eventuras/core@0.1.0
  - @eventuras/core-nextjs@0.1.0
  - @eventuras/ratio-ui-next@0.1.1

## 0.9.0

### Minor Changes

- ## Initial history (pre-Changesets)
  - feat(historia): add multitenancy (6aa9683)
  - refactor(historia): use 3100 as default port (802e096)
  - fix(historia): update dockerfile.historia (#929) (5cda838)
  - fix(historia): update dockerfile.historia (624b9e6)
  - fix(historia): refactors homepage logic (e6fb3e4)
  - fix(historia): use localized urls in cards (247a982)
  - feat(historia): homepage based on domain (a7c8b5d)
  - feat(historia): adjjust collection slugs (c097dd0)
  - feat(historia): adds ArchiveBlock and refactors story field (0c5dc66)
  - feat(historia): websites collection (d5bff16)
  - feat(historia): localized collection slugs (c6f0f00)
  - feat(historia): scale images when needed (21ac700)
  - refactor(historia): metadata refactoring (c8d07e1)
  - feat(historia): localized collection urls (d7c8038)
  - feat(historia): docker support (667d68c)
  - feat(historia): initial database migrations (41bfd15)
  - fix(historia): remove middleware logging (3fc5602)
  - refactor(historia): page components and improves data handling (7f3ca5d)
  - feat(historia): slug and resourceId for person collection (3a10b80)
  - feat(historia): use resourceId on more collections (2590f00)
  - fix(historia): use collectionarchive correct (a037864)
  - feat(historia): better scandinavian letter slugs (d7adfae)
  - feat(historia): notes pages (2ad35c6)
  - fix(historia): fixes localized home page (b2879e1)
  - refactor(historia): updates field configurations (b19f965)
  - feat(historia): image caption field to support rich text (04630ae)
  - feat(historia): more localization support (0e8569a)
  - feat(historia): simplify logo (77419f2)
  - chore(historia): upgrade to payload 3.15.1 (a182e37)
  - feat(historia): add localisation (b74005c)
  - feat(historia): ui adjustments (9b98989)
  - ci(historia): use npm (363cf47)
  - refactor(historia): removes unused block components (1681c43)
  - refactor(historia): refactors collections and fields for consistency (565a4e8)
  - fix(historia): remove padding for some components (efa6d4d)
  - fix(historia): page refresh (5fcc9c0)
  - ci(historia): remove engines (e9547e3)
  - ci(historia): allow node 22 (120283a)
  - ci(historia): specify engines (ebe8662)
  - fix(historia): update person role component (dd5a994)
  - chore(historia): upgrade payload cms to 3.14 (970ed19)
  - fix(historia): clean up fields (925741c)
  - feat(historia): projects collection (87149ce)
  - chore(historia): payload v3.12 (d711755)
  - feat(historia): adding nested pages (4494765)
  - feat(historia): update articles frontend (7c69cfa)
  - feat(historia): adds richtext field (bda10ea)
  - refactor(historia): change s3 provider (20c8d83)
  - feat(historia): geopoint field (eef5c2d)
  - refactor(historia): renamed image field (0ae659e)
  - fix(historia): update storage plugin (623dc17)
  - refactor(historia): move plugins to separate file (9010979)
  - chore(historia): npm updates (4271ccf)
  - feat(historia): happening program (23cddbc)
  - chore(historia): update payload types (6ba37e9)
  - feat(historia): add config and keyvalues fields (4eb6f62)
  - fix(historia): do not require featured image (15c88b1)
  - feat(historia): remove required story (d2cdac3)
  - ci(historia): require server url (93eb994)
  - feat(historia): add cors policy (c6836f9)
  - refactor(historia): featured image (0eacfb2)
  - ci(historia): add lint/build/deploy actions (7fca38a)
  - feat(historia): adds pages (d4b39ef)
  - feat(historia): adds nested docs and redirects (05c292a)
  - feat(historia): adds s3 media support (1766a93)
  - feat(historia): remove parents (dafa8f6)
  - feat(historia): add articles model (e3ff3db)
  - feat(historia): add access control to collections (d9e0934)
  - feat(historia): add notes model (a4ac1a6)
  - feat(historia): switch to lexical editor (17ad755)
  - fix(historia): null check user in admin check (5ad2214)
  - feat(historia): add media, persons and org (bf1c1ea)
  - feat(historia): license information model (fbcf34a)
  - feat(historia): add roles to users model (11e919c)
  - feat(cms): add happenings collection (2dd1f73)
  - feat(cms): adds places collection (62a3404)
  - feat(cms): initialize payload (b9b66db)
