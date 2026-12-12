// Cloudflare Worker: ส่งต่อ /typhoon/v1/... ไปที่ Typhoon API (แทน nginx) ส่วนไฟล์หน้าเว็บ Cloudflare เสิร์ฟจาก dist ให้เอง
const PREFIX = '/typhoon/v1/'

export default {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url)
    if (!url.pathname.startsWith(PREFIX)) return new Response('Not found', { status: 404 })

    // ส่งต่อเฉพาะ header ที่จำเป็น key มาจากที่ผู้ใช้กรอกในแอป Worker ไม่ได้เก็บ key ไว้
    const headers = new Headers()
    for (const h of ['authorization', 'content-type']) {
      const v = req.headers.get(h)
      if (v) headers.set(h, v)
    }
    const path = url.pathname.slice('/typhoon'.length)
    return fetch(`https://api.opentyphoon.ai${path}${url.search}`, { method: req.method, headers, body: req.body })
  },
}
