import axios from "axios";
import { commentOnPr } from "../utils/commentOnPr";
import { generateSummary } from "../utils/generateSummary";
import { fetchFile } from "../utils/getFile";

export const handlePullRequestEvent = async (payload: any, token: string) => {
    const { action, repository, pull_request } = payload;
    const owner = repository.owner.login;
    const repo = repository.name;
    const prNumber = pull_request.number;
    const branch = payload.pull_request.head.ref;

    if (action === "opened") {
        try {
            const fileRes = await axios.get(
                `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/files`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/vnd.github+json",
                    },
                }
            );

            const fileDataPromises = fileRes.data.map(async (file: any) => {
                const filePath = file.fileName;
                const patch = file.patch || "";

                let fullFile = "";
                try {
                    fullFile = await fetchFile(
                        token,
                        owner,
                        repo,
                        filePath,
                        branch
                    );
                } catch (error: any) {
                    fullFile = "Failed to fetch full file";
                }

                return {
                    fileName: filePath,
                    patch,
                    fullFile,
                };
            });

            const fileSummaries = await Promise.all(fileDataPromises);

            const ruleViolations: string[] = [];

            for (const file of fileSummaries) {
                const { fileName, fullFile } = file;
                const lines = fullFile.split("\n");

                //Rule no. 1 console.log
                if (/console\.log\(/.test(fullFile)) {
                    ruleViolations.push(
                        `🚫 **Console Logs found** in \`${fileName}\``
                    );
                }

                // Rule 2: Large File
                if (lines.length > 500) {
                    ruleViolations.push(
                        `🚫 **Large file:** \`${fileName}\` has ${lines.length} lines`
                    );
                }

                // Rule 3: Missing Types (basic heuristic)
                if (/\bfunction\b\s+\w+\([^):]*\)\s*{/.test(fullFile)) {
                    ruleViolations.push(
                        `⚠️ **Missing type annotations** detected in \`${fileName}\``
                    );
                }

                // Rule 4: Bad Practices
                if (
                    /\bany\b/.test(fullFile) ||
                    /!important/.test(fullFile) ||
                    /(API_KEY|password|secret)/i.test(fullFile)
                ) {
                    ruleViolations.push(
                        `🚨 **Bad practices** found in \`${fileName}\` (e.g. \`any\`, \`!important\`, or hardcoded secrets)`
                    );
                }

                // Rule 5: Test Presence
                const isSourceFile =
                    /\.(ts|js|tsx|jsx)$/.test(fileName) &&
                    !fileName.includes(".test.");
                const testFileName = fileName.replace(
                    /\.(ts|js)x?$/,
                    ".test.$1"
                );
                const testExists = fileSummaries.some((f) =>
                    f.fileName.includes(testFileName)
                );
                if (isSourceFile && !testExists) {
                    ruleViolations.push(
                        `🧪 **Missing test file** for \`${fileName}\``
                    );
                }
            }

            const rulesComment =
                ruleViolations.length > 0
                    ? `📋 **Code Review Rule Violations Detected:**\n\n${ruleViolations.map((r) => `- ${r}`).join("\n")}`
                    : "✅ **All basic code review rules passed!** 🎉";

            const inputText = fileSummaries
                .map(
                    (f: {
                        fileName: string;
                        patch: string;
                        fullFile: string;
                    }) =>
                        `📄 **File:** ${f.fileName}\n\n🧾 **Full Content:**\n${f.fullFile}\n\n🔧 **Changes (Patch):**\n${f.patch}`
                )
                .join("\n\n---\n\n");

            const summary = await generateSummary(inputText);

            await commentOnPr(
                token,
                owner,
                repo,
                prNumber,
                `🧠 **Pull Request Summary by Code-Hamster**:\n\n${summary}\n\n---\n\n${rulesComment}`
            );
        } catch (error: any) {
            console.log(
                "Something went wrong while reading the diff of the pr"
            );
        }
    }

    // if (action === "reopened") {
    //     // Happens same on reopening
    //     try {
    //         const fileRes = await axios.get(
    //             `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/files`,
    //             {
    //                 headers: {
    //                     Authorization: `Bearer ${token}`,
    //                     Accept: "application/vnd.github+json",
    //                 },
    //             }
    //         );

    //         const fileSummaries = fileRes.data.map((file: any) => ({
    //             filename: file.name,
    //             patch: file.patch || "",
    //         }));

    //         const inputText = fileSummaries
    //             .map(
    //                 (f: { filename: string; patch: string }) =>
    //                     `File name: ${f.filename}\nChanges:\n${f.patch}`
    //             )
    //             .join("\n\n");

    //         const summary = await generateSummary(inputText);
    //         await commentOnPr(
    //             token,
    //             owner,
    //             repo,
    //             prNumber,
    //             `🧠 **Pull Request Summary by Code-Hamester**:\n\n${summary}`
    //         );
    //     } catch (error: any) {
    //         console.log(
    //             "Something went wrong while reading the diff of the pr"
    //         );
    //     }
    // }

    if (action === "closed") {
        const merged = payload.pull_request.merged;

        if (merged) {
            await commentOnPr(
                token,
                owner,
                repo,
                prNumber,
                "🎉 This pull request was merged. Thanks for the contribution!!"
            );
        } else {
            await commentOnPr(
                token,
                owner,
                repo,
                prNumber,
                "⚠️ This pull request was closed without being merged."
            );
        }
    }
};
