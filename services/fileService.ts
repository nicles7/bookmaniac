import { Book } from '../types';

export const parseFile = async (file: File): Promise<Book> => {
  const fileName = file.name;
  let fullText = "";

  if (file.type === "application/pdf" || fileName.endsWith(".pdf")) {
    fullText = await readPdfFile(file);
  } else if (file.type === "application/epub+zip" || fileName.endsWith(".epub")) {
    fullText = await readEpubFile(file);
  } else {
    // Default to text reading
    fullText = await readTextFile(file);
  }

  // Use Intl.Segmenter for robust sentence splitting
  let content: string[] = [];
  
  if (typeof Intl !== 'undefined' && (Intl as any).Segmenter) {
    const segmenter = new (Intl as any).Segmenter("en", { granularity: "sentence" });
    const segments = segmenter.segment(fullText);
    content = Array.from(segments)
      .map((s: any) => s.segment.trim())
      // Aggressively filter out empty, symbol-only, or very short garbage strings
      .filter((s: string) => {
          if (!s) return false;
          if (s.length < 2) return false; // Skip single letters like page numbers often found in footers
          // Must contain at least one alphanumeric character
          return /[a-zA-Z0-9]/.test(s);
      });
  } else {
    const rawChunks = fullText.match(/[^.!?]+[.!?]+(\s|$)/g) || [fullText];
    content = rawChunks
      .map(c => c.trim())
      .filter(c => c.length > 1 && /[a-zA-Z0-9]/.test(c));
  }

  return {
    title: fileName.replace(/\.[^/.]+$/, ""),
    fileName,
    content: content.length > 0 ? content : ["This file appears to be empty or could not be read."],
  };
};

const readTextFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = (e) => reject(e);
    reader.readAsText(file);
  });
};

const readPdfFile = async (file: File): Promise<string> => {
  // @ts-ignore - pdfjsLib is loaded via CDN in index.html
  const pdfjsLib = window.pdfjsLib;
  
  if (!pdfjsLib) {
    throw new Error("PDF.js library not loaded");
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  let fullText = "";
  
  // Limit pages to prevent browser crash on huge books for this demo
  const numPages = Math.min(pdf.numPages, 100);

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    // Add a period after headers or standalone lines to help segmentation
    const pageText = textContent.items.map((item: any) => item.str).join(" ");
    fullText += pageText + " ";
  }

  return fullText;
};

const readEpubFile = async (file: File): Promise<string> => {
  // @ts-ignore - JSZip is loaded via CDN in index.html
  const JSZip = (window as any).JSZip;
  
  if (!JSZip) {
    throw new Error("JSZip library not loaded");
  }

  const zip = await JSZip.loadAsync(file);
  
  // 1. Locate container.xml to find the OPF file
  const containerXml = await zip.file("META-INF/container.xml")?.async("text");
  if (!containerXml) {
    throw new Error("Invalid EPUB: container.xml missing");
  }

  const parser = new DOMParser();
  const containerDoc = parser.parseFromString(containerXml, "text/xml");
  const rootPath = containerDoc.querySelector("rootfile")?.getAttribute("full-path");

  if (!rootPath) {
    throw new Error("Invalid EPUB: rootfile not found in container.xml");
  }

  // 2. Load OPF file
  const opfContent = await zip.file(rootPath)?.async("text");
  if (!opfContent) {
    throw new Error(`Invalid EPUB: OPF file (${rootPath}) missing`);
  }

  const opfDoc = parser.parseFromString(opfContent, "text/xml");
  
  // Determine base path for relative HREFs (e.g., if OPF is in "OEBPS/content.opf", base is "OEBPS/")
  const basePath = rootPath.substring(0, rootPath.lastIndexOf("/") + 1);

  // 3. Map Manifest IDs to HREFs
  const manifestItems = Array.from(opfDoc.querySelectorAll("manifest item"));
  const idToHref = new Map<string, string>();
  
  manifestItems.forEach(item => {
    const id = item.getAttribute("id");
    const href = item.getAttribute("href");
    if (id && href) {
      idToHref.set(id, href);
    }
  });

  // 4. Get Spine (Reading Order)
  const spineItems = Array.from(opfDoc.querySelectorAll("spine itemref"));
  let fullText = "";

  for (const itemRef of spineItems) {
    const idref = itemRef.getAttribute("idref");
    if (!idref) continue;

    const href = idToHref.get(idref);
    if (!href) continue;

    const filePath = basePath + href;
    const fileInZip = zip.file(filePath);

    if (fileInZip) {
      const htmlContent = await fileInZip.async("text");
      const htmlDoc = parser.parseFromString(htmlContent, "text/html");

      // Cleanup: Remove scripts, styles before extracting text
      htmlDoc.querySelectorAll("script, style, svg, noscript").forEach(el => el.remove());

      // Helper: inject newlines after block elements to prevent text merging
      htmlDoc.querySelectorAll("p, div, br, h1, h2, h3, h4, h5, h6, li, tr").forEach(el => {
        el.appendChild(htmlDoc.createTextNode("\n"));
      });

      const chunkText = htmlDoc.body.textContent || "";
      fullText += chunkText + "\n";
    }
  }

  return fullText;
};