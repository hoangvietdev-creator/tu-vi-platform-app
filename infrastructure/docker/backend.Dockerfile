FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --chmod=0644 backend/bootstrap/target/tuvi-backend.jar /app/tuvi-backend.jar
COPY --chown=1000:1000 apps/testering/dist/ /app/testering/
USER 1000:1000
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60", "-jar", "/app/tuvi-backend.jar"]
