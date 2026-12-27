# Vitrin application image pins

This chart ships without release digests. Existing tag values continue to work. For a production release use the registry manifest digest of each published image, in the form `sha256:` followed by 64 lowercase hexadecimal characters. Do not use a local Docker image ID.

Set `image.digests.api` and `image.digests.web` in the environment's Helm overlay. Migrations, API smoke tests, cron jobs selecting the API image and every component based on the API image inherit its digest. To run a separate worker artifact from the same repository, use `image.digests.worker`. Use `image.digests.relay` and `image.digests.consumer` for their independent versions. The component name has priority over the image name.

1. Start with the deployed values and add the release pins. Keep the matching image tags for rollback.
2. Run `helm lint --strict` and `helm template` against the overlay. Check each rendered deployment, migration and job before applying it. A selected digest produces `repository@sha256:…`. The default `image.requireDigests: false` allows a tag when no pin is available.
3. Enable `image.requireDigests: true` in the release overlay and render again. Each workload must resolve to its own or an inherited pin. A missing digest now fails the render, including jobs that use the API image. This checks configuration only. Confirm that each artifact is published and pullable before deployment.
4. Retain the prior overlay and release artifacts. For rollback, restore all previous pins together. Removing a component override alone may restore an inherited digest. Follow the database migration rollback plan separately.

This configuration covers application images only. The PostgreSQL operator, database image, base images and infrastructure components have their own release controls.
