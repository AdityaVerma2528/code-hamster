import axios from "axios";

export const fetchFile = async (
    token: string,
    owner: string,
    repo: string,
    filePath: string,
    branch: string
): Promise<string> => {
    try {
        const response = await axios.get(
            `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${branch}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/vnd.github.v3.raw",
                },
            }
        );

        return response.data;
    } catch (error: any) {
        console.error(
            "❌ Failed to fetch full file from GitHub:",
            error.response?.data || error.message
        );
        throw new Error("Could not fetch full file.");
    }
};
