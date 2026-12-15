/**
 * 사진을 서버에 보내기 전에 폰에서 줄인다. 폰 원본(3~4MB)을 그대로 올리면 올리는 데도, 학생이 받는 데도 몇 초씩 걸린다.
 * 서버(Azik-BE app/photos.py)도 한 번 더 줄이지만, 여기서 줄이면 식당 직원이 올리는 시간도 짧아진다.
 * 줄이지 못하는 사진(브라우저가 못 읽는 형식 등)이나 이미 작은 사진은 그대로 보낸다.
 */
const SMALL_BYTES = 400 * 1024;

export async function shrinkImage(file: File, maxSide: number, quality: number): Promise<File> {
  if (file.size <= SMALL_BYTES || !/^image\/(jpeg|png)$/.test(file.type)) return file;
  try {
    // 폰이 돌려 찍은 방향(EXIF)대로 돌려서 읽는다
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    // png의 투명한 부분은 흰 바탕으로 (JPEG에는 투명이 없다)
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
