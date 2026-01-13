import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
dotenv.config();

export async function generateSummary(
    diff?: string,
    relatedFilesMap?: Map<string, string>
): Promise<string | undefined> {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        let prompt = "";

        if (diff) {
            prompt += `Summarize the following GitHub Pull Request diff and rate it out of 10 honestly! and also suggest how can a user improve this pr:\n\n${diff}`;
        }

        if (relatedFilesMap && relatedFilesMap.size > 0) {
            prompt += `📁 The following are some files in a pull request:\n\n`;

            for (const [filePath, content] of relatedFilesMap.entries()) {
                prompt += `File: ${filePath}\n----------\n`;
                prompt += `${content.slice(0, 800)}\n\n`;
            }

            prompt += `✅ Please provide a smart summary of what these files collectively do, their key responsibilities, and any interesting relationships.`;
        }

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error: any) {
        console.log(
            "Something went wrong while generating summary for the pr",
            error
        );
    }
}
