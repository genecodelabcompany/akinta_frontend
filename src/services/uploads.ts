import api from './api'

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/** Resize/compress an image file to a centered square data URL (max `size` px, JPEG). */
export function compressImage(file: File, size = 256, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const side = Math.min(img.width, img.height)
        const sx = (img.width - side) / 2
        const sy = (img.height - side) / 2
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas not supported'))
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = reject
      img.src = String(reader.result)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export const uploadsService = {
  /** Upload an image file as-is; returns { id, url, publicId }. */
  async image(file: File) {
    const imageBase64 = await toBase64(file)
    const { data } = await api.post('/uploads/image', { imageBase64, mimeType: file.type })
    return data.data as { id: string; url: string; publicId: string }
  },

  /** Compress (center-crop square) then upload — ideal for avatars. */
  async avatar(file: File, size = 256) {
    const dataUrl = await compressImage(file, size)
    const { data } = await api.post('/uploads/image', { imageBase64: dataUrl, mimeType: 'image/jpeg' })
    return data.data as { id: string; url: string; publicId: string }
  },
}
