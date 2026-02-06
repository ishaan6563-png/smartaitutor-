import { GoogleGenAI, Type } from "@google/genai";
import { Flashcard, StudyNote, QuestionPaper, UploadedFile } from "../types";

/**
 * Initialize the Gemini API client.
 * In Netlify, the API_KEY must be set in the Environment Variables section of the dashboard.
 */
const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY is not defined. Please add it to your environment variables.");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateStudyMaterial = async (
  prompt: string,
  files: UploadedFile[],
  type: 'flashcards' | 'notes' | 'paper'
) => {
  const ai = getAIClient();
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    config: {
      responseMimeType: "application/json",
      responseSchema: type === 'flashcards' ? {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            front: { type: Type.STRING },
            back: { type: Type.STRING },
          },
          required: ['id', 'front', 'back']
        }
      } : type === 'notes' ? {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                content: { type: Type.STRING }
              },
              required: ['heading', 'content']
            }
          }
        },
        required: ['title', 'sections']
      } : {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          duration: { type: Type.STRING },
          totalMarks: { type: Type.NUMBER },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      type: { type: Type.STRING },
                      question: { type: Type.STRING },
                      options: { type: Type.ARRAY, items: { type: Type.STRING } },
                      answer: { type: Type.STRING },
                      marks: { type: Type.NUMBER }
                    },
                    required: ['id', 'type', 'question', 'answer', 'marks']
                  }
                }
              }
            }
          }
        },
        required: ['title', 'duration', 'totalMarks', 'sections']
      }
    },
    contents: {
      parts: [
        { text: `System: You are an expert academic tutor. Create high-quality, accurate ${type} based on the provided topic and files. Focus on clarity and educational value. Input Topic: ${prompt}` },
        ...files.map(f => ({
          inlineData: {
            mimeType: f.type,
            data: f.data
          }
        }))
      ]
    }
  });

  const jsonStr = response.text || '{}';
  return JSON.parse(jsonStr);
};

export const getHomeworkHelp = async (query: string, files: UploadedFile[]) => {
  const ai = getAIClient();
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { text: `System: You are a friendly and encouraging homework helper. Explain concepts step-by-step and provide helpful analogies. Help with this query: ${query}` },
        ...files.map(f => ({
          inlineData: {
            mimeType: f.type,
            data: f.data
          }
        }))
      ]
    }
  });
  return response.text;
};