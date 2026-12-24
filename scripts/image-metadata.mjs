// Finds authoring or provenance metadata embedded in a PNG, JPEG or WebP file.
// It reads the container structure only, with Node built-ins, and never decodes pixels.
// Colour information (ICC profile, gamma, pixel density) is not reported: it affects how the image looks.

const ascii = (buffer, start, end) => buffer.toString('latin1', start, end);

function pngMetadata(buffer) {
  const found = [];
  for (let offset = 8; offset + 12 <= buffer.length;) {
    const length = buffer.readUInt32BE(offset);
    const type = ascii(buffer, offset + 4, offset + 8);
    if (type === 'caBX') found.push('C2PA provenance (caBX)');
    if (type === 'eXIf') found.push('EXIF (eXIf)');
    if (type === 'iTXt' && ascii(buffer, offset + 8, offset + 8 + Math.min(length, 20)).startsWith('XML:com.adobe.xmp')) found.push('XMP (iTXt)');
    if (type === 'IEND') break;
    offset += 12 + length;
  }
  return found;
}

function jpegMetadata(buffer) {
  const found = [];
  for (let offset = 2; offset + 4 <= buffer.length;) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    if (marker === 0xda || marker === 0xd9) break; // image data starts, or the file ends
    if (marker === 0xff || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { offset += marker === 0xff ? 1 : 2; continue; }
    const length = buffer.readUInt16BE(offset + 2);
    const head = ascii(buffer, offset + 4, offset + 4 + Math.min(length, 40));
    if (marker === 0xe1 && head.startsWith('Exif\0')) found.push('EXIF (APP1)');
    if (marker === 0xe1 && head.startsWith('http://ns.adobe.com/x')) found.push('XMP (APP1)');
    if (marker === 0xeb && head.startsWith('JP')) found.push('C2PA provenance (APP11)');
    if (marker === 0xed && head.startsWith('Photoshop 3.0')) found.push('IPTC (APP13)');
    offset += 2 + length;
  }
  return found;
}

function webpMetadata(buffer) {
  const found = [];
  for (let offset = 12; offset + 8 <= buffer.length;) {
    const type = ascii(buffer, offset, offset + 4);
    const length = buffer.readUInt32LE(offset + 4);
    if (type === 'EXIF') found.push('EXIF');
    if (type === 'XMP ') found.push('XMP');
    offset += 8 + length + (length % 2);
  }
  return found;
}

export function imageMetadata(buffer) {
  if (buffer.length >= 8 && buffer.readUInt32BE(0) === 0x89504e47 && buffer.readUInt32BE(4) === 0x0d0a1a0a) return pngMetadata(buffer);
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) return jpegMetadata(buffer);
  if (buffer.length >= 12 && ascii(buffer, 0, 4) === 'RIFF' && ascii(buffer, 8, 12) === 'WEBP') return webpMetadata(buffer);
  return [];
}
