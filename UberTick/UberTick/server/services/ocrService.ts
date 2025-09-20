import Tesseract from 'tesseract.js';
import fs from 'fs';
import path from 'path';

interface ExtractedCertificateData {
  certificateNumber?: string;
  studentName?: string;
  degreeName?: string;
  institutionName?: string;
  issueDate?: string;
  graduationYear?: string;
}

class OCRService {
  async extractTextFromFile(filePath: string): Promise<string> {
    try {
      const { data: { text } } = await Tesseract.recognize(filePath, 'eng', {
        logger: m => console.log(m)
      });

      // Clean up uploaded file
      fs.unlinkSync(filePath);

      return text;
    } catch (error: any) {
      console.error('OCR extraction error:', error);
      // Clean up file even if OCR fails
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      throw new Error(`Failed to extract text from file: ${error.message}`);
    }
  }

  parseExtractedText(text: string): ExtractedCertificateData {
    const result: ExtractedCertificateData = {};

    try {
      // Clean up text - remove extra whitespace and normalize
      const cleanText = text.replace(/\s+/g, ' ').trim();

      // Extract certificate number - look for common patterns
      const certPatterns = [
        /certificate\s+(?:no\.?|number)?\s*:?\s*([A-Z0-9\-\/]+)/i,
        /cert\.?\s+(?:no\.?|number)?\s*:?\s*([A-Z0-9\-\/]+)/i,
        /registration\s+(?:no\.?|number)?\s*:?\s*([A-Z0-9\-\/]+)/i,
        /reg\.?\s+(?:no\.?|number)?\s*:?\s*([A-Z0-9\-\/]+)/i,
        /(\b[A-Z]{2,4}[-\/]?\d{4}[-\/]?\d{4,6}\b)/g
      ];

      for (const pattern of certPatterns) {
        const match = cleanText.match(pattern);
        if (match && match[1]) {
          result.certificateNumber = match[1].trim();
          break;
        }
      }

      // Extract student name - look for name patterns
      const namePatterns = [
        /(?:this is to certify that|name\s*:)\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i,
        /(?:student name|candidate name)\s*:?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i,
        /(?:name of the student)\s*:?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i
      ];

      for (const pattern of namePatterns) {
        const match = cleanText.match(pattern);
        if (match && match[1]) {
          result.studentName = match[1].trim();
          break;
        }
      }

      // Extract degree name
      const degreePatterns = [
        /(?:degree|diploma|course)\s*:?\s*([A-Z][a-zA-Z\s\.]+(?:Engineering|Science|Arts|Commerce|Management|Technology))/i,
        /(Bachelor|Master|B\.?Tech|M\.?Tech|B\.?E|M\.?E|B\.?A|M\.?A|B\.?Sc|M\.?Sc|MBA|MCA)[\s\.]*([a-zA-Z\s]+)/i,
        /in\s+(Computer Science|Mechanical|Civil|Electrical|Electronics|Information Technology|[A-Z][a-zA-Z\s]+Engineering)/i
      ];

      for (const pattern of degreePatterns) {
        const match = cleanText.match(pattern);
        if (match) {
          result.degreeName = (match[1] + (match[2] || '')).trim();
          break;
        }
      }

      // Extract institution name
      const institutionPatterns = [
        /(National Institute of Technology|Indian Institute of Technology|University of [A-Z][a-zA-Z\s]+|[A-Z][a-zA-Z\s]+ University)/i,
        /(?:issued by|from)\s*([A-Z][a-zA-Z\s]+ (?:University|Institute|College))/i
      ];

      for (const pattern of institutionPatterns) {
        const match = cleanText.match(pattern);
        if (match && match[1]) {
          result.institutionName = match[1].trim();
          break;
        }
      }

      // Extract issue date
      const datePatterns = [
        /(?:date|issued on|dated)\s*:?\s*(\d{1,2}[-\/]\d{1,2}[-\/]\d{4})/i,
        /(?:date|issued on|dated)\s*:?\s*(\d{1,2}\s+[A-Z][a-z]+\s+\d{4})/i,
        /(\d{1,2}(?:st|nd|rd|th)?\s+[A-Z][a-z]+,?\s+\d{4})/i
      ];

      for (const pattern of datePatterns) {
        const match = cleanText.match(pattern);
        if (match && match[1]) {
          result.issueDate = match[1].trim();
          break;
        }
      }

      // Extract graduation year
      const yearMatch = cleanText.match(/(?:year|class of|batch)\s*:?\s*(\d{4})/i);
      if (yearMatch && yearMatch[1]) {
        result.graduationYear = yearMatch[1];
      } else {
        // Try to extract year from issue date
        const yearFromDate = result.issueDate?.match(/(\d{4})/);
        if (yearFromDate && yearFromDate[1]) {
          result.graduationYear = yearFromDate[1];
        }
      }

    } catch (error: any) {
      console.error('Text parsing error:', error);
      throw new Error(`Failed to parse extracted text: ${error.message}`);
    }

    return result;
  }

  validateExtractedData(data: ExtractedCertificateData): { isValid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];

    if (!data.certificateNumber) {
      missingFields.push('Certificate Number');
    }
    if (!data.studentName) {
      missingFields.push('Student Name');
    }
    if (!data.degreeName) {
      missingFields.push('Degree Name');
    }

    return {
      isValid: missingFields.length === 0,
      missingFields
    };
  }

  async processMultipleFiles(filePaths: string[]): Promise<ExtractedCertificateData[]> {
    const results: ExtractedCertificateData[] = [];

    for (const filePath of filePaths) {
      try {
        const text = await this.extractTextFromFile(filePath);
        const extractedData = this.parseExtractedText(text);
        results.push(extractedData);
      } catch (error: any) {
        console.error(`Failed to process file ${filePath}:`, error);
        results.push({}); // Add empty result for failed file
      }
    }

    return results;
  }

  // Helper method to clean up text for better parsing
  private normalizeText(text: string): string {
    return text
      .replace(/[^\w\s\-\/\.,:]/g, ' ') // Remove special characters except common ones
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .trim()
      .toLowerCase();
  }

  // Method to extract confidence scores for OCR results
  async extractTextWithConfidence(filePath: string): Promise<{ text: string; confidence: number }> {
    try {
      const { data } = await Tesseract.recognize(filePath, 'eng', {
        logger: m => console.log(m)
      });

      // Clean up uploaded file
      fs.unlinkSync(filePath);

      return {
        text: data.text,
        confidence: data.confidence
      };
    } catch (error: any) {
      console.error('OCR extraction with confidence error:', error);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      throw new Error(`Failed to extract text with confidence: ${error.message}`);
    }
  }
}

export const ocrService = new OCRService();
