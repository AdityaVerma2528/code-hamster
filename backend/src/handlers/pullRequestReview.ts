import { commentOnPr } from "../utils/commentOnPr";
import { sendPromptToLLM } from "../utils/sendPromptToLLM";
import { parseComment } from "../utils/parseComment";
import { appendToThread, getThreadHistory } from "../utils/threadMemory";

export const handlePullRequestReviewEvent = async (
    payload: any,
    token: string
) => {
    try {
        const commentBody = payload.review.body;
        const owner = payload.repository.owner.login;
        const repo = payload.repository.name;
        const prNumber = payload.pull_request.number;
        const threadId = payload.comment.in_reply_to_id || payload.comment.id;

        // const userLogin = payload.review.user.login;

        const title = payload.pull_request.title;
        const body = payload.pull_request.body;

        const rawPrompt = commentBody.replace(/@codehamster/gi, "").trim();

        if (!rawPrompt) {
            await commentOnPr(
                token,
                owner,
                repo,
                prNumber,
                "Hey ask me anything about this pull request"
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
            "pull_request"
        );

        const finalPrompt = `${threadContext}\n\n${parsedComment}`;

        const llmResponse = await sendPromptToLLM(finalPrompt);

        appendToThread(threadId, { role: "bot", content: llmResponse });

        await commentOnPr(token, owner, repo, prNumber, llmResponse);
    } catch (error: any) {
        console.log(
            "Something went wrong while handling the pull request review event: ",
            error
        );
    }
};
