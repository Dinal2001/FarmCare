import { reducedMotion } from '../../utils/motion'

export const animate = !reducedMotion
// CSS variables, so charts follow light and dark mode.
export const COLORS = { green: 'var(--chart-green)', amber: 'var(--chart-amber)', grid: 'var(--color-line)', text: 'var(--color-muted)' }

export const axisProps = {
  tick: { fill: COLORS.text, fontSize: 12 },
  tickLine: false,
  axisLine: false,
}

export const tooltipProps = {
  contentStyle: { borderRadius: 10, border: `1px solid ${COLORS.grid}`, fontSize: 13, background: 'var(--color-card)' },
  labelStyle: { color: 'var(--color-ink)' },
  itemStyle: { color: 'var(--color-ink)' },
  isAnimationActive: false,
}
