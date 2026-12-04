import type { AgentSpec } from './types';

export const ROSTER: readonly AgentSpec[] = [
  { id: 'michael', name: 'Michael', role: 'orchestrator', engine: 'simulated', hat: '#f2c230', orchestrator: true },
  { id: 'mochi', name: 'Mochi', role: 'frontend', engine: 'simulated', hat: '#e0607e' },
  { id: 'biscuit', name: 'Biscuit', role: 'backend', engine: 'simulated', hat: '#4a86d8' },
  { id: 'pudding', name: 'Pudding', role: 'tests', engine: 'simulated', hat: '#d8892e' },
  { id: 'kiwi', name: 'Kiwi', role: 'review', engine: 'simulated', hat: '#58b585' },
  { id: 'yuzu', name: 'Yuzu', role: 'docs', engine: 'simulated', hat: '#9b6bd0' },
];
