import axios from "axios";

export const commentOnPrReview = async (
    token: string,
    owner: string,
    repo: string,
    prNumber: number,
    llmResponse: string | undefined,
    commitSha?: string | null,
    filePath?: string,
    line?: number | null
) => {
    try {
        const response = await axios.post(
            `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/comments`,
            {
                body: llmResponse,
                path: filePath,
                commit_id: commitSha,
                line: line,
            },
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/vnd.github+json",
                },
            }
        );

        return response.data.html_url;
    } catch (error: any) {
        console.error(
            "Something went wrong while commenting on the pull request review:",
            error.response?.data || error.message
        );
    }
};
