import { existsSync } from 'node:fs'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

// Credentials are read from GOOGLE_APPLICATION_CREDENTIALS.
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS
if (keyFile && !existsSync(keyFile)) {
  console.error(
    `\nService account key not found: server/${keyFile.replace('./', '')}\n` +
      'Firebase console > Project settings > Service accounts > Generate new private key.\n' +
      'Save the file in the server folder with that name, then start again.\n',
  )
  process.exit(1)
}
const app = initializeApp(process.env.FIREBASE_PROJECT_ID ? { projectId: process.env.FIREBASE_PROJECT_ID } : undefined)

export const auth = getAuth(app)
export const db = getFirestore(app)
