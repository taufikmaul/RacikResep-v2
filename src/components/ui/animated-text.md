# Animated Text Components

Complex text animations with fade in, slide up, and blur reduction effects with staggered character delays.

## Components

### `AnimatedText`
Main component using Tailwind CSS keyframe animations for optimal performance.

### `AnimatedTextAdvanced` 
Advanced component with inline styles for more granular control over individual effects.

## Features

- **Triple Effect Animation**: Combines opacity fade-in, vertical slide-up, and blur reduction
- **Staggered Character Animation**: Each character animates with a customizable delay (default 60ms)
- **Smart Word Wrapping**: Text wraps at word boundaries, never cutting words in half
- **Text Alignment**: Optional center alignment for text content
- **Responsive Design**: Works across all screen sizes
- **Performance Optimized**: Uses CSS animations for smooth rendering
- **Customizable**: Multiple props for fine-tuning the animation

## Quick Start

```tsx
import { AnimatedText } from '@/components/ui/animated-text'

export function MyComponent() {
  return (
    <AnimatedText 
      text="Kelola Resep & Bisnis Lebih Cerdas"
      className="text-4xl font-bold"
      delay={60}
      duration={800}
    />
  )
}
```

## API Reference

### AnimatedText Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | `"Kelola Resep & Bisnis Lebih Cerdas"` | The text to animate |
| `className` | `string` | `""` | Additional CSS classes |
| `delay` | `number` | `60` | Delay between each character animation (ms) |
| `duration` | `number` | `800` | Duration of each character animation (ms) |
| `center` | `boolean` | `false` | Center align the text characters |

### AnimatedTextAdvanced Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | `"Kelola Resep & Bisnis Lebih Cerdas"` | The text to animate |
| `className` | `string` | `""` | Additional CSS classes |
| `staggerDelay` | `number` | `60` | Delay between characters (ms) |
| `fadeInDuration` | `number` | `600` | Animation duration (ms) |
| `slideUpDistance` | `number` | `32` | Initial vertical offset (px) |
| `blurAmount` | `number` | `4` | Initial blur amount (px) |
| `center` | `boolean` | `false` | Center align the text characters |

## Animation Details

The animation creates a sophisticated entrance effect by combining three visual techniques:

1. **Opacity Fade**: Characters start at 0% opacity and fade to 100%
2. **Vertical Slide**: Characters start 32px below their final position and slide up
3. **Blur Reduction**: Characters start with a 4px blur effect that reduces to 0px

Each character in the text animates independently with a 60ms stagger delay, creating a wave-like reveal effect.

## Word Wrapping Behavior

Both components implement smart word wrapping that ensures:
- **No word cutting**: Words are never split across lines
- **Natural flow**: Text wraps at word boundaries (spaces)
- **Proper spacing**: Spaces between words are animated with correct timing
- **Responsive**: Works with any container width and text length

This is achieved by grouping characters into words and treating each word as a unit that can wrap to the next line, while still maintaining character-by-character animation within each word.

## Usage Examples

### Basic Hero Section
```tsx
<AnimatedText 
  text="Kelola Resep & Bisnis Lebih Cerdas"
  className="text-6xl font-bold text-gray-900"
  center={true}
/>```
```

### Fast Animation
```tsx
<AnimatedText 
  text="Quick Animation"
  delay={30}
  duration={400}
/>
```

### Slow Dramatic Effect
```tsx
<AnimatedText 
  text="Slow & Elegant"
  delay={120}
  duration={1000}
/>
```

### Custom Blur Effect
```tsx
<AnimatedTextAdvanced 
  text="Heavy Blur Effect"
  staggerDelay={80}
  blurAmount={8}
  slideUpDistance={48}
/>
```

### Subtle Animation
```tsx
<AnimatedTextAdvanced 
  text="Subtle & Natural"
  staggerDelay={40}
  fadeInDuration={500}
  slideUpDistance={16}
  blurAmount={2}
/>```

### Center Aligned Text
```tsx
<AnimatedText 
  text="Centered Text Animation"
  className="text-4xl font-bold"
  center={true}
/>```

### Responsive Long Text
```tsx
<AnimatedText 
  text="This is a very long text that will wrap naturally at word boundaries without cutting any words in half, ensuring readability"
  className="text-lg leading-relaxed"
  delay={30}
  duration={500}
  center={false}
/>```
```

## Implementation Notes

### Tailwind Configuration
The component requires custom keyframes in your Tailwind config:

```ts
// tailwind.config.ts
keyframes: {
  "letter-enter": {
    "0%": {
      opacity: "0",
      transform: "translateY(32px)",
      filter: "blur(4px)",
    },
    "100%": {
      opacity: "1",
      transform: "translateY(0px)",
      filter: "blur(0px)",
    },
  },
},
animation: {
  "letter-enter": "letter-enter 0.8s ease-out forwards",
},
```

### Performance Considerations

- **CSS Animations**: Primary component uses CSS animations for better performance
- **Memory Efficiency**: Characters are rendered as individual spans for precise control
- **Space Handling**: Non-breaking spaces preserve proper text spacing
- **Animation State**: Components track animation state to prevent layout shifts

### Browser Support

- Modern browsers with CSS filter support
- Graceful fallback for older browsers (animation still works without blur)
- Responsive design works across all screen sizes

## Demo

Visit `/demo-animation` to see all variations and effects in action.

## Integration with Landing Pages

The components are designed to work seamlessly with landing pages:

```tsx
// Hero section example
<section className="min-h-screen flex items-center">
  <div className="max-w-4xl mx-auto text-center">
    <AnimatedText 
      text="Kelola Resep & Bisnis Lebih Cerdas"
      className="text-7xl font-bold text-gray-900"
    />
    <AnimatedText 
      text="Platform lengkap untuk mengelola resep dan bisnis kuliner"
      className="text-xl text-gray-600 mt-8"
      delay={40}
    />
  </div>
</section>
```

## Customization Tips

1. **Timing**: Use shorter delays (30-40ms) for quick reveals, longer delays (80-120ms) for dramatic effects
2. **Blur Amount**: Higher blur values (6-8px) create more dramatic entrances
3. **Slide Distance**: Larger distances (48-64px) create more pronounced movement
4. **Duration**: Longer durations (1000ms+) work well for hero sections

## Accessibility

- Animation respects `prefers-reduced-motion` media query
- Text remains readable throughout the animation
- Screen readers can access the text content normally
- Keyboard navigation is not affected by animations
