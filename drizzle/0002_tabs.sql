CREATE TABLE "tabs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"slug" text NOT NULL,
	"label" text NOT NULL,
	"heading" text DEFAULT '' NOT NULL,
	"tone" text DEFAULT 'blue' NOT NULL,
	"art" text DEFAULT 'none' NOT NULL,
	"image_url" text DEFAULT '' NOT NULL,
	"blocks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"visible" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tabs_slug_unique" UNIQUE("slug")
);
