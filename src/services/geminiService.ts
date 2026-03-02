import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface AnalysisResult {
  isLikelyGenuine: boolean;
  confidenceScore: number;
  findings: string[];
  summary: string;
}

export async function analyzeCertificate(base64Image: string, mimeType: string): Promise<AnalysisResult> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    You are an expert forensic document examiner. Analyze this certificate/document for authenticity and potential forgery.
    
    CRITICAL ANALYSIS POINTS:
    1. FONT CONSISTENCY: Check for mismatched fonts, varying character spacing, or text that doesn't align with the document's baseline.
    2. DIGITAL MANIPULATION: Look for "ghosting" around text, pixelation blocks that don't match the background, or blurred edges on logos/seals.
    3. LOGICAL ERRORS: Verify if dates are logical (e.g., graduation date before birth date or in the future), if names are spelled correctly, and if the issuer exists.
    4. VISUAL QUALITY: Assess the quality of seals, signatures, and logos. Forged documents often have low-resolution or distorted graphics.
    5. STRUCTURAL INTEGRITY: Check if the layout follows standard academic or professional templates.
    
    Provide a professional, detailed analysis. If you find any suspicious elements, flag them clearly in the findings.
    
    Return the result in JSON format.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { text: prompt },
        {
          inlineData: {
            mimeType,
            data: base64Image.split(",")[1] || base64Image,
          },
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isLikelyGenuine: { type: Type.BOOLEAN },
          confidenceScore: { type: Type.NUMBER, description: "Score from 0 to 1" },
          findings: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Specific observations about the certificate"
          },
          summary: { type: Type.STRING }
        },
        required: ["isLikelyGenuine", "confidenceScore", "findings", "summary"]
      }
    }
  });

  try {
    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to process Gemini response", e);
    throw new Error("The AI was unable to process the document correctly. Please ensure the file is clear and readable.");
  }
}
