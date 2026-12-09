# Local development deployment

Follow the [README](../README.md) for the build and Compose commands. The Dockerfiles copy locally compiled artifacts into runtime images. The build context excludes local environment files and dependency caches. PostgreSQL and MongoDB have named volumes. Coordinate password rotation with the existing database accounts since the init scripts establish credentials only on an empty volume.

The development stack defaults to a loopback bind on port 3000. `TUVI_BIND_IP` and `TUVI_WEB_PORT` can be used with an approved private runtime. The `engineering` profile enables local HTTP Basic authentication for Testering only. Production operation still requires OIDC or an approved engineering identity integration, encrypted transport, recovery testing and the remaining verification gates.

Nginx serves the production web bundle and forwards `/api/testering`, its assets and deep links, `/api/v1/**` and the aggregate health endpoint to Spring. Liveness and readiness groups are available inside the backend. The local Compose health check uses a direct internal loopback request.
