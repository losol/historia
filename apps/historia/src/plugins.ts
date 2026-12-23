/**
 * Payload CMS Plugins Configuration
 *
 * Centralized configuration for all Payload plugins used in Historia.
 */

import { type OidcProvider, oidcAuthPlugin } from '@eventuras/payload-oidc-auth';
import { vippsProvider } from '@eventuras/payload-vipps-auth';
import { formBuilderPlugin } from '@payloadcms/plugin-form-builder';
import { importExportPlugin } from '@payloadcms/plugin-import-export';
import { mcpPlugin } from '@payloadcms/plugin-mcp';
import { multiTenantPlugin } from '@payloadcms/plugin-multi-tenant';
import { nestedDocsPlugin } from '@payloadcms/plugin-nested-docs';
import { redirectsPlugin } from '@payloadcms/plugin-redirects';
import { searchPlugin } from '@payloadcms/plugin-search';
import { seoPlugin } from '@payloadcms/plugin-seo';
import { FixedToolbarFeature, HeadingFeature, lexicalEditor } from '@payloadcms/richtext-lexical';
import { s3Storage } from '@payloadcms/storage-s3';
import type { CollectionConfig, Plugin } from 'payload';
import { anyone } from '@/access/anyone';
import { isSystemAdmin, isSystemAdminAccess } from '@/access/isSystemAdmin';
import { siteScoped } from '@/access/siteScoped';
import { allowedOrigins, getAllowedDomainsFromAllowedOrigins } from '@/config/allowed-origins';
import { revalidateRedirects } from '@/hooks/revalidateRedirects';
import { requireAdminAccessForMcp, restrictMcpKeyCreation } from '@/lib/mcp/access';
import { getOidcLoginEnv } from '@/lib/oidc/login-config';
import { globalRolesFromClaims } from '@/lib/oidc/roles';
import { mergeVippsAddress } from '@/lib/vipps/login-address';
import { getVippsLoginEnv } from '@/lib/vipps/login-config';
import type { Config, User } from '@/payload-types';
import { beforeSyncWithSearch } from '@/search/beforeSync';
import { searchFields } from '@/search/fieldOverrides';
import { getUserTenantIDs } from '@/utilities/getUserTenantIDs';

const requiredS3MediaVars = [
  'CMS_MEDIA_S3_ACCESS_KEY_ID',
  'CMS_MEDIA_S3_ENDPOINT',
  'CMS_MEDIA_S3_SECRET_ACCESS_KEY',
  'CMS_MEDIA_S3_REGION',
  'CMS_MEDIA_S3_BUCKET',
];

type UserAddress = NonNullable<User['addresses']>[number];

const areAllS3VarsPresent = requiredS3MediaVars.every((varName) => process.env[varName]);

const vippsLogin = getVippsLoginEnv();
const oidcLogin = getOidcLoginEnv();

// The identity providers that are turned on. Vipps has its own package, for the
// headers its userinfo endpoint wants; any plain OIDC provider, such as Keycloak
// (Tessera), goes through the generic one with its settings from the environment.
// biome-ignore lint/suspicious/noExplicitAny: each provider carries its own user-info type
const identityProviders: OidcProvider<any>[] = [];

if (oidcLogin.enabled) {
  identityProviders.push({
    name: 'oidc',
    label: oidcLogin.label,
    issuer: oidcLogin.issuer,
    clientId: oidcLogin.clientId,
    clientSecret: oidcLogin.clientSecret,
    allowSignup: oidcLogin.allowSignup,
    mapUser: (user) => ({
      email: user.email,
      email_verified: user.email_verified,
      given_name: user.given_name,
      family_name: user.family_name,
      // With OIDC_SYSTEM_ADMIN_ROLE set, the provider is authoritative for the
      // global roles: they are set from its claims on every login, so a role
      // it no longer sends is taken away. Without it, roles are left alone.
      ...(oidcLogin.rolesSynced ? { roles: globalRolesFromClaims(user, oidcLogin) } : {}),
    }),
  });
}

if (vippsLogin.enabled) {
  identityProviders.push(
    vippsProvider({
      apiUrl: vippsLogin.apiUrl,
      clientId: vippsLogin.clientId,
      clientSecret: vippsLogin.clientSecret,

      mapVippsUser: (vippsUser, existingUser) => {
        // Only the address labelled "Vipps" is kept in sync; any others the user
        // added are left alone. See mergeVippsAddress.
        const addresses = mergeVippsAddress(
          existingUser && Array.isArray(existingUser.addresses)
            ? (existingUser.addresses as UserAddress[])
            : undefined,
          vippsUser.addresses,
        );

        return {
          email: vippsUser.email,
          email_verified: vippsUser.email_verified,
          given_name: vippsUser.given_name,
          middle_name: null, // Vipps doesn't provide middle_name as separate field
          family_name: vippsUser.family_name,
          name_verified: true,
          phone_number: vippsUser.phone_number,
          phone_number_verified: vippsUser.phone_number_verified,
          ...(addresses && { addresses }),
        };
      },
    }),
  );
}

/**
 * The plugins below add collections with no access of their own for writing,
 * and Payload's default then lets every logged-in user through, including one
 * who only signed up. Those that are not tied to a website are for system
 * admins: opening them to site roles would open every site's to each of them.
 * access/signedInWithoutRole.test.ts catches a collection left open.
 */
const forSystemAdmins = (collection: CollectionConfig): CollectionConfig => ({
  ...collection,
  access: {
    ...collection.access,
    create: isSystemAdminAccess,
    read: isSystemAdminAccess,
    delete: isSystemAdminAccess,
  },
});

export const plugins: Plugin[] = [
  importExportPlugin({
    collections: [
      { slug: 'articles' },
      { slug: 'instructions' },
      { slug: 'notes' },
      { slug: 'pages' },
      { slug: 'users' },
      { slug: 'orders' },
    ],
    // An export file holds a whole collection, users and orders among them, and
    // an import writes into one. The files record no owner, so "your own
    // exports" is not possible without adding one.
    overrideExportCollection: ({ collection }) => forSystemAdmins(collection),
    overrideImportCollection: ({ collection }) => forSystemAdmins(collection),
  }),
  mcpPlugin({
    collections: {
      articles: {
        enabled: true,
      },
      happenings: {
        enabled: true,
      },
      pages: {
        enabled: true,
      },
      notes: {
        enabled: true,
      },
      persons: {
        enabled: true,
      },
      organizations: {
        enabled: true,
      },
      topics: {
        enabled: true,
      },
      websites: {
        enabled: true,
      },
    },
    // Keys are for the people who may use the admin; see lib/mcp/access.ts.
    overrideApiKeyCollection: restrictMcpKeyCreation,
    overrideAuth: (_req, getDefaultMcpAccessSettings) =>
      requireAdminAccessForMcp(getDefaultMcpAccessSettings),
  }),
  s3Storage({
    enabled: areAllS3VarsPresent,
    collections: {
      media: true,
    },
    // All of these are set whenever the plugin is enabled (see areAllS3VarsPresent);
    // the '' fallbacks only reach a disabled plugin.
    bucket: process.env.CMS_MEDIA_S3_BUCKET ?? '',
    config: {
      credentials: {
        accessKeyId: process.env.CMS_MEDIA_S3_ACCESS_KEY_ID ?? '',
        secretAccessKey: process.env.CMS_MEDIA_S3_SECRET_ACCESS_KEY ?? '',
      },
      endpoint: process.env.CMS_MEDIA_S3_ENDPOINT ?? '',
      region: process.env.CMS_MEDIA_S3_REGION ?? '',
    },
  }),
  redirectsPlugin({
    collections: ['articles', 'notes', 'pages'],
    overrides: {
      // @ts-expect-error - This is a valid override, mapped fields don't resolve to the same type
      fields: ({ defaultFields }) => {
        return defaultFields.map((field) => {
          if ('name' in field && field.name === 'from') {
            return {
              ...field,
              admin: {
                description: 'You will need to rebuild the website when changing this field.',
              },
            };
          }
          return field;
        });
      },
      hooks: {
        afterChange: [revalidateRedirects],
      },
      // Visitors read them (the plugin's default); a redirect is not tied to a
      // website, so only system admins write them.
      access: {
        create: isSystemAdminAccess,
        update: isSystemAdminAccess,
        delete: isSystemAdminAccess,
      },
    },
  }),
  nestedDocsPlugin({
    collections: ['pages'],
    generateLabel: (_, doc) => doc.title as string,
    generateURL: (docs) => docs.reduce((url, doc) => `${url}/${doc.slug}`, ''),
  }),
  formBuilderPlugin({
    fields: {
      payment: false,
    },
    formOverrides: {
      fields: ({ defaultFields }) => {
        return defaultFields.map((field) => {
          if ('name' in field && field.name === 'confirmationMessage') {
            return {
              ...field,
              editor: lexicalEditor({
                features: ({ rootFeatures }) => {
                  return [
                    ...rootFeatures,
                    FixedToolbarFeature(),
                    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                  ];
                },
              }),
            };
          }
          return field;
        });
      },
      // Visitors read forms to fill them in (the plugin's default, which hides
      // the email settings from them); forms are not tied to a website, so only
      // system admins write them. A form's emails decide where submissions go.
      access: {
        create: isSystemAdminAccess,
        update: isSystemAdminAccess,
        delete: isSystemAdminAccess,
      },
    },
    formSubmissionOverrides: {
      // Anyone submits (the plugin's default); a submission holds what a person
      // wrote in, from every website, so only system admins read or delete them.
      access: {
        read: isSystemAdminAccess,
        delete: isSystemAdminAccess,
      },
    },
  }),
  searchPlugin({
    // Not lessons: a lesson is reached through its course, and may be closed to readers.
    collections: ['articles', 'courses', 'notes', 'pages'],
    beforeSync: beforeSyncWithSearch,
    searchOverrides: {
      // Visitors search the site they are on; the multi-tenant plugin scopes members.
      access: {
        read: siteScoped(anyone),
      },
      fields: ({ defaultFields }) => {
        return [...defaultFields, ...searchFields];
      },
    },
  }),
  // After searchPlugin, which adds the search collection this scopes.
  multiTenantPlugin<Config>({
    tenantsSlug: 'websites',
    cleanupAfterTenantDelete: false,
    collections: {
      articles: {},
      attempts: {},
      carts: {},
      cases: {},
      courses: {},
      enrollments: {},
      happenings: {},
      instructions: {},
      lessons: {},
      notes: {},
      orders: {},
      pages: {},
      products: {},
      progress: {},
      quotes: {},
      shipments: {},
      sources: {},
      terms: {},
      timelines: {},
      search: {},
      topics: {},
      transactions: {},
    },
    tenantField: {
      access: {
        read: () => true,
        update: ({ req }) => {
          // Check if user is from 'users' collection before passing to functions
          if (req.user && 'email' in req.user) {
            if (isSystemAdmin(req.user)) {
              return true;
            }
            return getUserTenantIDs(req.user).length > 0;
          }
          return false;
        },
      },
    },
    tenantsArrayField: {
      includeDefaultField: false,
    },
    useUsersTenantFilter: false,
    userHasAccessToAllTenants: (user) => {
      // Check if user is from 'users' collection before passing to isSystemAdmin
      return user && 'email' in user && isSystemAdmin(user);
    },
  }),
  // No collections: the SEO fields are placed by hand via `@/fields/seo`.
  // Registering the plugin still matters, as it provides the translations
  // those field components render with.
  seoPlugin({}),
  // Every identity provider goes through one plugin, which serves the login
  // routes under /api/auth/{provider} and matches users by the provider's
  // subject (the `identities` field). With no provider on, it does nothing.
  oidcAuthPlugin({
    // The domains Historia serves, so the login returns to the one the person is on.
    allowedDomains: () => getAllowedDomainsFromAllowedOrigins(allowedOrigins),
    providers: identityProviders,
  }),
];
