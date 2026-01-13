import { commentOnIssue } from "../utils/commentOnIssue";

export const handleIssueEvent = async (payload: any, token: string) => {
    try {
        const { action, repository, issue, comment } = payload;
        const owner = repository.owner.login;
        const repo = repository.name;
        const issue_number = issue.number;
        // const userLogin = comment.user.login;

        if (action === "opened") {
            await commentOnIssue(
                token,
                owner,
                repo,
                issue_number,
                `Hey Thanks for opening this issue we are looking forward to solve this!!`
            );
        }

        if (action === "closed") {
            await commentOnIssue(
                token,
                owner,
                repo,
                issue_number,
                `Hey Thanks for closing this issue!!`
            );
        }
    } catch (error: any) {
        console.log(
            "Something went wrong while commenting on the fresh comment! Here is the error : ",
            error
        );
    }
};
