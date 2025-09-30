-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_businesses" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "logo" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'IDR',
    "language" TEXT NOT NULL DEFAULT 'id',
    "taxRate" REAL NOT NULL DEFAULT 11,
    "theme" TEXT NOT NULL DEFAULT 'light',
    "businessType" TEXT NOT NULL DEFAULT 'general',
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "onboardedAt" DATETIME,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "businesses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_businesses" ("address", "businessType", "createdAt", "currency", "email", "id", "language", "logo", "name", "onboardedAt", "onboardingCompleted", "phone", "theme", "updatedAt", "userId") SELECT "address", "businessType", "createdAt", "currency", "email", "id", "language", "logo", "name", "onboardedAt", "onboardingCompleted", "phone", "theme", "updatedAt", "userId" FROM "businesses";
DROP TABLE "businesses";
ALTER TABLE "new_businesses" RENAME TO "businesses";
CREATE UNIQUE INDEX "businesses_userId_key" ON "businesses"("userId");
CREATE TABLE "new_recipes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sku" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "instructions" TEXT,
    "imageUrl" TEXT,
    "yield" REAL NOT NULL DEFAULT 1,
    "yieldUnitId" TEXT,
    "laborCost" REAL NOT NULL DEFAULT 0,
    "operationalCost" REAL NOT NULL DEFAULT 0,
    "packagingCost" REAL NOT NULL DEFAULT 0,
    "totalCOGS" REAL NOT NULL DEFAULT 0,
    "cogsPerServing" REAL NOT NULL DEFAULT 0,
    "basePrice" REAL NOT NULL DEFAULT 0,
    "profitMargin" REAL NOT NULL DEFAULT 0,
    "marginType" TEXT NOT NULL DEFAULT 'percentage',
    "sellingPrice" REAL NOT NULL DEFAULT 0,
    "taxRate" REAL NOT NULL DEFAULT 0,
    "includeTaxInSellingPrice" BOOLEAN NOT NULL DEFAULT false,
    "canBeUsedAsIngredient" BOOLEAN NOT NULL DEFAULT false,
    "costPerUnit" REAL NOT NULL DEFAULT 0,
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "hasVariants" BOOLEAN NOT NULL DEFAULT false,
    "variantOptions" TEXT,
    "parentRecipeId" TEXT,
    "variantName" TEXT,
    "variantType" TEXT,
    "isVariant" BOOLEAN NOT NULL DEFAULT false,
    "categoryId" TEXT,
    "businessId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "recipes_parentRecipeId_fkey" FOREIGN KEY ("parentRecipeId") REFERENCES "recipes" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "recipes_yieldUnitId_fkey" FOREIGN KEY ("yieldUnitId") REFERENCES "units" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "recipes_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "recipes_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_recipes" ("basePrice", "businessId", "canBeUsedAsIngredient", "categoryId", "cogsPerServing", "costPerUnit", "createdAt", "description", "hasVariants", "id", "imageUrl", "instructions", "isFavorite", "isVariant", "laborCost", "marginType", "name", "operationalCost", "packagingCost", "parentRecipeId", "profitMargin", "sellingPrice", "sku", "taxRate", "totalCOGS", "updatedAt", "variantName", "variantOptions", "variantType", "yield", "yieldUnitId") SELECT "basePrice", "businessId", "canBeUsedAsIngredient", "categoryId", "cogsPerServing", "costPerUnit", "createdAt", "description", "hasVariants", "id", "imageUrl", "instructions", "isFavorite", "isVariant", "laborCost", "marginType", "name", "operationalCost", "packagingCost", "parentRecipeId", "profitMargin", "sellingPrice", "sku", "taxRate", "totalCOGS", "updatedAt", "variantName", "variantOptions", "variantType", "yield", "yieldUnitId" FROM "recipes";
DROP TABLE "recipes";
ALTER TABLE "new_recipes" RENAME TO "recipes";
CREATE UNIQUE INDEX "recipes_sku_key" ON "recipes"("sku");
CREATE INDEX "recipes_businessId_idx" ON "recipes"("businessId");
CREATE INDEX "recipes_businessId_profitMargin_idx" ON "recipes"("businessId", "profitMargin");
CREATE INDEX "recipes_businessId_totalCOGS_idx" ON "recipes"("businessId", "totalCOGS");
CREATE INDEX "recipes_businessId_createdAt_idx" ON "recipes"("businessId", "createdAt");
CREATE INDEX "recipes_businessId_categoryId_idx" ON "recipes"("businessId", "categoryId");
CREATE INDEX "recipes_businessId_isFavorite_idx" ON "recipes"("businessId", "isFavorite");
CREATE INDEX "recipes_businessId_canBeUsedAsIngredient_idx" ON "recipes"("businessId", "canBeUsedAsIngredient");
CREATE INDEX "recipes_businessId_isVariant_idx" ON "recipes"("businessId", "isVariant");
CREATE INDEX "recipes_parentRecipeId_idx" ON "recipes"("parentRecipeId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
