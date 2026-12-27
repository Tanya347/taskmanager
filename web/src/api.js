// Without an action this reads a page; data.view picks which one
export async function call(action, data = {}, options = {}) {
    const response = await fetch(data.view ? `/api/app?view=${data.view}` : '/api/app', action ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...data }),
        ...options,
    } : undefined)
    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
        throw Object.assign(new Error(body.error || 'Could not reach the server'), { status: response.status, body })
    }
    return body
}
