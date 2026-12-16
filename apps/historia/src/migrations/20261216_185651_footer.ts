import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres';
import type { Payload } from 'payload';

type SQL = ReturnType<typeof sql>;

/**
 * The footer: a tagline, a copyright line, bottom bar links and a fill. Navigation texts become per language, and an internal link can
 * point to a page, an article, a course or a product. The footer's columns
 * can also be text or the publisher.
 *
 * The generated statements drop `title` and `text` from the navigation blocks
 * and `page_id` from internal links. Before they do, the texts are copied to
 * the default locale, and the pages to `websites_rels` at the path Payload
 * uses for a relationship in a block (`{block path}.{index}.doc`, the index
 * counted from 0 where `_order` counts from 1). `down` copies them back and
 * removes links that a page-only link cannot hold.
 *
 * The publisher was shown in every footer; now it shows where its block is.
 * A website with a publisher gets that block first among its columns, so its
 * footer looks as before. The columns after it move one place, and with them
 * the paths of the links inside them. `down` removes the text and publisher
 * columns and closes the gaps they leave.
 */

const columnsPath = 'siteSettings.footer.navigation';
/** The tables of blocks inside a footer column, whose paths hold the column's index. */
const itemTables = [
  'websites_blocks_internal_link',
  'websites_blocks_external_link',
  'websites_blocks_separator',
] as const;

function defaultLocale(payload: Payload): string {
  const { localization } = payload.config;
  return localization ? localization.defaultLocale : 'en';
}

/** The column index in a path under the columns, such as the 1 in `….navigation.1.items`. */
function columnIndex(path: SQL) {
  return sql`split_part(${path}, '.', 4)::int`;
}

/** A path under the columns with its column index moved by `by`. */
function moveColumn(path: SQL, by: SQL) {
  const head = sql`${columnsPath}::text || '.'`;
  return sql`${head} || (${columnIndex(path)} + ${by}) || substr(${path}, length(${head} || split_part(${path}, '.', 4)) + 1)`;
}

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_websites_site_settings_appearance_footer_surface" AS ENUM('default', 'transparent', 'primary', 'secondary', 'accent', 'dark');
  CREATE TABLE "websites_blocks_internal_link_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "websites_blocks_external_link_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "websites_blocks_nav_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  
  CREATE TABLE "websites_blocks_footer_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "websites_blocks_footer_text_locales" (
  	"title" varchar,
  	"text" jsonb NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "websites_blocks_footer_publisher" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "websites_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" uuid,
  	"articles_id" uuid,
  	"courses_id" uuid,
  	"products_id" uuid
  );
  
  ALTER TABLE "websites_blocks_internal_link" DROP CONSTRAINT "websites_blocks_internal_link_page_id_pages_id_fk";
  
  DROP INDEX "websites_blocks_internal_link_page_idx";
  ALTER TABLE "websites" ADD COLUMN "site_settings_appearance_footer_surface" "enum_websites_site_settings_appearance_footer_surface";
  ALTER TABLE "websites_locales" ADD COLUMN "site_settings_footer_tagline" varchar;
  ALTER TABLE "websites_locales" ADD COLUMN "site_settings_footer_copyright" varchar;
  ALTER TABLE "websites_blocks_internal_link_locales" ADD CONSTRAINT "websites_blocks_internal_link_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites_blocks_internal_link"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_blocks_external_link_locales" ADD CONSTRAINT "websites_blocks_external_link_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites_blocks_external_link"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_blocks_nav_locales" ADD CONSTRAINT "websites_blocks_nav_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites_blocks_nav"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_blocks_footer_text" ADD CONSTRAINT "websites_blocks_footer_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_blocks_footer_text_locales" ADD CONSTRAINT "websites_blocks_footer_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites_blocks_footer_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_blocks_footer_publisher" ADD CONSTRAINT "websites_blocks_footer_publisher_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_rels" ADD CONSTRAINT "websites_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."websites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_rels" ADD CONSTRAINT "websites_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_rels" ADD CONSTRAINT "websites_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_rels" ADD CONSTRAINT "websites_rels_courses_fk" FOREIGN KEY ("courses_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_rels" ADD CONSTRAINT "websites_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "websites_blocks_internal_link_locales_locale_parent_id_uniqu" ON "websites_blocks_internal_link_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "websites_blocks_internal_link_locales_parent_id_idx" ON "websites_blocks_internal_link_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "websites_blocks_external_link_locales_locale_parent_id_uniqu" ON "websites_blocks_external_link_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "websites_blocks_external_link_locales_parent_id_idx" ON "websites_blocks_external_link_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "websites_blocks_nav_locales_locale_parent_id_unique" ON "websites_blocks_nav_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "websites_blocks_nav_locales_parent_id_idx" ON "websites_blocks_nav_locales" USING btree ("_parent_id");
  CREATE INDEX "websites_blocks_footer_text_order_idx" ON "websites_blocks_footer_text" USING btree ("_order");
  CREATE INDEX "websites_blocks_footer_text_parent_id_idx" ON "websites_blocks_footer_text" USING btree ("_parent_id");
  CREATE INDEX "websites_blocks_footer_text_path_idx" ON "websites_blocks_footer_text" USING btree ("_path");
  CREATE UNIQUE INDEX "websites_blocks_footer_text_locales_locale_parent_id_unique" ON "websites_blocks_footer_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "websites_blocks_footer_text_locales_parent_id_idx" ON "websites_blocks_footer_text_locales" USING btree ("_parent_id");
  CREATE INDEX "websites_blocks_footer_publisher_order_idx" ON "websites_blocks_footer_publisher" USING btree ("_order");
  CREATE INDEX "websites_blocks_footer_publisher_parent_id_idx" ON "websites_blocks_footer_publisher" USING btree ("_parent_id");
  CREATE INDEX "websites_blocks_footer_publisher_path_idx" ON "websites_blocks_footer_publisher" USING btree ("_path");
  CREATE INDEX "websites_rels_order_idx" ON "websites_rels" USING btree ("order");
  CREATE INDEX "websites_rels_parent_idx" ON "websites_rels" USING btree ("parent_id");
  CREATE INDEX "websites_rels_path_idx" ON "websites_rels" USING btree ("path");
  CREATE INDEX "websites_rels_pages_id_idx" ON "websites_rels" USING btree ("pages_id");
  CREATE INDEX "websites_rels_articles_id_idx" ON "websites_rels" USING btree ("articles_id");
  CREATE INDEX "websites_rels_courses_id_idx" ON "websites_rels" USING btree ("courses_id");
  CREATE INDEX "websites_rels_products_id_idx" ON "websites_rels" USING btree ("products_id");`);

  const locale = defaultLocale(payload);
  const copies = [
    sql`INSERT INTO "websites_blocks_nav_locales" ("title", "_locale", "_parent_id")
      SELECT "title", ${locale}::"_locales", "id" FROM "websites_blocks_nav" WHERE "title" IS NOT NULL`,
    sql`INSERT INTO "websites_blocks_internal_link_locales" ("text", "_locale", "_parent_id")
      SELECT "text", ${locale}::"_locales", "id" FROM "websites_blocks_internal_link" WHERE "text" IS NOT NULL`,
    sql`INSERT INTO "websites_blocks_external_link_locales" ("text", "_locale", "_parent_id")
      SELECT "text", ${locale}::"_locales", "id" FROM "websites_blocks_external_link"`,
    sql`INSERT INTO "websites_rels" ("parent_id", "path", "pages_id")
      SELECT "_parent_id", "_path" || '.' || ("_order" - 1) || '.doc', "page_id"
      FROM "websites_blocks_internal_link" WHERE "page_id" IS NOT NULL`,
    sql`DELETE FROM "websites_blocks_internal_link" WHERE "page_id" IS NULL`,
  ];
  // One statement each: a statement with parameters cannot hold several.
  for (const statement of copies) await db.execute(statement);

  // The publisher first among the columns of each website that has one.
  const withPublisher = sql`SELECT "id" FROM "websites" WHERE "publisher_id" IS NOT NULL`;
  const publisherColumn = [
    ...itemTables.map(
      (table) => sql`UPDATE ${sql.identifier(table)} SET "_path" = ${moveColumn(sql`"_path"`, sql`1`)}
        WHERE "_path" LIKE ${`${columnsPath}.%`} AND "_parent_id" IN (${withPublisher})`,
    ),
    sql`UPDATE "websites_rels" SET "path" = ${moveColumn(sql`"path"`, sql`1`)}
      WHERE "path" LIKE ${`${columnsPath}.%`} AND "parent_id" IN (${withPublisher})`,
    sql`UPDATE "websites_blocks_nav" SET "_order" = "_order" + 1
      WHERE "_path" = ${columnsPath} AND "_parent_id" IN (${withPublisher})`,
    sql`INSERT INTO "websites_blocks_footer_publisher" ("_order", "_parent_id", "_path", "id")
      SELECT 1, "id", ${columnsPath}, substr(md5(random()::text || "id"::text), 1, 24)
      FROM "websites" WHERE "publisher_id" IS NOT NULL`,
  ];
  for (const statement of publisherColumn) await db.execute(statement);

  await db.execute(sql`
  ALTER TABLE "websites_blocks_internal_link" DROP COLUMN "text";
  ALTER TABLE "websites_blocks_internal_link" DROP COLUMN "page_id";
  ALTER TABLE "websites_blocks_external_link" DROP COLUMN "text";
  ALTER TABLE "websites_blocks_nav" DROP COLUMN "title";`)
}

export async function down({ db, payload }: MigrateDownArgs): Promise<void> {
  const locale = defaultLocale(payload);
  // Only link columns go back; the rest close up behind them, with the paths
  // of the links inside.
  const linkColumns = sql`SELECT "id", "_parent_id", "_order" - 1 AS "from",
      row_number() OVER (PARTITION BY "_parent_id" ORDER BY "_order") - 1 AS "to"
    FROM "websites_blocks_nav" WHERE "_path" = ${columnsPath}`;
  const closeUp = [
    sql`DELETE FROM "websites_blocks_footer_text"`,
    sql`DELETE FROM "websites_blocks_footer_publisher"`,
    ...itemTables.map(
      (table) => sql`UPDATE ${sql.identifier(table)} t
        SET "_path" = ${moveColumn(sql`t."_path"`, sql`c."to" - c."from"`)}
        FROM (${linkColumns}) c
        WHERE t."_parent_id" = c."_parent_id" AND t."_path" LIKE ${`${columnsPath}.%`}
          AND ${columnIndex(sql`t."_path"`)} = c."from"`,
    ),
    sql`UPDATE "websites_rels" r
      SET "path" = ${moveColumn(sql`r."path"`, sql`c."to" - c."from"`)}
      FROM (${linkColumns}) c
      WHERE r."parent_id" = c."_parent_id" AND r."path" LIKE ${`${columnsPath}.%`}
        AND ${columnIndex(sql`r."path"`)} = c."from"`,
    sql`UPDATE "websites_blocks_nav" n SET "_order" = c."to" + 1
      FROM (${linkColumns}) c WHERE n."id" = c."id"`,
  ];
  for (const statement of closeUp) await db.execute(statement);

  const copies = [
    sql`DELETE FROM "websites_blocks_internal_link" WHERE "_path" = 'siteSettings.footer.bottomLinks'`,
    sql`DELETE FROM "websites_blocks_external_link" WHERE "_path" = 'siteSettings.footer.bottomLinks'`,
    sql`ALTER TABLE "websites_blocks_internal_link" ADD COLUMN "text" varchar`,
    sql`ALTER TABLE "websites_blocks_internal_link" ADD COLUMN "page_id" uuid`,
    sql`ALTER TABLE "websites_blocks_external_link" ADD COLUMN "text" varchar`,
    sql`ALTER TABLE "websites_blocks_nav" ADD COLUMN "title" varchar`,
    sql`UPDATE "websites_blocks_nav" b SET "title" = l."title"
      FROM "websites_blocks_nav_locales" l
      WHERE l."_parent_id" = b."id" AND l."_locale" = ${locale}::"_locales"`,
    sql`UPDATE "websites_blocks_internal_link" b SET "text" = l."text"
      FROM "websites_blocks_internal_link_locales" l
      WHERE l."_parent_id" = b."id" AND l."_locale" = ${locale}::"_locales"`,
    sql`UPDATE "websites_blocks_external_link" b SET "text" = l."text"
      FROM "websites_blocks_external_link_locales" l
      WHERE l."_parent_id" = b."id" AND l."_locale" = ${locale}::"_locales"`,
    sql`UPDATE "websites_blocks_external_link" SET "text" = coalesce("url", '') WHERE "text" IS NULL`,
    sql`UPDATE "websites_blocks_internal_link" b SET "page_id" = r."pages_id"
      FROM "websites_rels" r
      WHERE r."parent_id" = b."_parent_id"
        AND r."path" = b."_path" || '.' || (b."_order" - 1) || '.doc'`,
    sql`DELETE FROM "websites_blocks_internal_link" WHERE "page_id" IS NULL`,
    sql`ALTER TABLE "websites_blocks_internal_link" ALTER COLUMN "page_id" SET NOT NULL`,
    sql`ALTER TABLE "websites_blocks_external_link" ALTER COLUMN "text" SET NOT NULL`,
  ];
  for (const statement of copies) await db.execute(statement);

  await db.execute(sql`
   ALTER TABLE "websites_blocks_internal_link_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "websites_blocks_external_link_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "websites_blocks_nav_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "websites_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "websites_blocks_internal_link_locales" CASCADE;
  DROP TABLE "websites_blocks_external_link_locales" CASCADE;
  DROP TABLE "websites_blocks_nav_locales" CASCADE;
  DROP TABLE "websites_rels" CASCADE;
  DROP TABLE "websites_blocks_footer_text" CASCADE;
  DROP TABLE "websites_blocks_footer_text_locales" CASCADE;
  DROP TABLE "websites_blocks_footer_publisher" CASCADE;
  ALTER TABLE "websites_blocks_internal_link" ADD CONSTRAINT "websites_blocks_internal_link_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "websites_blocks_internal_link_page_idx" ON "websites_blocks_internal_link" USING btree ("page_id");
  ALTER TABLE "websites" DROP COLUMN "site_settings_appearance_footer_surface";
  ALTER TABLE "websites_locales" DROP COLUMN "site_settings_footer_tagline";
  ALTER TABLE "websites_locales" DROP COLUMN "site_settings_footer_copyright";
  DROP TYPE "public"."enum_websites_site_settings_appearance_footer_surface";`)
}
