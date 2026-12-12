CREATE TABLE "project_github_repositories" (
	"project_id" uuid NOT NULL,
	"repository_id" text NOT NULL,
	"full_name" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"html_url" text NOT NULL,
	"is_private" boolean DEFAULT false NOT NULL,
	"default_branch" text NOT NULL,
	"language" text,
	"selected_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_github_repositories_project_id_repository_id_pk" PRIMARY KEY("project_id","repository_id")
);
--> statement-breakpoint
ALTER TABLE "project_github_repositories" ADD CONSTRAINT "project_github_repositories_project_id_project_github_connections_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project_github_connections"("project_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_github_repositories" ADD CONSTRAINT "project_github_repositories_selected_by_users_id_fk" FOREIGN KEY ("selected_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;