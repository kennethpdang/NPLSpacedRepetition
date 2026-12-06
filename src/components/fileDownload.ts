export function downloadTextFile(fileName: string, text: string, mimeType: string): void {
    const fileBlob = new Blob([text], {
        type: mimeType,
    });
    const downloadUrl = URL.createObjectURL(fileBlob);
    const downloadLink = document.createElement("a");
    downloadLink.href = downloadUrl;
    downloadLink.download = fileName;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(downloadUrl);
}
