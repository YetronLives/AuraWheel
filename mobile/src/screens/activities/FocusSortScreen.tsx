import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Plus, X, Check } from 'lucide-react-native';

import { GradientBackground, Button, Input, Card } from '../../components';
import { useAppStore } from '../../store';
import { useAddTask, useDeleteTask, useTasks, useUpdateTask } from '../../api/wellness';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius,
  lightTheme, 
  darkTheme,
  colors,
} from '../../constants';
import type { TaskPriority } from '../../types';

export function FocusSortScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const tasksQuery = useTasks();
  const addTaskMutation = useAddTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const tasks = (tasksQuery.data ?? []).map((t) => ({ ...t, priority: (t.priority ?? 'medium') as TaskPriority }));
  const loading = tasksQuery.isLoading;
  const saving = addTaskMutation.isPending;

  const [newTask, setNewTask] = useState('');
  const [showInput, setShowInput] = useState(false);

  const addTask = () => {
    if (!newTask.trim()) return;
    addTaskMutation.mutate({ text: newTask, priority: 'medium' });
    setNewTask('');
    setShowInput(false);
  };

  const removeTask = (id: string) => deleteTask.mutate(id);

  const toggleComplete = (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (task) updateTask.mutate({ id, completed: !task.completed });
  };

  const setPriority = (id: string, priority: TaskPriority) => updateTask.mutate({ id, priority });

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'high':
        return colors.red[400];
      case 'medium':
        return colors.yellow[400];
      case 'low':
        return colors.green[400];
    }
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
            Focus Sort
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            Clear your mind by organizing your tasks. Prioritize what matters most.
          </Text>

          {/* Loading State */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.text.accent} />
              <Text style={[styles.loadingText, { color: theme.text.secondary }]}>
                Loading your tasks...
              </Text>
            </View>
          ) : (
            <>
              {/* Add Task */}
              {showInput ? (
                <Card variant="default" padding="md" style={styles.inputCard}>
                  <Input
                    value={newTask}
                    onChangeText={setNewTask}
                    placeholder="What's on your mind?"
                  />
                  <View style={styles.inputButtons}>
                    <Button
                      title="Cancel"
                      onPress={() => setShowInput(false)}
                      variant="ghost"
                    />
                    <Button
                      title={saving ? "Adding..." : "Add"}
                      onPress={addTask}
                      disabled={!newTask.trim() || saving}
                    />
                  </View>
                </Card>
              ) : (
                <TouchableOpacity accessibilityRole="button"
                  onPress={() => setShowInput(true)}
                  style={[styles.addButton, { borderColor: theme.text.accent }]}
                >
                  <Plus size={24} color={theme.text.accent} />
                  <Text style={[styles.addButtonText, { color: theme.text.accent }]}>
                    Add a task
                  </Text>
                </TouchableOpacity>
              )}

              {/* Task List */}
              {sortedTasks.length > 0 && (
                <View style={styles.taskList}>
                  {sortedTasks.map((task) => (
                    <Card
                      key={task.id}
                      variant="default"
                      padding="md"
                      style={[
                        styles.taskCard,
                        task.completed && styles.taskCompleted,
                      ]}
                    >
                      <View style={styles.taskRow}>
                        <TouchableOpacity
                          onPress={() => toggleComplete(task.id)}
                          accessibilityRole="checkbox"
                          accessibilityLabel={task.text}
                          accessibilityState={{ checked: !!task.completed }}
                          style={[
                            styles.checkbox,
                            {
                              borderColor: getPriorityColor(task.priority),
                              backgroundColor: task.completed
                                ? getPriorityColor(task.priority)
                                : 'transparent',
                            },
                          ]}
                        >
                          {task.completed && <Check size={14} color={colors.white} />}
                        </TouchableOpacity>
                        
                        <View style={styles.taskContent}>
                          <Text
                            style={[
                              styles.taskText,
                              { color: theme.text.primary },
                              task.completed && styles.taskTextCompleted,
                            ]}
                          >
                            {task.text}
                          </Text>
                          
                          <View style={styles.priorityButtons}>
                            {(['high', 'medium', 'low'] as TaskPriority[]).map((p) => (
                              <TouchableOpacity accessibilityRole="button"
                                key={p}
                                onPress={() => setPriority(task.id, p)}
                                style={[
                                  styles.priorityButton,
                                  {
                                    backgroundColor: task.priority === p
                                      ? getPriorityColor(p)
                                      : 'transparent',
                                    borderColor: getPriorityColor(p),
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.priorityText,
                                    {
                                      color: task.priority === p
                                        ? colors.white
                                        : getPriorityColor(p),
                                    },
                                  ]}
                                >
                                  {p.charAt(0).toUpperCase()}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                        
                        <TouchableOpacity onPress={() => removeTask(task.id)} accessibilityRole="button" accessibilityLabel={`Delete ${task.text}`} hitSlop={8}>
                          <X size={20} color={theme.text.muted} />
                        </TouchableOpacity>
                      </View>
                    </Card>
                  ))}
                </View>
              )}

              {/* Empty State */}
              {tasks.length === 0 && !showInput && (
                <Card variant="default" padding="lg" style={styles.emptyCard}>
                  <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                    No tasks yet. Add something that's been on your mind.
                  </Text>
                </Card>
              )}

              {/* Tips */}
              <Card variant="default" padding="md" style={styles.tipsCard}>
                <Text style={[styles.tipsTitle, { color: theme.text.primary }]}>
                  💡 Pro Tips
                </Text>
                <Text style={[styles.tipsText, { color: theme.text.secondary }]}>
                  • Focus on one high-priority task at a time{'\n'}
                  • Break large tasks into smaller steps{'\n'}
                  • Celebrate completing each task!
                </Text>
              </Card>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: 0,
    paddingBottom: 100,
  },
  subtitle: {
    fontSize: fontSize.base,
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  addButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  inputCard: {
    marginBottom: spacing.xl,
  },
  inputButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  taskList: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  taskCard: {},
  taskCompleted: {
    opacity: 0.6,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  taskContent: {
    flex: 1,
  },
  taskText: {
    fontSize: fontSize.base,
    marginBottom: spacing.sm,
  },
  taskTextCompleted: {
    textDecorationLine: 'line-through',
  },
  priorityButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  priorityButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  loadingText: {
    fontSize: fontSize.base,
    marginTop: spacing.md,
  },
  emptyCard: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: fontSize.base,
  },
  tipsCard: {},
  tipsTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.sm,
  },
  tipsText: {
    fontSize: fontSize.sm,
    lineHeight: 22,
  },
});

export default FocusSortScreen;
