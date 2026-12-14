import { Router } from "express";
import authenticate from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../utils/asynchandler.js";
import {
  disconnectGitHub,
  finishGitHubCallback,
  getGitHubStatus,
  getProjectRepositories,
  getRepositoryDetails,
  getRepositoryReadme,
  githubControllerError,
  listGitHubRepositories,
  listRepositoryBranches,
  listRepositoryCommits,
  listRepositoryContributors,
  listRepositoryPullRequests,
  removeProjectRepository,
  selectProjectRepository,
  startGitHubConnect,
} from "../controller/github.controller.js";

export const githubRouter = Router();

githubRouter.get("/projects/:projectId/connect", authenticate, asyncHandler(startGitHubConnect));
githubRouter.get("/callback", asyncHandler(finishGitHubCallback));
githubRouter.get("/projects/:projectId/status", authenticate, asyncHandler(getGitHubStatus));
githubRouter.delete("/projects/:projectId", authenticate, asyncHandler(disconnectGitHub));

githubRouter.get("/projects/:projectId/repos", authenticate, asyncHandler(listGitHubRepositories));
githubRouter.get("/projects/:projectId/repositories", authenticate, asyncHandler(getProjectRepositories));
githubRouter.post("/projects/:projectId/repositories", authenticate, asyncHandler(selectProjectRepository));
githubRouter.delete(
  "/projects/:projectId/repositories/:repositoryId",
  authenticate,
  asyncHandler(removeProjectRepository),
);

githubRouter.get("/projects/:projectId/repos/:owner/:repo", authenticate, asyncHandler(getRepositoryDetails));
githubRouter.get("/projects/:projectId/repos/:owner/:repo/branches", authenticate, asyncHandler(listRepositoryBranches));
githubRouter.get("/projects/:projectId/repos/:owner/:repo/contributors", authenticate, asyncHandler(listRepositoryContributors));
githubRouter.get("/projects/:projectId/repos/:owner/:repo/readme", authenticate, asyncHandler(getRepositoryReadme));
githubRouter.get("/projects/:projectId/repos/:owner/:repo/commits", authenticate, asyncHandler(listRepositoryCommits));
githubRouter.get("/projects/:projectId/repos/:owner/:repo/pulls", authenticate, asyncHandler(listRepositoryPullRequests));

githubRouter.use(githubControllerError);