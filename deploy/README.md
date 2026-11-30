# Scoundrel: server deploy

Build the game into one archive, copy it to the server, and run one command
next to it. The same command does the first install and every update.

## Quick version

On your machine, from the repo's `web/` folder:

```sh
npm run deploy                       # writes ../scoundrel-deploy.tar.gz
scp ../scoundrel-deploy.tar.gz user@server:/srv/
```

On the server, in the directory you copied the archive to:

```sh
rm -rf scoundrel/site && tar -xzf scoundrel-deploy.tar.gz && cd scoundrel && docker compose up -d --build
```

The game is then at `http://<server>:8080` (see [Port](#port-env) to change it).

## 1. Build the archive (your machine)

Needs Node.js 22 or newer. From the `web/` folder of the repo:

```sh
npm install        # first time only
npm run deploy
```

This type-checks, builds the game and writes `scoundrel-deploy.tar.gz` to the
**repo root**. The name is always the same, so the deploy command never changes.
The version comes from `web/package.json` and is stored inside the archive in
`scoundrel/VERSION`; bump it there before building a release (it also shows in
the game's bottom-right corner).

The archive unpacks into a single folder:

```
scoundrel/
├── VERSION        the version this archive was built from
├── README.md      this file
├── Dockerfile     tiny static web server (BusyBox httpd, ~4 MB image)
├── compose.yaml   runs that image; host port from .env
├── .env.example   settings template: copy to .env on the server
├── httpd.conf     MIME types for the web server
└── site/          the built game: plain static files
```

The archive and `deploy/site/` are build output and are not committed to git.

## 2. Copy it to the server

Any copy method works. With `scp`, into `/srv` for example:

```sh
scp scoundrel-deploy.tar.gz user@server:/srv/
```

## 3. Deploy (first install and every update)

On the server, in the directory that holds the archive:

```sh
cd /srv
rm -rf scoundrel/site && tar -xzf scoundrel-deploy.tar.gz && cd scoundrel && docker compose up -d --build
```

What each step does:

| Step | Why |
|------|-----|
| `rm -rf scoundrel/site` | Removes the previous build. File names change with every build, so old files would otherwise pile up. Does nothing on the first install. |
| `tar -xzf scoundrel-deploy.tar.gz` | Creates (or updates) the `scoundrel/` folder next to the archive. |
| `cd scoundrel` | Compose works from this folder and reads `.env` here. |
| `docker compose up -d --build` | Builds the image with the new files and (re)starts the container in the background. |

Your `.env` is never touched: the archive only contains `.env.example`.

The container restarts on its own after a reboot. It runs read-only, as an
unprivileged user, with no Linux capabilities. Players get a new version
automatically: the game checks for updates in the background and switches over
the next time it is opened.

## Port (.env)

Without a `.env` the game is published on port 8080. To change it, once:

```sh
cd /srv/scoundrel
cp .env.example .env
nano .env            # e.g. SCOUNDREL_PORT=8090
docker compose up -d
```

| Setting          | Default | Meaning |
|------------------|---------|---------|
| `SCOUNDREL_PORT` | `8080`  | Port on the server the game is published on. Add an address in front to limit who can reach it: `127.0.0.1:8080` makes it reachable only from the server itself (for a reverse proxy on the same machine). |

To check which port Compose uses: `docker compose config | grep published`.
After editing `.env`, run `docker compose up -d` again to apply it.

## HTTPS for offline play and "Install app"

Browsers only allow offline play and installing the game as an app on HTTPS
(or `localhost`). Put the container behind a reverse proxy with a certificate,
and set `SCOUNDREL_PORT=127.0.0.1:8080` in `.env` so the plain-HTTP port isn't
reachable from outside. With Caddy, for example:

```
games.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

On plain `http://` the game still plays normally. The menu's status line and
Options then say offline play isn't available.

## Other ways to run it

**Plain Docker** (doesn't read `.env`; change the first `8080` to pick the port):

```sh
cd /srv/scoundrel
docker build -t scoundrel .
docker run -d --name scoundrel --restart unless-stopped -p 8080:8080 scoundrel
```

**Without Docker:** `scoundrel/site/` is plain static files. Serve it with any
web server (nginx, Apache, Caddy, ...) or copy its contents into an existing web
root. Make sure `.js` is served as `text/javascript` and `.webmanifest` as
`application/manifest+json`. The game uses relative paths, so it also works in a
sub-folder such as `https://example.com/scoundrel/`.

## Checking that it works

- `docker compose ps` shows the container as `healthy` after about 30 seconds
  (it checks that the page answers).
- `curl -I http://localhost:8080/` returns `200 OK` (use your `SCOUNDREL_PORT`).
- `cat scoundrel/VERSION` and the version in the bottom-right corner of the game
  should match.
