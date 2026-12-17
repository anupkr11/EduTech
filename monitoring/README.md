# Operations

Run the full Compose project from the frontend checkout. The API reads MongoDB, authentication and optional provider credentials from the backend environment. Redis and Kafka are internal services. Run the isolated compiler worker separately as described in the backend runner README.

## Monitoring

Open http://127.0.0.1:9090/targets on the Docker host. Prometheus scrapes the API every 15 seconds via the internal port 9464. It retains up to seven days or 256 MB. The public health endpoint at /api/health checks the database connection and reports the build revision. The playground flag indicates worker configuration, not a heartbeat.

Useful Prometheus queries

- Request rate grouped by endpoint and status
  `sum by (route, status) (rate(edulearn_request_seconds_count[5m]))`
- 95th percentile latency in seconds excluding the compiler worker long poll
  `histogram_quantile(0.95, sum by (le, route) (rate(edulearn_request_seconds_bucket{route!="/worker/next"}[5m])))`
- Server errors per minute
  `sum(increase(edulearn_request_seconds_count{status=~"5.."}[1m]))`

## Releases

Run the checks on the feature branch before merging. Pushes to main trigger the connected Render and Vercel integrations. The production job checks that the deployed revision matches GitHub. Release the API first. A failed smoke check does not automatically roll back a provider deployment. Use the previous known good deployment or revert the affected commit if needed.

The hosted API can operate without Kafka and Redis using MongoDB and in-process delivery. Local Prometheus does not monitor the hosted service. Hosted logs include slow requests and server errors without request bodies or tokens.
