import { commentOnIssue } from "../utils/commentOnIssue";
import { parseComment } from "../utils/parseComment";
import { sendPromptToLLM } from "../utils/sendPromptToLLM";
import { appendToThread, getThreadHistory } from "../utils/threadMemory";

export const handleIssueCommentEvent = async (payload: any, token: string) => {
    try {
        const commentBody = payload.comment.body;
        const owner = payload.repository.owner.login;
        const repo = payload.repository.name;
        const issue_number = payload.issue.number;
        const threadId = payload.comment.in_reply_to_id || payload.comment.id;

        // const userLogin = payload.comment.user.login;

        const title = payload.issue.title;
        const body = payload.issue.body;

        const rawPrompt = commentBody.replace(/@codehamster/gi, "").trim();

        if (!rawPrompt) {
            await commentOnIssue(
                token,
                owner,
                repo,
                issue_number,
                `Hey ask me anything about this issue!`
            );
            return;
        }

        appendToThread(threadId, { role: "user", content: rawPrompt });

        const threadHistory = getThreadHistory(threadId);

        const threadContext = threadHistory
            .map(
                (m) =>
                    `${m.role === "user" ? "User" : "CodeHamster"}:\n${m.content}`
            )
            .join("\n\n");

        const parsedComment: string = parseComment(
            rawPrompt,
            title,
            body,
            "issue"
        );

        const finalPrompt = `${threadContext}\n\n${parsedComment}`;

        const llmResponse = await sendPromptToLLM(finalPrompt);

        appendToThread(threadId, { role: "bot", content: llmResponse });

        await commentOnIssue(token, owner, repo, issue_number, llmResponse);
    } catch (error: any) {
        console.log(
            "Something went wrong while commenting on the issue! Here is the error : ",
            error
        );
    }
};
