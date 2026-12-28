ALTER TABLE "wines" ADD COLUMN "sweetness" smallint;--> statement-breakpoint
ALTER TABLE "wines" ADD COLUMN "body" smallint;--> statement-breakpoint
ALTER TABLE "wines" ADD COLUMN "astringency" smallint;--> statement-breakpoint
ALTER TABLE "wines" ADD COLUMN "acidity" smallint;--> statement-breakpoint
ALTER TABLE "wines" ADD CONSTRAINT "wines_sweetness_range" CHECK ("wines"."sweetness" BETWEEN 1 AND 12);--> statement-breakpoint
ALTER TABLE "wines" ADD CONSTRAINT "wines_body_range" CHECK ("wines"."body" BETWEEN 1 AND 12);--> statement-breakpoint
ALTER TABLE "wines" ADD CONSTRAINT "wines_astringency_range" CHECK ("wines"."astringency" BETWEEN 1 AND 12);--> statement-breakpoint
ALTER TABLE "wines" ADD CONSTRAINT "wines_acidity_range" CHECK ("wines"."acidity" BETWEEN 1 AND 12);