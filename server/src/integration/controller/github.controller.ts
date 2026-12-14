import type { NextFunction, Request, Response } from "express";
import { IntegrationAccessError } from "../services/google.services.access.js";
import {
  disconnectGitHub as disconnectGitHubService,
  finishGitHubConnection,
  getGitHubConnectionStatus,
  getGitHubRepositoryResource,
  listGitHubRepositories as listGitHubRepositoriesService,
  listSelectedGitHubRepositories,
  removeGitHubRepository,
  selectGitHubRepository,
  startGitHubConnection,
  type RepositoryResource,
} from "../services/github.services.js";
import {
  GitHubIntegrationError,
} from "../github.client.js";

type AuthenticatedRequest = Request & { user: { userId: string } };

function requiredParam(req: Request, name: string) {
  const value = req.params[name];
  if (typeof value !== "string" || !value) {
    throw new GitHubIntegrationError(400, `Missing route parameter: ${name}`);
  }
  return value;
}

export async function startGitHubConnect(req: AuthenticatedRequest, res: Response) {
  const url = await startGitHubConnection(req.user.userId, requiredParam(req, "projectId"));
  res.json({ url });
}

export async function finishGitHubCallback(req: Request, res: Response) {
  const result = await finishGitHubConnection(
    String(req.query.state ?? ""),
    String(req.query.code ?? ""),
    Boolean(req.query.error),
  );
  const clientUrl = process.env.CLIENT_URL ?? "http://localhost:5173";
  const url = new URL(
    result.projectId ? `/projects/${encodeURIComponent(result.projectId)}` : "/projects",
    clientUrl,
  );
  url.searchParams.set("github", result.result);
  res.redirect(url.toString());
}

export async function getGitHubStatus(req: AuthenticatedRequest, res: Response) {
  res.json(await getGitHubConnectionStatus(req.user.userId, requiredParam(req, "projectId")));
}

export async function disconnectGitHub(req: AuthenticatedRequest, res: Response) {
  res.json(await disconnectGitHubService(req.user.userId, requiredParam(req, "projectId")));
}

export async function listGitHubRepositories(req: AuthenticatedRequest, res: Response) {
  res.json(await listGitHubRepositoriesService(req.user.userId, requiredParam(req, "projectId"), {
    page: req.query.page,
    perPage: req.query.per_page,
  }));
}

export async function getProjectRepositories(req: AuthenticatedRequest, res: Response) {
  res.json(await listSelectedGitHubRepositories(req.user.userId, requiredParam(req, "projectId")));
}

export async function selectProjectRepository(req: AuthenticatedRequest, res: Response) {
  const result = await selectGitHubRepository(
    req.user.userId,
    requiredParam(req, "projectId"),
    req.body ?? { repositoryId: undefined, fullName: undefined },
  );
  res.status(result.status).json(result);
}

export async function removeProjectRepository(req: AuthenticatedRequest, res: Response) {
  res.json(await removeGitHubRepository(
    req.user.userId,
    requiredParam(req, "projectId"),
    requiredParam(req, "repositoryId"),
  ));
}

async function sendRepositoryResource(
  req: AuthenticatedRequest,
  res: Response,
  resource: RepositoryResource,
) {
  res.json(await getGitHubRepositoryResource(
    req.user.userId,
    requiredParam(req, "projectId"),
    requiredParam(req, "owner"),
    requiredParam(req, "repo"),
    resource,
    {
      page: req.query.page,
      perPage: req.query.per_page,
      sha: req.query.sha,
      state: req.query.state,
    },
  ));
}

export async function getRepositoryDetails(req: AuthenticatedRequest, res: Response) {
  await sendRepositoryResource(req, res, "details");
}

export async function listRepositoryBranches(req: AuthenticatedRequest, res: Response) {
  await sendRepositoryResource(req, res, "branches");
}

export async function listRepositoryContributors(req: AuthenticatedRequest, res: Response) {
  await sendRepositoryResource(req, res, "contributors");
}

export async function getRepositoryReadme(req: AuthenticatedRequest, res: Response) {
  await sendRepositoryResource(req, res, "readme");
}

export async function listRepositoryCommits(req: AuthenticatedRequest, res: Response) {
  await sendRepositoryResource(req, res, "commits");
}

export async function listRepositoryPullRequests(req: AuthenticatedRequest, res: Response) {
  await sendRepositoryResource(req, res, "pulls");
}

export function githubControllerError(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  if (error instanceof GitHubIntegrationError || error instanceof IntegrationAccessError) {
    return res.status(error.status).json({ message: error.message });
  }

  return next(error);
}
