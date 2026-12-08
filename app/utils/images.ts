const MAX_IMAGE_SIDE = 2000
const RESIZE_ABOVE_BYTES = 1024 * 1024
const JPEG_QUALITY = 0.82

export function isHeic(file: File): boolean {
  return /image\/hei[cf]/.test(file.type) || /\.hei[cf]$/i.test(file.name)
}

// Phone photos are re-encoded as JPEG no larger than 2000 px: HEIC becomes viewable everywhere and uploads stay small.
// Throws when the browser cannot decode the image.
export async function prepareImage(file: File): Promise<File> {
  if (!isHeic(file) && file.size <= RESIZE_ABOVE_BYTES) {
    return file
  }
  const image = await loadImage(file)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.naturalWidth * scale)
  canvas.height = Math.round(image.naturalHeight * scale)
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('canvas_unavailable')
  }
  // White background for transparent PNG files.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
  if (!blob) {
    throw new Error('image_encode_failed')
  }
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image_decode_failed'))
    }
    image.src = url
  })
}
