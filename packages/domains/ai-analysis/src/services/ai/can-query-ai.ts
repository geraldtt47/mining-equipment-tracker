import type { OrganizationAiSettingDto } from "../../schemas/ai-settings"

export function canQueryAi(
  settings: Pick<OrganizationAiSettingDto, "aiEnabled">
): boolean {
  return settings.aiEnabled
}
