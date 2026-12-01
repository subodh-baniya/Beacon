CREATE TYPE "public"."purpose_type" AS ENUM(
    'drive',
    'email',
    'calendar',
    'all'
);
--> statement-breakpoint

-- 1. Remove the old primary key (project_id)
ALTER TABLE "project_google_connections"
DROP CONSTRAINT "project_google_connections_pkey";
--> statement-breakpoint

-- 2. Add a new UUID primary key
ALTER TABLE "project_google_connections"
ADD COLUMN "id" uuid DEFAULT gen_random_uuid() NOT NULL;
--> statement-breakpoint

ALTER TABLE "project_google_connections"
ADD CONSTRAINT "project_google_connections_pkey"
PRIMARY KEY ("id");
--> statement-breakpoint

-- 3. Add purpose array
ALTER TABLE "project_google_connections"
ADD COLUMN "purpose" "purpose_type"[]
DEFAULT ARRAY['all']::purpose_type[]
NOT NULL;
--> statement-breakpoint

-- 4. Add created_at
ALTER TABLE "project_google_connections"
ADD COLUMN "created_at" timestamp with time zone
DEFAULT now()
NOT NULL;
--> statement-breakpoint

-- 5. Add google_connection_id to resources
-- Initially nullable for existing records
ALTER TABLE "project_google_resources"
ADD COLUMN "google_connection_id" uuid;
--> statement-breakpoint

-- 6. Backfill existing resources with their connection IDs
UPDATE "project_google_resources" AS r
SET "google_connection_id" = c."id"
FROM "project_google_connections" AS c
WHERE r."project_id" = c."project_id";
--> statement-breakpoint

-- 7. Make google_connection_id NOT NULL
ALTER TABLE "project_google_resources"
ALTER COLUMN "google_connection_id" SET NOT NULL;
--> statement-breakpoint

-- 8. Add foreign key to Google connections
ALTER TABLE "project_google_resources"
ADD CONSTRAINT "project_google_resources_google_connection_id_project_google_connections_id_fk"
FOREIGN KEY ("google_connection_id")
REFERENCES "public"."project_google_connections"("id")
ON DELETE cascade
ON UPDATE no action;
--> statement-breakpoint

-- 9. Add unique constraint for project + Google account
ALTER TABLE "project_google_connections"
ADD CONSTRAINT "project_google_connection_unique"
UNIQUE ("project_id", "google_account_id");