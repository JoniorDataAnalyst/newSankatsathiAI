/**
 * Fail-closed magic-byte signature validation for uploaded media files
 * so renamed executables, scripts, or malformed payloads are rejected cleanly.
 */

export function validateMediaSignature(buffer, mimetype) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4 || typeof mimetype !== 'string') {
    return false;
  }
  const b = buffer;

  switch (mimetype.toLowerCase()) {
    case 'image/jpeg':
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'image/png':
      return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    case 'image/gif':
      return b.subarray(0, 4).toString('ascii') === 'GIF8';
    case 'image/webp':
      return (
        b.length >= 12 &&
        b.subarray(0, 4).toString('ascii') === 'RIFF' &&
        b.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/heic':
    case 'image/heif':
      return b.length >= 12 && b.subarray(4, 8).toString('ascii') === 'ftyp';
    case 'audio/wav':
    case 'audio/wave':
    case 'audio/x-wav':
      return (
        b.length >= 12 &&
        b.subarray(0, 4).toString('ascii') === 'RIFF' &&
        b.subarray(8, 12).toString('ascii') === 'WAVE'
      );
    case 'audio/ogg':
      return b.subarray(0, 4).toString('ascii') === 'OggS';
    case 'audio/flac':
      return b.subarray(0, 4).toString('ascii') === 'fLaC';
    case 'audio/webm':
      return b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
    case 'audio/mp4':
      return b.length >= 12 && b.subarray(4, 8).toString('ascii') === 'ftyp';
    case 'audio/mpeg':
    case 'audio/mp3':
      return (
        b.subarray(0, 3).toString('ascii') === 'ID3' ||
        (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)
      );
    case 'audio/aac':
      return (
        (b[0] === 0xff && (b[1] & 0xf0) === 0xf0) ||
        b.subarray(0, 4).toString('ascii') === 'ADIF'
      );
    default:
      return false;
  }
}
