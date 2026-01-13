type ContextType = "issue" | "pull_request" | "pull_request_review";

export const parseComment = (
    rawPrompt: string,
    title: string,
    body: string,
    contextType: ContextType,
    lineNumber?: number,
    diffHunk?: string,
    fullFile?: string | undefined,
    relatedFilesSummary?: string | undefined
): string => {
    const lowerPrompt = rawPrompt.toLowerCase();

    const promptTypes: { [key: string]: string[] } = {
        explanation: ["explain", "what is", "how does"],
        solution: ["solution", "fix", "how to solve", "resolve"],
        debugging: ["debug", "why is it not working", "error", "bug"],
        improvement: ["improve", "optimize", "best practices", "refactor"],
        recommendation: ["recommend", "suggest", "alternatives"],
        clarification: ["clarify", "what do you mean", "not clear"],
        example: ["example", "show me", "demonstrate"],
        general: [],
    };

    let requestType = "general";
    for (const type in promptTypes) {
        if (
            promptTypes[type].some((keyword) => lowerPrompt.includes(keyword))
        ) {
            requestType = type;
            break;
        }
    }

    let context = "";
    if (contextType === "issue") {
        context = "Issue";
    } else if (contextType === "pull_request") {
        context = "Pull Request";
    } else if (contextType === "pull_request_review") {
        context = "Pull Request Review";
    }

    let additionalContext = "";

    if (lineNumber) {
        additionalContext += `The user has commented on line number: ${lineNumber}. `;
    }

    if (diffHunk) {
        additionalContext += `Here is the diff hunk related to the comment: \n${diffHunk}`;
    }

    if (fullFile) {
        additionalContext += `For more context -> Here is the full file from where the diff hunk got extracted: \n${fullFile}`;
    }

    if (relatedFilesSummary) {
        additionalContext += `For more context -> Here is the summary of all the files which are getting imported in this above file: \n${relatedFilesSummary}`;
    }

    return `
        You are Code-Hamster, a highly skilled GitHub assistant. 
        A user has requested ${requestType} assistance related to a ${context}.

        ### ${context} Title:
        ${title}

        ### ${context} Description:
        ${body}

        ### User's Request:
        ${rawPrompt}

        ### Additional Context:
        ${additionalContext}

        ### Instructions:
        - Respond based on the type of request (${requestType}).
        - Be clear and concise.
        - If code is needed, provide clear, well-commented examples.
        - Maintain a polite and formal tone until someone asks for the different tone!.
        ${
            contextType === "pull_request_review"
                ? "- Focus on providing code review insights and improvements.\n"
                : ""
        }
    `;
};
