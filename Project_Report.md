# Project Report: Finance Budgeting Application

## 1. Executive Summary
The **Finance Budgeting App** is a comprehensive, full-stack personal finance management application. It is designed to help users track their income and expenses, set monthly budgets, manage custom categories, save towards specific financial goals, and schedule reminders for upcoming bills. The application features a modern, premium user interface with interactive data visualizations and dynamic styling.

---

## 2. Technology Stack

### Frontend (Mobile & Web)
* **Framework:** React Native with Expo (Expo Router for navigation).
* **State Management:** Zustand (used for authentication state and user sessions).
* **UI/Styling:** Custom theming system (`ThemedView`, `ThemedText`) supporting Light and Dark modes, with a sleek "Sky Blue" primary accent color.
* **Visualizations:** `react-native-chart-kit` for rendering interactive pie charts.
* **Native Modules:** 
  * `expo-notifications` for scheduling local push reminders.
  * `@react-native-community/datetimepicker` for native date and time selection.

### Backend (API Server)
* **Runtime & Framework:** Node.js with Express.js.
* **Database:** PostgreSQL (using the `pg` library).
* **Authentication:** JSON Web Tokens (JWT) for secure, stateless user sessions, with bcrypt for password hashing.
* **Architecture:** RESTful API with modular routing.

---

## 3. Core Features & Capabilities

### 📊 Dashboard & Visualizations
* Provides a real-time summary of the current month's financial health.
* Displays total Balance, Income, and Expenses.
* Uses interactive Pie Charts to break down spending by category.

### 💰 Budgeting & Alerts
* Users can set specific monthly limits for different expense categories.
* The system calculates remaining funds in real-time as transactions are logged.
* **Visual Alerts:** Displays warning indicators if a user consumes more than 80% of their budget or exceeds their limit.

### 🎯 Savings Goals
* A dedicated module for tracking long-term financial targets (e.g., "New Car", "Vacation").
* Features dynamic progress bars that visually fill up as users add funds to their goals.

### 🧾 Upcoming Bills & Reminders
* Allows users to log recurring bills or future payments.
* Users can select exact dates and times for when the bill is due.
* **Cross-Platform:** Uses native HTML Date/Time inputs on the Web, and native UI Pickers on iOS/Android.
* **Push Notifications:** Automatically schedules a local device notification to alert the user when the bill is due.

### 🎨 Custom Categories
* Users are not locked into default categories. They can create personalized Income and Expense categories.
* Includes a custom color picker so users can assign specific hex colors to categories, which automatically updates the UI and charts throughout the app.

---

## 4. Database Schema Structure
The backend utilizes a highly relational PostgreSQL structure:
1. **users:** Stores user accounts, encrypted passwords, and preferred currency.
2. **refresh_tokens:** Manages secure, long-lived authentication sessions.
3. **categories:** Stores custom categories linked to specific users (includes type and color data).
4. **transactions:** Logs individual income and expense events.
5. **budgets:** Tracks the monthly spending limits set by users for specific categories.
6. **goals:** Stores savings targets and the current amount saved.
7. **bills:** Tracks upcoming scheduled payments and their due dates.

---

## 5. Future Roadmap & Expansion Possibilities
While the core functionality is robust, the application is structured to easily support future enhancements:
* **Receipt Scanning (OCR):** Auto-filling transaction details via the device camera.
* **Biometric Security:** Requiring FaceID or TouchID to open the app.
* **Bank Integration:** Syncing live data via third-party APIs (e.g., Plaid).
