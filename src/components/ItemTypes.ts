export const ItemTypes = {
  FOOD: 'food',
  GLASS: 'glass',
  PAPER: 'paper',
} as const

export type ItemType = (typeof ItemTypes)[keyof typeof ItemTypes]
