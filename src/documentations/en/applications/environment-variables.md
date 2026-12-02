---
title: Environment variables
description: Set build-time and runtime environment variables for an app in dPanel, keep secrets out of your repository, and apply new values with a release.
sidebar_position: 3
sidebar_icon: variable
---

dPanel passes environment variables to your application from two separate lists, so a setting only the build needs never reaches the running service, and secrets such as API keys stay out of your Git repository.

An **environment variable** is a named setting, such as `PORT=9307`, that your program reads when it starts instead of having the value written into the code. See the [Glossary](../getting-started/glossary.md).

| List                 | Used                           | Typical contents                       |
| -------------------- | ------------------------------ | -------------------------------------- |
| Build-time variables | Only while the build steps run | `CGO_ENABLED=0`, `NODE_ENV=production` |
| Runtime variables    | By the running service         | A port, a database address, API keys   |

## Set them when you create the application

In step 4, **Environment**, write one variable per line, such as `KEY=value` or `KEY="value"`, in **Build-time variables** or **Runtime variables**. See [Edit many variables at once](#edit-many-variables-at-once) for every form a line can take.

![The Environment step, with one build-time variable and two runtime variables](../../assets/applications/apps-create-environment.webp)

```bash
PORT=9307
APP_ENV=production
```

:::tip[Match the port]
If your code reads its port from a variable, as go-example reads `PORT`, set it to the same value as **Application port** in step 3. Otherwise dPanel and your service expect different ports.
:::

## Change them later

1. Open the application and go to **Settings**.
2. Under **Build** or **Run**, find **Environment variables** and press **Edit**.
3. Add, change or remove variables, then press **Save**. Values you leave untouched keep what is stored, even while they are hidden.
4. Release again with **Build and release** or **Redeploy**, so the service starts with the new values. See [Deployments and rollback](./deployments-and-rollback.md).

You can also change both lists in **Edit settings**, the full form. See [Update or delete an application](./update-or-delete.md).

You can also ask **Ask dPanel** to do this for you; see [Prompt cookbook](../ai/prompt-cookbook.md). Secret values are never typed in the chat: the approval card asks for them, and the assistant only sees the names. It can also copy runtime or build variables from another application, for example "Copy the runtime variables of Shop to Shop Staging": the approval card lists the names only, the values are copied inside dPanel, and variables only the target has are kept.

:::note[Restart is not enough]
**Restart** on a release starts the service again with the values it already had on the server. Only a release (**Build and release**, **Redeploy** or a rollback) writes the new values to the server.
:::

## Create a database for this app

When MariaDB, PostgreSQL or MongoDB is installed on the app's server (server page, **Modules** tab), the **Environment** step shows **Database for this app**. dPanel creates the database and its user with a strong password and writes the connection settings into the runtime variables, so you never type or paste the password.

1. Press **Create database**.
2. With more than one database server, choose it under **Database server**.
3. Under **Variable names**, choose how your app reads its settings. dPanel picks the usual names for the app's framework: **Laravel (DB\_\*)** for Laravel, **WordPress (WORDPRESS_DB\_\*)** for WordPress, and **One DATABASE_URL** for anything else.
4. Keep the database name and user dPanel suggests from the app's name, or type your own.
5. For MongoDB, type the **MongoDB administrator password** you chose when you installed it. MongoDB needs it to create a user; it is sent once with this request and dPanel does not keep it.
6. Press **Create database**, then **Yes**.

| Variable names   | What dPanel writes                                                                                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One DATABASE_URL | `DATABASE_URL`, such as `postgresql://user:password@127.0.0.1:5432/name`                                                                                                   |
| Laravel (DB\_\*) | `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`; for MongoDB `DB_CONNECTION=mongodb`, `DB_URI`, `DB_DATABASE` and `MONGODB_URI`         |
| WordPress        | `WORDPRESS_DB_HOST`, `WORDPRESS_DB_NAME`, `WORDPRESS_DB_USER`, `WORDPRESS_DB_PASSWORD` (MariaDB only)                                                                      |
| Custom prefix    | With the prefix `ANALYTICS`: `ANALYTICS_DATABASE_URL`, `ANALYTICS_DB_HOST`, `ANALYTICS_DB_PORT`, `ANALYTICS_DB_DATABASE`, `ANALYTICS_DB_USERNAME`, `ANALYTICS_DB_PASSWORD` |

:::tip[More than one database]
An app can use several databases, even on different database servers. Give each one after the first a **Custom prefix**, so its settings never replace another one's. When the variables a database would write are already set, dPanel names them and asks before it replaces them.
:::

## Connect Redis

**Redis** is a fast store your app can use, for example for a cache, queued jobs or sessions. When Redis is installed on the app's server (server page, **Modules** tab), **Redis for this app** shows in the **Environment** step and under **Settings**, **Run**, **Environment variables**.

1. Press **Connect Redis**.
2. If dPanel asks for a **Redis password**, type the one you chose when you installed Redis. dPanel does not keep it, so it cannot fill it in for you. Redis that only listens on the server itself usually has none.
3. For a Laravel app, keep the **Key prefix** dPanel suggests from the app's name, such as `my_blog_`, which keeps this app's keys apart from other apps that use the same Redis. Under **Use Redis for**, keep the boxes for the cache, queued jobs and sessions you want on Redis.
4. Press **Fill in variables**. Under **Settings**, then press **Save** and deploy.

dPanel writes `REDIS_HOST` (`127.0.0.1`, the server itself), `REDIS_PORT` and `REDIS_PASSWORD` when there is one. A Laravel app also gets `REDIS_PREFIX`, and `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis` and `SESSION_DRIVER=redis` for the boxes you kept; with queued jobs on Redis, turn on the **Queue worker** too. Any other app gets `REDIS_URL`, such as `redis://127.0.0.1:6379`, which most Redis clients read.

## Use object storage for uploads

By default, files your app's users upload stay on the server. To keep a Laravel app's uploads in an S3-compatible bucket instead (Amazon S3 or another provider), use **Object storage for uploads**, in the **Environment** step and under **Settings**, **Run**, **Environment variables**. It shows for apps dPanel recognises as Laravel.

1. Press **Use object storage**.
2. Fill in **Access key ID**, **Secret access key**, **Bucket** and **Region**. Leave **Endpoint** empty for Amazon S3; for another provider, type its S3 address and usually tick **Use path-style addresses**.
3. Press **Fill in variables**, then save and deploy.

dPanel writes `FILESYSTEM_DISK=s3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_ENDPOINT` and `AWS_USE_PATH_STYLE_ENDPOINT` into the runtime variables. Like every value, the keys are hidden once saved.

:::warning[Add the composer package]
Laravel needs the package `league/flysystem-aws-s3-v3` to talk to a bucket. Run `composer require league/flysystem-aws-s3-v3` and commit `composer.lock`. When `FILESYSTEM_DISK=s3` is set and the package is missing, the pre-flight checks warn you before the deploy.
:::

## Edit many variables at once

Every place that edits variables has two views, switched with **Per variable** and **Text** above the list. Both edit the same list, so you can switch at any time without losing what you typed.

In **Text**, write one variable per line and press **Save**: a new line adds a variable, a changed line updates it, and a line you delete removes it. This is the quickest way to paste the contents of a `.env` file.

```bash
# Lines starting with # are ignored, and so are empty lines
APP_NAME="My shop"
APP_KEY='base64:abc=='
export LOG_LEVEL=info   # "export" and a comment after the value are fine
MESSAGE="Line one\nLine two"
```

- `KEY_NAME="VALUE"` is the usual form. Inside double quotes, write `\"` for a quote, `\\` for a backslash and `\n` for a line break.
- `KEY=value` without quotes and `'VALUE'` in single quotes also work. Single quotes keep the value exactly as written.
- After a value without quotes, a space followed by `#` starts a comment. A `#` inside a value, as in `COLOR=#fff` or a URL, is kept. Put a value in quotes to keep ` #` in it.
- A name uses letters, digits and underscores, and does not start with a digit.
- A value stays on one line. For a certificate or another value with several lines, write each line break as `\n` inside double quotes.

If a line cannot be read, dPanel lists it under the box with its line number, for example _Line 12: missing "="_, marks the line number in red, and keeps **Save** off until it is fixed. While values are hidden, a line shows `KEY="••••••••"`; leave it as it is to keep the stored value, or type over it to change it. **Show values** fills in the real values in this view too.

## See a saved value

dPanel hides every value once it is saved: the web app and the API show `••••••••` in its place, and `dnocs` lists names only. When you need a value back, you can show it on request.

1. Open **Settings** and press **Edit** next to **Environment variables** under **Run**. The panel says **Values are hidden. Unchanged ones keep their stored value.**
2. Press **Show values**. The real values fill the hidden fields; anything you already typed stays as it is.
3. When you are done, press **Hide values**, especially before you share your screen.

Build-time values are shown the same way in **Edit settings**, on the **Environment** step.

Only people who may change the application can show values; people who can only view it cannot. Each time values are shown, dPanel records who did it and for which application, never the values themselves.

## From the terminal

The [dnocs CLI](../ai/ai-in-the-terminal.md) works on the runtime variables:

```bash
dnocs application env list --id 76                 # names only
dnocs application env list --id 76 --show-values   # names and values
dnocs application env set --id 76 APP_ENV=production LOG_LEVEL=warning
printf %s "$TOKEN" | dnocs application env set --id 76 API_TOKEN --value-stdin
dnocs application env unset --id 76 APP_DEBUG
```

`set` and `unset` change only the variables you name. `--value-stdin` reads a secret from standard input, so it stays out of your shell history. The change reaches the servers on the next release, for example `dnocs application deploy --id 76 --server-id <server ID>`.

## Variables dPanel adds to every build

Each build also gets facts about the server it is built for. Most applications never need them. They help when your build compiles a program, because a compiled program only runs on the kind of processor and system it was built for.

| Variable                       | What it holds                                         | Example             |
| ------------------------------ | ----------------------------------------------------- | ------------------- |
| `DPANEL_TARGET_OS`             | The server's operating system                         | `linux`             |
| `DPANEL_TARGET_ARCH`           | The server's processor type                           | `amd64`, `arm64`    |
| `DPANEL_TARGET_ARCH_UNAME`     | The same, as `uname -m` prints it                     | `x86_64`, `aarch64` |
| `DPANEL_TARGET_LIBC`           | The server's C library                                | `glibc`, `musl`     |
| `DPANEL_TARGET_LIBC_VERSION`   | The version of that C library                         | `2.39`              |
| `DPANEL_TARGET_DISTRO`         | The server's Linux distribution                       | `ubuntu`            |
| `DPANEL_TARGET_DISTRO_VERSION` | The version of that distribution                      | `24.04`             |
| `DPANEL_BUILD_HOST_ARCH`       | The processor type of the machine that runs the build | `amd64`             |
| `DPANEL_BUILD_ENVIRONMENT`     | Where the build runs                                  | `server`            |

A value dPanel doesn't know is `unknown`. A variable you set with the same name is replaced by dPanel's.

For example, a build step can pick the right target when it compiles a program for the server:

```bash
case "$DPANEL_TARGET_ARCH" in
  amd64) TARGET=x86_64 ;;
  arm64) TARGET=aarch64 ;;
  *)
    echo "Unsupported server: $DPANEL_TARGET_ARCH" >&2
    exit 1
    ;;
esac
echo "Building for $TARGET on $DPANEL_TARGET_DISTRO $DPANEL_TARGET_DISTRO_VERSION ($DPANEL_TARGET_LIBC)"
```

Pass `$TARGET` to your compiler's target option. The same build then works on an `amd64` server and on an `arm64` one, such as a Raspberry Pi.

## Where the values live on the server

For experts, this is what dPanel does with the values on your server:

| Variables | On the server                                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime   | Written to `/etc/dpanel/apps/<service name>.env`, owned by root with mode `0600` (directory `0700`). The application's systemd unit only refers to this file. Deleting the release removes it. |
| Build     | Written to a file only the build user can read (mode `0600`), read by each build step, and removed after the build, even when a step fails. They never appear on a command line.               |

The build log lists variable names, never values. Values reach your program exactly as you typed them, including spaces, quotes, `$` and `%`.

Applications created before this layout move to it on their next release.

## Keeping secrets safe

- Values are hidden everywhere until someone who may change the application asks to show them.
- Keep secrets in **Runtime variables** unless the build really needs them.
- Do not commit secrets to the repository. dPanel passes these variables in for you.
- Passwords of modules installed with the application, such as a database administrator password, are kept out of the setup files dPanel stores for your workspace.

## Frequently asked questions

### Do I need to redeploy after changing a variable?

Yes. The running service keeps the values it started with, and **Restart** does not change them. Release again with **Build and release** or **Redeploy** so it starts with the new ones.

### Can I see a secret after I saved it?

Yes, if you may change the application. Press **Show values** in the **Run** panel, or in **Edit settings** for build-time values, or run `dnocs application env list --id <application ID> --show-values`. Each time is recorded. See [See a saved value](#see-a-saved-value).

### Should a database password be a build-time or a runtime variable?

Runtime. Only the running application connects to the database, so the build never needs it. Run database migrations as a **release command** (the Laravel preset adds `php artisan migrate --force` for you): release commands run after the build with the runtime variables, so the password is needed in one place only. See [Release commands and processes](./update-or-delete.md#release-commands-and-processes).

### Can I put variables in a .env file in my repository?

You can, but anything committed to Git can leak. Keep secrets in dPanel's **Runtime variables** instead.

### Can other users on the server read my variables?

No. The runtime file is readable by root only, and build values live in a file only the build user can read, removed after the build.
