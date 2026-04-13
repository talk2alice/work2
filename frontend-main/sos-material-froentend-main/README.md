# SOS Material Frontend

SOS Material Frontend is a React application built with Vite for collecting student information through a simple registration form. The current interface captures a user's full name, username, age, and gender, then sends that data to a backend API using a `POST` request.

## Overview

This project provides:

- A lightweight React frontend with fast Vite development tooling
- A form-based user interface for student or user data entry
- Client-side submission to a backend endpoint at `http://localhost:3000/user`
- A clean starting point for extending the SOS Material platform UI

## Features

- Input fields for `fullname`, `username`, `age`, and `gender`
- Controlled React form state using `useState`
- Form submission with `fetch`
- JSON request body sent to the backend API
- Development setup with ESLint for code quality

## Tech Stack

- React 19
- Vite 8
- JavaScript (ES Modules)
- ESLint

## Project Structure

```text
studentFrontend/
├── public/
├── src/
│   ├── assets/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js 18 or newer
- npm

### Installation

```bash
npm install
```

### Run the Development Server

```bash
npm run dev
```

By default, Vite will start the app locally and print a development URL in the terminal.

## Backend Requirement

This frontend currently expects a backend server running locally on port `3000` with the following endpoint:

```http
POST /user
Content-Type: application/json
```

Expected request body:

```json
{
  "fullname": "John Doe",
  "username": "johndoe",
  "age": "21",
  "gender": "Male"
}
```

If the backend is not running, form submission will fail in the browser.

## Available Scripts

```bash
npm run dev
```

Starts the development server.

```bash
npm run build
```

Builds the app for production.

```bash
npm run preview
```

Previews the production build locally.

```bash
npm run lint
```

Runs ESLint on the project.

## Current Behavior

When the form is submitted:

1. The default browser form submission is prevented.
2. The entered values are packaged into JSON.
3. A `POST` request is sent to `http://localhost:3000/user`.
4. The API response is logged to the browser console.

## Improvement Ideas

- Add form validation for required fields and age format
- Show success and error messages in the UI
- Move the backend base URL to an environment variable
- Replace plain inputs with styled form components
- Add loading and disabled states during submission
- Add tests for form behavior

## Notes

- The current form is functional but minimal.
- `src/App.css` is currently empty and can be used for component-specific styling.
- The backend URL is hardcoded for local development.

## License

This project is currently unlicensed unless a license file is added.
