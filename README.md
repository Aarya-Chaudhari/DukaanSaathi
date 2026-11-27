# 🛍️ DukaanSaathi
### Your Shop. Your Language. Your Voice.

**A voice-first digital khata built for India's kirana stores.**

DukaanSaathi is an AI-powered digital bookkeeping assistant designed to simplify everyday shop management for local kirana shopkeepers. Instead of manually writing transactions in notebooks, shopkeepers can simply speak naturally to record purchases, track udhaar, manage customer payments and stay updated on pending dues.

Our goal is simple: **Let shopkeepers manage their khata without having to stop running their shop.**

<p align="center">
  <img src="src/assets/hero.png" alt="DukaanSaathi Preview" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Challenge-DS--03-174B38?style=for-the-badge" />
  <img src="https://img.shields.io/badge/AI-Gnani%20AI-orange?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-blue?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Status-Prototype-success?style=for-the-badge" />
</p>

---

## 📌 The Problem

India's neighbourhood kirana stores still rely heavily on traditional paper-based khata systems to manage customer credit.

Shopkeepers frequently face challenges such as:

- **Forgotten Entries:** Purchases and credit transactions can get missed during busy hours.
- **Untracked Udhaar:** Remembering which customer owes how much becomes difficult.
- **Missed Payment Dates:** Customers promise to pay on specific dates, but tracking every promise manually is time-consuming.
- **Language Barriers:** Many existing digital solutions are not designed around the languages and everyday communication styles of local shopkeepers.
- **Time Constraints:** Shopkeepers cannot afford to spend time navigating complicated applications or typing lengthy transaction details.

Traditional bookkeeping needs a simpler, more accessible alternative.

## 💡 Our Solution

Meet **DukaanSaathi**, a voice-first digital khata that turns natural spoken instructions into structured shop transactions.

Instead of filling out forms, the shopkeeper simply says:

> "Mr. Singh bought 1 kg rice, payment due on 4 December."

DukaanSaathi understands the command, identifies the customer and purchase details, records the payment status and updates the dashboard.

The shopkeeper can focus on customers while DukaanSaathi helps manage the khata.

---

## ✨ Key Features

### 🎙️ 1. Voice-First Transaction Management

- Record purchases using natural voice commands.
- Capture customer names, products, quantities and payment status.
- Set promised payment dates through speech.
- Display live transcription and assistant responses.
- Update transaction records directly through the voice interaction flow.

**Example:**

"Mr Singh bought 1 kg rice, payment due on 4 December."

The transaction is recorded with the customer, product, amount, payment status and due date.

### 📒 2. Digital Customer Ledger

Maintain an organised purchase and payment history for every customer.

- Customer-wise transaction history.
- Total purchases.
- Total payments received.
- Outstanding balance.
- Upcoming payment dates.
- Complete transaction history.

### 💰 3. Smart Udhaar Management

Keep track of pending customer payments.

- Day-wise pending dues.
- Month-wise payment tracking.
- Upcoming payment dates.
- Overdue payment tracking.
- Quick access to customer ledgers.
- Mark individual or outstanding customer balances as paid.

When a customer's outstanding balance becomes zero, they are removed from the active due queue while their transaction history remains available.

### 🔔 4. Payment Reminder Experience

Help shopkeepers follow up on pending payments.

- Generate personalised payment reminders.
- Preview WhatsApp and SMS reminder messages.
- Copy reminder messages.
- View customer payment details before sending reminders.

Reminder sending is demonstrated through the frontend prototype.

### 🌐 5. Multilingual Experience

Designed around the languages used by local shopkeepers.

Supported interface languages:

- English
- हिंदी (Hindi)
- मराठी (Marathi)

The application also demonstrates Hinglish-style voice commands.

**Example:**

"Ramesh ne 2 kilo chawal liya, payment complete."

The assistant interprets the instruction and records the transaction.

### 🔊 6. Gnani AI Voice Integration

DukaanSaathi uses Gnani AI's speech technology for voice interaction.

| Technology | Purpose |
|---|---|
| Gnani Prisma v2.5 | Speech-to-text transcription |
| Gnani Timbre v2.5 | Planned text-to-speech integration |
| Gnani Evon | Potential future language reasoning integration |

**Current voice implementation:**

- Browser records mono WAV audio.
- Audio clips are limited to 25 seconds.
- Recorded audio is sent to a local Express API proxy.
- The proxy forwards audio to Gnani's Prisma REST transcription API.
- The transcription language can be selected as English, Hindi or Marathi.
- The API key stays on the server side.

Timbre and Evon integrations should be considered future integration points unless separately configured and implemented.

### 📊 7. Shop Dashboard

A simple dashboard designed for busy shopkeepers.

- Today's sales.
- Collected payments.
- Pending udhaar.
- Customers with outstanding balances.
- Recent transactions.
- Paid and due indicators.
- Persistent access to the voice assistant.

### 📱 8. One-Hand-Friendly Design

Designed with local shop environments in mind.

- Large, accessible controls.
- Minimal typing.
- Clear visual indicators.
- Simple navigation.
- Mobile-responsive interface.
- Voice-first interaction.

---

## 🗣️ Example Voice Commands

DukaanSaathi is designed to understand natural everyday shop instructions.

| Voice Command | Expected Action |
|---|---|
| "Mr Singh bought 1 kg rice, payment due on 4 December." | Record purchase and mark as due |
| "Ramesh bought 2 kg sugar, payment complete." | Record purchase as paid |
| "Mr Singh ka udhaar clear ho gaya." | Clear eligible outstanding dues |
| "Show Mr Singh's khata." | Open customer ledger |
| "Show today's dues." | Display today's pending payments |
| "Remind Mr Singh to pay." | Open reminder preview |
| "Aaj ka hisaab batao." | Request daily shop summary |

Hindi and Hinglish command examples are also available in the application.

---

## 🏗️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Backend Proxy | Node.js, Express |
| AI Speech Recognition | Gnani Prisma v2.5 |
| AI Speech Synthesis | Gnani Timbre v2.5 (integration target) |
| Language Reasoning | Gnani Evon (future integration target) |
| API Communication | REST API |
| Version Control | Git, GitHub |

---

## ⚙️ System Architecture

DukaanSaathi separates browser-based voice recording from authenticated speech recognition.

```text
             SHOPKEEPER
                  |
                  |
           Voice Command
                  |
                  v
          REACT FRONTEND
                  |
          Browser Microphone
                  |
          Mono WAV Recording
                  |
                  v
          EXPRESS API PROXY
                  |
          Server-side API Key
                  |
                  v
           GNANI AI PRISMA
                  |
           Speech Transcription
                  |
                  v
          COMMAND PROCESSING
                  |
                  v
          TRANSACTION UPDATE
                  |
             DASHBOARD
                  |
       Customer Ledger / Dues
```

### Security Considerations

- Gnani API credentials are stored in server-side environment variables.
- The API key is never exposed through a `VITE_` environment variable.
- The browser communicates with the local Express proxy.
- The Express proxy authenticates requests to Gnani using `X-API-Key-ID`.
- Environment files containing secrets must never be committed to GitHub.

---

## 🚀 Getting Started

Follow these instructions to run DukaanSaathi locally.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- A modern web browser with microphone support
- A Gnani AI API key for actual speech transcription

### 1. Clone the repository

```bash
git clone https://github.com/Aarya-Chaudhari/DukaanSaathi.git

cd DukaanSaathi
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Get your API key from the [Gnani AI Dashboard](https://app.gnani.ai/voice).

Copy the example environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

Open `.env` and configure:

```env
GNANI_API_KEY=your_gnani_api_key
```

Do not add a `VITE_` prefix.

Never commit your `.env` file.

### 4. Start the application

```bash
npm run dev
```

This starts the Vite frontend and the local Express API proxy using the project's development setup.

### 5. Open the application

Open the Vite development URL:

```text
http://localhost:5173
```

Allow microphone access when prompted.

### 6. Test voice interaction

1. Select English, Hindi or Marathi.
2. Tap the microphone.
3. Speak a transaction command.
4. Tap the microphone again to submit the recording.
5. Wait for Gnani Prisma to transcribe the audio.
6. Review the resulting transcript and transaction processing.

**Note:** Actual speech transcription requires a valid Gnani API key. Without it, the application displays a configuration error. The built-in demo commands remain available.

---

## 🔐 Environment Variables

| Variable | Description |
|---|---|
| `GNANI_API_KEY` | Server-side Gnani API credential |

The `.env` file should remain local and must not be pushed to the public repository.

---

## 📁 Project Structure

```text
DukaanSaathi/
│
├── public/
│   ├── favicon.svg
│   └── icons.svg
│
├── server/
│   └── index.mjs
│
├── src/
│   ├── assets/
│   │
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts
```

---

## 🧪 Demo and Prototype Limitations

DukaanSaathi is currently a prototype demonstrating the voice-first digital khata experience.

The following distinctions are important:

- Actual Gnani Prisma transcription requires a configured API key and a running server proxy.
- The application does not claim real-time speech recognition when the recording has not been submitted.
- Demo commands are available independently of the Gnani API.
- Payment collection is a simulated interface and does not initiate real UPI transactions.
- WhatsApp and SMS reminders are previews or simulated actions, not actual message delivery.
- The current local Express proxy is designed for local development. Production deployment requires a separately configured secure backend or serverless API.
- Customer and transaction persistence depends on the application's configured frontend storage implementation.

---

## 🔮 Future Enhancements

Our vision for DukaanSaathi goes beyond replacing traditional notebooks.

Potential future improvements include:

- Full Gnani AI multilingual voice assistant with speech responses.
- Natural conversational transaction management.
- Automated WhatsApp and SMS payment reminders.
- Secure UPI payment integration and payment verification.
- Customer payment behaviour insights.
- Daily and monthly voice-based business summaries.
- Offline-first transaction recording with synchronisation.
- Multiple shop and staff management.
- More Indian regional languages.
- Secure cloud-based data synchronisation.

---

## 🌱 Why DukaanSaathi?

Technology should adapt to people, not force people to adapt to technology.

Millions of local businesses operate through trust, familiarity and personal relationships. DukaanSaathi aims to bring the simplicity of natural conversation into everyday bookkeeping.

We believe digital transformation should be accessible to the shopkeeper who has never needed to type a complicated form to run a successful business.

**Less typing. Less paperwork. More time for your customers.**

---

## 📚 References

- [Gnani AI Dashboard](https://app.gnani.ai/voice)
- [Gnani REST Speech-to-Text API](https://docs.gnani.ai/api/STT/speech-to-text)
- [Gnani Prisma v2.5 Documentation](https://docs.gnani.ai/api/STT/models/prisma-v2-5)
