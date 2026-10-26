ALTER TABLE "oauth_accounts" ADD CONSTRAINT "oauth_accounts_id_unique" UNIQUE("id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_id_unique" UNIQUE("id");--> statement-breakpoint
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_id_unique" UNIQUE("id");