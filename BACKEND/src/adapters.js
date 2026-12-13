export async function initiatePayment({ provider, amount, currency = 'GHS', reference, phone }) {
  const configuredUrl = process.env.PAYMENT_PROVIDER_URL
  if (!configuredUrl) return { status: 'Pending', provider: provider || 'Manual', mode: 'dry-run', reference }
  const response = await fetch(configuredUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: process.env.PAYMENT_PROVIDER_TOKEN ? `Bearer ${process.env.PAYMENT_PROVIDER_TOKEN}` : undefined },
    body: JSON.stringify({ amount, currency, reference, phone }),
  })
  if (!response.ok) throw new Error(`Payment provider returned ${response.status}`)
  const data = await response.json()
  return { status: data.status || 'Pending', provider: provider || data.provider || 'External', mode: 'live', reference: data.reference || reference }
}

export async function sendNotification({ channel, recipient, title, message }) {
  const urlKey = channel === 'SMS' ? 'SMS_PROVIDER_URL' : channel === 'Email' ? 'EMAIL_PROVIDER_URL' : null
  const tokenKey = channel === 'SMS' ? 'SMS_PROVIDER_TOKEN' : channel === 'Email' ? 'EMAIL_PROVIDER_TOKEN' : null
  const configuredUrl = urlKey ? process.env[urlKey] : null
  if (!configuredUrl) return { delivered: false, mode: 'dry-run', channel }
  const response = await fetch(configuredUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: process.env[tokenKey] ? `Bearer ${process.env[tokenKey]}` : undefined },
    body: JSON.stringify({ recipient, title, message }),
  })
  if (!response.ok) throw new Error(`${channel} provider returned ${response.status}`)
  return { delivered: true, mode: 'live', channel }
}

export function integrationStatus() {
  return {
    payment: process.env.PAYMENT_PROVIDER_URL ? 'live' : 'dry-run',
    sms: process.env.SMS_PROVIDER_URL ? 'live' : 'dry-run',
    email: process.env.EMAIL_PROVIDER_URL ? 'live' : 'dry-run',
  }
}
