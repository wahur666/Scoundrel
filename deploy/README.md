# Scoundrel — server deploy

This folder is everything the server needs: the built game in `site/`, a BusyBox
web server config and a Dockerfile.

## Make a build

On your machine, from `web/`:

```sh
npm install
npm run deploy
```

This type-checks and builds the game into `deploy/site/`, then packs the whole
`deploy/` folder into `scoundrel-deploy.tar.gz` at the repo root. Copy that file
to the server and unpack it (`tar -xzf scoundrel-deploy.tar.gz`), or copy the
`deploy/` folder directly. `site/` and the bundle are not committed to git.

## Run with Docker

```sh
docker build -t scoundrel .
docker run -d --name scoundrel --restart unless-stopped -p 8080:8080 scoundrel
```

Open `http://<server>:8080`.

## Run with Docker Compose

```sh
docker compose up -d --build
```

`compose.yaml` builds the image from this folder and runs it read-only, with no
Linux capabilities, on port 8080. Change the left side of `"8080:8080"` to use a
different host port (e.g. `"127.0.0.1:8080:8080"` to expose it only to a local
reverse proxy).

## HTTPS is required for install + offline

Browsers only enable the service worker (offline play, "Install app") on HTTPS
(or `localhost`). Put the container behind your existing reverse proxy with TLS,
for example Caddy:

```
games.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

The game uses relative paths, so it also works under a sub-path
(e.g. `https://example.com/scoundrel/`) if the proxy strips the prefix.

## Without Docker

`site/` is plain static files — copy it to any web server (nginx, Apache, Caddy,
GitHub Pages…). Make sure `.js` is served as `text/javascript` and
`.webmanifest` as `application/manifest+json`.

## Update

Run `npm run deploy` again, extract the new bundle over the old folder and run `docker compose up -d --build`
(or rebuild the image and replace the container). Installed copies
pick up the new version on their next online visit.
