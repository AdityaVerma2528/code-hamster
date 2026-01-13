import { parseComment } from "../utils/parseComment";
import { sendPromptToLLM } from "../utils/sendPromptToLLM";
import { commentOnPrReview } from "../utils/commentOnPrReview";
import { getCommitSha } from "../utils/getCommitSha";
import { fetchFile } from "../utils/getFile";
import { generateSummary } from "../utils/generateSummary";
import { extractImportPaths } from "../utils/extractExactPaths";
import { generateCandidatePaths } from "../utils/extractExactPaths";
import { resolveImportPath } from "../utils/extractExactPaths";
import { appendToThread, getThreadHistory } from "../utils/threadMemory";

export const handlePullRequestReviewCommentEvent = async (
    payload: any,
    token: string
) => {
    try {
        const owner = payload.repository.owner.login;
        const repo = payload.repository.name;
        const prNumber = payload.pull_request.number;
        const commentBody = payload.comment.body;
        const threadId = payload.comment.in_reply_to_id || payload.comment.id;

        const filePath = payload.comment.path;
        const title = payload.pull_request.title;
        const body = payload.pull_request.body;
        const diffHunk = payload.comment.diff_hunk;
        const lineNumber = payload.comment.line;
        const branch = payload.pull_request.head.ref;

        const rawPrompt = commentBody.replace(/@codehamster/gi, "").trim();

        if (!rawPrompt) {
            await commentOnPrReview(
                token,
                owner,
                repo,
                prNumber,
                "Hey ask me anything about this line!"
            );
            return;
        }

        appendToThread(threadId, { role: "user", content: rawPrompt });

        const threadHistory = getThreadHistory(threadId);

        const fullFile: string | undefined = await fetchFile(
            token,
            owner,
            repo,
            filePath,
            branch
        );

        const importPaths: string[] = extractImportPaths(fullFile);
        const relatedFilesMap: Record<string, string> = {};

        for (const importPath of importPaths) {
            if (!importPath.startsWith(".")) {
                continue;
            }

            const resolvedBasePath = resolveImportPath(filePath, importPath);
            const candidates = generateCandidatePaths(resolvedBasePath);

            for (const candidatePath of candidates) {
                try {
                    const content = await fetchFile(
                        token,
                        owner,
                        repo,
                        candidatePath,
                        branch
                    );
                    relatedFilesMap[candidatePath] = content;

                    break;
                } catch {
                    continue;
                }
            }
        }

        const relatedFilesSummary = await generateSummary(
            undefined,
            new Map(Object.entries(relatedFilesMap))
        );

        const parsedComment: string = parseComment(
            rawPrompt,
            title,
            body,
            "pull_request_review",
            diffHunk,
            lineNumber,
            fullFile,
            relatedFilesSummary
        );

        const finalPrompt = `${threadHistory}\n\n${parsedComment}`;

        const llmResponse = await sendPromptToLLM(finalPrompt);
        const commitSha = await getCommitSha(token, owner, repo, prNumber);

        appendToThread(threadId, { role: "bot", content: llmResponse });

        await commentOnPrReview(
            token,
            owner,
            repo,
            prNumber,
            llmResponse,
            commitSha,
            filePath,
            lineNumber
        );
    } catch (error: any) {
        console.log(
            "Something went wrong while commenting on the specific line of the pr!",
            error
        );
    }
};
