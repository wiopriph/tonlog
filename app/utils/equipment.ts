import type { Database } from '~/types/database.types'

export type Equipment = Database['public']['Tables']['equipment']['Row']
export type WorkEntry = Database['public']['Tables']['work_entries']['Row']

export const EQUIPMENT_TYPES = ['excavator', 'tractor', 'truck', 'crane', 'other'] as const
export type EquipmentType = typeof EQUIPMENT_TYPES[number]

// One word may match several machines: the person picks the right one.
export function matchesEquipmentSearch(machine: Equipment, query: string): boolean {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) {
    return true
  }
  return equipmentSearchText(machine).includes(needle)
}

export function equipmentSearchText(machine: Equipment): string {
  return [machine.name, ...machine.aliases, machine.brand, machine.model, machine.plate_number]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase()
}
