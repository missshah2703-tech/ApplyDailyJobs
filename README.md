The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## Environment variables

Create a `.env` file in the project root (next to `package.json`) and define at least:

- `VITE_API_BASE_URL` – URL of your backend API (e.g. `http://localhost:4000`).
- `VITE_GOOGLE_CLIENT_ID` – OAuth client ID for Google Sign-In.
- `VITE_RAZORPAY_KEY_ID` – Razorpay key for in-country card/UPI payments.
- `VITE_PAYPAL_CLIENT_ID` – PayPal client ID for international payments.
- `VITE_ENABLE_TEST_PAYMENT_SKIP` – set to `true` only in development to show the “Skip Payment (Testing Only)” button in the payment screen; omit or set to `false` in production.

After changing env vars, restart `npm run dev` so Vite picks them up.