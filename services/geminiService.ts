
import { GoogleGenAI } from "@google/genai";

/**
 * Hàm giải thích câu hỏi sử dụng Gemini 3 Flash
 */
export const getAIExtraExplanation = async (question: string, answer: string, unit: string) => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return "AI explanation is unavailable.";
  
  const ai = new GoogleGenAI({ apiKey });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Bạn là giáo viên tiếng Anh Đinh Văn Thành. Hãy giải thích ngắn (1-2 câu) bằng tiếng Việt cho học sinh lớp 6 về câu: "${question}". Đáp án đúng: "${answer}". Nội dung: Global Success, ${unit}.`,
    });
    return response.text || "Học tốt nhé em!";
  } catch (error) {
    console.error("Explanation Error:", error);
    return "Hãy chú ý cấu trúc này nhé!";
  }
};

/**
 * Hàm tạo ảnh minh họa cho từ vựng trong câu hỏi
 */
export const generateQuestionImage = async (prompt: string) => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;
  
  const ai = new GoogleGenAI({ apiKey });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A clear, colorful, 3D style educational illustration for Grade 6 students of: ${prompt}. White background, friendly and professional.` }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });
    
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part?.inlineData?.data) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    return null;
  }
};

/**
 * Hàm tạo ảnh thẻ AI sử dụng Gemini 3 Pro Image
 */
export const beautifyPortrait = async (base64Image: string) => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return base64Image;
  
  const ai = new GoogleGenAI({ apiKey });
  const cleanBase64 = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          { inlineData: { data: cleanBase64, mimeType: 'image/jpeg' } },
          { text: `TRANSFORM this image into a professional Vietnamese student ID photo. Formal WHITE shirt (áo sơ mi trắng), RED SCARF (khăn quàng đỏ), clear light blue background. Keep face 100% recognizable.` }
        ]
      },
      config: {
        imageConfig: { aspectRatio: "3:4" }
      }
    });
    
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part?.inlineData?.data) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
    return base64Image;
  } catch (error) {
    console.error("Beautify Error:", error);
    return base64Image;
  }
};
