# 🔗DevConnect

DevConnect is a full-stack MERN platform designed to help developers discover, connect, and collaborate in real-time. It provides a seamless experience for finding peers, managing professional connections, and engaging in meaningful conversations.

[Open DevConnect](https://kratin-devconnect.onrender.com/) · [Try the guest demo](https://kratin-devconnect-demo.onrender.com/)

---

<div align="center">
  <img src="https://raw.githubusercontent.com/kratin01/DevConnect/refs/heads/main/public/ss2.png" alt="Screenshot 1" width="300" style="margin: 5px;" />
  <img src="https://raw.githubusercontent.com/kratin01/DevConnect/refs/heads/main/public/ss3.png" alt="Screenshot 2" width="300" style="margin: 5px;" />
  <img src="https://raw.githubusercontent.com/kratin01/DevConnect/refs/heads/main/public/ss4.png" alt="Screenshot 3" width="250" style="margin: 5px;" />
  <img src="https://raw.githubusercontent.com/kratin01/DevConnect/refs/heads/main/public/ss5.png" alt="Screenshot 4" width="250" style="margin: 5px;" />
  <img src="https://raw.githubusercontent.com/kratin01/DevConnect/refs/heads/main/public/ss6.png" alt="Screenshot 5" width="250" style="margin: 5px;" />

</div>

## 🚀 Features

- **Secure Authentication**: JWT-based authentication (Login / Signup) with password hashing (bcrypt).
- **User Profile Management**: Create and update a detailed developer profile
- **Connection Management**: Send, receive, and manage connection requests.
- Optional Amazon SES notifications and scheduled reminders are disabled on the public instance.
- **Real-time Chat**: Engage in one-on-one real-time conversations with your connections using Socket.io.
- **RESTful API**: A clean, well-structured, and modular API.
- The Render web service serves the frontend, API and Socket.IO on a single origin.

---

## 🛠️ Tech Stack & Architecture

This project is built using a microservice architecture with a separate frontend and backend.

### **Backend (Node.js / Express)**

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Real-time Communication**: Socket.io
- **Authentication**: JSON Web Tokens (JWT), bcrypt
- **Scheduled Jobs**: `node-cron`
- **Email Service**: **Amazon SES** (Simple Email Service) via Nodemailer
- **Process Manager**: PM2

### **Frontend (React / Vite)**

- **Framework**: React.js
- **Build Tool**: Vite
- **State Management**: **Redux Toolkit**
- **Styling**: Tailwind CSS
- **Component Library**: **DaisyUI**
- **Routing**: React Router
- **API Communication**: Axios
- **Icons**: Lucide React
- **Notifications**: React Hot Toast

### **Deployment**

The full app runs on [Render](https://kratin-devconnect.onrender.com/). The backend serves the built frontend, API and WebSocket connections on one origin. Each backend deployment fetches the frontend’s `main` branch into a temporary folder. For frontend-only updates, deploy the latest backend commit again after pushing the frontend. The [guest demo](https://kratin-devconnect-demo.onrender.com/) builds directly from the frontend repository.

---

## ⚙️ Local Setup Instructions

To run this project locally, you will need to set up both the backend and frontend services.  
Check out the [**Frontend Repository**](https://github.com/kratin01/DevConnect) to set up the frontend.

### 1. Clone the repository

```bash
git clone https://github.com/kratin01/DevConnect-Backend
```

### 2. Navigate to the project directory

```bash
cd DevConnect-Backend
npm install
```

### 3. Create a .env file in the root directory

```bash
PORT=7777
CLIENT_ORIGIN=http://localhost:5173
MONGO_DB_URI=mongodb://127.0.0.1:27017/devconnect_local
DISABLE_EMAIL=true
# Supply a unique random JWT_SECRET in this untracked file before starting.
```

Keep `.env` private. Generate a fresh signing value for each environment. The live deployment reads its settings from Render. Email is optional and off by default.

### 4. Run the development server

```bash
npm run server
```

### 🔐 Security

- Password hashing using bcrypt
- JWT-based authentication
- CORS protection
- Input validation
- Environment variable protection

## 📜 License

This project is open-source and available under the **MIT License**.
