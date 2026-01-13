import axios from "axios";

export const commentOnPr = async (
    token: string,
    owner: string,
    repo: string,
    prNumber: number,
    message: string | undefined
) => {
    try {
        await axios.post(
            `https://api.github.com/repos/${owner}/${repo}/issues/${prNumber}/comments`,
            {
                body: message,
            },
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/vnd.github+json",
                },
            }
        );
    } catch (error: any) {
        console.log(
            "Something went wrong while commenting on the pr!: ",
            error
        );
    }
};
