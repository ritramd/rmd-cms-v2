/** The upload limit of nginx in front of the API, with room for the form around the file. */
const MAX_BYTES = 950_000
const MAX_SIDE = 1600

/** An image small enough to upload: at most 1600 px, as WebP (keeps transparency). GIFs stay as they are. */
export async function shrinkImage(file: File): Promise<Blob> {
  if (file.type === 'image/gif') {
    if (file.size > MAX_BYTES) throw new Error('Ukuran GIF maksimal 900 KB.')
    return file
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('File ini bukan gambar yang bisa dibaca. Pakai JPG, PNG, WebP, atau GIF.')
  })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const quality of [0.85, 0.7, 0.5]) {
    // Safari can't write WebP and answers with a PNG: use JPEG there when that PNG is too big.
    for (const type of ['image/webp', 'image/jpeg']) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
      if (blob && blob.size <= MAX_BYTES) return blob
    }
  }
  throw new Error('Gambar terlalu besar. Coba perkecil dulu.')
}
