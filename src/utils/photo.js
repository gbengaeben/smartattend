export const MAX_PHOTO_BYTES = 512 * 1024

export function readPhotoFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve('')
      return
    }

    if (!String(file.type || '').startsWith('image/')) {
      reject(new Error('Choose an image file (PNG, JPG, or WebP).'))
      return
    }

    if (file.size > MAX_PHOTO_BYTES * 6) {
      reject(new Error('Image is too large. Choose an image under 3 MB.'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('Could not load the selected image.'))
      image.onload = () => {
        try {
          const maxSize = 256
          const scale = Math.min(1, maxSize / Math.max(image.width, image.height))
          const width = Math.max(1, Math.round(image.width * scale))
          const height = Math.max(1, Math.round(image.height * scale))
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const context = canvas.getContext('2d')
          if (!context) {
            reject(new Error('Could not process the selected image.'))
            return
          }
          context.fillStyle = '#ffffff'
          context.fillRect(0, 0, width, height)
          context.drawImage(image, 0, 0, width, height)

          let quality = 0.86
          let dataUrl = canvas.toDataURL('image/jpeg', quality)
          while (dataUrl.length > MAX_PHOTO_BYTES * 1.37 && quality > 0.5) {
            quality -= 0.08
            dataUrl = canvas.toDataURL('image/jpeg', quality)
          }

          if (dataUrl.length > MAX_PHOTO_BYTES * 1.37) {
            reject(new Error('Image is still too large after resizing. Choose a smaller image.'))
            return
          }

          resolve(dataUrl)
        } catch {
          reject(new Error('Could not process the selected image.'))
        }
      }
      image.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}
