import axios from "axios";

export const commentOnIssue = async (
    token: string,
    owner: string,
    repo: string,
    issue_number: number,
    message: string | undefined
) => {
    try {
        await axios.post(
            `https://api.github.com/repos/${owner}/${repo}/issues/${issue_number}/comments`,
            { body: message },
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/vnd.github+json",
                },
            }
        );
    } catch (error: any) {
        console.log(
            "Something went wrong while commenting on issue !! :: ",
            error
        );
    }
};
