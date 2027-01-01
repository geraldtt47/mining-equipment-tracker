export type NotificationRuleSettings = {
  criticalInspection: boolean
  breakdownSubmitted: boolean
  everyInspection: boolean
}

export function shouldSendInspectionAlert(
  settings: NotificationRuleSettings,
  itemScores: number[]
): boolean {
  if (settings.everyInspection) {
    return true
  }

  if (!settings.criticalInspection) {
    return false
  }

  return itemScores.some((score) => score <= 2)
}

export function shouldSendBreakdownAlert(
  settings: NotificationRuleSettings
): boolean {
  return settings.breakdownSubmitted
}
