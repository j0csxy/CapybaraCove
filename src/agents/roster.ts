import type { AgentSpec } from './types';

export const ROSTER: readonly AgentSpec[] = [
  { id: 'michael', name: 'Michael', role: 'orchestrator', engine: 'simulated', color: '#f2c230', accessory: 'tie', orchestrator: true },
  { id: 'mochi', name: 'Mochi', role: 'frontend', engine: 'simulated', color: '#e0607e', accessory: 'flower' },
  { id: 'biscuit', name: 'Biscuit', role: 'backend', engine: 'simulated', color: '#4a86d8', accessory: 'cap' },
  { id: 'pudding', name: 'Pudding', role: 'tests', engine: 'simulated', color: '#d8892e', accessory: 'chef' },
  { id: 'kiwi', name: 'Kiwi', role: 'review', engine: 'simulated', color: '#58b585', accessory: 'bandana' },
  { id: 'yuzu', name: 'Yuzu', role: 'docs', engine: 'simulated', color: '#9b6bd0', accessory: 'glasses' },
];
