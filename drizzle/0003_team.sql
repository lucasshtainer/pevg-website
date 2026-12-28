ALTER TABLE "board_members" ADD COLUMN "team" text DEFAULT 'board' NOT NULL;--> statement-breakpoint
ALTER TABLE "board_members" ADD COLUMN "email" text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "tabs" SET "slug" = 'team', "label" = CASE WHEN "label" = 'Board' THEN 'Team' ELSE "label" END WHERE "kind" = 'board' AND "slug" = 'board';
