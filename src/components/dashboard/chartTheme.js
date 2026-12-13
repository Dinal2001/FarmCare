import { reducedMotion } from '../../utils/motion'

export const animate = !reducedMotion
export const COLORS = { green: '#17724A', amber: '#D99A32', grid: '#DCE5DF', text: '#5F6F66' }

export const axisProps = {
  tick: { fill: COLORS.text, fontSize: 12 },
  tickLine: false,
  axisLine: false,
}

export const tooltipProps = {
  contentStyle: { borderRadius: 10, border: `1px solid ${COLORS.grid}`, fontSize: 13 },
  itemStyle: { color: '#26352D' },
  isAnimationActive: false,
}
