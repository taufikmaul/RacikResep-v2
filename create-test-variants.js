// Test script to create a recipe with variants
// Run this with: node create-test-variants.js

const testRecipeData = {
  name: "Test Coffee Variants",
  description: "A test recipe to demonstrate collapsible variants functionality",
  yield: 1,
  yieldUnitId: "your-unit-id", // You'll need to replace with actual unit ID
  laborCost: 5000,
  operationalCost: 2000,
  packagingCost: 1000,
  profitMargin: 30,
  marginType: "percentage",
  canBeUsedAsIngredient: false,
  isFavorite: false,
  categoryId: null,
  ingredients: [
    // Add your ingredient data here
  ],
  subRecipes: [],
  hasVariants: true,
  variants: [
    {
      variantName: "Small",
      variantType: "size",
      sellingPrice: 15000
    },
    {
      variantName: "Medium", 
      variantType: "size",
      sellingPrice: 20000
    },
    {
      variantName: "Large",
      variantType: "size", 
      sellingPrice: 25000
    }
  ],
  createVariantRecipes: true
}

console.log("Test recipe data for creating variants:", JSON.stringify(testRecipeData, null, 2))
console.log("\nTo test variants:")
console.log("1. Create a recipe with the above data structure")
console.log("2. Set hasVariants: true and createVariantRecipes: true")
console.log("3. The API will create variant sub-recipes automatically")
console.log("4. Refresh the recipes page to see collapsible variants")
