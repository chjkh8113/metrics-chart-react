# MetricsChart React

A beautiful, reusable time-series chart component for React with interactive hover, multiple lines, and customizable theming.

![MetricsChart Preview](https://obsidian.devopsplusservice.com)

## Features

- 📊 **Multiple Lines** - Display any number of data series
- 🖱️ **Interactive Hover** - Tooltip shows all values at cursor position
- 🎨 **Themeable** - Customize colors to match your design
- 📱 **Responsive** - Works on all screen sizes
- 🔧 **TypeScript** - Full type definitions included
- ⚡ **Smooth Curves** - Catmull-Rom spline interpolation

## Installation

```bash
# Copy MetricsChart.tsx to your components folder
cp src/MetricsChart.tsx your-project/components/

# Install peer dependency
npm install lucide-react
```

## Requirements

- React 18+
- Tailwind CSS
- lucide-react

## Quick Start

```tsx
import { MetricsChart, generateTimeSeriesData } from '@/components/MetricsChart';

export default function Dashboard() {
  return (
    <MetricsChart
      title="Revenue Overview"
      subtitle="Monthly Metrics"
      mainValue={87.32}
      dateLabel="Apr 2025"
      lines={[
        {
          id: 'revenue',
          data: generateTimeSeriesData(30, 20, 80, 0.02, 'Day'),
          label: 'Revenue',
          color: '#4CAF50',
          isPrimary: true,
        },
        {
          id: 'costs',
          data: generateTimeSeriesData(30, 40, 30, 0.03, 'Day'),
          label: 'Costs',
          color: '#FF9800',
        },
      ]}
      xLabels={['Week 1', 'Week 2', 'Week 3', 'Week 4']}
      stats={[
        { value: '$89K', label: 'Revenue', color: '#4CAF50' },
        { value: '$35K', label: 'Costs', color: '#FF9800' },
      ]}
    />
  );
}
```

## API Reference

### MetricsChartProps

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `title` | `string` | ✅ | Chart title |
| `icon` | `LucideIcon` | ❌ | Icon component from lucide-react |
| `onAction` | `() => void` | ❌ | Callback for action button |
| `subtitle` | `string` | ❌ | Subtitle text |
| `mainValue` | `string \| number` | ❌ | Main metric value |
| `mainValuePrefix` | `string` | ❌ | Prefix (default: "↗") |
| `mainValueSuffix` | `string` | ❌ | Suffix (default: "%") |
| `dateLabel` | `string` | ❌ | Date badge text |
| `lines` | `ChartLine[]` | ✅ | Array of line configurations |
| `xLabels` | `string[]` | ✅ | X-axis labels |
| `yLabels` | `string[]` | ❌ | Y-axis labels (default: ['100%', '75%', '50%', '25%']) |
| `stats` | `BottomStat[]` | ❌ | Bottom statistics |
| `className` | `string` | ❌ | Additional CSS classes |
| `chartHeight` | `number` | ❌ | SVG height (default: 75) |
| `theme` | `object` | ❌ | Custom theme colors |

### ChartLine

```typescript
interface ChartLine {
  id: string;              // Unique identifier
  data: DataPoint[];       // Array of {x, y, label?}
  label: string;           // Display label
  color: string;           // Hex color for dots
  lineOpacity?: number;    // 0-1 (default: auto)
  lineWidth?: number;      // Stroke width (default: auto)
  isPrimary?: boolean;     // Bold/main line
}
```

### DataPoint

```typescript
interface DataPoint {
  x: number;      // 0-100 (percentage)
  y: number;      // 0-100 (percentage)
  label?: string; // Tooltip label
}
```

### BottomStat

```typescript
interface BottomStat {
  value: string;     // Display value
  label: string;     // Label text
  color: string;     // Hex color
  dots?: string[];   // Dot colors array
}
```

## Theming

```tsx
<MetricsChart
  // ... other props
  theme={{
    cardBg: 'rgba(0, 0, 0, 0.5)',
    textPrimary: '#ffffff',
    textSecondary: '#a0a0a0',
    gridColor: 'rgba(255, 255, 255, 0.1)',
    hoverLineColor: 'rgba(255, 255, 255, 0.5)',
  }}
/>
```

## Utility Function

```tsx
import { generateTimeSeriesData } from '@/components/MetricsChart';

// Generate sample data
const data = generateTimeSeriesData(
  30,        // days
  20,        // start value (0-100)
  80,        // end value (0-100)
  0.02,      // volatility (0-1)
  'Jan'      // label prefix
);
```

## License

MIT © Ahmad Reza Sarkhail
