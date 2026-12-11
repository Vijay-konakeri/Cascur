# Cascur

Cascur is a browser-based AI chat assistant built to make everyday conversations, file-based questions, and creative tasks feel natural in one place. The project is an evolving foundation for a more capable personal assistant: it already includes chat history, streaming responses, basic conversation memory, file uploads, and image generation, with a roadmap for stronger retrieval, tools, multimodal interaction, and production-grade reliability.

> **Project status:** This repository contains the current web application and an aspirational roadmap. Features in the roadmap are goals, not claims about functionality that is already implemented.

## What Cascur is for

The goal is to create an advanced assistant that can:

- Hold useful, multi-turn conversations and respond as the user types a natural-language request.
- Help with explanations, writing, brainstorming, and programming questions.
- Work with user-provided files as part of a conversation.
- Create images from text prompts.
- Keep conversations organized so users can return to previous work.
- Grow into a trustworthy, multimodal assistant that can retrieve information, use approved tools, and explain where its answers came from.

## Current features

- **AI chat:** Sends prompts to the Puter AI chat API. The configured model is `claude-sonnet-4`; responses stream by default.
- **Conversation controls:** Start a new chat, select saved conversations, rename or delete a chat, edit a previous user message, and stop a response while it is generating.
- **Chat history:** Conversation records are saved through Puter's key-value storage when that service is available. Chat titles are generated from the conversation, with a local fallback when AI title generation is unavailable.
- **Basic memory:** Recent conversation context and a small set of extracted profile details are maintained in browser `localStorage` under `cascur-memory`. Users can clear this memory from the app. This is a lightweight prototype, not a fully configurable or account-isolated memory service.
- **File attachments:** Select or drag a supported file into the composer. Files are uploaded to Puter's filesystem with progress feedback and can be sent with a question. The current implementation passes uploaded file references to the AI request; it does not implement a dedicated document index, vector database, or citation-backed retrieval pipeline.
- **Image generation:** Use the `/image` command followed by a description, for example `/image a quiet cabin beside a lake at sunrise`. Image generation uses Puter's `txt2img` API and the `gpt-image-1` model.
- **Readable responses:** Assistant messages support Markdown, GitHub-flavored Markdown, and highlighted code blocks. The interface also includes code copying and message text-to-speech support.
- **Responsive interface:** Mobile and desktop layouts, a collapsible chat sidebar, and a light/dark theme toggle.
- **Authentication:** The app uses Puter sign-in when the Puter SDK is available.

### File types accepted by the current composer

The file picker lists PDF, Word, text, Rich Text, PowerPoint, Excel/CSV, ZIP/RAR, JSON, HTML, CSS, JavaScript, and TypeScript files. Actual processing depends on what the Puter file and AI services support; an upload is not a guarantee that every file format can be interpreted successfully.

## How a conversation works today

1. A user signs in with Puter when authentication is available.
2. The user sends a text prompt, attaches a file, or enters an `/image` prompt.
3. Regular chat and file questions are sent to Puter's AI service. Streaming is enabled by default for regular chat.
4. Conversations are saved through Puter's key-value store, while basic memory is saved separately in the browser's local storage.
5. Image prompts use Puter's image-generation API rather than the regular chat response flow.

The app loads the Puter SDK from the script tag in `index.html`. There is no application server or separate backend configuration in this repository at present.

## Technology

- React 18 and TypeScript
- Vite
- Tailwind CSS
- Puter.js for authentication, AI requests, file storage, and chat storage
- `react-markdown`, `remark-gfm`, and `rehype-highlight` for message rendering
- Lucide icons

## Run locally

### Requirements

- Node.js and npm
- A browser with internet access for the Puter SDK and its services

### Install and start

```bash
npm install
npm run dev
```

Vite prints a local development URL after the server starts. Open that URL in a browser. Authentication, AI responses, file uploads, and saved chat history rely on the Puter SDK and may require a signed-in Puter account and availability of Puter's services.

### Build and lint

```bash
npm run build
npm run lint
```

`npm run build` runs the TypeScript compiler and creates a production build in `dist/`. `npm run preview` serves that build locally for a production-style check.

## Project layout

```text
src/
  components/   Chat interface, composer, sidebar, login, and message UI
  hooks/        Chat orchestration, conversation storage, and basic memory
  types/        Message, conversation, and Puter SDK types
  utils/        File upload helpers and shared utilities
  App.tsx       Application state and top-level layout
  main.tsx      React entry point
public/         Static assets and site metadata files
index.html      App shell and Puter SDK script
```

## Advanced chatbot roadmap

The following capabilities describe where Cascur should go next. They are **planned product goals** and are not implemented end-to-end in the current repository.

### 1. Reliable, configurable AI backend

- Move provider selection and model settings into an explicit configuration layer.
- Support more than one model provider, with safe fallbacks and clear provider errors.
- Keep provider credentials and privileged operations on a trusted server, never in browser code.
- Add retry limits, request timeouts, cancellation, rate limits, and user-friendly error states.
- Allow users to choose response preferences such as concise answers, detailed explanations, or coding help.

### 2. Knowledge-grounded document assistant

- Extract text from supported documents, split it into searchable sections, and index it for retrieval.
- Use retrieval-augmented generation (RAG) to find relevant passages before answering.
- Cite the source file and relevant page or section in answers, and let users inspect the cited evidence.
- Support a user's own knowledge base with upload, replacement, and deletion controls.
- Clearly say when the available sources do not contain enough information instead of inventing an answer.

### 3. Useful, permissioned tools

- Add optional tools such as web search, calculators, and structured data analysis.
- Let the assistant explain which tool it wants to use and why.
- Require user confirmation before consequential actions, external sharing, or changes to user data.
- Show tool activity and results in the conversation, with sensible timeouts and failure handling.

### 4. More natural multimodal conversations

- Add speech-to-text input and more complete voice conversations.
- Explore image understanding and question-answering about user-provided images.
- Improve document support with previews, extraction status, and clear per-format limits.
- Keep accessible keyboard controls, captions, and non-audio alternatives for all voice features.

### 5. User-controlled personalization

- Give users clear controls to inspect, edit, disable, and delete saved memories.
- Separate memory by account and conversation, and explain what is saved and where.
- Let users opt out of using past chats as context.
- Add conversation search, pinning, export, and organization tools.

### 6. Production readiness and trust

- Add focused tests for chat, memory, uploads, streaming, and error scenarios.
- Improve accessibility, responsive behavior, loading states, and empty states.
- Establish privacy and data-retention policies that match the actual storage implementation.
- Add monitoring for reliability and latency without logging sensitive conversation content unnecessarily.
- Document supported file sizes, model limits, deployment steps, and known limitations.

## Guiding principles

1. **Be clear:** distinguish AI-generated suggestions from verified information and show meaningful errors.
2. **Be grounded:** prefer answers supported by the user's prompt or retrieved sources; cite evidence when retrieval is added.
3. **Respect user control:** make storage, memory, and tool use understandable and reversible.
4. **Build safely:** validate uploads, protect credentials, minimize retained data, and ask before consequential actions.
5. **Improve incrementally:** ship and test features in small steps rather than presenting roadmap goals as existing capabilities.

## Contributing

Contributions and ideas are welcome. Before proposing a new AI capability, please identify whether it is part of the current application or a roadmap item, and include the expected user behavior, limitations, and tests where applicable.
