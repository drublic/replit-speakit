# Speakit Design Guidelines

## Design Approach: Hybrid Reference + System

**Primary References:**
- **Reader Interface:** Medium, Pocket (distraction-free reading)
- **Landing Page:** Notion (clean productivity aesthetic)
- **Controls:** Spotify (familiar audio controls)

**Supporting System:** Material Design principles for consistency

**Key Principle:** Bifurcated design - engaging landing page, invisible reader interface

---

## Color Palette

### Landing Page
- **Primary Brand:** 249 100% 63% (vibrant coral-orange for energy and speaking)
- **Primary Dark:** 249 95% 48% (deeper coral for contrast)
- **Background Light:** 0 0% 99%
- **Background Dark:** 222 47% 11%
- **Text Light Mode:** 222 47% 11%
- **Text Dark Mode:** 0 0% 98%

### Reader Interface (Minimal)
- **Highlight Color:** 45 100% 51% (warm yellow for spoken word)
- **Highlight Background:** 45 100% 90% (subtle yellow tint)
- **Reader Background Light:** 0 0% 100% (pure white)
- **Reader Background Dark:** 220 18% 16% (soft dark gray)
- **Reader Text Light:** 0 0% 13% (near black, optimal readability)
- **Reader Text Dark:** 0 0% 92% (soft white)
- **Controls Background:** 0 0% 96% (light gray for control bar)
- **Controls Dark:** 220 18% 20%

---

## Typography

**Font Families:**
- **Headings:** Inter (via Google Fonts) - clean, modern, professional
- **Body/Reader:** Georgia (system font) - optimal reading serif
- **UI Elements:** Inter

**Scale:**
- **Landing Hero:** text-5xl md:text-6xl font-bold
- **Landing Subhead:** text-xl md:text-2xl font-normal
- **Reader Body:** text-lg md:text-xl leading-relaxed (Georgia)
- **Controls/Labels:** text-sm font-medium
- **Buttons:** text-base font-semibold

---

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16, 20, 24

**Landing Page Structure:**
- Container: max-w-6xl mx-auto
- Section padding: py-16 md:py-24
- Component gaps: gap-8 md:gap-12

**Reader Interface:**
- Content max-width: max-w-3xl mx-auto (optimal reading line length)
- Side padding: px-6 md:px-8
- Vertical rhythm: space-y-6
- Controls: fixed bottom bar, full-width

---

## Component Library

### Landing Page Components

**Hero Section:**
- Full-width gradient background (coral to orange, subtle)
- Centered content with hero image showing person reading/listening
- Primary CTA (coral button): "Start Listening"
- Secondary CTA (outline): "Upload PDF"
- Trust indicator: "Join 10,000+ readers"

**Input Section:**
- Two-column grid on desktop (URL input | PDF upload)
- Large input field with icon prefix
- Drag-and-drop PDF zone with visual feedback
- Clear labels and helper text

**Features Grid:**
- 3-column grid (desktop), single column (mobile)
- Icon + Title + Description cards
- Icons: Heroicons (volume, lightning-bolt, sparkles, bookmark)
- Subtle shadow on cards: shadow-sm hover:shadow-md

**Authentication Bar:**
- Top-right navigation
- "Log In" text button
- "Sign Up" primary button (coral)

### Reader Interface Components

**Text Display:**
- Clean typography with generous line-height (1.8)
- Current word highlight: font-semibold with yellow background
- Smooth scroll behavior
- No visual chrome - just text

**Playback Control Bar (Fixed Bottom):**
- Frosted glass effect: backdrop-blur-md bg-white/90
- Horizontal layout: [Voice Dropdown | Speed Selector | Play/Pause | Progress Slider]
- Large, touch-friendly buttons (min 44px)
- Progress bar: full-width slider with time markers
- Controls: rounded-full buttons with icons only

**Summarize Button:**
- Floating action button (FAB) in bottom-right
- Coral background with sparkles icon
- Shows modal/drawer with summary text

**Voice & Speed Controls:**
- Clean dropdown menus with custom styling
- Voice: Avatar icons + names
- Speed: 0.5x, 0.75x, 1x, 1.25x, 1.5x, 2x options

### Progress Visualization
- Linear progress bar at very top of reader (2px height)
- Fills from left to right as reading progresses
- Coral color matching brand

---

## Responsive Behavior

**Breakpoints:**
- Mobile: base (< 768px)
- Tablet: md (768px - 1024px)
- Desktop: lg (1024px+)

**Mobile Adaptations:**
- Stack landing page columns
- Reduce hero text sizes
- Control bar: vertical compact layout or scrollable horizontal
- Hide secondary UI elements (word count, reading time estimates)

---

## Images

**Hero Image:**
- Full-width, positioned right side of hero section
- Shows: Person with headphones reading on tablet/phone (aspirational, diverse)
- Style: Modern, clean photography with soft lighting
- Placement: 50% width on desktop, full-width on mobile

**Feature Icons:**
- Use Heroicons throughout for consistency
- Size: w-12 h-12 for feature cards
- Color: Coral primary on light backgrounds

**No additional images needed** - keep focus on functionality

---

## Interaction States

**Buttons:**
- Primary (coral): hover:brightness-110 active:scale-95
- Outline: border-2 hover:bg-coral-50 backdrop-blur-sm (when on images)

**Input Fields:**
- Focus: ring-2 ring-coral-400
- Error: border-red-500 ring-red-200

**Reader Highlighting:**
- Transition: 150ms ease for smooth word changes
- No animations on scroll - instant, precise

---

## Accessibility Features

- Maintain WCAG AA contrast ratios (4.5:1 for body text)
- Focus indicators on all interactive elements
- Screen reader labels for icon-only buttons
- Keyboard shortcuts noted in UI (spacebar for play/pause)
- Dark mode toggle in settings menu (top-right)

---

**Critical Constraint:** The reader interface must disappear - users should only see text and minimal controls. No headers, footers, or navigation in reading mode. Everything serves the singular purpose of effortless listening.