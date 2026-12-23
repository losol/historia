import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { postgresAdapter } from '@payloadcms/db-postgres';
import { sqliteAdapter } from '@payloadcms/db-sqlite';
import { nodemailerAdapter } from '@payloadcms/email-nodemailer';
import { en } from '@payloadcms/translations/languages/en';
import { nb } from '@payloadcms/translations/languages/nb';
import * as Sentry from '@sentry/nextjs';
import type { APIError, PayloadRequest } from 'payload';
import { buildConfig } from 'payload';
import sharp from 'sharp';
import { isSystemAdminAccess } from '@/access/isSystemAdmin';
import { defaultLexical } from '@/fields/defaultLexical';
import { sentryRuntimeConfig } from '@/lib/observability/sentryOptions';
import { Articles } from './collections/Articles';
import { Attempts } from './collections/Attempts';
import { BusinessEvents } from './collections/BusinessEvents';
import { Carts } from './collections/Carts';
import { Cases } from './collections/Cases';
import { Courses } from './collections/Courses';
import { Enrollments } from './collections/Enrollments';
import { Happenings } from './collections/Happenings';
import { Instructions } from './collections/Instructions';
import { Lessons } from './collections/Lessons';
import { Licenses } from './collections/Licenses';
import { Media } from './collections/Media';
import { MediaCollections } from './collections/MediaCollections';
import { Notes } from './collections/Notes';
import { Orders } from './collections/Orders';
import { Organizations } from './collections/Organizations';
import { Pages } from './collections/Pages';
import { Persons } from './collections/Persons';
import { Places } from './collections/Places';
import { Products } from './collections/Products';
import { Progress } from './collections/Progress';
import { Quotes } from './collections/Quotes';
import { Shipments } from './collections/Shipments';
import { Sources } from './collections/Sources';
import { Terms } from './collections/Terms';
import { Timelines } from './collections/Timelines';
import { Topics } from './collections/Topics';
import { Transactions } from './collections/Transactions';
import { Users } from './collections/Users';
import { Websites } from './collections/Websites';
import { allowedOrigins } from './config/allowed-origins';
import { migrations } from './migrations';
import { plugins } from './plugins';

const systemAdminsOnly = ({ req }: { req: PayloadRequest }): boolean =>
  isSystemAdminAccess({ req }) === true;

const locales = process.env.NEXT_PUBLIC_CMS_LOCALES
  ? process.env.NEXT_PUBLIC_CMS_LOCALES.split(',')
  : ['en'];
const defaultLocale = process.env.NEXT_PUBLIC_CMS_DEFAULT_LOCALE ?? 'en';

// Detect if we're in build mode (no database needed)
const isBuildMode =
  process.env.NEXT_PHASE === 'phase-production-build' ||
  process.env.PAYLOAD_DROP_DATABASE === 'true';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const cmsDatabaseUrl = process.env.CMS_DATABASE_URL || 'file:./historia.db';
// Use SQLite during build mode to avoid needing PostgreSQL connection
const isPostgres =
  !isBuildMode &&
  (cmsDatabaseUrl.startsWith('postgres://') || cmsDatabaseUrl.startsWith('postgresql://'));
// Use a temporary SQLite database during build
const buildDatabaseUrl = isBuildMode ? 'file:./.historia-build.db' : cmsDatabaseUrl;

// Email configuration - controlled by FEATURE_SMTP flag
const smtpEnabled = process.env.FEATURE_SMTP === 'enabled';

// Validate SMTP credentials when SMTP is enabled
if (smtpEnabled) {
  const missingCredentials = [];
  if (!process.env.SMTP_USER) missingCredentials.push('SMTP_USER');
  if (!process.env.SMTP_PASS) missingCredentials.push('SMTP_PASS');

  if (missingCredentials.length > 0) {
    throw new Error(
      `SMTP is enabled (FEATURE_SMTP=enabled) but required credentials are missing: ${missingCredentials.join(', ')}. ` +
        'Either provide the missing environment variables or disable SMTP by removing FEATURE_SMTP.',
    );
  }
}

const emailAdapter = smtpEnabled
  ? nodemailerAdapter({
      defaultFromAddress: process.env.SMTP_FROM_EMAIL || 'noreply@eventuras.local',
      defaultFromName: process.env.SMTP_FROM_NAME || 'Historia',
      transportOptions: {
        host: process.env.SMTP_HOST || 'localhost',
        port: Number.parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      },
    })
  : nodemailerAdapter({
      defaultFromAddress: 'noreply@eventuras.local',
      defaultFromName: 'Historia (Console Log)',
      // Log emails to console instead of sending
      // Using type assertion for nodemailer's stream transport options
      transportOptions: {
        streamTransport: true,
        newline: 'unix',
        buffer: true,
      } as Record<string, unknown>,
    });

export default buildConfig({
  admin: {
    // Chrome must not translate the admin. Translation swaps the page's text for
    // elements of its own, and React, which still holds the old text, crashes with
    // "Failed to execute 'removeChild'" at its next render: a new article lost its
    // form as soon as a title was typed. Editors who read Norwegian get the admin in
    // Norwegian instead (`i18n` below).
    meta: {
      other: { google: 'notranslate' },
    },
    components: {
      beforeLogin: ['@/components/BeforeLogin'],
      views: {
        // Drops the email and password form when PASSWORD_LOGIN_ENABLED is false.
        login: { Component: '@/components/Login' },
        packingQueue: {
          path: '/packing-queue',
          Component: '@/collections/Orders/views/PackingQueuePage',
          exact: true,
          meta: {
            title: 'Packing Queue',
            description: 'Orders ready to pack and ship',
          },
        },
        salesReport: {
          path: '/sales-report',
          Component: '@/collections/Orders/views/SalesReportPage',
          exact: true,
          meta: {
            title: 'Sales Report',
            description: 'Generate sales reports for accounting',
          },
        },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  db: isPostgres
    ? postgresAdapter({
        idType: 'uuid',
        pool: {
          connectionString: cmsDatabaseUrl,
        },
        // Never auto db push in production, even if HISTORIA_DB_DEV_PUSH is set
        push:
          process.env.NODE_ENV === 'production'
            ? false
            : process.env.HISTORIA_DB_DEV_PUSH === 'true',
        // Run migrations at runtime in production
        // https://payloadcms.com/docs/database/migrations#running-migrations-in-production
        prodMigrations: migrations,
      })
    : sqliteAdapter({
        idType: 'uuid',
        client: {
          url: buildDatabaseUrl,
        },
        push: true,
      }),
  collections: [
    Articles,
    BusinessEvents,
    Carts,
    Cases,
    Courses,
    Enrollments,
    Happenings,
    Instructions,
    Lessons,
    Licenses,
    Media,
    MediaCollections,
    Notes,
    Orders,
    Organizations,
    Pages,
    Persons,
    Places,
    Products,
    Progress,
    Attempts,
    Quotes,
    Shipments,
    Sources,
    Terms,
    Timelines,
    Topics,
    Transactions,
    Users,
    Websites,
  ],
  cors: allowedOrigins,
  csrf: allowedOrigins,
  editor: defaultLexical,
  email: emailAdapter,
  localization: {
    locales: locales,
    defaultLocale: defaultLocale,
    fallback: true,
  },
  // Payload picks the admin's language from the browser's, so a Norwegian browser
  // gets Norwegian, and each user can change it in their account.
  i18n: {
    supportedLanguages: { en, nb },
    fallbackLanguage: 'en',
  },
  hooks: {
    afterError: [
      async (args) => {
        // Only capture errors if Sentry was initialised (see sentry.server.config.ts).
        const sentryClient = Sentry.getClient();
        if (!sentryClient) {
          return;
        }

        const status = (args.error as APIError).status ?? 500;
        // Capture server errors (5xx) and optionally specific client errors
        if (status >= 500) {
          const context = {
            extra: {
              errorCollectionSlug: args.collection?.slug,
              url: args.req.url,
              method: args.req.method,
            },
            tags: {
              host: args.req.headers?.get('host') ?? undefined,
              userAgent: args.req.headers?.get('user-agent') ?? undefined,
              referer: args.req.headers?.get('referer') ?? undefined,
            },
            ...(args.req.user && {
              user: {
                id: args.req.user.id,
                collection: args.req.user.collection,
                // The IP address is personal data: only with the PII opt-in. The
                // header lists every proxy; the client's address is the first entry.
                ...(sentryRuntimeConfig()?.sendDefaultPii && {
                  ip_address:
                    args.req.headers?.get('X-Forwarded-For')?.split(',')[0]?.trim() || undefined,
                }),
              },
            }),
          };

          const id = Sentry.captureException(args.error, context);

          if (process.env.NODE_ENV === 'development') {
            args.req.payload.logger.info(
              `Captured exception ${id} to Sentry, error msg: ${args.error.message}`,
            );
          }
        }
      },
    ],
  },
  // The queue holds the import and export jobs. Payload lets every logged-in
  // user run, queue and cancel jobs by default; nothing here runs them on a
  // schedule, so only a system admin may, over /api/payload-jobs.
  jobs: {
    access: {
      run: systemAdminsOnly,
      queue: systemAdminsOnly,
      cancel: systemAdminsOnly,
    },
  },
  plugins: [
    ...plugins, // Additional plugins
  ],
  // Generate a random secret if CMS_SECRET is not provided (useful for build time)
  secret: process.env.CMS_SECRET || randomBytes(32).toString('hex'),
  serverURL: process.env.NEXT_PUBLIC_CMS_URL,
  sharp,
  telemetry: false,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
});
