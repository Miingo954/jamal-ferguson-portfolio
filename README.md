# Jamal Ferguson Portfolio

My personal developer portfolio, built to showcase the projects I have created, the technologies I use, and the way I approach front-end development. The experience combines a responsive project showcase with playful interactions and an AI-powered portfolio guide named Little Jam.

## Features

- Responsive project showcase with desktop and mobile previews
- Project filtering by original work, clones, and client projects
- Detailed case studies for selected projects
- Light and dark themes
- Interactive, draggable Little Jam mascot
- Little Jam AI assistant with hosted and bring-your-own-AI modes
- Accessible contact form and keyboard-friendly controls
- Redux Toolkit state management

## Built With

- Next.js
- React
- TypeScript
- Redux Toolkit
- Tailwind CSS
- OpenAI Responses API
- TensorPass AI Connect

## Requirements

- Node.js 20.9 or newer
- npm

## Installation

Clone the repository and install the dependencies:

```bash
git clone https://github.com/Miingo954/jamal-ferguson-portfolio.git
cd jamal-ferguson-portfolio
npm install
```

## Environment Setup

Little Jam’s default hosted mode requires an OpenAI API key. For that mode, create a `.env.local` file in the project root:

```env
OPENAI_API_KEY=your_openai_api_key
```

The portfolio and **Use your own AI** mode do not need this key. Keep it server-side.

### Little Jam — use your own AI

1. Open Little Jam and select **Use your own AI**.
2. Select **Connect your AI** and complete the connection in AI Connect's official picker (AI Wallet or an available web account).
3. Ask about Jamal's projects, skills, or experience. Text streams into the existing Little Jam interface.
4. Use **Stop**, **New chat**, or **Disconnect** to control the conversation. Switch back to **Little Jam** for the original hosted mode.

The optional public site key enables additional TensorPass account and site features. Generate your own key following the [official site-key guide](https://tensorpass.app/docs/quickstart/site-key); do not use an API key here.

```env
NEXT_PUBLIC_TENSORPASS_SITE_KEY=tpk_your_site_key
```

AI Wallet or OpenRouter can be used without a site key. The SDK may log a missing site-key warning until one is configured. Restart development (or rebuild for deployment) after setting the public key.

#### Architecture

- `app/components/LittleJamChat.tsx`: existing mascot and hosted chat, with a mode selector and lazy-loaded client-only wallet component.
- `app/components/LittleJamWalletChat.tsx`: published AI Connect SDK's `AiConnectProvider`, official connection UI and `useAiChat` hook. It reuses the browser client and renders streamed, plain-text answers in the portfolio's own UI.
- `app/lib/little-jam-context.ts`: existing public portfolio facts and assistant instructions, shared by both providers.
- `app/api/little-jam/route.ts`: unchanged hosted OpenAI request flow, with the shared prompt imported.

The hosted and visitor-powered modes keep independent conversations. Wallet-mode questions are sent through AI Connect, never to the hosted API. The mode does not receive Jamal's API key, send private portfolio data, or expose tools. The SDK manages account connection and may retain conversation state for the tab. The visitor must choose their AI account and observe its usage limits and terms. Output is rendered as plain text; the SDK's question guard caps length and scopes answers to the public portfolio.

See [AI Connect's React documentation](https://tensorpass.app/docs/quickstart/react) and [Next.js quickstart](https://tensorpass.app/docs/quickstart/nextjs).

## Run Locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npx tsc --noEmit
```

## Browser tests

```bash
npx playwright install chromium
npm run test:e2e
```

Tests cover the no-wallet connection flow, mode switching, separate messages,
streamed wallet answers using an injected test wallet, and disconnect. The
hosted API is mocked, so running tests needs no AI credentials or paid credits.
For an end-to-end real-provider check, connect your configured AI Wallet in a
normal browser and try both modes before deploying.

## Author

Jamal Ferguson — front-end developer based in Northern California.
