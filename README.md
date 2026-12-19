# 🛒 ZAPLET - Online Grocery Shopping Application

ZAPLET is a web-based grocery shopping application developed using Java, Spring Boot, MySQL, HTML, CSS, and JavaScript.

It allows users to browse grocery products, manage their shopping cart, log in, place orders, and view their order history.

## ✨ Features

- User Login and Authentication
- Product Browsing
- Product Images and Categories
- Shopping Cart Management
- Checkout Interface
- Place Orders
- Order History
- MySQL Database Integration
- REST API Integration

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Java 17 | Backend programming |
| Spring Boot | Backend framework |
| Spring Data JPA / Hibernate | Database operations |
| MySQL | Database |
| HTML | Webpage structure |
| CSS | Styling and layout |
| JavaScript | Frontend functionality |
| Maven | Build and dependency management |
| Git & GitHub | Version control |

## 📁 Project Structure

```text
zaplet/
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/example/zaplet/
│   │   │       ├── controller/
│   │   │       ├── dao/
│   │   │       ├── model/
│   │   │       └── service/
│   │   └── resources/
│   │       ├── static/
│   │       │   ├── images/
│   │       │   ├── index.html
│   │       │   ├── script.js
│   │       │   └── style.css
│   │       └── application.properties
│   └── test/
├── pom.xml
└── mvnw.cmd
```

## ⚙️ Requirements

- Java 17
- MySQL Server
- Git
- Maven Wrapper (included in the project)

## 🚀 How to Run the Project

### 1. Clone the repository

```bash
git clone https://github.com/prernalikha/ZAPLET-.git
```

### 2. Open the project folder

```bash
cd ZAPLET-
```

### 3. Create the MySQL database

```sql
CREATE DATABASE zaplet;
```

### 4. Configure database credentials

Set the environment variable `ZAPLET_DB_PASSWORD` to your MySQL root password.

The application uses this variable to connect to MySQL.

### 5. Run the application

On Windows PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

### 6. Open the application

Visit:

http://localhost:8080

## 🗄️ Database

ZAPLET uses MySQL for storing application data, including products, users, carts, and orders.

## 🔮 Future Enhancements

- Online Payment Integration
- Live Order Tracking
- Product Search and Filters
- Wishlist
- Discount Coupons
- Delivery Management
- Mobile Application
- Machine Learning-Based Product Recommendations

## 👩‍💻 Project Information

**Project Name:** ZAPLET

**Category:** Online Grocery Shopping Web Application

**Backend:** Java and Spring Boot

**Frontend:** HTML, CSS and JavaScript

**Database:** MySQL

---

*ZAPLET - Your Everyday Grocery Shopping Partner.* 🛒
