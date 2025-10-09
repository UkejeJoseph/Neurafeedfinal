# NeuraFeed Design Guidelines

## Design Approach

**Selected Approach**: Custom Dashboard Design inspired by modern analytics platforms (Linear's typography + Material Design's data visualization + dark-first aesthetic)

**Design Principles**:
- Real-time data clarity with live visual feedback
- Professional analytics dashboard aesthetic
- Token gamification integrated seamlessly
- Dark-mode optimized with strategic accent colors

## Core Design Elements

### A. Color Palette

**Dark Mode Primary** (default):
- Background: `220 13% 9%` (deep charcoal)
- Surface/Cards: `220 13% 13%` (elevated dark gray)
- Text Primary: `0 0% 95%`
- Text Secondary: `220 9% 65%`

**Accent Colors**:
- Primary (Sentiment): `217 91% 60%` (vibrant blue)
- Success (Positive): `142 76% 45%` (emerald green)
- Warning (Neutral): `45 93% 58%` (amber)
- Error (Negative): `0 72% 58%` (coral red)
- Token Purple: `271 91% 65%` (vivid purple)

**Chart Palette**:
- Line charts: Blue gradient `217 91% 60%` to `271 91% 65%`
- Pie segments: Green, Blue, Purple, Amber, Red

### B. Typography

**Font Stack**: 
- Primary: 'Inter', system-ui, sans-serif (via Google Fonts CDN)
- Monospace (metrics): 'JetBrains Mono', monospace

**Scale**:
- Hero/Dashboard Title: text-3xl font-bold
- Section Headers: text-xl font-semibold
- Metric Values: text-2xl font-bold (monospace for numbers)
- Metric Labels: text-sm font-medium text-gray-400
- Body/Cards: text-base
- Secondary/Timestamps: text-xs text-gray-500

### C. Layout System

**Spacing Primitives**: Tailwind units of 2, 4, 8, 12, 16
- Card padding: `p-6`
- Section gaps: `gap-4` (mobile), `gap-6` (desktop)
- Container margins: `mx-4 md:mx-8`
- Vertical rhythm: `space-y-6` for sections

**Grid Structure**:
- Metrics: `grid-cols-1 md:grid-cols-2 lg:grid-cols-4`
- Charts: `grid-cols-1 lg:grid-cols-2`
- Max container width: `max-w-7xl mx-auto`

### D. Component Library

**Metric Cards**:
- Glass-morphism effect with subtle borders
- Gradient accent bar on top or left edge
- Icon (emoji) + label + large value display
- Hover: subtle scale transform `hover:scale-105 transition-all duration-200`
- Shadow: `shadow-lg shadow-black/20`

**Live Feedback Stream Cards**:
- Compact design: `bg-gray-800 rounded-xl p-4`
- Sentiment badge (pill shape, color-coded)
- Timestamp in corner `text-xs text-gray-500`
- Scrollable container: `overflow-y-auto h-80`

**Charts (Recharts)**:
- Sentiment Trend: Line chart with gradient fill, responsive container 300px height
- Emotion Breakdown: Donut/Pie chart with labeled segments
- Grid lines: subtle `stroke-gray-700`
- Tooltip: dark background with white text

**Buttons**:
- Primary: `bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium`
- Secondary (Admin): `bg-purple-600 hover:bg-purple-700`
- Icon buttons: `p-2 rounded-lg hover:bg-gray-800`

**Token Display**:
- Prominent 🪙 emoji icon
- Purple gradient background card
- Large bold number display
- Label "Total Tokens Issued" below

**Live Indicator**:
- Pulsing red dot with animation: `animate-pulse bg-red-500 w-2 h-2 rounded-full`
- "Live" text beside it in small caps

### E. Page Layouts

**Dashboard Structure**:
1. **Header Bar** (`sticky top-0 bg-gray-900/95 backdrop-blur-sm z-50 p-4`):
   - NeuraFeed logo + "Dashboard" title
   - Dark mode toggle (moon/sun icon)
   - Live status indicator

2. **Metrics Grid** (4 cards, responsive):
   - Avg Sentiment Score (blue accent, percentage display)
   - CSAT % (green accent, thumbs up icon)
   - Positive/Negative Ratio (split display with colors)
   - Total Tokens (purple accent, coin icon)

3. **Charts Section** (2-column grid on desktop):
   - Sentiment Trend Over Time (line chart)
   - Emotion Distribution (pie/donut chart)

4. **Live Feedback Feed**:
   - Scrollable container with recent comments
   - Each entry shows: comment text, sentiment badge, confidence score, timestamp
   - Auto-updates every 5 seconds (polling hook)

5. **Admin Actions Bar** (bottom or sidebar):
   - "Generate Dummy Data" button
   - "Export CSV" button
   - Manage customers link

**Feedback Form Page**:
- Centered card layout `max-w-2xl mx-auto mt-12`
- Large textarea for comment input
- 5-star rating component (interactive stars)
- Submit button with loading state
- Success modal showing token reward (+1 🪙)

**Landing/Hero**:
- Full-width hero section with gradient background `from-gray-900 via-purple-900 to-gray-900`
- Animated brain/AI icon or abstract visualization
- Bold headline: "AI-Powered Customer Sentiment Analysis"
- CTA buttons: "Try Demo" + "View Dashboard"

## Special Features

**Real-time Updates**:
- Polling interval: 5 seconds via `useEffect` hook
- Smooth transition animations for value changes
- Loading skeleton placeholders before data loads

**Responsive Behavior**:
- Mobile: Single column stack, compact metrics
- Tablet: 2-column grids
- Desktop: Full 4-column metrics, side-by-side charts

**Micro-interactions**:
- Card hover elevation
- Button press feedback (scale transform)
- Success/error toast notifications (top-right corner)
- Smooth scroll behavior for feedback stream

**Dark Mode Toggle**:
- Moon/sun icon button in header
- `dark` class on `<html>` element
- Instant theme switch with Tailwind's dark mode

## Images

No hero images required. The dashboard focuses on data visualization with charts and metrics. Use abstract gradient backgrounds and emoji icons for visual interest. The NeuraFeed logo should be a simple text-based design with an AI/brain motif.