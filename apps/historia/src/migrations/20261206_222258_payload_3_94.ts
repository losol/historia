import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "happenings_blocks_session_schedule_contributors" DROP CONSTRAINT "happenings_blocks_session_schedule_contributors_person_id_persons_id_fk";
  
  ALTER TABLE "happenings_blocks_session_schedule_contributors" ADD CONSTRAINT "happenings_blocks_session_schedule_contributors_per_912e2c20_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE set null ON UPDATE no action;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "happenings_blocks_session_schedule_contributors" DROP CONSTRAINT "happenings_blocks_session_schedule_contributors_per_912e2c20_fk";
  
  ALTER TABLE "happenings_blocks_session_schedule_contributors" ADD CONSTRAINT "happenings_blocks_session_schedule_contributors_person_id_persons_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."persons"("id") ON DELETE set null ON UPDATE no action;`)
}
