---
title: Build on GitHub Actions
description: Choose where an application's build runs in dPanel, on your server or with GitHub Actions in your own repository, so heavy builds no longer slow your live app.
sidebar_position: 8
sidebar_icon: cloud-upload
sidebar_label: Where the build runs
---

Every deploy starts with a **build**: dPanel turns the code in your repository into something your server can run, for example by installing packages or compiling it. By default that build runs on the same server that runs your live application. You can choose instead to let **GitHub Actions in your own repository** run the build, so your server only installs the finished result.

:::tip[Why move the build]
A heavy build uses the same processor and memory as your live application, so the site can slow down while you deploy. With GitHub Actions, the heavy part happens on GitHub's machines and your server only unpacks the result. Your live application stays fast during deploys.
:::

## The two choices

The setting is called **Where the build runs** and sits on each application's **Settings** tab.

| Choice                                | What happens                                                                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **On your server** (default)          | dPanel builds the app on the server it deploys to. Nothing else to set up.                                                                                                      |
| **GitHub Actions in your repository** | Your repository's own GitHub Actions builds the app, so the server only installs the result. It uses your GitHub Actions minutes and needs one workflow file in the repository. |

Every application starts on **On your server**, and nothing changes until someone picks the other choice. You can switch back at any time.

:::note[Early access]
Building on GitHub Actions is rolling out gradually. If **GitHub Actions in your repository** is greyed out, the reason is written next to it. When it says the workspace is not in early access yet, ask dPanel support to add your workspace.
:::

## What you need first

- An application built from a **GitHub repository**. See [Create an application](./create-an-application.md).
- The **dPanel GitHub app** installed on the account or organization that owns the repository, with access to that repository. See [Connect GitHub](../getting-started/connect-github.md#add-a-github-organisation).
- **GitHub Actions allowed** for the repository (on GitHub: the repository's **Settings → Actions → General**).
- The right people, as described next.

## Who can change it

Two roles are needed, because builds spend the repository owner's GitHub Actions minutes and can run on the owner's own machines:

- **A workspace admin** in dPanel (in a personal workspace, its owner). Everyone else sees the current choice and the workflow file, with the note "Only workspace admins can change where the build runs."
- **An admin of the GitHub repository.** Turning GitHub Actions on, or changing its runners, GitHub environment or build step, needs the GitHub account you connected in dPanel to be an admin of the repository. dPanel checks this when you save and shows who confirmed it, for example "Confirmed by your-login, an admin of the repository on GitHub."

Switching back to **On your server** needs only the workspace admin role.

## Turn it on in the web app

1. Open the application and go to the **Settings** tab.
2. Find the **Where the build runs** block.
3. Choose **GitHub Actions in your repository**.
4. Under **If GitHub cannot build**, keep **Build on the server instead** or choose **Stop the deploy**. See [If GitHub cannot build](#if-github-cannot-build).
5. Leave **Advanced options** alone unless your organization needs them. See [For security-conscious organizations](#for-security-conscious-organizations).
6. Press **Save build location**. dPanel says "Saved. The next deploy builds on GitHub Actions."
7. Add the workflow file to your repository, as described in the next section.

If saving is refused, the message says what to do. See [Troubleshooting](#troubleshooting).

## Add the workflow file

GitHub runs the build from one file in your repository: `.github/workflows/dpanel-build.yml`. dPanel writes it for you. It contains no password, token or other secret, so it is safe to commit. Under **Workflow file**, the block shows where it stands:

| Status            | What it means                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Not added yet     | Add the file to your repository before the next deploy.                                                                                          |
| Pull request open | Merge the pull request on GitHub, then deploy.                                                                                                   |
| Ready             | The file is in your repository. Deploys build on GitHub Actions.                                                                                 |
| Update required   | dPanel no longer accepts this older file, so deploys build on your server or stop, as you chose. Update it by pull request or copy the new file. |
| Changed by hand   | The file was changed by hand. dPanel still uses it.                                                                                              |
| Not checked       | dPanel could not check your repository just now. Press the refresh button.                                                                       |

There are two ways to add it.

### Let dPanel open a pull request

1. Press **Add the workflow by pull request**. The dPanel GitHub app opens a pull request that adds the file on a new branch.
2. Press **Open the pull request**, review it on GitHub and merge it.
3. Deploy as usual.

Opening the pull request needs the GitHub account you connected in dPanel to be able to push to the repository. dPanel never pushes to your branches: the pull request waits for your review, and merging stays with your team. When a newer version of the file comes out, **Update the workflow by pull request** opens a new pull request the same way.

### Copy the file yourself

Use this when your organization reviews every workflow change by hand, or does not let apps open pull requests.

1. Press **Show the file to add it yourself** (or **Show the workflow file** once it is there).
2. Press **Copy file**.
3. In your repository, create `.github/workflows/dpanel-build.yml` with that content.
4. Commit it to your default branch, through your usual review, then deploy.

:::note[Default branch and deploy branch]
GitHub only starts a workflow that is on the repository's default branch, and it runs the copy on the branch being built. If you deploy from another branch, such as `release`, merge the file into that branch too.
:::

## What happens when you deploy

You deploy exactly as before, with **Build and release** or **Redeploy**. See [Deployments and rollback](./deployments-and-rollback.md).

1. dPanel asks GitHub to run the workflow for the commit you are deploying.
2. GitHub checks out that commit and runs **your own build steps**, in order, on a machine that matches your server (see [Built for your server](#built-for-your-server)).
3. The finished build is uploaded to a **draft release** in your repository, named `dpanel-build-<build ID>` after the build in dPanel, as one file per server platform. A draft release creates no tag, notifies no one, and only people who can push to the repository see it.
4. Your server downloads it, checks that it is complete, unchanged and made for this server, then installs and starts it. The server does not build anything.

The deploy stays in progress while GitHub builds, then continues as usual. The build stays in the draft release until you delete that build in dPanel (**Delete** on the **Deployments** tab), which deletes the draft release too. So a redeploy, a new server of the same platform or a rollback reuses it without running GitHub Actions again.

### Servers with different platforms

One application can run on servers of different kinds, for example Ubuntu 24.04 on `amd64`, Ubuntu 26.04 on `arm64` and Debian 13 on `arm64`. dPanel then makes **one build per server platform**, each on a matching GitHub machine, and every server installs the build made for it. Servers of the same platform share one build. This works the same for a deploy to one server and for a server group. If one platform cannot be built on GitHub, only its servers follow the [If GitHub cannot build](#if-github-cannot-build) choice.

### Follow the build

On the **Deployments** tab, a build made this way says **Built on GitHub Actions** in **Builds and releases**. Press its **Logs** to open **Build details and logs**, which shows the build's status, what it was **Built for** (such as `linux/amd64`), the **Runner**, where it is **Kept in** (the file in the draft release), the **Time on GitHub**, the **Size**, and a link to **Open the run on GitHub**. Under **Deploys**, every deploy waiting on that build says what the build meant for it: built on GitHub, fell back to the server, deploy stopped, or replaced by a newer deploy, with the reason when there is one. A build that did not succeed shows its code and what to do next.

| Status                            | What it means                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------- |
| Sent to GitHub                    | dPanel asked GitHub to start the build.                                                           |
| Waiting for approval              | A GitHub environment needs someone to approve the run on GitHub.                                  |
| Started, Building                 | The build is running on GitHub.                                                                   |
| Built                             | The build finished.                                                                               |
| Failed                            | One of your build steps failed. **Failed step** and **Show the last lines of the log** say where. |
| Stopped responding, Took too long | GitHub stopped reporting, or the build passed the time limit.                                     |
| Replaced by a newer deploy        | You deployed again before this build finished.                                                    |

From the terminal, `dnocs application remote-builds --id <application ID>` lists the same builds with what each deploy did with them; see [Use the terminal](#use-the-terminal).

The application's [build time limit](./build-timeout.md) applies on GitHub too.

## If GitHub cannot build

Sometimes a deploy cannot use a build from GitHub: GitHub is down, the workflow file is missing, no machine picked up the build within 3 minutes, the dPanel GitHub app lacks a permission, the build failed outside your own build steps (for example while uploading), or the server refused to install the downloaded build. **If GitHub cannot build** decides what happens then:

| Choice                                    | What happens                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Build on the server instead** (default) | The deploy goes on and your server builds the app, as before.                               |
| **Stop the deploy**                       | Nothing changes on your server, and the current version keeps running. The deploy says why. |

Either way, dPanel never falls back silently. The deploy's log says why the build from GitHub was not used, with a short code and a link to the run on GitHub, and `dnocs application deploy` ends with a `Build:` line that says where the build came from or why the server built it instead.

A build step that fails never moves to the server: it would fail there too. Fix the step in your repository and deploy again.

## Built for your server

A build has to fit the server it runs on. dPanel tells GitHub what your server is, and builds for that:

- the **operating system** and its **Linux distribution** and version, such as Ubuntu 24.04;
- the **processor type**: `amd64` (Intel or AMD) or `arm64` (ARM, such as AWS Graviton or a Raspberry Pi);
- the **C library**, such as `glibc` 2.39.

The build runs on a GitHub machine of the same processor type, inside a container of your server's distribution, at the same folder path and as a user of the same name as on your server. So a compiled program, or a package with native parts, works on your server the way it would if the server had built it. Before installing, the server checks that every program in the build is made for its processor and finds the libraries it needs.

Your build steps can read these facts as `DPANEL_TARGET_*` variables, the same ones a build on your server gets, and `DPANEL_BUILD_ENVIRONMENT` says `github_actions` or `server`. See [Variables dPanel adds to every build](./environment-variables.md#variables-dpanel-adds-to-every-build).

## Your repository owns the build

dPanel adds nothing to your build. GitHub runs the same build steps, in the same folder, with the same build-time variables as your server would, and dPanel never adds, removes or reorders a step. The language runtimes your application declares are installed at the same versions as on the server. That is why it works for any language or framework.

If your build needs an extra tool, install it in your own build steps, as you would on the server. For example, a build that only calls a script in the repository:

```bash
#!/bin/sh
# scripts/build.sh, run as the application's build step
set -eu
echo "Building on $DPANEL_BUILD_ENVIRONMENT for $DPANEL_TARGET_OS/$DPANEL_TARGET_ARCH"
./scripts/install-dependencies.sh
./scripts/compile.sh
```

The start command still runs on your server, exactly as before.

## Use the terminal

The [dnocs CLI](../ai/ai-in-the-terminal.md) (v0.1.45 or later) changes the same setting with `dnocs application update`:

```bash
dnocs application update --id 76                                    # show the setting and the workflow status
dnocs application update --id 76 --build-on github-actions --workflow-pr
dnocs application update --id 76 --build-fallback none              # stop the deploy when GitHub cannot build
dnocs application update --id 76 --print-workflow > .github/workflows/dpanel-build.yml
dnocs application update --id 76 --build-on server                  # back to building on the server
dnocs application remote-builds --id 76                             # latest builds on GitHub Actions
dnocs application remote-builds --id 76 --build-id rb_d4c3b2a1      # one build, with its whole log tail
```

- `--workflow-pr` asks the dPanel GitHub app to open the pull request. When it may not, the answer says so; use `--print-workflow` to get the file and commit it yourself.
- `--build-fallback server` (default) or `none` is the same choice as **If GitHub cannot build**.
- `remote-builds` shows each build's status, the server platform it was built for, its size, commit and run on GitHub, and what each deploy did with it: built on GitHub, fell back to the server, stopped, or replaced by a newer deploy. A build that did not succeed also shows the failed step, its code and the last lines of its log. Add `--json` for scripts, or `--artifact-id <build ID>` for the builds made for one build on the **Deployments** tab.
- The options for strict organizations are below: `--build-runner`, `--build-environment`, `--build-action` and `--build-allow-workflow`.

The same rules apply as in the web app: a workspace admin, and a connected GitHub account that administers the repository.

## For security-conscious organizations

This part is for the people who review what runs in your GitHub organization. Everything dPanel needs is visible in your own repository.

### What your GitHub organization must allow

The **Where the build runs** block has a list called **What your GitHub organization must allow**, written for your repository and options, so you can paste it into a security review. Organizations with strict rules block some of these by default; ask an owner of the organization to allow them before the first build. It reads, for example:

- The dPanel GitHub app is installed on your organization with access to this repository, including its contents (it creates and deletes the draft releases that hold the builds).
- GitHub Actions is allowed for this repository.
- The workflow may use the action `dPanel-ID/build-action` at one exact commit, or your own copy of it.

If you use your own runners or a GitHub environment (see below), those must exist too.

### What runs

- **The workflow file** in your repository. It starts only when dPanel asks for a build; pushes and pull requests never start it.
- **dPanel's build step**, [dPanel-ID/build-action](https://github.com/dPanel-ID/build-action): a public, open-source (Apache-2.0) action, pinned to a full 40-character commit, so you can review exactly the code that runs. It is one shell script that uses common tools and no other action.
- **A container image** of your server's distribution, such as `ubuntu:24.04`, from its public registry, plus that distribution's own packages and the language runtimes your application declares.
- **Your own build steps.**

### Permissions

The workflow asks for two permissions and nothing else:

| Permission        | Why                                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `contents: write` | Check out the commit, and upload the build to the draft release dPanel made. GitHub allows uploads to a release only with this permission. |
| `id-token: write` | Get a short-lived GitHub token that proves the run to dPanel.                                                                              |

**What `contents: write` means.** While the job runs, its token could also push commits and tags or change releases in the repository. dPanel's build step uses it for exactly two things: the checkout, and one upload to the draft release dPanel made, after checking that the address is that release in this repository. It never pushes, never creates, edits or deletes a release, tag or other file, and never calls another repository. The token expires when the job ends.

What keeps it in check, and what a strict organization can add:

- The workflow runs only when dPanel starts it for a deploy of this repository, never on a push or pull request, so forks never get the token.
- The build step is pinned to a full commit, or is your own reviewed copy, so the code holding the token is exactly the code you reviewed.
- The build steps are your repository's own: anyone who can change them can already push to the repository.
- Branch protection and rulesets still apply to the job's token, so it cannot push past them.
- A GitHub environment with required reviewers or allowed branches can gate every run. See [Approvals with GitHub environments](#approvals-with-github-environments).

### No secrets in your repository

Nothing is stored in the repository except the workflow file: no password, no token, no dPanel key. Each run proves itself with a short-lived token that GitHub signs for that run, and dPanel only accepts a run from your repository, your workflow file, and a build dPanel itself started, once.

Your build-time variables travel only from dPanel to the run, are hidden in the run's log, and are never sent back or packed into the build. A value you change before printing it, such as base64 or part of a URL, is no longer hidden, so don't print secrets in your build steps. In a public repository everyone can read the run logs.

### What leaves your organization

| Data                                                    | Goes to                                                                           | When              |
| ------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------- |
| Your source code                                        | Nowhere new: it is checked out on the runner only                                 |                   |
| GitHub's signed token for the run                       | dPanel                                                                            | Every call        |
| The runner's system and processor type                  | dPanel                                                                            | At the start      |
| Step names and status                                   | dPanel                                                                            | While building    |
| The last 50 lines of a failed step, with secrets hidden | dPanel                                                                            | When a step fails |
| The build's size and checksum                           | dPanel                                                                            | At the end        |
| The built application                                   | A draft release in your own repository, kept until you delete the build in dPanel | At the end        |

Your servers then download the build from GitHub and check its checksum. If your servers can only reach allowed addresses, allow `api.github.com` and `release-assets.githubusercontent.com` on port 443.

### Pin, fork or mirror the action

- **Pinned to a full commit** (default, **dPanel's build step**): this already meets a "require actions to be pinned to a full-length commit SHA" policy. A newer version reaches you only as a new pull request or a new file to copy, which you review.
- **Your own copy**: if your organization allows only its own actions, fork or mirror [dPanel-ID/build-action](https://github.com/dPanel-ID/build-action) into your organization and review it. Under **Advanced options → Build step the workflow uses**, choose **Your own copy** and write `owner/repository@` followed by the full 40-character commit, then add the new workflow file. From the terminal: `--build-action your-org/build-action@<commit>`. A mirror needs nothing from dPanel-ID while it runs.

To find the full commit of a release: `git ls-remote https://github.com/dPanel-ID/build-action refs/tags/<tag>`, and use all 40 characters.

### Self-hosted runners

A runner is the machine GitHub uses to run the build. dPanel picks GitHub's standard runner that matches your server's processor (`ubuntu-24.04` for `amd64`, `ubuntu-24.04-arm` for `arm64`). To use your own machines, set **Advanced options → Runners** for each processor type, for example `["self-hosted", "linux", "arm64"]`. From the terminal: `--build-runner arm64='["self-hosted","linux","arm64"]'`, and `--build-runner arm64=` goes back to GitHub's runners.

A self-hosted runner needs Linux with Docker (or a Docker-compatible tool), `bash`, `curl`, `jq`, `git`, GNU `tar`, `sha256sum` and `timeout`, and network access to dPanel, GitHub (to check out the code and upload the build), the container registry, your distribution's package mirrors and the download sites of your language runtimes.

### Approvals with GitHub environments

To have someone approve every build, create a GitHub environment with required reviewers in the repository, then write its name under **Advanced options → GitHub environment** (terminal: `--build-environment <name>`), and add the updated workflow file. Each deploy then waits on GitHub with the status **Waiting for approval** until a reviewer approves it. If your organization runs a shared reusable workflow instead, allow it with `--build-allow-workflow owner/repo/.github/workflows/<file>.yml@<ref>`.

## Troubleshooting

### When saving or adding the workflow is refused

| The message says                                                       | What to do                                                                                                                                                        |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ask an admin of this workspace                                         | Only workspace admins can change where the build runs. Ask one.                                                                                                   |
| Building on GitHub Actions is in early access                          | Ask dPanel support to add your workspace.                                                                                                                         |
| Only applications from a GitHub repository can build on GitHub Actions | Keep building on your server.                                                                                                                                     |
| Install the dPanel GitHub app                                          | Press **Open the dPanel GitHub app on GitHub** and install it on the account or organization that owns the repository, then save again.                           |
| Give it access to this repository                                      | In the dPanel GitHub app's settings on GitHub, add this repository, then save again.                                                                              |
| Connect a GitHub account that administers the repository               | Press **Connect your GitHub account** and sign in with an account that is an admin of the repository. See [Connect GitHub](../getting-started/connect-github.md). |
| Ask an admin of the repository on GitHub                               | Your GitHub account is not an admin of the repository. Ask one to make the change in dPanel.                                                                      |
| Ask someone who can push to the repository                             | The pull request needs push access. Ask someone who has it, or use **Show the file to add it yourself**.                                                          |
| Check the values under Advanced options                                | A runner list, environment name or copy of the action is not written correctly. The field says how to fix it.                                                     |
| GitHub did not answer, or the repository changed                       | Try again in a moment.                                                                                                                                            |

### When a build on GitHub does not finish

| What you see                                   | What to do                                                                                                                 |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| The workflow file is missing                   | Add the file from **Settings**, on both the default branch and the branch you deploy.                                      |
| The app needs access to GitHub Actions         | Give the dPanel GitHub app access to GitHub Actions and contents on this repository, on GitHub.                            |
| A newer workflow file is needed                | Press **Update the workflow by pull request**, or copy the new file with **Show the workflow file**, then deploy again.    |
| The server did not install the build           | The deploy's log names the server's reason. Check that the server can reach GitHub, then deploy again.                     |
| GitHub Actions is turned off                   | Turn GitHub Actions on in the repository's settings on GitHub.                                                             |
| No runner picked up the build within 3 minutes | Check that your runner labels match a runner you have, and that the account still has GitHub Actions minutes.              |
| Waiting for approval, or approval timed out    | Approve the run of the GitHub environment on GitHub.                                                                       |
| One of your build steps failed                 | Open **Show the last lines of the log** or **Open the run on GitHub**, fix the step in your repository, then deploy again. |
| Took too long                                  | Raise the [build time limit](./build-timeout.md) or make the build faster.                                                 |
| GitHub cannot build for this server's system   | Choose **On your server** for this application.                                                                            |
| The repository changed                         | Save the build location again in **Settings**.                                                                             |

## Cost

Builds on GitHub Actions use the **GitHub Actions minutes** of the account or organization that owns the repository, under your GitHub plan. Each new build runs once per server platform, and a redeploy or rollback of a build you already have uses no minutes. The builds are kept as release files, which do not count toward GitHub Actions storage. Builds on your own self-hosted runners use no GitHub-hosted minutes, and a deploy that falls back to your server uses none either.

## Frequently asked questions

### Do I have to change my build steps?

No. GitHub runs the build steps your application already has, in the same order. Your repository stays in charge of how it is built and started.

### How do I go back to building on my server?

Choose **On your server** under **Where the build runs** and press **Save build location**, or run `dnocs application update --id <id> --build-on server`. The next deploy builds on the server. You can leave the workflow file in the repository or delete it.

### What happens if I change the application's repository?

The application goes back to **On your server**, because the GitHub confirmation belonged to the old repository. Turn GitHub Actions on again for the new one.

### Does dPanel see my source code?

It gets no new copy of it. GitHub checks the code out on its runner, and the finished build goes to a draft release in your own repository and from there to your servers. dPanel receives the build's status, size and checksum, and the last lines of the log when a step fails.
