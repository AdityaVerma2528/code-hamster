import axios from "axios";

export const getCommitSha = async (
    token: string,
    owner: string,
    repo: string,
    prNumber: number
): Promise<string> => {
    const response = await axios.get(
        `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github+json",
            },
        }
    );

    return response.data.head.sha;
};
