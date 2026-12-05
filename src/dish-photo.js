export async function prepareDishPhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPG, PNG, or WebP picture.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a picture smaller than 10 MB.');
  }

  let image;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new Error('This picture could not be opened. Try another file.');
  }

  try {
    const scale = Math.min(1, 900 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    image.close();
  }
}
