import axios from "axios";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import type { ContentData } from "@shared/schema";

export async function processUrl(url: string): Promise<ContentData> {
  try {
    // Fetch the webpage
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000,
    });

    // Parse with Readability to extract main content
    const dom = new JSDOM(response.data, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article) {
      throw new Error("Could not extract article content");
    }

    // Clean up the text
    const text = cleanText(article.textContent);
    const words = text.split(/\s+/).filter(w => w.length > 0);

    return {
      title: article.title || "Untitled Article",
      text,
      words,
      sourceType: 'url',
      sourceUrl: url,
      wordCount: words.length,
    };
  } catch (error: any) {
    console.error("URL processing error:", error);
    throw new Error(error.response?.status === 404 
      ? "Page not found" 
      : "Failed to extract content from URL");
  }
}

export async function processPdf(buffer: Buffer, fileName: string): Promise<ContentData> {
  try {
    // Dynamic import for CommonJS module
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    
    if (!data.text || data.text.trim().length === 0) {
      throw new Error("PDF appears to be empty or contains no extractable text");
    }

    const text = cleanText(data.text);
    const words = text.split(/\s+/).filter(w => w.length > 0);

    // Extract title from filename
    const title = fileName.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');

    return {
      title: title || "Untitled PDF",
      text,
      words,
      sourceType: 'pdf',
      wordCount: words.length,
    };
  } catch (error: any) {
    console.error("PDF processing error:", error);
    throw new Error("Failed to extract text from PDF. Ensure it's a text-based PDF.");
  }
}

function cleanText(text: string): string {
  return text
    .replace(/\s+/g, ' ') // Normalize whitespace
    .replace(/\n+/g, ' ') // Remove line breaks
    .replace(/[^\w\s.,!?;:'"()-]/g, '') // Remove special characters
    .trim();
}
