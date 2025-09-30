# Page Transition System

Smooth page transition effects with fade and slide animations for Next.js applications.

## Overview

The page transition system provides smooth navigation effects where:
- Current page fades out while sliding slightly to the left (`translateX(-20px)`)
- New page fades in while sliding from the right (`translateX(20px)` to `0`)
- Duration: 350ms with ease-in-out timing
- Multiple implementation options: Framer Motion or pure CSS

## Components

### `PageTransitionWrapper` (Framer Motion)
Advanced component using Framer Motion for smooth, physics-based animations.

### `CSSPageTransition` (Pure CSS)
Lightweight CSS-only implementation without external dependencies.

### `CustomPageTransition` 
Configurable Framer Motion component with multiple animation variants.

## Installation

```bash
npm install framer-motion  # Only if using Framer Motion components
```

## Usage

### Basic Implementation (Framer Motion)

```tsx
import { PageTransitionWrapper } from '@/components/ui/page-transition-wrapper'
import { usePathname } from 'next/navigation'

export default function Layout({ children }) {
  const pathname = usePathname()
  
  return (
    <PageTransitionWrapper routeKey={pathname}>
      {children}
    </PageTransitionWrapper>
  )
}
```

### CSS-Only Implementation

```tsx
import { CSSPageTransition } from '@/components/ui/css-page-transition'

export default function Layout({ children }) {
  return (
    <CSSPageTransition duration={350}>
      {children}
    </CSSPageTransition>
  )
}
```

### Custom Animation Variants

```tsx
import { CustomPageTransition } from '@/components/ui/page-transition-wrapper'

export default function Layout({ children }) {
  const pathname = usePathname()
  
  return (
    <CustomPageTransition 
      routeKey={pathname}
      variant="slideRight"
      duration={0.35}
    >
      {children}
    </CustomPageTransition>
  )
}
```

## Animation Variants

| Variant | Description |
|---------|-------------|
| `slideRight` | Slide from right (default) |
| `slideLeft` | Slide from left |
| `slideUp` | Slide from bottom |
| `slideDown` | Slide from top |
| `fade` | Simple fade transition |
| `scale` | Scale with fade |

## API Reference

### PageTransitionWrapper Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `ReactNode` | - | Content to transition |
| `routeKey` | `string` | - | Unique key for route (use pathname) |
| `className` | `string` | `""` | Additional CSS classes |

### CSSPageTransition Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `ReactNode` | - | Content to transition |
| `duration` | `number` | `350` | Animation duration in ms |
| `className` | `string` | `""` | Additional CSS classes |

### CustomPageTransition Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `ReactNode` | - | Content to transition |
| `routeKey` | `string` | - | Unique key for route |
| `variant` | `string` | `'slideRight'` | Animation variant |
| `duration` | `number` | `0.35` | Animation duration in seconds |
| `className` | `string` | `""` | Additional CSS classes |

## Layout Components

### AppPageLayout
Pre-configured layout for main application pages with Framer Motion.

```tsx
import { AppPageLayout } from '@/components/layout/page-layout'

export default function Page() {
  return (
    <AppPageLayout>
      {/* Your page content */}
    </AppPageLayout>
  )
}
```

### AuthPageLayout
Layout for authentication pages with centered content.

```tsx
import { AuthPageLayout } from '@/components/layout/page-layout'

export default function SignInPage() {
  return (
    <AuthPageLayout>
      {/* Sign-in form */}
    </AuthPageLayout>
  )
}
```

### DashboardPageLayout
Fast CSS-only transitions for dashboard pages (300ms duration).

```tsx
import { DashboardPageLayout } from '@/components/layout/page-layout'

export default function Dashboard() {
  return (
    <DashboardPageLayout>
      {/* Dashboard content */}
    </DashboardPageLayout>
  )
}
```

## CSS Classes

The system includes these CSS classes in `globals.css`:

```css
.page-transition-exit {
  opacity: 0;
  transform: translateX(-20px);
  transition: opacity 0.35s ease-in-out, transform 0.35s ease-in-out;
}

.page-transition-enter {
  opacity: 1;
  transform: translateX(0px);
  transition: opacity 0.35s ease-in-out, transform 0.35s ease-in-out;
}
```

## Tailwind Animation Classes

Custom animations are available in your Tailwind config:

- `animate-page-exit` - Fade out to left
- `animate-page-enter` - Fade in from right

## Performance Considerations

- **Framer Motion**: More features, slightly larger bundle (~30KB)
- **CSS-only**: Lightweight, no dependencies, hardware accelerated
- Both use `transform` and `opacity` for optimal performance
- Animations are hardware-accelerated via GPU

## Best Practices

1. **Use unique route keys**: Always pass a unique identifier (pathname) for proper transitions
2. **Consistent duration**: Stick to 350ms for consistent UX
3. **Test on mobile**: Ensure transitions feel smooth on lower-end devices
4. **Avoid nested transitions**: Don't nest multiple transition components
5. **Consider loading states**: Handle async data loading during transitions

## Accessibility

- Respects `prefers-reduced-motion` media query
- Screen readers can navigate normally during transitions
- Keyboard navigation is not interrupted
- No seizure-inducing effects (smooth, slow animations)

## Browser Support

- Modern browsers with CSS transforms support
- Safari 9+, Chrome 36+, Firefox 16+, Edge 12+
- Fallback: Instant transitions without animation on unsupported browsers

## Demo

Visit `/demo-transitions` to see all animation variants in action with interactive controls.

## Troubleshooting

### Transitions not working
- Ensure `routeKey` changes between pages
- Check that CSS classes are loaded
- Verify Framer Motion installation for Motion components

### Performance issues
- Use CSS-only version for better performance
- Reduce animation duration
- Check for other CSS transitions conflicting

### Layout shifts
- Add `page-transition-container` class to parent elements
- Use `overflow-x: hidden` on containers
- Ensure consistent page heights

## Examples

### Next.js App Router

```tsx
// app/layout.tsx
import { PageTransitionWrapper } from '@/components/ui/page-transition-wrapper'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <PageTransitionWrapper routeKey={pathname}>
          {children}
        </PageTransitionWrapper>
      </body>
    </html>
  )
}
```

### Conditional Transitions

```tsx
import { useRouter } from 'next/navigation'
import { CustomPageTransition } from '@/components/ui/page-transition-wrapper'

export default function ConditionalLayout({ children }) {
  const router = useRouter()
  const isAuthPage = pathname.startsWith('/auth')
  
  return (
    <CustomPageTransition
      routeKey={pathname}
      variant={isAuthPage ? 'fade' : 'slideRight'}
      duration={isAuthPage ? 0.5 : 0.35}
    >
      {children}
    </CustomPageTransition>
  )
}
```
