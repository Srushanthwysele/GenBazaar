ALTER TABLE "Category"
ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Category_parentId_displayOrder_idx"
ON "Category"("parentId", "displayOrder");

CREATE UNIQUE INDEX "Category_name_lower_key"
ON "Category"(LOWER("name"));

CREATE UNIQUE INDEX "Category_slug_lower_key"
ON "Category"(LOWER("slug"));
