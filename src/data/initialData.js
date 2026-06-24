export const initialCategories = [
  { id: 'work', name: 'Work' },
  { id: 'personal', name: 'Personal' },
  { id: 'shopping', name: 'Shopping' },
];

export const initialTasks = [
  {
    id: 'task-1',
    title: 'Review roadmap',
    description: 'Plan features for next sprint',
    priority: 'High',
    dueDate: '2026-07-05',
    category: 'work',
    completed: false,
  },
  {
    id: 'task-2',
    title: 'Grocery list',
    description: 'Buy milk, eggs and bread',
    priority: 'Medium',
    dueDate: '2026-06-30',
    category: 'shopping',
    completed: false,
  },
  {
    id: 'task-3',
    title: 'Call mom',
    description: 'Check in after the weekend',
    priority: 'Low',
    dueDate: '2026-06-28',
    category: 'personal',
    completed: true,
  },
];
