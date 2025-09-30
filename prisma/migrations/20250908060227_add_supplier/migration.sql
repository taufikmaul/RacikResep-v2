-- CreateTable
CREATE TABLE "suppliers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "contactName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "notes" TEXT,
    "businessId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "suppliers_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ingredients" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sku" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "purchasePrice" REAL NOT NULL,
    "packageSize" REAL NOT NULL,
    "conversionFactor" REAL NOT NULL DEFAULT 1,
    "costPerUnit" REAL NOT NULL,
    "categoryId" TEXT,
    "purchaseUnitId" TEXT NOT NULL,
    "usageUnitId" TEXT NOT NULL,
    "supplierId" TEXT,
    "businessId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ingredients_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ingredients_usageUnitId_fkey" FOREIGN KEY ("usageUnitId") REFERENCES "units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ingredients_purchaseUnitId_fkey" FOREIGN KEY ("purchaseUnitId") REFERENCES "units" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ingredients_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ingredients_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "suppliers" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ingredients" ("businessId", "categoryId", "conversionFactor", "costPerUnit", "createdAt", "description", "id", "name", "packageSize", "purchasePrice", "purchaseUnitId", "sku", "updatedAt", "usageUnitId") SELECT "businessId", "categoryId", "conversionFactor", "costPerUnit", "createdAt", "description", "id", "name", "packageSize", "purchasePrice", "purchaseUnitId", "sku", "updatedAt", "usageUnitId" FROM "ingredients";
DROP TABLE "ingredients";
ALTER TABLE "new_ingredients" RENAME TO "ingredients";
CREATE UNIQUE INDEX "ingredients_sku_key" ON "ingredients"("sku");
CREATE INDEX "ingredients_businessId_idx" ON "ingredients"("businessId");
CREATE INDEX "ingredients_businessId_categoryId_idx" ON "ingredients"("businessId", "categoryId");
CREATE INDEX "ingredients_businessId_createdAt_idx" ON "ingredients"("businessId", "createdAt");
CREATE INDEX "ingredients_businessId_costPerUnit_idx" ON "ingredients"("businessId", "costPerUnit");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "suppliers_businessId_idx" ON "suppliers"("businessId");
