export async function hashBuffer(buf: ArrayBuffer): Promise<string> {
  try {
    const h = await crypto.subtle.digest('SHA-256', buf)
    return 's' + [...new Uint8Array(h).slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('')
  } catch {
    // crypto.subtle ใช้ไม่ได้บน http ธรรมดา (เช่นเปิดผ่าน IP ในวงแลน)
    let h = 2166136261
    const u = new Uint8Array(buf)
    for (let i = 0; i < u.length; i++) {
      h ^= u[i]
      h = Math.imul(h, 16777619)
    }
    return 'f' + (h >>> 0).toString(16) + u.length
  }
}

function draw(bmp: ImageBitmap, max: number, q: number): string {
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s)
  c.height = Math.round(bmp.height * s)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', q)
}

/** ย่อรูปก่อนส่ง OCR และทำรูปย่อสำหรับแสดงในรายการ */
export async function prepareImage(buf: ArrayBuffer, type: string) {
  const bmp = await createImageBitmap(new Blob([buf], { type: type || 'image/jpeg' }))
  const full = draw(bmp, 1600, 0.88)
  const thumb = draw(bmp, 120, 0.6)
  bmp.close()
  return { full, thumb }
}

export const IMG_RE = /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i
