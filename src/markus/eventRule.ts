import type { EventRuleConfig, AllowDataTypes, XMarkusIdRewrite } from '@/types'

/**
 * Runtime representation of a recursive event-schema rule.
 * The constructor applies defaults and recursively normalizes nested rules.
 */
class EventRule {
  id: string
  displayName: string
  description: string
  isMultiple: boolean
  isOptional: boolean
  allowTagTypes: string[]
  allowDataTypes: AllowDataTypes
  dataTypeDescription: string
  nestedSchema: EventRule[]
  xmarkusIdRewrite: XMarkusIdRewrite[] | null

  constructor(obj: EventRuleConfig) {
    this.id = obj.id
    this.displayName = obj.displayName ?? ''
    this.description = obj.description ?? ''
    this.isMultiple = obj.isMultiple ?? false
    this.isOptional = obj.isOptional ?? false
    this.allowTagTypes = obj.allowTagTypes ?? []
    this.allowDataTypes = obj.allowDataTypes ?? []
    this.dataTypeDescription = obj.dataTypeDescription ?? ''
    this.nestedSchema = (obj.nestedSchema ?? []).map((x) => new EventRule(x))
    this.xmarkusIdRewrite = obj.xmarkusIdRewrite ?? null
  }
}

export default EventRule
