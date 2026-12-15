import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_lessons_blocks_question_choice" AS ENUM('single', 'multiple');
  CREATE TYPE "public"."enum__lessons_v_blocks_question_choice" AS ENUM('single', 'multiple');
  CREATE TABLE "lessons_blocks_question_alternatives" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"correct" boolean DEFAULT false
  );
  
  CREATE TABLE "lessons_blocks_question_alternatives_locales" (
  	"text" varchar,
  	"feedback" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_question" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"choice" "enum_lessons_blocks_question_choice" DEFAULT 'single',
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_question_locales" (
  	"question" varchar,
  	"body" jsonb,
  	"explanation" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "_lessons_v_blocks_question_alternatives" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"correct" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_lessons_v_blocks_question_alternatives_locales" (
  	"text" varchar,
  	"feedback" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_lessons_v_blocks_question" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_path" text NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"choice" "enum__lessons_v_blocks_question_choice" DEFAULT 'single',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_lessons_v_blocks_question_locales" (
  	"question" varchar,
  	"body" jsonb,
  	"explanation" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  ALTER TABLE "lessons_blocks_question_alternatives" ADD CONSTRAINT "lessons_blocks_question_alternatives_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_question"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_question_alternatives_locales" ADD CONSTRAINT "lessons_blocks_question_alternatives_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_question_alternatives"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_question" ADD CONSTRAINT "lessons_blocks_question_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_question_locales" ADD CONSTRAINT "lessons_blocks_question_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_question"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_question_alternatives" ADD CONSTRAINT "_lessons_v_blocks_question_alternatives_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v_blocks_question"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_question_alternatives_locales" ADD CONSTRAINT "_lessons_v_blocks_question_alternatives_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v_blocks_question_alternatives"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_question" ADD CONSTRAINT "_lessons_v_blocks_question_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_question_locales" ADD CONSTRAINT "_lessons_v_blocks_question_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v_blocks_question"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "lessons_blocks_question_alternatives_order_idx" ON "lessons_blocks_question_alternatives" USING btree ("_order");
  CREATE INDEX "lessons_blocks_question_alternatives_parent_id_idx" ON "lessons_blocks_question_alternatives" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_question_alternatives_locales_locale_parent_i" ON "lessons_blocks_question_alternatives_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_question_alternatives_locales_parent_id_idx" ON "lessons_blocks_question_alternatives_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_question_order_idx" ON "lessons_blocks_question" USING btree ("_order");
  CREATE INDEX "lessons_blocks_question_parent_id_idx" ON "lessons_blocks_question" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_question_path_idx" ON "lessons_blocks_question" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_question_locales_locale_parent_id_unique" ON "lessons_blocks_question_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_question_locales_parent_id_idx" ON "lessons_blocks_question_locales" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_blocks_question_alternatives_order_idx" ON "_lessons_v_blocks_question_alternatives" USING btree ("_order");
  CREATE INDEX "_lessons_v_blocks_question_alternatives_parent_id_idx" ON "_lessons_v_blocks_question_alternatives" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_lessons_v_blocks_question_alternatives_locales_locale_paren" ON "_lessons_v_blocks_question_alternatives_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_lessons_v_blocks_question_alternatives_locales_parent_i_idx" ON "_lessons_v_blocks_question_alternatives_locales" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_blocks_question_order_idx" ON "_lessons_v_blocks_question" USING btree ("_order");
  CREATE INDEX "_lessons_v_blocks_question_parent_id_idx" ON "_lessons_v_blocks_question" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_blocks_question_path_idx" ON "_lessons_v_blocks_question" USING btree ("_path");
  CREATE UNIQUE INDEX "_lessons_v_blocks_question_locales_locale_parent_id_unique" ON "_lessons_v_blocks_question_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_lessons_v_blocks_question_locales_parent_id_idx" ON "_lessons_v_blocks_question_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "lessons_blocks_question_alternatives" CASCADE;
  DROP TABLE "lessons_blocks_question_alternatives_locales" CASCADE;
  DROP TABLE "lessons_blocks_question" CASCADE;
  DROP TABLE "lessons_blocks_question_locales" CASCADE;
  DROP TABLE "_lessons_v_blocks_question_alternatives" CASCADE;
  DROP TABLE "_lessons_v_blocks_question_alternatives_locales" CASCADE;
  DROP TABLE "_lessons_v_blocks_question" CASCADE;
  DROP TABLE "_lessons_v_blocks_question_locales" CASCADE;
  DROP TYPE "public"."enum_lessons_blocks_question_choice";
  DROP TYPE "public"."enum__lessons_v_blocks_question_choice";`)
}
