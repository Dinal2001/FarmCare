/** Worker sign-ins. Only the server can create them or give them a role. */
export function createAccounts(auth) {
  return {
    async create({ name, email, password, farmId }) {
      const { uid } = await auth.createUser({ email, password, displayName: name })
      try {
        await auth.setCustomUserClaims(uid, { role: 'worker', farmId })
      } catch (error) {
        await auth.deleteUser(uid) // never leave a half-made account behind
        throw error
      }
      return uid
    },
    remove: async (uid) => {
      try {
        await auth.deleteUser(uid)
      } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error
      }
    },
  }
}
