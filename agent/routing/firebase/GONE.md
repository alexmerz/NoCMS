# The service for removed pages

Firebase Hosting has no rule for the status 410. It can pass a request on to a service in Cloud Run, which gives this answer. Only with the plan Blaze.

It is not documented that Firebase passes the status 410 on unchanged. Check it right after the setup with an address nobody uses. If it does not work, remove the service and `gone`, and say that removed pages answer with 404.

## What it must do

- answer every request with the status 410 and a small HTML page: for every language of the website the texts `notFound` and `notFoundText`, with `lang`, and a link to `/`. No links or files from elsewhere
- allow the CDN to keep the answer for an hour (`Cache-Control: public, max-age=3600`), so that the service rarely has to start
- need no maintenance and no code of its own, if possible

## How it must run

| Setting | Value | Why |
| --- | --- | --- |
| Region | One of those Firebase names as close to Hosting, such as `europe-west1` or `us-central1`. Not every region can be used | Speed, and the free amount |
| Instances | at least 0, at most 1 | Costs nothing without requests, and little if somebody sends very many |
| Size | the smallest possible, only charged during requests | Costs |
| Access | public, from everywhere | Otherwise, Firebase gets an error |

## A possible way

An existing image that can give a fixed answer needs neither code nor a build. For example, the official image of [Caddy](https://caddyserver.com/docs/command-line#caddy-respond) with the command `caddy` and the arguments `respond`, `--listen`, `:8080`,
`--status`, `410`, `--header`, `Content-Type: text/html; charset=utf-8`, `--header`, `Cache-Control: public, max-age=3600`, `--body` and the page. The user can enter this in the Cloud Run console, or Claude does it with `gcloud`, if it is there. If the user does not
want to use an image from Docker Hub, a few lines of code do the same.

1. Look up the present prices and the free amount of Cloud Run, and tell the user. Check that there is a budget alert. It does not stop anything.
2. Show what will be created: the project, the name of the service, such as `nocms-gone`, the region, that the APIs of Cloud Run are activated, and that it is public. Create it only after consent.
3. Request the address of the service. It must return 410 for `/` and for any other path.
4. Enter it in `routingSettings` in `data/site.json`:

   ```json
   "gone": { "service": "nocms-gone", "region": "europe-west1" }
   ```
5. After the next upload, check a removed address at the website itself.

If the texts or languages change, the service needs a new version. That is not urgent.
