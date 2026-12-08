import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import type { AnalyticsSummary } from '../shared/types';

interface ChannelChartProps {
  data: AnalyticsSummary['by_channel'];
}

export function ChannelRevenueChart({ data }: ChannelChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: data.map((d) => d.channel),
        datasets: [
          {
            label: 'Revenue (₹)',
            data: data.map((d) => d.revenue_inr),
            backgroundColor: '#F59E0B',
            borderRadius: 6,
            maxBarThickness: 42,
          },
          {
            label: 'Budget (₹)',
            data: data.map((d) => d.budget_inr),
            backgroundColor: '#3F3F46',
            borderRadius: 6,
            maxBarThickness: 42,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: '#D4D4D8',
              font: { family: 'DM Sans, sans-serif', size: 12 },
              boxWidth: 12,
            },
          },
          tooltip: {
            backgroundColor: '#18181B',
            titleColor: '#F4F4F5',
            bodyColor: '#D4D4D8',
            borderColor: '#27272A',
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#A1A1AA', font: { family: 'DM Sans, sans-serif', size: 12 } },
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.06)' },
            ticks: {
              color: '#A1A1AA',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback: (v) => `₹${Number(v).toLocaleString('en-IN')}`,
            },
          },
        },
      },
    });

    return () => chart.destroy();
  }, [data]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label="Channel revenue and budget comparison chart" />
    </div>
  );
}

interface CampaignPerformanceChartProps {
  campaigns: AnalyticsSummary['campaign_series'];
}

export function CampaignPerformanceChart({ campaigns }: CampaignPerformanceChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: campaigns.map((c) => (c.title.length > 22 ? `${c.title.slice(0, 22)}…` : c.title)),
        datasets: [
          {
            label: 'Revenue (₹)',
            data: campaigns.map((c) => c.revenue_inr),
            backgroundColor: '#10B981',
            borderRadius: 6,
            maxBarThickness: 34,
          },
          {
            label: 'Redemptions',
            data: campaigns.map((c) => c.redemptions),
            backgroundColor: '#F59E0B',
            borderRadius: 6,
            yAxisID: 'y1',
            maxBarThickness: 34,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: '#D4D4D8',
              font: { family: 'DM Sans, sans-serif', size: 12 },
              boxWidth: 12,
            },
          },
          tooltip: {
            backgroundColor: '#18181B',
            titleColor: '#F4F4F5',
            bodyColor: '#D4D4D8',
            borderColor: '#27272A',
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#A1A1AA', font: { family: 'DM Sans, sans-serif', size: 11 } },
          },
          y: {
            position: 'left',
            grid: { color: 'rgba(255, 255, 255, 0.06)' },
            ticks: {
              color: '#A1A1AA',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback: (v) => `₹${Number(v).toLocaleString('en-IN')}`,
            },
          },
          y1: {
            position: 'right',
            grid: { drawOnChartArea: false },
            ticks: {
              color: '#FBBF24',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
            },
          },
        },
      },
    });

    return () => chart.destroy();
  }, [campaigns]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label="Campaign revenue and redemptions chart" />
    </div>
  );
}

interface SegmentMixChartProps {
  segments: AnalyticsSummary['segment_reach'];
}

export function SegmentMixChart({ segments }: SegmentMixChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const chart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: segments.map((s) => s.name),
        datasets: [
          {
            data: segments.map((s) => s.size),
            backgroundColor: ['#F59E0B', '#10B981', '#38BDF8', '#A855F7', '#F43F5E'],
            borderColor: '#12141A',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#D4D4D8',
              font: { family: 'DM Sans, sans-serif', size: 12 },
              padding: 14,
              boxWidth: 10,
            },
          },
          tooltip: {
            backgroundColor: '#18181B',
            titleColor: '#F4F4F5',
            bodyColor: '#D4D4D8',
            borderColor: '#27272A',
            borderWidth: 1,
          },
        },
      },
    });

    return () => chart.destroy();
  }, [segments]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label="Customer segment audience distribution chart" />
    </div>
  );
}
