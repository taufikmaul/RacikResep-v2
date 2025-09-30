-- CreateTable
CREATE TABLE "substitution_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "recipeId" TEXT NOT NULL,
    "originalIngredientId" TEXT NOT NULL,
    "substituteIngredientId" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "unitId" TEXT NOT NULL,
    "originalCost" REAL NOT NULL,
    "substituteCost" REAL NOT NULL,
    "costDifference" REAL NOT NULL,
    "percentageChange" REAL NOT NULL,
    "profitImpact" REAL NOT NULL,
    "newTotalCOGS" REAL NOT NULL,
    "newBasePrice" REAL NOT NULL,
    "newProfitMargin" REAL NOT NULL,
    "isProfit" BOOLEAN NOT NULL,
    "businessId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "substitution_history_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "recipes" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "substitution_history_originalIngredientId_fkey" FOREIGN KEY ("originalIngredientId") REFERENCES "ingredients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "substitution_history_substituteIngredientId_fkey" FOREIGN KEY ("substituteIngredientId") REFERENCES "ingredients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "substitution_history_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "substitution_history_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "substitution_history_businessId_idx" ON "substitution_history"("businessId");

-- CreateIndex
CREATE INDEX "substitution_history_recipeId_createdAt_idx" ON "substitution_history"("recipeId", "createdAt");

-- CreateIndex
CREATE INDEX "substitution_history_businessId_createdAt_idx" ON "substitution_history"("businessId", "createdAt");
