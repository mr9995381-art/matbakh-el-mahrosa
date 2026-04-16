import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface Recipe {
  name: string;
  ingredients: string[];
  instructions: string[];
  cookingTime: string;
  difficulty: "سهل" | "متوسط" | "صعب";
  description: string;
  imageUrl?: string;
}

export async function suggestEgyptianRecipes(ingredients: string[]): Promise<Recipe[]> {
  const prompt = `أنا عندي المكونات دي: ${ingredients.join(", ")}. 
  اقترح عليّ 3 أكلات مصرية أصيلة ومشهورة ممكن أعملها بالمكونات دي أو بزيادة حاجات بسيطة عليها.
  لازم تكون الأكلات مصرية 100%.
  رجع النتيجة بصيغة JSON كقائمة (Array) من الوصفات.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: "أنت شيف مصري خبير في الأكلات الشعبية والتقليدية المصرية. هدفك هو مساعدة المستخدمين في طبخ أكلات مصرية أصيلة بناءً على المكونات المتوفرة لديهم. رد دائماً باللغة العربية المصرية العامية الودودة.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "اسم الأكلة المصرية" },
            ingredients: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "قائمة المكونات المطلوبة"
            },
            instructions: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "خطوات التحضير بالتفصيل"
            },
            cookingTime: { type: Type.STRING, description: "وقت الطبخ المتوقع" },
            difficulty: { 
              type: Type.STRING, 
              enum: ["سهل", "متوسط", "صعب"],
              description: "درجة الصعوبة"
            },
            description: { type: Type.STRING, description: "وصف قصير ومشوق للأكلة وتاريخها البسيط" }
          },
          required: ["name", "ingredients", "instructions", "cookingTime", "difficulty", "description"]
        }
      }
    }
  });

  return JSON.parse(response.text);
}

export async function generateDishImage(recipeName: string, description: string): Promise<string | null> {
  try {
    const prompt = `A professional food photography shot of a traditional Egyptian dish called "${recipeName}". ${description}. The lighting should be warm and natural, on a rustic wooden table with some ingredients like herbs or spices scattered around. Cinematic style, high resolution.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{ text: prompt }],
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Error generating image:", error);
    return null;
  }
}
