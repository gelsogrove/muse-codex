/** Downloads a file made in the page. */
export function saveFile(fileName: string, content: Uint8Array<ArrayBuffer>): void {
  // Never the type of the file: Safari on iPhone shows what it can in place of the page, which is then lost.
  const address = URL.createObjectURL(new Blob([content], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = address;
  link.download = fileName;
  link.click();
  // Not at once: some browsers read the file after the click has returned.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
