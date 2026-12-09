import { OAuthApp, type Options } from "@octokit/oauth-app";

type GitHubOAuthApp = OAuthApp<Options<"github-app"> & { clientType: "github-app" }>;

let app: GitHubOAuthApp | undefined;

export function getGitHubOAuthApp() {
  if (app) return app;

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const redirectUrl = process.env.GITHUB_CALLBACK_URL;
  if (!clientId || !clientSecret || !redirectUrl) {
    throw new Error("GitHub App OAuth settings are incomplete");
  }

  app = new OAuthApp<Options<"github-app"> & { clientType: "github-app" }>({
    clientType: "github-app",
    clientId,
    clientSecret,
    redirectUrl,
    allowSignup: false,
  });
  return app;
}
