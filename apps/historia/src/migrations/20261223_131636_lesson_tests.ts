import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres';

/**
 * Tests (ADR 0012, step 3): a lesson's completion, `viewed` as every lesson has
 * been until now or `passed` for a test, with its pass mark and the number of
 * attempts; and `attempts`, one row per test handed in. Existing lessons are
 * `viewed`, so nothing changes for them.
 */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_lessons_completion" AS ENUM('viewed', 'passed');
  CREATE TYPE "public"."enum__lessons_v_version_completion" AS ENUM('viewed', 'passed');
  CREATE TABLE "attempts" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"tenant_id" uuid,
  	"user_id" uuid NOT NULL,
  	"lesson_id" uuid NOT NULL,
  	"course_id" uuid,
  	"score" numeric NOT NULL,
  	"passed" boolean DEFAULT false,
  	"pass_mark" numeric,
  	"answers" jsonb,
  	"submitted_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "lessons" ADD COLUMN "completion" "enum_lessons_completion" DEFAULT 'viewed';
  ALTER TABLE "lessons" ADD COLUMN "pass_mark" numeric DEFAULT 80;
  ALTER TABLE "lessons" ADD COLUMN "max_attempts" numeric;
  ALTER TABLE "_lessons_v" ADD COLUMN "version_completion" "enum__lessons_v_version_completion" DEFAULT 'viewed';
  ALTER TABLE "_lessons_v" ADD COLUMN "version_pass_mark" numeric DEFAULT 80;
  ALTER TABLE "_lessons_v" ADD COLUMN "version_max_attempts" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "attempts_id" uuid;
  ALTER TABLE "attempts" ADD CONSTRAINT "attempts_tenant_id_websites_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."websites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "attempts" ADD CONSTRAINT "attempts_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "attempts" ADD CONSTRAINT "attempts_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "attempts_tenant_idx" ON "attempts" USING btree ("tenant_id");
  CREATE INDEX "attempts_user_idx" ON "attempts" USING btree ("user_id");
  CREATE INDEX "attempts_lesson_idx" ON "attempts" USING btree ("lesson_id");
  CREATE INDEX "attempts_course_idx" ON "attempts" USING btree ("course_id");
  CREATE INDEX "attempts_updated_at_idx" ON "attempts" USING btree ("updated_at");
  CREATE INDEX "attempts_created_at_idx" ON "attempts" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_attempts_fk" FOREIGN KEY ("attempts_id") REFERENCES "public"."attempts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_attempts_id_idx" ON "payload_locked_documents_rels" USING btree ("attempts_id");`)
}

// Generated, except that `down` drops the attempts table after the column and
// constraint that point at it: dropping it first takes the constraint with it,
// and the statement that drops that constraint then fails.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_attempts_fk";
  
  DROP INDEX "payload_locked_documents_rels_attempts_id_idx";
  ALTER TABLE "lessons" DROP COLUMN "completion";
  ALTER TABLE "lessons" DROP COLUMN "pass_mark";
  ALTER TABLE "lessons" DROP COLUMN "max_attempts";
  ALTER TABLE "_lessons_v" DROP COLUMN "version_completion";
  ALTER TABLE "_lessons_v" DROP COLUMN "version_pass_mark";
  ALTER TABLE "_lessons_v" DROP COLUMN "version_max_attempts";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "attempts_id";
  ALTER TABLE "attempts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "attempts" CASCADE;
  DROP TYPE "public"."enum_lessons_completion";
  DROP TYPE "public"."enum__lessons_v_version_completion";`)
}
