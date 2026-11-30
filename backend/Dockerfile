# syntax=docker/dockerfile:1
FROM maven:3.9.16-eclipse-temurin-25 AS build
WORKDIR /app
COPY . .
RUN mvn -B package -DskipTests

FROM eclipse-temurin:25.0.5.1_2-jre
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system prez \
    && useradd --system --gid prez prez
WORKDIR /app
COPY --from=build /app/target/prez-backend-0.0.0-SNAPSHOT.jar app.jar
USER prez
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
