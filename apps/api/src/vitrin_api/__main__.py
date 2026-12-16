"""``python -m vitrin_api``: the HTTP server."""

import os

import uvicorn

from vitrin_api import production

if __name__ == "__main__":
    production.prepare()  # here too: with several processes a parent would start a refusing child again and again
    uvicorn.run(
        "vitrin_api.main:app",
        host="0.0.0.0",  # noqa: S104 - the container's own interface
        port=int(os.environ.get("PORT", "9320")),
        proxy_headers=True,
        # a share link's token is in its path
        access_log=False,
        server_header=False,
        workers=int(os.environ.get("WEB_CONCURRENCY") or 1),
    )
