interface Unit {
  id: string
  name: string
  symbol: string
  type: string
}

/**
 * Get unit symbol from unit ID
 * @param unitId - The unit ID to look up
 * @param units - Array of units to search in
 * @returns The unit symbol or the original ID if not found
 */
export function getUnitSymbol(unitId: string, units: Unit[]): string {
  const unit = units.find(unit => unit.id === unitId)
  return unit?.symbol || unitId
}

/**
 * Get unit name from unit ID
 * @param unitId - The unit ID to look up
 * @param units - Array of units to search in
 * @returns The unit name or the original ID if not found
 */
export function getUnitName(unitId: string, units: Unit[]): string {
  const unit = units.find(unit => unit.id === unitId)
  return unit?.name || unitId
}

/**
 * Get unit object from unit ID
 * @param unitId - The unit ID to look up
 * @param units - Array of units to search in
 * @returns The unit object or null if not found
 */
export function getUnitById(unitId: string, units: Unit[]): Unit | null {
  return units.find(unit => unit.id === unitId) || null
}
