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
ChartJS.defaults.color = '#4C466D';
ChartJS.defaults.plugins.tooltip.backgroundColor = '#141132';
ChartJS.defaults.plugins.tooltip.titleColor = '#F5F3FF';
ChartJS.defaults.plugins.tooltip.bodyColor = '#E9E4FF';
ChartJS.defaults.plugins.tooltip.borderColor = 'rgba(196, 181, 253, 0.45)';
ChartJS.defaults.plugins.tooltip.borderWidth = 1;
ChartJS.defaults.plugins.tooltip.padding = 12;
ChartJS.defaults.plugins.tooltip.cornerRadius = 12;
ChartJS.defaults.plugins.tooltip.displayColors = true;

export const CHART_COLORS = {
  midnight: '#1E1B4B',
  navySlate: '#312E81',
  violet: '#7C3AED',
  violetBright: '#A78BFA',
  lavender: '#C4B5FD',
  violetSoft: 'rgba(167, 139, 250, 0.22)',
  cyan: '#06B6D4',
  cyanDark: '#0891B2',
  cyanSoft: 'rgba(6, 182, 212, 0.16)',
  slate: '#64748B',
  slateSoft: '#94A3B8',
  grid: 'rgba(91, 33, 182, 0.08)',
};
