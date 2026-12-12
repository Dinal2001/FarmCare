import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../services/firebase'

const AuthContext = createContext(null)

// `role` is here so Manager and Worker roles can be added later.
const DEMO_USER = { uid: 'demo', name: 'Farm Owner', role: 'owner' }
const toUser = (account) =>
  account && { uid: account.uid, email: account.email, name: account.displayName || account.email, role: 'owner' }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(isFirebaseConfigured ? null : DEMO_USER)
  const [ready, setReady] = useState(!isFirebaseConfigured)

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined
    return onAuthStateChanged(auth, (account) => {
      setUser(toUser(account))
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
      register: async (name, email, password) => {
        const { user: account } = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(account, { displayName: name })
        setUser(toUser(account))
      },
      rename: async (name) => {
        await updateProfile(auth.currentUser, { displayName: name })
        setUser(toUser(auth.currentUser))
      },
      sendPasswordEmail: () => sendPasswordResetEmail(auth, auth.currentUser.email),
      logout: () => (isFirebaseConfigured ? signOut(auth) : setUser(null)),
    }),
    [user, ready],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
