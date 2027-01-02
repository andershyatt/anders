/** Cap a data-URL photo for a pipeline list thumbnail. 1600px is well above 2x a 72px list slot. */
export function thumbnailDataUrl(dataUrl: string, edge = 1600): Promise<string> {
  if (!dataUrl.startsWith('data:image') || dataUrl.length < 12_000) return Promise.resolve(dataUrl)
  if (typeof Image !== 'function') return Promise.resolve(dataUrl)
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const longEdge = Math.max(image.naturalWidth, image.naturalHeight)
      if (longEdge < 1) {
        resolve(dataUrl)
        return
      }
      if (longEdge <= edge) {
        resolve(dataUrl)
        return
      }
      const scale = edge / longEdge
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext('2d')
      if (!context) {
        resolve(dataUrl)
        return
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(dataUrl)
            return
          }
          const reader = new FileReader()
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : dataUrl)
          reader.onerror = () => resolve(dataUrl)
          reader.readAsDataURL(blob)
        },
        'image/jpeg',
        0.86,
      )
    }
    image.onerror = () => resolve(dataUrl)
    image.src = dataUrl
  })
}
