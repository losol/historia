---
'@eventuras/historia': patch
'@eventuras/payload-oidc-auth': patch
---

Dependency cleanup. Historia no longer installs `aws-crt`, a 45 MB native module the S3 media storage does not use. The OIDC plugin makes session ids with Node's own `crypto.randomUUID()` instead of the `uuid` package. Updates Sentry 11.27, jose 6.3.1, fflate 0.8.4, import-in-the-middle 3.7.2, Playwright 1.66, vite 8.4.2, Biome 2.6.11, changesets 3.2 and tsx 4.23.16.
