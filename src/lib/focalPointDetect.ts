/**
 * Client-side focal point auto-detection using simple saliency analysis.
 * Analyzes image brightness/contrast variance to suggest a focal point
 * without requiring an external vision API.
 */

export interface SaliencyPoint {
  x: number; // 0-100
  y: number; // 0-100
  score: number;
}

/**
 * Downsample image and compute saliency map.
 * Returns the highest-variance region as suggested focal point.
 */
export async function detectFocalPoint(imageUrl: string): Promise<SaliencyPoint> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const gridSize = 10; // 10x10 grid = 100 regions
        const regionW = Math.floor(img.naturalWidth / gridSize);
        const regionH = Math.floor(img.naturalHeight / gridSize);

        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ x: 50, y: 50, score: 0 });
          return;
        }
        ctx.drawImage(img, 0, 0);

        // For performance, sample every Nth pixel
        const sampleStep = Math.max(1, Math.floor(Math.min(regionW, regionH) / 4));
        let bestScore = -1;
        let bestX = 50;
        let bestY = 50;

        for (let gy = 0; gy < gridSize; gy++) {
          for (let gx = 0; gx < gridSize; gx++) {
            const sx = gx * regionW;
            const sy = gy * regionH;
            const sw = Math.min(regionW, img.naturalWidth - sx);
            const sh = Math.min(regionH, img.naturalHeight - sy);

            // Skip edge regions (often background/border)
            if (gx === 0 || gx === gridSize - 1 || gy === 0 || gy === gridSize - 1) {
              continue;
            }

            let sum = 0;
            let sumSq = 0;
            let count = 0;

            for (let py = sy; py < sy + sh; py += sampleStep) {
              for (let px = sx; px < sx + sw; px += sampleStep) {
                const d = ctx.getImageData(px, py, 1, 1).data;
                // Convert to grayscale luminance
                const lum = 0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2];
                sum += lum;
                sumSq += lum * lum;
                count++;
              }
            }

            if (count > 0) {
              const mean = sum / count;
              const variance = sumSq / count - mean * mean;
              // Weight center regions slightly higher (rule of thirds bias)
              const cx = Math.abs(gx - gridSize / 2) / (gridSize / 2);
              const cy = Math.abs(gy - gridSize / 2) / (gridSize / 2);
              const centerBias = 1.0 - (cx * 0.3 + cy * 0.3);
              const score = variance * centerBias;

              if (score > bestScore) {
                bestScore = score;
                bestX = ((sx + sw / 2) / img.naturalWidth) * 100;
                bestY = ((sy + sh / 2) / img.naturalHeight) * 100;
              }
            }
          }
        }

        resolve({ x: Math.round(bestX), y: Math.round(bestY), score: bestScore });
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error("Failed to load image for focal detection"));
    img.src = imageUrl;
  });
}