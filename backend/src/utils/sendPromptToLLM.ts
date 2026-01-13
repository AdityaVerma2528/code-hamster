import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
dotenv.config();

export const sendPromptToLLM = async (
    parsedComment: string
): Promise<string | undefined> => {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt: string = parsedComment;
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error: any) {
        console.log(
            "Something went wrong while generating content related to issues!",
            error
        );
    }
};
