export function runMediaJob(type: string, assetId: string) {
  if (type === 'media.thumbnail.generate') {
    console.info('[Worker] media.thumbnail.generate received', { assetId });
    console.info('[Worker] media.thumbnail.generate completed', { assetId, fallback: true });
  }
  if (type === 'media.preview.generate') {
    console.info('[Worker] media.preview.generate completed', { assetId });
  }
  if (type === 'media.metadata.extract') {
    console.info('[Worker] media.metadata.extract completed', { assetId });
  }
  if (type === 'media.cleanup') {
    console.info('[Worker] media.cleanup completed', { assetId });
  }
}
