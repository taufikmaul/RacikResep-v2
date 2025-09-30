-- CreateTable
CREATE TABLE "price_calculations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "recipeId" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "inputValue" REAL NOT NULL,
    "valueType" TEXT NOT NULL,
    "calculatedPrice" REAL NOT NULL,
    "netSales" REAL NOT NULL,
    "grossProfit" REAL NOT NULL,
    "taxRate" REAL NOT NULL DEFAULT 11,
    "commissionRate" REAL NOT NULL DEFAULT 0,
    "isValid" BOOLEAN NOT NULL DEFAULT true,
    "warnings" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "price_calculations_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "recipes" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "price_calculations_recipeId_idx" ON "price_calculations"("recipeId");

-- CreateIndex
CREATE INDEX "price_calculations_recipeId_createdAt_idx" ON "price_calculations"("recipeId", "createdAt");
