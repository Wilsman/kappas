import { Task } from '../types';
import { GETTING_ACQUAINTED_ID } from './lightkeeperProgress';

// Quests that can be reached without their listed prerequisites, so completing
// them says nothing about the earlier quests. The Debtor route opens Getting
// Acquainted directly and skips the rest of To the Light.
const TASKS_WITH_SKIPPABLE_PREREQUISITES = new Set<string>([
  GETTING_ACQUAINTED_ID,
]);

/** Prerequisites that must already be done if `taskId` is done. */
export function getAllDependencies(taskId: string, dependencyMap: Record<string, string[]>): Set<string> {
  const getRequired = (id: string) =>
    TASKS_WITH_SKIPPABLE_PREREQUISITES.has(id) ? [] : dependencyMap[id] || [];
  const result = new Set<string>();
  const stack = [...getRequired(taskId)];
  
  while (stack.length) {
    const dep = stack.pop()!;
    if (!result.has(dep)) {
      result.add(dep);
      stack.push(...getRequired(dep));
    }
  }
  
  return result;
}


export function groupTasksByTrader(tasks: Task[]): Record<string, Task[]> {
  return tasks.reduce((groups, task) => {
    const trader = task.trader.name;
    if (!groups[trader]) {
      groups[trader] = [];
    }
    groups[trader].push(task);
    return groups;
  }, {} as Record<string, Task[]>);
}

export function buildTaskDependencyMap(tasks: Task[]): Record<string, string[]> {
  const dependencyMap: Record<string, string[]> = {};
  
  tasks.forEach(task => {
    dependencyMap[task.id] = task.taskRequirements.map(req => req.task.id);
  });
  
  return dependencyMap;
}

export function canComplete(taskId: string, completedTasks: Set<string>, dependencyMap: Record<string, string[]>): boolean {
  if (completedTasks.has(taskId)) {
    return false;
  }
  const dependencies = dependencyMap[taskId] || [];
  return dependencies.every(depId => completedTasks.has(depId));
}

export function calculateTaskLevels(tasks: Task[]): Record<string, number> {
  const dependencyMap = buildTaskDependencyMap(tasks);
  const levels: Record<string, number> = {};
  const visited = new Set<string>();
  
  function calculateLevel(taskId: string): number {
    if (visited.has(taskId)) return levels[taskId] || 0;
    visited.add(taskId);
    
    const dependencies = dependencyMap[taskId] || [];
    if (dependencies.length === 0) {
      levels[taskId] = 0;
      return 0;
    }
    
    const maxDependencyLevel = Math.max(
      ...dependencies.map(depId => calculateLevel(depId))
    );
    
    levels[taskId] = maxDependencyLevel + 1;
    return levels[taskId];
  }
  
  tasks.forEach(task => calculateLevel(task.id));
  return levels;
}

export function canCompleteTask(taskId: string, completedTasks: Set<string>, dependencyMap: Record<string, string[]>): boolean {
  if (completedTasks.has(taskId)) {
    return false;
  }
  const dependencies = dependencyMap[taskId] || [];
  return dependencies.every(depId => completedTasks.has(depId));
}
