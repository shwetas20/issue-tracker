# Issue Tracker
Spring Boot 3, PostgreSQL, Angular. Login, roles, issues, search, assignment, comments, audit log.

## Run the backend (needs Docker)
    ADMIN_PASSWORD=choose-a-password docker compose up --build

## Run the frontend (needs Node.js)
    npx @angular/cli@20 new frontend --defaults
    cp frontend-src/main.ts frontend/src/
    cp frontend-src/app.ts frontend/src/app/
    cp frontend-src/proxy.conf.json frontend/
    cd frontend && npx ng serve --proxy-config proxy.conf.json
Open http://localhost:4200

## Test (Java 21, Maven)
    mvn -f backend/pom.xml verify

## API
POST /api/register, GET|POST /api/issues (?q= searches titles), PATCH /api/issues/{id},
GET|POST /api/issues/{id}/comments, GET /api/issues/{id}/history

## To do
- Screens for search, assignment, comments, history
- Notifications
- Token login instead of HTTP Basic; HTTPS before deploying
- Flyway migrations, Playwright tests, deployment
