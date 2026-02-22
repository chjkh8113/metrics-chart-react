'use client';

/**
 * MetricsChart - Reusable Time-Series Chart Component
 * 
 * Dependencies:
 * - React 18+
 * - Tailwind CSS
 * - lucide-react (for icons)
 * 
 * Usage:
 * ```tsx
 * import { MetricsChart } from '@/components/MetricsChart';
 * 
 * <MetricsChart
 *   title="Sales Overview"
 *   lines={[{ id: 'revenue', data: [...], label: 'Revenue', color: '#4CAF50', isPrimary: true }]}
 *   xLabels={['Jan', 'Feb', 'Mar', 'Apr']}
 * />
 * ```
 */

import { useState } from 'react';
import { ArrowUpRight, Calendar, type LucideIcon } from 'lucide-react';

// ============= TYPE DEFINITIONS =============

export interface DataPoint {
  x: number;      // 0-100 (percentage of x-axis)
  y: number;      // 0-100 (percentage of y-axis)
  label?: string; // Optional label for tooltip (e.g., "Jan 15")
}

export interface ChartLine {
  id: string;              // Unique identifier
  data: DataPoint[];       // Array of data points
  label: string;           // Display label (e.g., "Revenue")
  color: string;           // Hex color for dots/legend (e.g., "#4CAF50")
  lineOpacity?: number;    // 0-1, line opacity (default: auto)
  lineWidth?: number;      // Stroke width (default: auto)
  isPrimary?: boolean;     // Bold/main line flag
}

export interface BottomStat {
  value: string;           // Display value (e.g., "88" or "$12.4K")
  label: string;           // Label (e.g., "Closed")
  color: string;           // Hex color for label
  dots?: string[];         // Optional array of dot colors
}

export interface MetricsChartProps {
  // Header
  title: string;
  icon?: LucideIcon;
  onAction?: () => void;
  
  // Metrics display (optional)
  subtitle?: string;
  mainValue?: string | number;
  mainValuePrefix?: string;  // e.g., "↗" or "$"
  mainValueSuffix?: string;  // e.g., "%" or "K"
  dateLabel?: string;
  
  // Chart data (required)
  lines: ChartLine[];
  xLabels: string[];
  yLabels?: string[];        // Default: ['100%', '75%', '50%', '25%']
  
  // Bottom stats (optional)
  stats?: BottomStat[];
  
  // Styling
  className?: string;
  chartHeight?: number;      // SVG viewBox height (default: 75)
  
  // Theming (override default colors)
  theme?: {
    cardBg?: string;
    textPrimary?: string;
    textSecondary?: string;
    gridColor?: string;
    hoverLineColor?: string;
  };
}

// ============= UTILITIES =============

/** Generate smooth SVG path using Catmull-Rom spline interpolation */
function generateSmoothPath(points: DataPoint[], width: number, height: number): string {
  if (points.length < 2) return '';
  
  const scaleX = (x: number) => (x / 100) * width;
  const scaleY = (y: number) => height - (y / 100) * height;
  
  let path = `M ${scaleX(points[0].x)} ${scaleY(points[0].y)}`;
  
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    
    // Catmull-Rom to Cubic Bezier conversion
    const cp1x = scaleX(p1.x) + (scaleX(p2.x) - scaleX(p0.x)) / 6;
    const cp1y = scaleY(p1.y) + (scaleY(p2.y) - scaleY(p0.y)) / 6;
    const cp2x = scaleX(p2.x) - (scaleX(p3.x) - scaleX(p1.x)) / 6;
    const cp2y = scaleY(p2.y) - (scaleY(p3.y) - scaleY(p1.y)) / 6;
    
    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${scaleX(p2.x)} ${scaleY(p2.y)}`;
  }
  
  return path;
}

/** Interpolate Y value at a specific X position */
function getYAtX(points: DataPoint[], targetX: number): number {
  if (points.length === 0) return 0;
  if (targetX <= points[0].x) return points[0].y;
  if (targetX >= points[points.length - 1].x) return points[points.length - 1].y;
  
  for (let i = 0; i < points.length - 1; i++) {
    if (targetX >= points[i].x && targetX <= points[i + 1].x) {
      const t = (targetX - points[i].x) / (points[i + 1].x - points[i].x);
      return points[i].y + t * (points[i + 1].y - points[i].y);
    }
  }
  return points[points.length - 1].y;
}

/** Get tooltip label at X position from primary line */
function getLabelAtX(lines: ChartLine[], targetX: number): string {
  const primaryLine = lines.find(l => l.isPrimary) || lines[0];
  if (!primaryLine?.data?.length) return '';
  
  const points = primaryLine.data;
  for (let i = 0; i < points.length - 1; i++) {
    if (targetX >= points[i].x && targetX <= points[i + 1].x) {
      const t = (targetX - points[i].x) / (points[i + 1].x - points[i].x);
      return (t < 0.5 ? points[i] : points[i + 1]).label || '';
    }
  }
  return points[points.length - 1]?.label || '';
}

// ============= COMPONENT =============

export function MetricsChart({
  title,
  icon: Icon,
  onAction,
  subtitle,
  mainValue,
  mainValuePrefix = '↗',
  mainValueSuffix = '%',
  dateLabel,
  lines,
  xLabels,
  yLabels = ['100%', '75%', '50%', '25%'],
  stats,
  className = '',
  chartHeight = 75,
  theme = {},
}: MetricsChartProps) {
  const [hoverX, setHoverX] = useState<number | null>(null);
  
  const chartWidth = 280;

  // Default theme
  const {
    cardBg = 'rgba(255, 255, 255, 0.15)',
    textPrimary = '#3d2a2e',
    textSecondary = '#8a7a72',
    gridColor = 'rgba(180, 160, 150, 0.12)',
    hoverLineColor = 'rgba(255, 255, 255, 0.5)',
  } = theme;

  // Process lines with default opacities
  const processedLines = lines.map((line, idx) => ({
    ...line,
    lineOpacity: line.lineOpacity ?? (line.isPrimary ? 0.9 : Math.max(0.15, 0.4 - idx * 0.08)),
    lineWidth: line.lineWidth ?? (line.isPrimary ? 1.25 : 0.75),
  }));

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverX(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)));
  };

  // Format main value
  const formattedMainValue = typeof mainValue === 'number' 
    ? `${mainValue.toFixed(2)}${mainValueSuffix}` 
    : mainValue;

  return (
    <div 
      className={`rounded-xl border border-white/20 p-4 flex flex-col h-full min-h-[280px] backdrop-blur-md ${className}`}
      style={{ background: cardBg }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={18} style={{ color: textSecondary }} />}
          <span className="text-sm font-semibold" style={{ color: textPrimary }}>{title}</span>
        </div>
        <button 
          onClick={onAction}
          className="w-7 h-7 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center transition-colors"
        >
          <ArrowUpRight size={14} style={{ color: textSecondary }} />
        </button>
      </div>

      {/* Metrics Row */}
      {(subtitle || mainValue || dateLabel) && (
        <div className="flex items-end justify-between mb-3">
          <div>
            {subtitle && (
              <p className="text-[10px] mb-0.5" style={{ color: textSecondary }}>{subtitle}</p>
            )}
            {mainValue !== undefined && (
              <div className="flex items-baseline">
                {mainValuePrefix && (
                  <span className="text-xs mr-1" style={{ color: textSecondary }}>{mainValuePrefix}</span>
                )}
                <span className="text-2xl font-light" style={{ color: textPrimary }}>
                  {formattedMainValue}
                </span>
              </div>
            )}
          </div>
          {dateLabel && (
            <div className="flex items-center gap-2 px-2 py-1 bg-white/10 rounded-lg border border-white/15">
              <span className="text-[10px]" style={{ color: textSecondary }}>{dateLabel}</span>
              <Calendar size={12} style={{ color: textSecondary }} />
            </div>
          )}
        </div>
      )}

      {/* Chart */}
      <div className="flex-1 flex min-h-[100px]">
        {/* Y-axis labels */}
        <div className="flex flex-col justify-between pr-2 text-right" style={{ width: '32px' }}>
          {yLabels.map((label) => (
            <span key={label} className="text-[8px] leading-none" style={{ color: textSecondary }}>
              {label}
            </span>
          ))}
        </div>

        {/* Chart area */}
        <div 
          className="flex-1 relative cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverX(null)}
        >
          <svg 
            viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
            className="w-full h-full" 
            preserveAspectRatio="none"
          >
            {/* Horizontal grid lines */}
            {[0, 25, 50, 75, 100].map((y) => (
              <line
                key={y}
                x1="0"
                y1={chartHeight - (y / 100) * chartHeight}
                x2={chartWidth}
                y2={chartHeight - (y / 100) * chartHeight}
                stroke={gridColor}
                strokeWidth="0.5"
              />
            ))}

            {/* Render all lines (reverse order so primary is on top) */}
            {[...processedLines].reverse().map((line) => (
              <path
                key={line.id}
                d={generateSmoothPath(line.data, chartWidth, chartHeight)}
                fill="none"
                stroke={`rgba(255,255,255,${line.lineOpacity})`}
                strokeWidth={line.lineWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}

            {/* Interactive hover elements */}
            {hoverX !== null && (
              <>
                {/* Vertical hover line */}
                <line
                  x1={(hoverX / 100) * chartWidth}
                  y1={0}
                  x2={(hoverX / 100) * chartWidth}
                  y2={chartHeight}
                  stroke={hoverLineColor}
                  strokeWidth="0.75"
                  strokeDasharray="1 2"
                />
                {/* Dots for each line */}
                {processedLines.map((line) => (
                  <circle
                    key={line.id}
                    cx={(hoverX / 100) * chartWidth}
                    cy={chartHeight - (getYAtX(line.data, hoverX) / 100) * chartHeight}
                    r={line.isPrimary ? 3.5 : 2.5}
                    fill={line.color}
                    stroke="rgba(255,255,255,0.8)"
                    strokeWidth={line.isPrimary ? 1.5 : 1}
                  />
                ))}
              </>
            )}
          </svg>

          {/* Hover tooltip */}
          {hoverX !== null && (
            <div 
              className="absolute pointer-events-none bg-white/95 backdrop-blur-sm px-2.5 py-1.5 rounded-lg shadow-lg border border-white/50 z-10"
              style={{
                left: `${Math.min(80, Math.max(10, hoverX))}%`,
                top: '0px',
                transform: 'translateX(-50%)',
              }}
            >
              <p className="text-[9px] font-semibold mb-1 border-b border-gray-200 pb-1" style={{ color: textSecondary }}>
                {getLabelAtX(lines, hoverX)}
              </p>
              {processedLines.map((line) => (
                <div key={line.id} className="flex items-center gap-1.5 py-0.5">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: line.color }} />
                  <span 
                    className={`text-[9px] ${line.isPrimary ? 'font-semibold' : ''}`}
                    style={{ color: line.isPrimary ? textPrimary : textSecondary }}
                  >
                    {line.label}: {getYAtX(line.data, hoverX).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* X-axis labels */}
          <div className="flex justify-between mt-1">
            {xLabels.map((label) => (
              <span key={label} className="text-[7px]" style={{ color: textSecondary }}>
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Stats */}
      {stats && stats.length > 0 && (
        <div 
          className="grid gap-2 mt-3 pt-2 border-t border-white/10"
          style={{ gridTemplateColumns: `repeat(${stats.length}, 1fr)` }}
        >
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-base font-light" style={{ color: textPrimary }}>{stat.value}</span>
                <span className="text-[8px]" style={{ color: stat.color }}>{stat.label}</span>
              </div>
              {stat.dots && (
                <div className="flex justify-center gap-0.5 mt-1">
                  {stat.dots.map((dotColor, i) => (
                    <div 
                      key={i} 
                      className="w-1.5 h-1.5 rounded-full" 
                      style={{ backgroundColor: dotColor }} 
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============= UTILITY: DATA GENERATOR =============

/** Generate sample time-series data for testing */
export function generateTimeSeriesData(
  days: number,
  startValue: number,
  endValue: number,
  volatility: number = 0.02,
  labelPrefix: string = 'Day'
): DataPoint[] {
  const points: DataPoint[] = [];
  let current = startValue;
  const trend = (endValue - startValue) / days;
  
  for (let i = 0; i <= days; i++) {
    current = Math.max(0, Math.min(100, current + trend + (Math.random() - 0.5) * volatility * 100));
    points.push({
      x: (i / days) * 100,
      y: current,
      label: `${labelPrefix} ${i + 1}`,
    });
  }
  return points;
}

export default MetricsChart;
