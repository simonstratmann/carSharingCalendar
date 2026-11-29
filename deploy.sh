#!/usr/bin/env bash
# Deploys the image GitHub Actions built for the current commit: waits for the workflow run of HEAD,
# then pulls the new image on the server and restarts the csc container there.
# HEAD must be pushed to origin/master because the image is built by CI, not locally.
set -euo pipefail
cd "$(dirname "$0")"

TARGET="${TARGET:-usenet@crapture2.duckdns.org}"
COMPOSE_DIR="${COMPOSE_DIR:-/home/usenet/app/csc-docker}"
SERVICE="${SERVICE:-csc}"
REPO=simonstratmann/carSharingCalendar
SHA="$(git rev-parse HEAD)"

if ! git diff --quiet HEAD; then
  echo "Working tree has uncommitted changes, they would not be deployed. Commit and push first." >&2
  exit 1
fi
git fetch -q origin master
if [ "$(git rev-parse origin/master)" != "$SHA" ]; then
  echo "HEAD ($(git rev-parse --short HEAD)) is not origin/master. Push first, CI builds the image from master." >&2
  exit 1
fi

echo "Waiting for the image build of ${SHA:0:7}"
run_id=""
for _ in $(seq 1 30); do
  run_id=$(gh run list -R "$REPO" --workflow docker-image.yml --commit "$SHA" --json databaseId --jq '.[0].databaseId // empty')
  [ -n "$run_id" ] && break
  sleep 2
done
if [ -z "$run_id" ]; then
  echo "No workflow run found for ${SHA:0:7}" >&2
  exit 1
fi
gh run watch -R "$REPO" "$run_id" --exit-status --interval 5 >/dev/null || {
  echo "Image build failed: https://github.com/$REPO/actions/runs/$run_id" >&2
  exit 1
}

echo "Pulling and restarting $SERVICE on $TARGET"
ssh "$TARGET" "cd $COMPOSE_DIR && docker compose pull -q $SERVICE && docker compose up -d $SERVICE && docker image prune -f >/dev/null"

running=$(ssh "$TARGET" "docker inspect --format '{{index .Config.Labels \"org.opencontainers.image.revision\"}}' $SERVICE")
if [ "$running" != "$SHA" ]; then
  echo "Container runs revision '${running}', expected $SHA" >&2
  exit 1
fi

echo "Waiting for it to be ready"
for _ in $(seq 1 60); do
  # Every page needs a login, so 401 means the app is up
  status=$(ssh "$TARGET" "curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:9001/" || true)
  if [ "$status" = 401 ] || [ "$status" = 200 ]; then
    echo "Running ${SHA:0:7}"
    exit 0
  fi
  echo "Not ready yet (status $status), retrying in 2s..."
  sleep 2
done

echo "Not ready after 2 minutes, check: ssh $TARGET 'cd $COMPOSE_DIR && docker compose logs $SERVICE'" >&2
exit 1
