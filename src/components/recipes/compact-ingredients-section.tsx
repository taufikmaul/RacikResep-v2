'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, Trash2, Search, ChefHat, Package, ChevronDown, X } from 'lucide-react'

interface Ingredient {
  id: string
  name: string
  costPerUnit: number
  usageUnit: {
    id: string
    name: string
    symbol: string
  }
}

interface Recipe {
  id: string
  name: string
  sku?: string
  cogsPerServing?: number
  canBeUsedAsIngredient?: boolean
}


interface RecipeIngredient {
  ingredientId: string
  quantity: number
  unitId: string
}

interface SubRecipe {
  subRecipeId: string
  quantity: number
}

interface CompactIngredientsSectionProps {
  ingredients: Ingredient[]
  availableRecipes: Recipe[]
  units: any[]
  recipeIngredients: RecipeIngredient[]
  subRecipes: SubRecipe[]
  onUpdateIngredients: (ingredients: RecipeIngredient[]) => void
  onUpdateSubRecipes: (subRecipes: SubRecipe[]) => void
  totalCOGS: number
  cogsPerServing: number
  currentRecipeId?: string
}

export default function CompactIngredientsSection({
  ingredients,
  availableRecipes,
  units,
  recipeIngredients,
  subRecipes,
  onUpdateIngredients,
  onUpdateSubRecipes,
  totalCOGS,
  cogsPerServing,
  currentRecipeId
}: CompactIngredientsSectionProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)

  // Get IDs of already added items
  const addedIngredientIds = new Set(recipeIngredients.map(ri => ri.ingredientId))
  const addedSubRecipeIds = new Set(subRecipes.map(sr => sr.subRecipeId))
  
  // Get available ingredients (exclude already added)
  const availableIngredients = ingredients.filter(ing => !addedIngredientIds.has(ing.id))
  
  // Get available recipes (exclude current recipe, only basic recipes, exclude already added)
  const availableRecipesFiltered = availableRecipes.filter(recipe => 
    recipe.canBeUsedAsIngredient && 
    !addedSubRecipeIds.has(recipe.id) &&
    recipe.id !== currentRecipeId
  )

  const filteredItems = searchTerm.trim() === '' 
    ? [
        // Show top 10 ingredients when no search term
        ...availableIngredients
          .slice(0, 10)
          .map(ing => ({ ...ing, itemType: 'ingredient' as const })),
        // Show top 5 basic recipes when no search term
        ...availableRecipesFiltered
          .slice(0, 5)
          .map(recipe => ({ ...recipe, itemType: 'subrecipe' as const }))
      ]
    : [
        // Filter by search term
        ...availableIngredients
          .filter(ing => ing.name.toLowerCase().includes(searchTerm.toLowerCase()))
          .map(ing => ({ ...ing, itemType: 'ingredient' as const })),
        ...availableRecipesFiltered
          .filter(recipe => recipe.name.toLowerCase().includes(searchTerm.toLowerCase()))
          .map(recipe => ({ ...recipe, itemType: 'subrecipe' as const }))
      ]


  const removeIngredient = (index: number) => {
    const updated = recipeIngredients.filter((_, i) => i !== index)
    onUpdateIngredients(updated)
  }

  const removeSubRecipe = (index: number) => {
    const updated = subRecipes.filter((_, i) => i !== index)
    onUpdateSubRecipes(updated)
  }

  const handleAddClick = () => {
    setIsAdding(true)
  }

  const handleCancel = () => {
    setSearchTerm('')
    setIsAdding(false)
  }

  const getTotalItems = () => {
    return recipeIngredients.length + subRecipes.length
  }

  const getTotalCost = () => {
    let cost = 0
    recipeIngredients.forEach(ing => {
      const ingredient = ingredients.find(i => i.id === ing.ingredientId)
      if (ingredient) {
        cost += ingredient.costPerUnit * ing.quantity
      }
    })
    subRecipes.forEach(sub => {
      const recipe = availableRecipes.find(r => r.id === sub.subRecipeId)
      if (recipe) {
        cost += (recipe.cogsPerServing || 0) * sub.quantity
      }
    })
    return cost
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Header with Add Button */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Bahan & Sub-Resep
          </h2>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              <Package className="h-3 w-3 mr-1" />
              Bahan: {recipeIngredients.length}
            </Badge>
            <Badge variant="outline" className="text-xs">
              <ChefHat className="h-3 w-3 mr-1" />
              Sub-Resep: {subRecipes.length}
            </Badge>
            <Badge variant="secondary" className="text-xs">
              Total: {getTotalItems()} item
            </Badge>
          </div>
        </div>
      </div>

      {/* Quick Add Form */}
      <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center gap-2 mb-3">
          <Search className="h-4 w-4 text-gray-600" />
          <span className="text-sm font-medium text-gray-900">
            Pilih produk untuk ditambahkan
          </span>
        </div>

        <div className="space-y-3">
          {/* Search Input with Dropdown */}
          <div className="relative">
                         <Input
               placeholder="Cari bahan atau sub-resep..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               onFocus={() => setShowDropdown(true)}
               onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
               className="pr-10"
             />
             <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />

             {/* Dropdown Results */}
             {showDropdown && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-64 overflow-y-auto">
                {filteredItems.length > 0 ? (
                  <>
                    {filteredItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          // Immediately add the item to the list with default quantity 1
                          if (item.itemType === "ingredient") {
                            const updatedIngredients = [
                              ...recipeIngredients,
                              {
                                ingredientId: item.id,
                                quantity: 1,
                                unitId: item.usageUnit.id,
                              },
                            ];
                            onUpdateIngredients(updatedIngredients);
                          } else {
                            const updatedSubRecipes = [
                              ...subRecipes,
                              {
                                subRecipeId: item.id,
                                quantity: 1,
                              },
                            ];
                            onUpdateSubRecipes(updatedSubRecipes);
                          }
                                                     setSearchTerm("");
                           setShowDropdown(false);
                        }}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {item.itemType === "ingredient" ? (
                              <Package className="h-4 w-4 text-green-600" />
                            ) : (
                              <ChefHat className="h-4 w-4 text-blue-600" />
                            )}
                            <span className="text-sm font-medium text-gray-900">
                              {item.name}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500">
                            {item.itemType === "ingredient"
                              ? `Rp ${item.costPerUnit.toLocaleString("id-ID")}/${item.usageUnit.symbol}`
                              : item.cogsPerServing 
                                ? `Rp ${item.cogsPerServing.toLocaleString("id-ID")}/serving`
                                : item.sku || "Sub-resep"}
                          </span>
                        </div>
                      </div>
                    ))}
                                         <div className="px-3 py-2 text-xs text-gray-500 bg-gray-50 border-t border-gray-100">
                       {searchTerm.trim() === '' 
                         ? `Menampilkan ${filteredItems.length} item teratas`
                         : `${filteredItems.length} dari ${availableIngredients.length + availableRecipesFiltered.length} ditemukan`
                       }
                     </div>
                  </>
                ) : (
                  <div className="px-3 py-2 text-sm text-gray-500 text-center">
                    Tidak ada hasil ditemukan
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Items List */}
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {getTotalItems() === 0 ? (
          <div className="text-center py-6 text-gray-500 text-sm">
            Belum ada bahan atau sub-resep. Klik &quot;Tambah Item&quot; untuk
            menambahkan.
          </div>
        ) : (
          <>
            {/* Ingredients */}
            {recipeIngredients.map((ingredient, index) => {
              const selectedIngredient = ingredients.find(
                (ing) => ing.id === ingredient.ingredientId
              );
              return (
                <div
                  key={`ingredient-${index}`}
                  className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200"
                >
                  <Package className="h-4 w-4 text-green-600 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">
                      {selectedIngredient?.name || "Bahan tidak ditemukan"}
                    </div>
                    <div className="text-xs text-gray-500">
                      Rp{" "}
                      {selectedIngredient
                        ? (
                            selectedIngredient.costPerUnit * ingredient.quantity
                          ).toLocaleString("id-ID")
                        : "0"}{" "}
                      • Rp{" "}
                      {selectedIngredient?.costPerUnit.toLocaleString("id-ID")}/
                      {selectedIngredient?.usageUnit.symbol || "unit"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={ingredient.quantity}
                      onChange={(e) => {
                        const newQuantity = parseFloat(e.target.value) || 0;
                        const updatedIngredients = [...recipeIngredients];
                        updatedIngredients[index] = {
                          ...ingredient,
                          quantity: newQuantity,
                        };
                        onUpdateIngredients(updatedIngredients);
                      }}
                      min="0"
                      step="0.01"
                      className="w-20 h-8 text-center text-sm"
                    />
                    <span className="text-xs text-gray-500 w-8 text-center">
                      {selectedIngredient?.usageUnit.symbol || "unit"}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeIngredient(index)}
                      className="text-red-600 hover:text-red-700 h-8 w-8 p-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}

            {/* Sub-Recipes */}
            {subRecipes.map((subRecipe, index) => {
              const selectedRecipe = availableRecipes.find(
                (recipe) => recipe.id === subRecipe.subRecipeId
              );
              return (
                <div
                  key={`subrecipe-${index}`}
                  className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200"
                >
                  <ChefHat className="h-4 w-4 text-blue-600 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">
                      {selectedRecipe?.name || "Sub-resep tidak ditemukan"}
                    </div>
                    <div className="text-xs text-gray-500">
                      {selectedRecipe?.sku || "Sub-resep"} •{" "}
                      {subRecipe.quantity} unit
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={subRecipe.quantity}
                      onChange={(e) => {
                        const newQuantity = parseFloat(e.target.value) || 0;
                        const updatedSubRecipes = [...subRecipes];
                        updatedSubRecipes[index] = {
                          ...subRecipe,
                          quantity: newQuantity,
                        };
                        onUpdateSubRecipes(updatedSubRecipes);
                      }}
                      min="0"
                      step="0.01"
                      className="w-20 h-8 text-center text-sm"
                    />
                    <span className="text-xs text-gray-500 w-8 text-center">
                      unit
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSubRecipe(index)}
                      className="text-red-600 hover:text-red-700 h-8 w-8 p-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
