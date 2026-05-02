RestaurantSimulation
A full-stack restaurant management system built by a 9-person Agile team as part of a university software engineering module at Royal Holloway University of London.
What it does

Customers can browse a menu, place orders, and pay via Stripe
Staff can manage menu items, track orders, and update order statuses
Admins can manage the full system

Tech Stack
Backend: Java, Spring Boot, PostgreSQL, Docker
Frontend: React, TypeScript, Vite
Payments: Stripe
CI/CD: GitLab CI
My Contributions

Scrum Master — led sprint planning, backlog management, and team coordination across the full project lifecycle
Menu REST API — designed the normalised PostgreSQL schema and built full CRUD endpoints with soft-delete to preserve order history
Order management REST API — built add/remove/cancel endpoints with session-based ownership checks and status-gated logic preventing changes once preparation begins
Stripe integration — implemented end-to-end payment flow including session creation, webhook signature verification, and order state updates on confirmed payment

Running the project
bashdocker-compose up
Frontend runs on http://localhost:5173
Backend runs on http://localhost:8080
