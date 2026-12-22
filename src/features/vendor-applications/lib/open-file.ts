import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

/** How a page is drawn: made to fit the box, then zoomed and turned. */
export interface PageView {
  /** From 1. */
  page: number;
  boxWidth: number;
  boxHeight: number;
  /** 1 = the whole page fits in the box. */
  zoom: number;
  rotation: 0 | 90 | 180 | 270;
}

/** A PDF, JPG or PNG that can be drawn on a canvas. */
export interface OpenedFile {
  pages: number;
  draw: (canvas: HTMLCanvasElement, view: PageView) => Promise<void>;
  close: () => void;
}

/** Where scripts/copy-pdf-files.mjs puts the parts of pdf.js that are loaded by URL. */
const PDF_FILES = '/pdfjs';
/** Phones refuse bigger canvases. */
const MAX_PIXELS = 16_000_000;

export const openFile = (blob: Blob): Promise<OpenedFile> =>
  blob.type === 'application/pdf' ? openPdf(blob) : openImage(blob);

/** Sets the size of the canvas on screen and in pixels; returns canvas pixels per page unit. */
function fit(
  canvas: HTMLCanvasElement,
  size: { width: number; height: number },
  { boxWidth, boxHeight, zoom }: PageView
): number {
  const css = Math.min(boxWidth / size.width, boxHeight / size.height) * zoom;
  const width = size.width * css;
  const height = size.height * css;
  const density = Math.min(window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (width * height)));
  canvas.width = Math.max(1, Math.floor(width * density));
  canvas.height = Math.max(1, Math.floor(height * density));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  return css * density;
}

async function openImage(blob: Blob): Promise<OpenedFile> {
  const image = await createImageBitmap(blob);
  return {
    pages: 1,
    draw: async (canvas, view) => {
      const sideways = view.rotation % 180 !== 0;
      const size = sideways
        ? { width: image.height, height: image.width }
        : { width: image.width, height: image.height };
      const scale = fit(canvas, size, view);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No canvas');
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate((view.rotation * Math.PI) / 180);
      context.scale(scale, scale);
      context.drawImage(image, -image.width / 2, -image.height / 2);
    },
    close: () => image.close()
  };
}

async function openPdf(blob: Blob): Promise<OpenedFile> {
  // Loaded only when a PDF is opened. The legacy build also runs in browsers that are a few years old.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = `${PDF_FILES}/pdf.worker.min.mjs`;
  const loading = pdfjs.getDocument({
    data: await blob.arrayBuffer(),
    wasmUrl: `${PDF_FILES}/wasm/`,
    cMapUrl: `${PDF_FILES}/cmaps/`,
    standardFontDataUrl: `${PDF_FILES}/standard_fonts/`,
    // Forms inside a vendor's PDF are never run or filled in.
    enableXfa: false
  });
  let pdf: PDFDocumentProxy;
  try {
    pdf = await loading.promise;
  } catch (error) {
    void loading.destroy();
    throw error;
  }

  let running: RenderTask | undefined;
  let latest = 0;
  return {
    pages: pdf.numPages,
    draw: async (canvas, view) => {
      latest += 1;
      const turn = latest;
      const page = await pdf.getPage(view.page);
      if (turn !== latest) return;
      // One canvas takes one draw at a time.
      running?.cancel();
      const rotation = (page.rotate + view.rotation) % 360;
      const scale = fit(canvas, page.getViewport({ scale: 1, rotation }), view);
      const task = page.render({ canvas, viewport: page.getViewport({ scale, rotation }) });
      running = task;
      try {
        await task.promise;
      } catch (error) {
        // A newer draw took over.
        if (!(error instanceof pdfjs.RenderingCancelledException)) throw error;
      }
    },
    close: () => void loading.destroy()
  };
}
