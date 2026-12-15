import { useAuth } from '../context/AuthContext'
import { canDelete, canEdit, isWorker } from '../../shared/access'

/** What the signed-in person may do. */
export default function useAccess() {
  const { user } = useAuth()
  return {
    isWorker: isWorker(user),
    canDelete: canDelete(user),
    canEdit: (collection, record) => canEdit(user, collection, record),
  }
}
