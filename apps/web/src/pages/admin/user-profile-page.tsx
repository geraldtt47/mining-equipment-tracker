import { useParams } from "react-router-dom"
import { UserProfileView } from "@/components/admin/user-profile-view.tsx"

export function AdminUserProfilePage() {
  const { userId } = useParams()

  if (!userId) {
    return null
  }

  return <UserProfileView userId={userId} />
}
