import type { AgentSpec } from './types';

export const ROSTER: readonly AgentSpec[] = [
  { id: 'michael', name: 'Michael', role: 'orchestrator', engine: 'simulated', color: '#f2c230', orchestrator: true },
  { id: 'mochi', name: 'Mochi', role: 'frontend', engine: 'simulated', color: '#e0607e' },
  { id: 'biscuit', name: 'Biscuit', role: 'backend', engine: 'simulated', color: '#4a86d8' },
  { id: 'pudding', name: 'Pudding', role: 'tests', engine: 'simulated', color: '#d8892e' },
  { id: 'kiwi', name: 'Kiwi', role: 'review', engine: 'simulated', color: '#58b585' },
  { id: 'yuzu', name: 'Yuzu', role: 'docs', engine: 'simulated', color: '#9b6bd0' },
];
