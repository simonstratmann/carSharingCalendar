# Car Sharing Calendar (CSC)

Spring Boot app with an Angular UI (prebuilt into `src/main/resources/static`) for sharing cars within groups.

## Configuration

Secrets live outside the repository. Copy `config-example/application.properties` to
`data/config/application.properties` and set the OpenAI API key and the user groups.

## Build the image (Jib)

No Dockerfile or Docker daemon is needed to build:

```sh
./mvnw package jib:build          # push to ghcr.io/simonstratmann/carsharingcalendar (needs `docker login ghcr.io`)
./mvnw package jib:dockerBuild    # build into the local Docker daemon
./mvnw package jib:buildTar       # target/jib-image.tar, load with `docker load -i`
```

Override the image name with `-Djib.image=...`.

## Run with Docker Compose

```sh
mkdir -p data/config
cp config-example/application.properties data/config/application.properties   # then edit
docker compose up -d
```

The app listens on port 9001. Everything the app writes (H2 database `calendar.mv.db`,
`backup/`, `csc.log`) ends up in `./data`. To migrate an existing installation, copy those files into `./data`.

## UI development

`cd ui && ./node_modules/.bin/ng build --watch`
