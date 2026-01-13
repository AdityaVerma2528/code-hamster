import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import jwt from "jsonwebtoken";
import axios from "axios";

import { handleIssueEvent } from "./handlers/issues";
import { handlePullRequestEvent } from "./handlers/pull_request";

import { handleIssueCommentEvent } from "./handlers/issueComment";
import { handlePullRequestReviewEvent } from "./handlers/pullRequestReview";
import { handlePullRequestReviewCommentEvent } from "./handlers/pullRequestReviewComment";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

const backendUrl = process.env.BACKEND_URL!;
const APP_ID = process.env.GITHUB_APP_ID!;
const privateKey = fs.readFileSync("./private-key.pem", "utf8");

const generateAppJwt = () => {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
        iat: now,
        exp: now + 600, // 10 minutes
        iss: APP_ID,
    };

    return jwt.sign(payload, privateKey, { algorithm: "RS256" });
};

const getInstallationAccessToken = async (installationId: number) => {
    let appJwt = generateAppJwt();

    try {
        const response = await axios.post(
            `https://api.github.com/app/installations/${installationId}/access_tokens`,
            {},
            {
                headers: {
                    Authorization: `Bearer ${appJwt}`,
                    Accept: "application/vnd.github+json",
                },
            }
        );

        return response.data.token;
    } catch (error: any) {
        if (error.response && error.response.status === 401) {
            appJwt = generateAppJwt();

            const retryResponse = await axios.post(
                `https://api.github.com/app/installations/${installationId}/access_tokens`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${appJwt}`,
                        Accept: "application/vnd.github+json",
                    },
                }
            );

            return retryResponse.data.token;
        }
        throw error;
    }
};

const handleEvent = (payload: any): boolean => {
    const commentBody = payload.comment?.body || payload.review?.body;
    return commentBody && commentBody.includes("@codehamster");
};

app.post("/events", async (req, res) => {
    try {
        const githubEvent = req.headers["x-github-event"];
        const payload = req.body;

        const installationId = payload.installation?.id;
        if (!installationId) {
            res.status(400).send("No installation ID found.");
            return;
        }

        const token = await getInstallationAccessToken(installationId);

        if (githubEvent === "issues") {
            handleIssueEvent(payload, token);
        }

        if (githubEvent === "pull_request") {
            handlePullRequestEvent(payload, token);
        }

        if (githubEvent === "issue_comment" && handleEvent(payload)) {
            handleIssueCommentEvent(payload, token);
        }

        if (githubEvent === "pull_request_review" && handleEvent(payload)) {
            handlePullRequestReviewEvent(payload, token);
        }

        if (
            githubEvent === "pull_request_review_comment" &&
            handleEvent(payload)
        ) {
            handlePullRequestReviewCommentEvent(payload, token);
        }

        res.status(200).send("Event received!!");
    } catch (err) {
        console.error("❌ Error handling GitHub event:", err);
        res.status(500).send("Something went wrong");
    }
});

app.get("/", (req, res) => {
    res.send("The server is working prefectly");
});

app.listen(5000, () => {
    console.log("The service is running on the port : ", backendUrl);
});
