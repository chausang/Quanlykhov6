
import { GoogleGenAI, Type } from "@google/genai";
import { Product, Transaction } from "../types";

let aiInstance: GoogleGenAI | null = null;

function getAI() {
  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey === "undefined" || apiKey === "") {
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

export async function getInventoryInsights(products: Product[], transactions: Transaction[]) {
  try {
    const ai = getAI();
    if (!ai) {
      return "Tính năng AI yêu cầu API Key. Vui lòng cấu hình trong cài đặt.";
    }

    const prompt = `
      Dựa trên dữ liệu kho hàng sau, hãy đưa ra 3 lời khuyên tối ưu hóa kho hàng ngắn gọn (tiếng Việt).
      Sản phẩm: ${JSON.stringify(products.map(p => ({ name: p.name, qty: p.quantity, min: p.minThreshold })))}
      Giao dịch gần đây: ${JSON.stringify(transactions.slice(0, 5))}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    return response.text || "Không có phân tích nào hiện tại.";
  } catch (error) {
    console.error("AI Insight Error:", error);
    return "Không thể kết nối với AI. Vui lòng kiểm tra lại API Key hoặc kết nối mạng.";
  }
}
