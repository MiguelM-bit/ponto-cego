# GiveMeAIdeia - AI Agent Guide

## 🎯 Project Overview

**GiveMeAIdeia** is a minimal MVP social platform for sharing short ideas with tags. It features a global feed, idea creation (max 200 chars), tag-based filtering, and like functionality. The project uses mock in-memory data with optimistic UI updates for a responsive user experience.

### Tech Stack
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui basics (Card, Button, Input, Badge)
- **Icons**: Lucide React
- **State Management**: React hooks (custom `useIdeas` hook)
- **Backend**: Mock data (ready for Supabase integration in Phase 2)

## 🏗️ Architecture & Key Decisions

### Core Principles
1. **No External State Libraries**: Uses React `useState` in a custom hook to avoid Redux/Zustand complexity
2. **Mock Data Layer**: In-memory array in `/lib/mock-data.ts` for easy backend migration
3. **Optimistic UI**: All actions (create, like) update instantly with no loading states
4. **Client-Side Filtering**: Tag filtering happens in the hook, no server calls
5. **Functional Components Only**: All components are functional with proper TypeScript types

### Component Architecture
- **Page Components** (`/app`): Entry points, use the `useIdeas` hook
- **UI Components** (`/components`): Reusable, presentational, receive props for state/callbacks
- **Custom Hook** (`/hooks/useIdeas.ts`): Single source of truth for app state and logic
- **Data Layer** (`/lib`): Mock data, utilities, and Supabase client setup

## 📁 Project Structure

```
give-me-aideia/
├── app/
│   ├── layout.tsx          # Root layout with Navbar
│   ├── page.tsx            # Global feed
│   ├── globals.css         # Tailwind base styles
│   └── tag/[tag]/
│       └── page.tsx        # Tag-filtered feed
├── components/
│   ├── Navbar.tsx          # Sticky app header
│   ├── IdeaCard.tsx        # Displays single idea
│   ├── TagBadge.tsx        # Clickable tag badge
│   ├── LikeButton.tsx      # Like toggle button
│   └── CreateIdea.tsx      # Create idea form
├── hooks/
│   └── useIdeas.ts         # State hook (ideas, createIdea, likeIdea, filterByTag)
├── lib/
│   ├── mock-data.ts        # Idea type + ~15 sample ideas
│   ├── utils.ts            # Helpers (formatRelativeTime, parseTags, truncateText)
│   └── supabase.ts         # Supabase client setup (prep-only)
├── package.json
├── tsconfig.json
├── next.config.ts
└── AGENTS.md              # This file
```

## 🚀 Quick Start

### Installation
```bash
cd give-me-aideia
npm install
```

### Development
```bash
npm run dev
```
Opens `http://localhost:3000/` by default.

### Build & Deploy
```bash
npm run build
npm start
```

### Type Checking
```bash
npm run type-check
# or
tsc --noEmit
```

## 🎨 UI/UX

- **Navbar**: Sticky top bar with app name "💡 GiveMeAIdeia"
- **Feed**: Centered column layout (~600px max-width) with bordered cards
- **IdeaCard**: Shows username, timestamp (relative), content, tags, like button
- **CreateIdea**: Form with textarea (200-char limit), tag input, submit/clear buttons
- **Tags**: Clickable badges that link to `/tag/[tag]` for filtering
- **Responsive**: Mobile-first design, works on all screen sizes

## 🔌 Core Features Explained

### 1. Global Feed (`/app/page.tsx`)
- Displays all ideas from the `useIdeas` hook
- Each idea rendered via `IdeaCard` component
- New ideas appear at the top (optimistic update)
- Like counts update instantly

### 2. Create Idea (`CreateIdea.tsx`)
- Textarea with live character counter (max 200 chars)
- Tag input (comma-separated or #tag format parsed by `parseTags()`)
- Submit button disabled until content is entered
- Clear button resets both fields
- Calls `createIdea(content, tags)` from hook on submit

### 3. Tag Filtering (`/app/tag/[tag]/page.tsx`)
- Navigates to `/tag/[tag]` when tag badge clicked
- Calls `filterByTag(tag)` to filter ideas client-side
- Shows tag header with idea count
- "Back to Feed" link returns to global feed
- Empty state if no ideas with that tag

### 4. Likes (`LikeButton.tsx`)
- Heart icon (filled = liked, outline = not liked)
- Clicking toggles like state and updates count
- Immediate UI feedback (optimistic)
- Calls `likeIdea(ideaId)` from hook

### 5. Mock Data
- Located in `/lib/mock-data.ts`
- ~15 sample ideas with realistic data
- Timestamps distributed over past week
- Diverse tags (ai, dev, design, productivity, etc.)
- Easy to expand or replace with Supabase queries

## 🧠 Hook Deep Dive: `useIdeas`

```typescript
const { ideas, likedIdeaIds, createIdea, likeIdea, filterByTag } = useIdeas();
```

### State
- `ideas: Idea[]` – All ideas (sorted newest first)
- `likedIdeaIds: Set<string>` – User's liked idea IDs

### Functions
- `createIdea(content, tags)` – Add new idea, update state optimistically
- `likeIdea(ideaId)` – Toggle like, increment/decrement idea.likes
- `filterByTag(tag)` – Return ideas filtered by tag, or all if tag is null

### Design Pattern
- No async/server calls (mock data only)
- State updates are immediate (optimistic UI)
- Callbacks use `useCallback` for performance
- Returns object with all necessary state and functions

## 🛠️ Common Tasks

### Add a New Component
1. Create `/components/MyComponent.tsx` as a functional component
2. Add TypeScript interface for props
3. Use Tailwind classes for styling
4. Export and import where needed
5. Keep components presentational (receive state via props)

### Extend the Hook
1. Add new state to `useIdeas.ts` with `useState`
2. Add new function that updates state
3. Export new function in return object
4. Use in pages/components

### Add a New Tag
Just use it in the `tags` array of any idea in `mock-data.ts`. Tags are extracted dynamically from ideas.

### Modify UI Style
- Edit Tailwind classes directly in component JSX
- Add custom styles to `/app/globals.css` if reusable
- Use the `cn()` utility for conditional class combinations

### Parse Tags Differently
Edit `parseTags()` in `/lib/utils.ts` to change tag parsing logic (currently handles comma-separated and #tag format).

## 📊 Data Types

### Idea
```typescript
interface Idea {
  id: string;                // Unique identifier
  content: string;           // Max 200 characters
  username: string;          // Author name (mocked)
  tags: string[];            // Array of tag strings
  likes: number;             // Like count
  created_at: Date;          // Creation timestamp
}
```

## 🔐 Environment Variables

Currently not required for MVP (using mock data). Preparation for Phase 2:

```env
# .env.local (optional, leave empty for MVP)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

## 🚫 Limitations & Known Issues

- **No Persistence**: Ideas are lost on page reload (in-memory only)
- **No Authentication**: All users share the same session
- **No Backend**: Mock data only, ready for Supabase integration
- **Limited Search**: Only tag-based filtering available
- **No Infinite Scroll**: Fixed set of mock ideas (~15), can add pagination later

## 🔄 Migration Path to Supabase (Phase 2)

1. **Create Supabase Tables**:
   - `ideas` (id, content, username, tags, likes, created_at)
   - `likes` (user_id, idea_id) – for user-specific likes

2. **Update `useIdeas.ts`**:
   - Replace mock data initialization with `supabase.from('ideas').select('*')`
   - Add real-time subscriptions for live updates
   - Persist likes to `likes` table

3. **Add Authentication**:
   - Implement Supabase Auth for user accounts
   - Replace hardcoded username with `auth.user.email`

4. **Deploy**:
   - Set env vars on hosting platform
   - Test live Supabase connection

## 💡 Tips for Future Development

1. **Performance**: Use React DevTools Profiler to identify re-render bottlenecks
2. **Testing**: Add Jest + React Testing Library tests for components and hooks
3. **Accessibility**: Add `aria-labels` and keyboard navigation
4. **Mobile**: Test on mobile devices, ensure touch targets are ≥44px
5. **Analytics**: Track feature usage to inform future development
6. **Error Handling**: Add error boundaries and toast notifications for failures

## 📚 Useful Links

- [Next.js Docs](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Lucide Icons](https://lucide.dev/)
- [Supabase Docs](https://supabase.com/docs) (for Phase 2)

## 🤝 Contributing

When modifying this codebase:
1. Follow the existing component structure (props-based, functional)
2. Keep types strict (no `any`)
3. Update this AGENTS.md if you add new patterns or major features
4. Test interactions manually (feed, create, like, filter)
5. Ensure TypeScript builds without errors

---

**Last Updated**: April 22, 2026
**Status**: MVP Ready
