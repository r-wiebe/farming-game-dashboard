import { execFileSync } from "node:child_process";

export type ContributionStatusInput = {
  porcelain: string;
  branch: string;
  upstream: string;
  ahead: number;
};

export function contributionStatus(input: ContributionStatusInput) {
  const reasons: string[] = [];
  if (input.porcelain.trim()) reasons.push("Uncommitted code changes");
  if (!input.upstream) reasons.push("The current branch has not been pushed");
  else if (input.ahead > 0)
    reasons.push(
      `${input.ahead} local ${input.ahead === 1 ? "commit has" : "commits have"} not been pushed`,
    );
  if (input.branch && input.branch !== "main")
    reasons.push(`Feature branch ${input.branch} may still need a pull request`);
  return {
    available: true,
    pending: reasons.length > 0,
    branch: input.branch,
    reasons,
  };
}

export function repositoryContributionStatus(cwd: string) {
  const git = (args: string[]) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  try {
    const porcelain = git(["status", "--porcelain", "--untracked-files=normal"]);
    const branch = git(["branch", "--show-current"]);
    let upstream = "";
    let ahead = 0;
    try {
      upstream = git(["rev-parse", "--abbrev-ref", "@{upstream}"]);
      ahead = Number(git(["rev-list", "--count", "@{upstream}..HEAD"])) || 0;
    } catch {}
    return contributionStatus({ porcelain, branch, upstream, ahead });
  } catch {
    return {
      available: false,
      pending: false,
      branch: "",
      reasons: [] as string[],
    };
  }
}
