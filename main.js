const BASE_URL = 'https://glados.cloud'

const parseJson = async (res, label) => {
  const text = await res.text()
  console.log(`${label} response:`, res.status, text)
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`${label} 返回非 JSON (HTTP ${res.status}): ${text.slice(0, 200)}`)
  }
}

const glados = async () => {
  const cookie = process.env.GLADOS
  if (!cookie) return
  try {
    const headers = {
      'cookie': cookie,
      'origin': BASE_URL,
      'referer': `${BASE_URL}/console/checkin`,
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    }
    const checkinRes = await fetch(`${BASE_URL}/api/user/checkin`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json;charset=UTF-8' },
      body: JSON.stringify({ token: 'glados.cloud' }),
    })
    const checkin = await parseJson(checkinRes, 'checkin')

    const statusRes = await fetch(`${BASE_URL}/api/user/status`, {
      method: 'GET',
      headers,
    })
    const status = await parseJson(statusRes, 'status')

    if (!status?.data || status.data.leftDays === undefined) {
      throw new Error(
        `获取状态失败 (code: ${status?.code}, message: ${status?.message || checkin?.message || 'unknown'})`
      )
    }

    return [
      'Checkin OK',
      `${checkin.message}`,
      `Left Days ${Number(status.data.leftDays)}`,
    ]
  } catch (error) {
    console.error(error)
    return [
      'Checkin Error',
      `${error}`,
      `<${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}>`,
    ]
  }
}

const notify = async (contents) => {
  const token = process.env.NOTIFY
  if (!token || !contents) return
  await fetch(`https://www.pushplus.plus/send`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      token,
      title: contents[0],
      content: contents.join('<br>'),
      template: 'markdown',
    }),
  })
}

const main = async () => {
  await notify(await glados())
}

main()
