import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../services/firebase'

const AuthContext = createContext(null)

// 'owner' or 'worker'. The role is set by the server on the account itself.
const DEMO_USER = { uid: 'demo', name: 'Farm Owner', role: 'owner' }

async function toUser(account) {
  if (!account) return account
  const { claims } = await account.getIdTokenResult()
  return { uid: account.uid, email: account.email, name: account.displayName || account.email, role: claims.role === 'worker' ? 'worker' : 'owner' }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(isFirebaseConfigured ? null : DEMO_USER)
  const [ready, setReady] = useState(!isFirebaseConfigured)

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined
    return onAuthStateChanged(auth, async (account) => {
      setUser(await toUser(account))
      setReady(true)
    })
  }, [])

  const value = useMemo(
    () => ({
      user,
      ready,
      isDemo: !isFirebaseConfigured,
      enterDemo: () => setUser(DEMO_USER),
      login: (email, password) => signInWithEmailAndPassword(auth, email, password),
      rename: async (name) => {
        await updateProfile(auth.currentUser, { displayName: name })
        setUser(await toUser(auth.currentUser))
      },
      sendPasswordEmail: () => sendPasswordResetEmail(auth, auth.currentUser.email),
      logout: () => (isFirebaseConfigured ? signOut(auth) : setUser(null)),
    }),
    [user, ready],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
