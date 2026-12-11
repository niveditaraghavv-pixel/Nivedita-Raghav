import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

ChartJS.defaults.font.family = "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
ChartJS.defaults.color = '#475569';
ChartJS.defaults.plugins.tooltip.backgroundColor = '#070C1A';
ChartJS.defaults.plugins.tooltip.titleColor = '#F8FAFC';
ChartJS.defaults.plugins.tooltip.bodyColor = '#E2E8F0';
ChartJS.defaults.plugins.tooltip.borderColor = 'rgba(139, 92, 246, 0.35)';
ChartJS.defaults.plugins.tooltip.borderWidth = 1;
ChartJS.defaults.plugins.tooltip.padding = 12;
ChartJS.defaults.plugins.tooltip.cornerRadius = 10;
ChartJS.defaults.plugins.tooltip.displayColors = true;

export const CHART_COLORS = {
  midnight: '#0A1124',
  navySlate: '#1E293B',
  violet: '#7C3AED',
  violetBright: '#8B5CF6',
  violetSoft: 'rgba(124, 58, 237, 0.14)',
  cyan: '#06B6D4',
  cyanDark: '#0891B2',
  cyanSoft: 'rgba(6, 182, 212, 0.16)',
  slate: '#64748B',
  slateSoft: '#94A3B8',
  grid: 'rgba(15, 23, 42, 0.07)',
};
