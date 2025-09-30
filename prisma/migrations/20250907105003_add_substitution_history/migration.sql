-- CreateIndex
CREATE INDEX "categories_businessId_idx" ON "categories"("businessId");

-- CreateIndex
CREATE INDEX "categories_businessId_type_idx" ON "categories"("businessId", "type");

-- CreateIndex
CREATE INDEX "channel_prices_recipeId_idx" ON "channel_prices"("recipeId");

-- CreateIndex
CREATE INDEX "channel_prices_channelId_idx" ON "channel_prices"("channelId");

-- CreateIndex
CREATE INDEX "ingredient_price_history_businessId_idx" ON "ingredient_price_history"("businessId");

-- CreateIndex
CREATE INDEX "ingredient_price_history_ingredientId_changeDate_idx" ON "ingredient_price_history"("ingredientId", "changeDate");

-- CreateIndex
CREATE INDEX "ingredient_price_history_businessId_changeDate_idx" ON "ingredient_price_history"("businessId", "changeDate");

-- CreateIndex
CREATE INDEX "ingredients_businessId_idx" ON "ingredients"("businessId");

-- CreateIndex
CREATE INDEX "ingredients_businessId_categoryId_idx" ON "ingredients"("businessId", "categoryId");

-- CreateIndex
CREATE INDEX "ingredients_businessId_createdAt_idx" ON "ingredients"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "ingredients_businessId_costPerUnit_idx" ON "ingredients"("businessId", "costPerUnit");

-- CreateIndex
CREATE INDEX "recipe_ingredients_recipeId_idx" ON "recipe_ingredients"("recipeId");

-- CreateIndex
CREATE INDEX "recipe_ingredients_ingredientId_idx" ON "recipe_ingredients"("ingredientId");

-- CreateIndex
CREATE INDEX "recipe_price_history_businessId_idx" ON "recipe_price_history"("businessId");

-- CreateIndex
CREATE INDEX "recipe_price_history_recipeId_changeDate_idx" ON "recipe_price_history"("recipeId", "changeDate");

-- CreateIndex
CREATE INDEX "recipe_price_history_businessId_changeDate_idx" ON "recipe_price_history"("businessId", "changeDate");

-- CreateIndex
CREATE INDEX "recipes_businessId_idx" ON "recipes"("businessId");

-- CreateIndex
CREATE INDEX "recipes_businessId_profitMargin_idx" ON "recipes"("businessId", "profitMargin");

-- CreateIndex
CREATE INDEX "recipes_businessId_totalCOGS_idx" ON "recipes"("businessId", "totalCOGS");

-- CreateIndex
CREATE INDEX "recipes_businessId_createdAt_idx" ON "recipes"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "recipes_businessId_categoryId_idx" ON "recipes"("businessId", "categoryId");

-- CreateIndex
CREATE INDEX "recipes_businessId_isFavorite_idx" ON "recipes"("businessId", "isFavorite");

-- CreateIndex
CREATE INDEX "recipes_businessId_canBeUsedAsIngredient_idx" ON "recipes"("businessId", "canBeUsedAsIngredient");

-- CreateIndex
CREATE INDEX "sales_channels_businessId_idx" ON "sales_channels"("businessId");

-- CreateIndex
CREATE INDEX "units_businessId_idx" ON "units"("businessId");

-- CreateIndex
CREATE INDEX "units_businessId_type_idx" ON "units"("businessId", "type");
