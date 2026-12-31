# The service for removed pages

Firebase Hosting has no rule for the status 410. It can pass a request on to a service in Cloud Run, which gives this answer. Only with the plan Blaze.

Firebase passes on the status, the page and `Cache-Control`, and keeps the answer in the CDN. This worked in a test on 2026-12-31, but it is not documented. So check it after the setup. If it does not work, remove the service and `gone`, and say that removed pages answer with 404.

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
| Request logs | excluded, unless the user wants them | Cloud Run records every request on its own, which a privacy notice may rule out |

## A possible way

An existing image that can give a fixed answer needs neither code nor a build. For example, the official image of [Caddy](https://caddyserver.com/docs/command-line#caddy-respond) with the command `caddy` and the arguments `respond`, `--listen`, `:8080`,
`--status`, `410`, `--header`, `Content-Type: text/html; charset=utf-8`, `--header`, `Cache-Control: public, max-age=3600`, `--body` and the page. The user can enter this in the Cloud Run console, or Claude does it with `gcloud`, if it is there. If the user does not
want to use an image from Docker Hub, a few lines of code do the same.

In the test, `docker.io/library/caddy:2-alpine` with 1 CPU and 128 MiB worked. With `gcloud`, put the settings into a YAML file and use `gcloud run services replace`: some shells, such as the one of Windows, change the quotes and brackets in the page if it is an argument.
Afterwards, allow `allUsers` the role `roles/run.invoker`. If the organization forbids this, stop and tell the user.

1. Look up the present prices and the free amount of Cloud Run, and tell the user. Check that there is a budget alert. It does not stop anything.
2. Show what will be created: the project, the name of the service, such as `nocms-gone`, the region, that the API of Cloud Run is activated, which also activates those of two registries for images, and that it is public. Create it only after consent.
3. **Request logs.** Cloud Run records the address, the browser and the time of every request, and keeps this for 30 days. The IP address of the visitor is only in there if somebody calls the service directly, not through Firebase. Suggest to exclude this. After consent, add an exclusion
   to the sink `_Default` of Cloud Logging, without changing others. It takes a few minutes until it works:

   ```sh
   gcloud logging sinks update _Default --project <project> --add-exclusion='name=nocms-gone-requests,filter=resource.type="cloud_run_revision" AND resource.labels.service_name="nocms-gone" AND log_id("run.googleapis.com/requests")'
   ```

   If the user wants to keep the logs, say that this probably belongs into the privacy notice.
4. Request the address of the service. It must return 410 for `/` and for any other path.
5. Enter it in `routingSettings` in `data/site.json`:

   ```json
   "gone": { "service": "nocms-gone", "region": "europe-west1" }
   ```
6. After the next upload, check a removed address at the website itself.

If the texts or languages change, the service needs a new version. That is not urgent.
