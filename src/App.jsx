import { useEffect, useMemo, useReducer, useState } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import { useLocalStorage } from './hooks/useLocalStorage.jsx';
import { initialCategories, initialTasks } from './data/initialData.js';

const ACTIONS = {
  ADD_TASK: 'ADD_TASK',
  DELETE_TASK: 'DELETE_TASK',
  TOGGLE_COMPLETE: 'TOGGLE_COMPLETE',
  ADD_CATEGORY: 'ADD_CATEGORY',
  DELETE_CATEGORY: 'DELETE_CATEGORY',
  UPDATE_TASK_ORDER: 'UPDATE_TASK_ORDER',
  SET_STATE: 'SET_STATE',
};

function reducer(state, action) {
  switch (action.type) {
    case ACTIONS.ADD_TASK:
      return { ...state, tasks: [action.payload, ...state.tasks] };
    case ACTIONS.DELETE_TASK:
      return { ...state, tasks: state.tasks.filter((task) => task.id !== action.payload) };
    case ACTIONS.TOGGLE_COMPLETE:
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.payload ? { ...task, completed: !task.completed } : task
        ),
      };
    case ACTIONS.ADD_CATEGORY:
      return { ...state, categories: [...state.categories, action.payload] };
    case ACTIONS.DELETE_CATEGORY:
      return {
        categories: state.categories.filter((category) => category.id !== action.payload),
        tasks: state.tasks.filter((task) => task.category !== action.payload),
      };
    case ACTIONS.UPDATE_TASK_ORDER:
      return { ...state, tasks: action.payload };
    case ACTIONS.SET_STATE:
      return action.payload;
    default:
      return state;
  }
}

function TaskItem({ task, onToggleComplete, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{task.title}</h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{task.description}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800 dark:bg-sky-900 dark:text-sky-100">
            {task.priority}
          </span>
          <button
            {...attributes}
            {...listeners}
            className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            aria-label="Drag task"
          >
            ≡
          </button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500 dark:text-slate-400">
        <span>Due {task.dueDate}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleComplete(task.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              task.completed
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100'
                : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {task.completed ? 'Completed' : 'Mark done'}
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800 transition hover:bg-rose-200 dark:bg-rose-900 dark:text-rose-100"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function CategoryPanel({ category, tasks, onTaskDelete, onTaskToggle, onDragEnd }) {
  const categoryTasks = useMemo(
    () => tasks.filter((task) => task.category === category.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [tasks, category.id]
  );

  const completedCount = categoryTasks.filter((task) => task.completed).length;
  const completionRate = categoryTasks.length ? Math.round((completedCount / categoryTasks.length) * 100) : 0;

  return (
    <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-panel dark:border-slate-700 dark:bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{category.name}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {categoryTasks.length} tasks · {completedCount} completed
          </p>
        </div>
        <div className="rounded-3xl bg-slate-100 px-4 py-3 text-sm font-medium text-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {completionRate}% complete
        </div>
      </div>

      <div className="mt-4 rounded-3xl bg-slate-100 p-4 dark:bg-slate-900">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-300">
          <span>Progress</span>
          <span>{completionRate}%</span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full rounded-full bg-sky-500 transition" style={{ width: `${completionRate}%` }} />
        </div>
      </div>

      <div className="mt-6">
        <DndContext sensors={useSensors(useSensor(PointerSensor))} collisionDetection={closestCenter} onDragEnd={(event) => onDragEnd(category.id, event)}>
          <SortableContext items={categoryTasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-4">
              {categoryTasks.length ? (
                categoryTasks.map((task) => (
                  <TaskItem key={task.id} task={task} onToggleComplete={onTaskToggle} onDelete={onTaskDelete} />
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                  No tasks in this category.
                </div>
              )}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}

function AppContent() {
  const [filters, setFilters] = useState({ priority: 'All', status: 'All' });
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    dueDate: new Date().toISOString().slice(0, 10),
    category: initialCategories[0].id,
  });
  const [categoryName, setCategoryName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [persistedState, setPersistedState] = useLocalStorage('taskflow-state', null);
  const [state, dispatch] = useReducer(
    reducer,
    persistedState ?? { categories: initialCategories, tasks: initialTasks }
  );
  const { theme, setTheme, isDark } = useTheme();

  useEffect(() => {
    if (persistedState) {
      dispatch({ type: ACTIONS.SET_STATE, payload: persistedState });
    }
    setIsLoading(false);
  }, [persistedState]);

  useEffect(() => {
    if (!isLoading) {
      setPersistedState(state);
    }
  }, [state, setPersistedState, isLoading]);

  const categoryOptions = useMemo(
    () => [{ id: 'All', name: 'All Categories' }, ...state.categories],
    [state.categories]
  );

  const filteredTasks = useMemo(
    () =>
      state.tasks.filter((task) => {
        const categoryMatch = selectedCategory === 'All' || task.category === selectedCategory;
        const priorityMatch = filters.priority === 'All' || task.priority === filters.priority;
        const statusMatch =
          filters.status === 'All' ||
          (filters.status === 'Completed' && task.completed) ||
          (filters.status === 'Pending' && !task.completed);
        const searchMatch = task.title.toLowerCase().includes(searchText.toLowerCase());
        return categoryMatch && priorityMatch && statusMatch && searchMatch;
      }),
    [state.tasks, selectedCategory, filters, searchText]
  );

  const visibleCategories = useMemo(
    () => state.categories.filter((category) => selectedCategory === 'All' || category.id === selectedCategory),
    [state.categories, selectedCategory]
  );

  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((task) => task.completed).length;

  const categorySummary = state.categories.map((category) => {
    const categoryTasks = state.tasks.filter((task) => task.category === category.id);
    const completed = categoryTasks.filter((task) => task.completed).length;
    const total = categoryTasks.length;
    return {
      ...category,
      total,
      completed,
      pending: total - completed,
      completionRate: total ? Math.round((completed / total) * 100) : 0,
    };
  });

  const handleAddTask = (event) => {
    event.preventDefault();
    if (!taskForm.title.trim()) {
      setError('Please add a title for the task.');
      return;
    }

    if (!taskForm.category) {
      setError('Please choose a category.');
      return;
    }

    dispatch({
      type: ACTIONS.ADD_TASK,
      payload: {
        id: `task-${Date.now()}`,
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        priority: taskForm.priority,
        dueDate: taskForm.dueDate,
        category: taskForm.category,
        completed: false,
      },
    });

    setTaskForm((prev) => ({ ...prev, title: '', description: '' }));
    setError(null);
  };

  const handleDeleteTask = (taskId) => dispatch({ type: ACTIONS.DELETE_TASK, payload: taskId });
  const handleToggleComplete = (taskId) => dispatch({ type: ACTIONS.TOGGLE_COMPLETE, payload: taskId });

  const handleAddCategory = (event) => {
    event.preventDefault();
    const trimmed = categoryName.trim();
    if (!trimmed) {
      setError('Enter a category name first.');
      return;
    }

    const newId = trimmed.toLowerCase().replace(/\s+/g, '-');
    if (state.categories.some((category) => category.id === newId)) {
      setError('Category already exists.');
      return;
    }

    dispatch({
      type: ACTIONS.ADD_CATEGORY,
      payload: { id: newId, name: trimmed },
    });
    setCategoryName('');
    setError(null);
  };

  const handleDeleteCategory = (categoryId) => {
    dispatch({ type: ACTIONS.DELETE_CATEGORY, payload: categoryId });
    if (selectedCategory === categoryId) {
      setSelectedCategory('All');
    }
  };

  const handleReorderCategoryTasks = (categoryId, event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const categoryTasks = state.tasks.filter((task) => task.category === categoryId);
    const activeIndex = categoryTasks.findIndex((task) => task.id === active.id);
    const overIndex = categoryTasks.findIndex((task) => task.id === over.id);
    if (activeIndex === -1 || overIndex === -1) return;

    const reordered = arrayMove(categoryTasks, activeIndex, overIndex);
    const newTasks = [];
    let nextCategoryTask = 0;

    state.tasks.forEach((task) => {
      if (task.category === categoryId) {
        newTasks.push(reordered[nextCategoryTask]);
        nextCategoryTask += 1;
      } else {
        newTasks.push(task);
      }
    });

    dispatch({ type: ACTIONS.UPDATE_TASK_ORDER, payload: newTasks });
  };

  if (isLoading) {
    return <div className="min-h-screen bg-slate-50 p-8 text-slate-800 dark:bg-slate-950 dark:text-slate-100">Loading TaskFlow...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <header className="flex flex-col gap-4 rounded-[3rem] border border-slate-200 bg-white p-8 shadow-panel dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-sky-500">TaskFlow</p>
              <h1 className="mt-2 text-4xl font-semibold text-slate-900 dark:text-slate-100">Advanced todo manager with categories</h1>
              <p className="mt-3 max-w-2xl text-slate-600 dark:text-slate-300">
                Add, filter, search, and reorder tasks across multiple lists with progress tracking and theme support.
              </p>
            </div>
            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="inline-flex items-center justify-center rounded-3xl border border-slate-300 bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {isDark ? 'Light Theme' : 'Dark Theme'}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl bg-slate-50 p-5 text-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <p className="text-sm uppercase tracking-[0.3em]">Total tasks</p>
              <p className="mt-3 text-3xl font-semibold">{totalTasks}</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-5 text-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <p className="text-sm uppercase tracking-[0.3em]">Completed</p>
              <p className="mt-3 text-3xl font-semibold">{completedTasks}</p>
            </div>
            <div className="rounded-3xl bg-slate-50 p-5 text-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <p className="text-sm uppercase tracking-[0.3em]">Pending</p>
              <p className="mt-3 text-3xl font-semibold">{totalTasks - completedTasks}</p>
            </div>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[1fr_420px]">
          <div className="space-y-6">
            <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-panel dark:border-slate-700 dark:bg-slate-950">
              <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
                <div>
                  <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Add a new task</h2>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Create tasks with priority, due date, and category.</p>
                </div>
                <form onSubmit={handleAddTask} className="grid gap-4 rounded-[2rem] border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                  <input
                    value={taskForm.title}
                    onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
                    placeholder="Task title"
                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <textarea
                    value={taskForm.description}
                    onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })}
                    rows={3}
                    placeholder="Description"
                    className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <select
                      value={taskForm.priority}
                      onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}
                      className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                    <input
                      type="date"
                      value={taskForm.dueDate}
                      onChange={(event) => setTaskForm({ ...taskForm, dueDate: event.target.value })}
                      className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <select
                    value={taskForm.category}
                    onChange={(event) => setTaskForm({ ...taskForm, category: event.target.value })}
                    className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {state.categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                  <button className="rounded-3xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700">
                    Add task
                  </button>
                  {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
                </form>
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-panel dark:border-slate-700 dark:bg-slate-950">
              <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Filters & Search</h2>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">View exactly the tasks you need.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-4">
                  <select
                    value={selectedCategory}
                    onChange={(event) => setSelectedCategory(event.target.value)}
                    className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {categoryOptions.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                  <select
                    value={filters.priority}
                    onChange={(event) => setFilters((prev) => ({ ...prev, priority: event.target.value }))}
                    className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option>All</option>
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                  <select
                    value={filters.status}
                    onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
                    className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option>All</option>
                    <option>Completed</option>
                    <option>Pending</option>
                  </select>
                  <input
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Search tasks"
                    className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            {visibleCategories.length ? (
              visibleCategories.map((category) => (
                <CategoryPanel
                  key={category.id}
                  category={category}
                  tasks={filteredTasks}
                  onTaskToggle={handleToggleComplete}
                  onTaskDelete={handleDeleteTask}
                  onDragEnd={handleReorderCategoryTasks}
                />
              ))
            ) : (
              <div className="rounded-[2rem] border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
                No categories match this filter.
              </div>
            )}
          </div>

          <aside className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-panel dark:border-slate-700 dark:bg-slate-950">
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Category progress</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Manage lists, add new categories, and delete unused ones.</p>
            </div>
            <div className="space-y-4">
              {categorySummary.map((summary) => (
                <div key={summary.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-slate-100">{summary.name}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{summary.pending} pending • {summary.completed} done</p>
                    </div>
                    <button
                      onClick={() => handleDeleteCategory(summary.id)}
                      className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800 transition hover:bg-rose-200 dark:bg-rose-900 dark:text-rose-100"
                    >
                      Delete
                    </button>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${summary.completionRate}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddCategory} className="rounded-[2rem] border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Add category</h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Create a new list for your tasks.</p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  value={categoryName}
                  onChange={(event) => setCategoryName(event.target.value)}
                  placeholder="Category name"
                  className="min-w-0 flex-1 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button className="rounded-3xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700">
                  Add
                </button>
              </div>
            </form>
          </aside>
        </section>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
