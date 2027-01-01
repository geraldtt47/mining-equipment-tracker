import { createPublicKey } from "node:crypto"

import { exportJWK, importPKCS8, importSPKI, SignJWT, generateKeyPair, type JWK } from "jose"

const POWERSYNC_KID = "conmon-powersync-dev"

type JwtKeySet = {
  privateKey: Awaited<ReturnType<typeof importPKCS8>>
  jwk: JWK
}

let cachedKeySet: JwtKeySet | undefined

export function getPowerSyncAudience(): string {
  return process.env.POWERSYNC_JWT_AUD ?? "powersync"
}

export function getPowerSyncIssuer(): string {
  return process.env.POWERSYNC_JWT_ISS ?? "http://localhost:3000"
}

export function getPowerSyncPublicEndpoint(): string {
  const clientOrigin = process.env.CLIENT_ORIGIN?.replace(/\/$/, "")

  // Local Vite proxies /powersync → :8080 so the browser stays same-origin.
  if (process.env.NODE_ENV !== "production" && clientOrigin) {
    return `${clientOrigin}/powersync`
  }

  if (process.env.POWERSYNC_URL) {
    return process.env.POWERSYNC_URL
  }

  return clientOrigin ? `${clientOrigin}/powersync` : "http://localhost:8080"
}

async function loadKeySet(): Promise<JwtKeySet> {
  if (cachedKeySet) {
    return cachedKeySet
  }

  const privateKeyB64 = process.env.POWERSYNC_JWT_PRIVATE_KEY_B64

  if (privateKeyB64) {
    const pem = Buffer.from(privateKeyB64, "base64").toString("utf8")
    const privateKey = await importPKCS8(pem, "RS256")
    const publicKeyPem = createPublicKey(pem).export({ type: "spki", format: "pem" })
    if (typeof publicKeyPem !== "string") {
      throw new TypeError("Expected PEM-encoded public key")
    }
    const publicKey = await importSPKI(publicKeyPem, "RS256")
    const jwk = await exportJWK(publicKey)
    jwk.alg = "RS256"
    jwk.use = "sig"
    jwk.kid = POWERSYNC_KID
    cachedKeySet = { privateKey, jwk }
    return cachedKeySet
  }

  const generated = await generateKeyPair("RS256", { extractable: true })
  const jwk = await exportJWK(generated.publicKey)
  jwk.alg = "RS256"
  jwk.use = "sig"
  jwk.kid = POWERSYNC_KID
  cachedKeySet = { privateKey: generated.privateKey, jwk }
  return cachedKeySet
}

export async function getPowerSyncJwks(): Promise<{ keys: JWK[] }> {
  const keySet = await loadKeySet()
  return { keys: [keySet.jwk] }
}

export async function signPowerSyncToken(input: {
  userId: string
  appRole: string
  organizationId: string
}): Promise<{
  token: string
  endpoint: string
  expiresAt: number
}> {
  const keySet = await loadKeySet()
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60
  // Custom claims are read in powersync/sync-rules.yaml via request.jwt().
  const token = await new SignJWT({
    app_role: input.appRole,
    organization_id: input.organizationId,
  })
    .setProtectedHeader({ alg: "RS256", kid: POWERSYNC_KID })
    .setSubject(input.userId)
    .setAudience(getPowerSyncAudience())
    .setIssuer(getPowerSyncIssuer())
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(keySet.privateKey)

  return {
    token,
    endpoint: getPowerSyncPublicEndpoint(),
    expiresAt,
  }
}
