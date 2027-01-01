<h1 align="center">
  <img src="frontend/public/Syncode.svg" alt="Syncode" width="360">
</h1>

<p align="center">
  <b>Find teammates for your next hackathon or project.</b>
</p>

<p align="center">
  <a href="https://sync0de.vercel.app/"><b>Try it live</b></a>
  &nbsp;|&nbsp;
  <a href="#be-your-colleges-rep">Be a rep</a>
  &nbsp;|&nbsp;
  <a href="#how-it-works">How it works</a>
  &nbsp;|&nbsp;
  <a href="#run-it-locally">Run it locally</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-155dfc?style=flat-square&labelColor=030712&logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-7-155dfc?style=flat-square&labelColor=030712&logo=typescript&logoColor=white" alt="TypeScript 7">
  <img src="https://img.shields.io/badge/Vite-8-155dfc?style=flat-square&labelColor=030712&logo=vite&logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-155dfc?style=flat-square&labelColor=030712&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Supabase-backend-e7000b?style=flat-square&labelColor=030712&logo=supabase&logoColor=white" alt="Supabase backend">
</p>

---

## Why Syncode

A hackathon or a big project needs a team. Doing it all alone is no fun, and finding the right people is the hard part.

Out there, someone needs a teammate right now. Syncode helps you find each other.

- **Find teammates** for your own idea, project or hackathon proposal.
- **Join a team** working on something that excites you.
- **Grow** by building with new people, and get better at communicating and networking along the way.
- **Stay in the loop.** Events added by college reps show you what's coming up.

## Be your college's rep

Hackathon links often get buried in class groups, and good chances slip by. Syncode keeps them in one place: open the filter and switch on **Events** to see what's open, what's closing soon and the official link. Add **From your college** to see only yours.

Each college's events are added by its **rep**. That could be you.

- **Add your college's hackathons** with one short form. Your name shows on each one.
- **Help your classmates** hear about them before registration closes.
- **Keep the list fresh.** Delete anything that's wrong. Finished events drop off by themselves.

A new rep's first few events are checked before everyone sees them.

**[Ask to be your college's rep →](https://github.com/kiratog/Syncode/issues/new)** Send your Syncode username and college name. Please don't post your email or phone number there.

> Coming next: **Find a team** straight from an event.

## How it works

```mermaid
flowchart LR
    subgraph have["You have an idea"]
        post["Post it"] --> see["See who's interested"]
    end
    subgraph want["You want a team"]
        browse["Browse the feed"] --> tap["Tap Interested"]
    end
    see --> accept["Author accepts"]
    tap --> accept
    accept --> chat["Chat in private"]
    chat --> build["Build together"]

    classDef red fill:transparent,stroke:#e7000b,stroke-width:1.5px
    classDef blue fill:transparent,stroke:#155dfc,stroke-width:1.5px
    classDef goal fill:#e7000b,stroke:#e7000b,color:#ffffff
    class post,see,accept,chat red
    class browse,tap blue
    class build goal
    style have fill:transparent,stroke:#e7000b
    style want fill:transparent,stroke:#155dfc
```

When the author accepts you, a private chat opens. Talk it through there, plan it out and build.

## Features

| Feature | What you can do |
|---|---|
| **Feed** | Go through posts one at a time. Like, comment, follow the author or tap **Interested**. |
| **Filter** | Narrow the feed to your college, to people you follow, or both. Switch on **Events** to see events instead of posts. |
| **Events** | See hackathons added by college reps, with the deadline, date, place and official link. |
| **Posts** | Share a headline, a description, the skills you need and an optional picture. |
| **Requests** | See who's interested in your post, then accept or reject. |
| **Chat** | Talk one to one, with messages arriving live. |
| **Search** | Find people by name, username or college. |
| **Profile** | Show your photo, bio, college and links. Pin your best posts. |
| **Sign in** | Use a username and password, or Google. |
| **Light and dark** | The app follows your device setting. |

## Tech stack

| Part | Built with |
|---|---|
| Front end | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Icons |
| Back end | Supabase: Auth, Postgres with row-level security, Storage, Realtime, Edge Functions |
| Hosting | Vercel |

## Run it locally

You need Node.js 22.12 or newer and a Supabase project.

```bash
git clone https://github.com/kiratog/Syncode.git
cd Syncode/frontend
npm install
```

Create `frontend/.env.local`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Then start the app and open the address it prints:

```bash
npm run dev
```

> [!NOTE]
> The database setup isn't in this repo yet. Your Supabase project needs the tables, security rules, database functions, the `login` Edge Function, the `avatars` and `thumbnails` storage buckets, and Google sign-in turned on. Put only the publishable key in the front end, never the secret or `service_role` key.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server |
| `npm run build` | Type-checks and builds for production |
| `npm run lint` | Checks the code with Oxlint |
| `npm run preview` | Serves the production build |

## Project layout

```text
frontend/
├── public/                  logo
└── src/
    ├── components/
    │   ├── auth/            guest page, sign up, log in
    │   ├── layout/          nav bar, feed, new post, events
    │   └── profile_layout/  profile, edit, requests, inbox, chat, search
    ├── lib/supabase.ts      Supabase client
    ├── App.tsx              screens and navigation
    └── main.tsx             entry point
```

---

<p align="center">
  Built by <a href="https://github.com/kiratog">kiratog</a>. Your next teammate is one post away.
</p>