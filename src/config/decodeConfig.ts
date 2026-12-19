const utf16LittleEndianMark = Buffer.from([0xff, 0xfe]);
const utf16BigEndianMark = Buffer.from([0xfe, 0xff]);

// cdd reads a UTF-16 file that starts with a byte order mark. Read as UTF-8, such a file hides
// every key from the extension.
export function decodeConfig(bytes: Buffer): string {
  const mark = bytes.subarray(0, 2);
  if (mark.equals(utf16LittleEndianMark)) {
    return bytes.toString("utf16le");
  }
  const isBigEndian = mark.equals(utf16BigEndianMark);
  return isBigEndian ? Buffer.from(bytes).swap16().toString("utf16le") : bytes.toString("utf8");
}
