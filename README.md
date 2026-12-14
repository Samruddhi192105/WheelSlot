# 🚗 WheelSlot – Wheel-Based Parking Management System

WheelSlot is a web-based parking management system designed to simplify parking space allocation and vehicle management based on wheel categories. It helps manage parking capacity, track vehicle occupancy, and allocate suitable parking spaces efficiently.

The application provides a centralized dashboard for monitoring parking availability and managing vehicle entry and exit through a React frontend and Spring Boot backend.

## ✨ Features

### Current Application Features

- **Dashboard:** View parking statistics and occupancy information.
- **Wheel-Based Classification:** Manage parking spaces for 2-wheelers, 3-wheelers, and 4-wheelers.
- **Parking Space Configuration:** Configure parking capacity according to vehicle categories.
- **Automatic Slot Allocation:** Automatically assign an available parking space matching the vehicle's wheel count.
- **Vehicle Management:** Register, view, and manage parked vehicles.
- **Vehicle Unparking:** Release an occupied parking space when a vehicle exits.
- **Live Availability Data:** Retrieve current parking vacancy information from the backend.
- **Database Persistence:** Store parking spaces and vehicle information in PostgreSQL.
- **REST API Integration:** Connect the React frontend with the Spring Boot backend.

### Planned Enhancements

- Multi-location parking facility management.
- Interactive parking maps using OpenStreetMap and Leaflet.
- Nearby parking facility discovery.
- Current user location detection.
- Facility-specific parking availability.
- Navigation and directions to parking facilities.
- Improved parking allocation and concurrency protection.

*Planned enhancements are subject to implementation.*

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, JavaScript |
| Styling | Tailwind CSS |
| Routing | React Router DOM |
| Icons | Lucide React |
| HTTP Client | Axios |
| Backend | Java 21, Spring Boot 3.2.5 |
| Backend Architecture | Spring MVC, Spring Data JPA |
| Database | PostgreSQL 16 |
| Build Tool | Maven |
| Containerization | Docker, Docker Compose |
| Maps (planned) | OpenStreetMap, Leaflet, React-Leaflet |

## 🏗️ System Architecture

```text
                 USER
                  |
                  v
        React + Vite Frontend
                  |
                  v
             Axios API
                  |
                  v
         Spring Boot Backend
                  |
          -----------------
          |               |
          v               v
      Controllers      Services
                          |
                          v
                     Repositories
                          |
                          v
                     PostgreSQL
```

## ⚙️ Prerequisites

Install the following before running the project:

- Java Development Kit (JDK) 21
- Node.js and npm
- PostgreSQL 16 (if running PostgreSQL without Docker)
- Docker Desktop
- Maven

Verify installations:

```bash
java -version
node -v
npm -v
docker --version
mvn -version
```

## 🚀 Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Samruddhi192105/WheelSlot.git
```

Navigate into the project:

```bash
cd WheelSlot
```

### 2. Start PostgreSQL using Docker

From the project root:

```bash
docker compose up -d postgres
```

Check the database container:

```bash
docker compose ps
```

If the PostgreSQL host port is configured as `5433:5432` in Docker Compose, use port `5433` for a backend running directly on your machine.

The backend container, if used, should connect to the PostgreSQL service using hostname `postgres` and port `5432`.

### 3. Configure the backend

Make sure your database configuration in:

`src/main/resources/application.properties`

matches your Docker PostgreSQL settings.

Example for running Spring Boot directly on your machine:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5433/parking_db
spring.datasource.username=user
spring.datasource.password=your_database_password

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

server.port=8080
```

Use your actual database credentials and configuration. Do not commit passwords or other secrets.

### 4. Run the Spring Boot backend

From the project root:

```bash
mvn clean install
```

Start the backend:

```bash
mvn spring-boot:run
```

Backend URL:

```text
http://localhost:8080
```

### 5. Run the React frontend

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## 🔗 REST API Endpoints

Base URL:

```text
http://localhost:8080/parking-system
```

| Method | Endpoint | Description |
|---|---|---|
| POST | `/parking-spaces/configure` | Configure parking spaces |
| GET | `/parking-spaces/vacancy` | Retrieve parking vacancy |
| GET | `/parking-spaces` | Retrieve all parking spaces |
| GET | `/vehicles` | Retrieve registered vehicles |
| POST | `/park` | Park a vehicle |
| POST | `/unpark` | Unpark a vehicle |

## 🗄️ Database

The application currently uses PostgreSQL to persist parking and vehicle information.

### Main Entities

**ParkingSpace**
- ID
- Wheel category
- Occupancy status
- Occupying vehicle registration number

**Vehicle**
- Registration number
- Wheel count
- Assigned parking space ID

## 🧪 Testing

Run backend tests:

```bash
mvn test
```

Build the frontend:

```bash
cd frontend
npm run build
```

## 🗺️ Upcoming Development

The next development phase focuses on improving the parking experience:

1. Multi-location parking management.
2. Facility-specific parking space allocation.
3. OpenStreetMap and Leaflet integration.
4. Nearby parking discovery.
5. Interactive parking availability markers.
6. Improved slot allocation and concurrency handling.

## 🔒 Security and Configuration

- Keep database credentials outside source control.
- Never commit `.env` files containing secrets.
- Validate incoming API requests.
- Restrict CORS to trusted frontend origins.
- Use environment variables for deployment configuration.

## 👩‍💻 Development

Contributions and suggestions are welcome.

For feature requests or bug reports, open an issue in the GitHub repository.

## 📌 Project Information

**Project Name:** WheelSlot

**Category:** Web-Based Parking Management System

**Repository:** [WheelSlot on GitHub](https://github.com/Samruddhi192105/WheelSlot)

**Frontend:** React + Vite

**Backend:** Java + Spring Boot

**Database:** PostgreSQL

---

*WheelSlot – Making parking management smarter, simpler, and more efficient.*
