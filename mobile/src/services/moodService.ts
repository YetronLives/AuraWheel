/**
 * Mood Averaging Service
 * 
 * Handles the calculation and storage of daily, weekly, monthly, and yearly mood summaries.
 * - Daily: Averages all mood logs for a specific day
 * - Weekly: Averages all daily summaries for a calendar week (Mon-Sun)
 * - Monthly: Averages all weekly summaries for a month
 * - Yearly: Averages all monthly summaries for a year
 */

import { supabase } from './supabase';

export interface MoodLog {
  id: string;
  user_id: string;
  primary_emotion: string;
  secondary_emotion: string;
  intensity: number;
  notes?: string;
  logged_at: string;
}

export interface DailyMoodSummary {
  id?: string;
  user_id: string;
  summary_date: string;
  dominant_emotion: string | null;
  avg_intensity: number | null;
  entry_count: number;
  mood_score: number | null;
  emotions_breakdown: Record<string, number>;
}

export interface WeeklyMoodSummary {
  id?: string;
  user_id: string;
  week_start: string;
  week_number: number;
  year: number;
  dominant_emotion: string | null;
  avg_intensity: number | null;
  avg_mood_score: number | null;
  day_count: number;
  emotions_breakdown: Record<string, number>;
}

export interface MonthlyMoodSummary {
  id?: string;
  user_id: string;
  month: number;
  year: number;
  dominant_emotion: string | null;
  avg_intensity: number | null;
  avg_mood_score: number | null;
  week_count: number;
  emotions_breakdown: Record<string, number>;
}

export interface YearlyMoodSummary {
  id?: string;
  user_id: string;
  year: number;
  dominant_emotion: string | null;
  avg_intensity: number | null;
  avg_mood_score: number | null;
  month_count: number;
  emotions_breakdown: Record<string, number>;
}

/**
 * Get the Monday of the week for a given date
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  return new Date(d.setDate(diff));
}

/**
 * Format date as YYYY-MM-DD for database queries
 */
export function formatDateForDB(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Get dominant emotion from a breakdown object
 */
function getDominantEmotion(breakdown: Record<string, number>): string | null {
  const entries = Object.entries(breakdown);
  if (entries.length === 0) return null;
  
  return entries.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

/**
 * Calculate and save daily mood summary for a user
 */
export async function calculateDailySummary(
  userId: string,
  date: Date
): Promise<DailyMoodSummary | null> {
  const dateStr = formatDateForDB(date);
  const startOfDay = `${dateStr}T00:00:00.000Z`;
  const endOfDay = `${dateStr}T23:59:59.999Z`;

  try {
    // Fetch all mood logs for the day
    const { data: moodLogs, error: fetchError } = await supabase
      .from('mood_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('logged_at', startOfDay)
      .lte('logged_at', endOfDay);

    if (fetchError) {
      console.error('Error fetching mood logs for daily summary:', fetchError);
      return null;
    }

    if (!moodLogs || moodLogs.length === 0) {
      // No mood logs for this day
      return null;
    }

    // Calculate statistics
    const entryCount = moodLogs.length;
    const avgIntensity = moodLogs.reduce((sum, log) => sum + (log.intensity || 0), 0) / entryCount;
    const moodScore = Math.round(avgIntensity * 10); // Convert 1-10 intensity to 0-100 score

    // Calculate emotions breakdown
    const emotionsBreakdown: Record<string, number> = {};
    moodLogs.forEach((log) => {
      const emotion = log.primary_emotion;
      emotionsBreakdown[emotion] = (emotionsBreakdown[emotion] || 0) + 1;
    });

    const dominantEmotion = getDominantEmotion(emotionsBreakdown);

    const summary: DailyMoodSummary = {
      user_id: userId,
      summary_date: dateStr,
      dominant_emotion: dominantEmotion,
      avg_intensity: Math.round(avgIntensity * 10) / 10,
      entry_count: entryCount,
      mood_score: moodScore,
      emotions_breakdown: emotionsBreakdown,
    };

    // Upsert the daily summary
    const { data, error } = await supabase
      .from('daily_mood_summary')
      .upsert(summary, { onConflict: 'user_id,summary_date' })
      .select()
      .single();

    if (error) {
      console.error('Error saving daily summary:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Failed to calculate daily summary:', err);
    return null;
  }
}

/**
 * Calculate and save weekly mood summary for a user
 */
export async function calculateWeeklySummary(
  userId: string,
  weekStart: Date
): Promise<WeeklyMoodSummary | null> {
  const weekStartStr = formatDateForDB(weekStart);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekEndStr = formatDateForDB(weekEnd);

  try {
    // Fetch all daily summaries for the week
    const { data: dailySummaries, error: fetchError } = await supabase
      .from('daily_mood_summary')
      .select('*')
      .eq('user_id', userId)
      .gte('summary_date', weekStartStr)
      .lte('summary_date', weekEndStr);

    if (fetchError) {
      console.error('Error fetching daily summaries for weekly:', fetchError);
      return null;
    }

    if (!dailySummaries || dailySummaries.length === 0) {
      return null;
    }

    // Calculate statistics
    const dayCount = dailySummaries.length;
    const avgIntensity = dailySummaries.reduce((sum, s) => sum + (s.avg_intensity || 0), 0) / dayCount;
    const avgMoodScore = Math.round(dailySummaries.reduce((sum, s) => sum + (s.mood_score || 0), 0) / dayCount);

    // Aggregate emotions breakdown
    const emotionsBreakdown: Record<string, number> = {};
    dailySummaries.forEach((s) => {
      if (s.emotions_breakdown) {
        Object.entries(s.emotions_breakdown as Record<string, number>).forEach(([emotion, count]) => {
          emotionsBreakdown[emotion] = (emotionsBreakdown[emotion] || 0) + count;
        });
      }
    });

    const dominantEmotion = getDominantEmotion(emotionsBreakdown);

    // Get week number
    const startOfYear = new Date(weekStart.getFullYear(), 0, 1);
    const days = Math.floor((weekStart.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);

    const summary: WeeklyMoodSummary = {
      user_id: userId,
      week_start: weekStartStr,
      week_number: weekNumber,
      year: weekStart.getFullYear(),
      dominant_emotion: dominantEmotion,
      avg_intensity: Math.round(avgIntensity * 10) / 10,
      avg_mood_score: avgMoodScore,
      day_count: dayCount,
      emotions_breakdown: emotionsBreakdown,
    };

    // Upsert the weekly summary
    const { data, error } = await supabase
      .from('weekly_mood_summary')
      .upsert(summary, { onConflict: 'user_id,week_start' })
      .select()
      .single();

    if (error) {
      console.error('Error saving weekly summary:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Failed to calculate weekly summary:', err);
    return null;
  }
}

/**
 * Calculate and save monthly mood summary for a user
 */
export async function calculateMonthlySummary(
  userId: string,
  month: number,
  year: number
): Promise<MonthlyMoodSummary | null> {
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0); // Last day of month

  try {
    // Fetch all weekly summaries that fall within this month
    const { data: weeklySummaries, error: fetchError } = await supabase
      .from('weekly_mood_summary')
      .select('*')
      .eq('user_id', userId)
      .gte('week_start', formatDateForDB(monthStart))
      .lte('week_start', formatDateForDB(monthEnd));

    if (fetchError) {
      console.error('Error fetching weekly summaries for monthly:', fetchError);
      return null;
    }

    if (!weeklySummaries || weeklySummaries.length === 0) {
      return null;
    }

    // Calculate statistics
    const weekCount = weeklySummaries.length;
    const avgIntensity = weeklySummaries.reduce((sum, s) => sum + (s.avg_intensity || 0), 0) / weekCount;
    const avgMoodScore = Math.round(weeklySummaries.reduce((sum, s) => sum + (s.avg_mood_score || 0), 0) / weekCount);

    // Aggregate emotions breakdown
    const emotionsBreakdown: Record<string, number> = {};
    weeklySummaries.forEach((s) => {
      if (s.emotions_breakdown) {
        Object.entries(s.emotions_breakdown as Record<string, number>).forEach(([emotion, count]) => {
          emotionsBreakdown[emotion] = (emotionsBreakdown[emotion] || 0) + count;
        });
      }
    });

    const dominantEmotion = getDominantEmotion(emotionsBreakdown);

    const summary: MonthlyMoodSummary = {
      user_id: userId,
      month,
      year,
      dominant_emotion: dominantEmotion,
      avg_intensity: Math.round(avgIntensity * 10) / 10,
      avg_mood_score: avgMoodScore,
      week_count: weekCount,
      emotions_breakdown: emotionsBreakdown,
    };

    // Upsert the monthly summary
    const { data, error } = await supabase
      .from('monthly_mood_summary')
      .upsert(summary, { onConflict: 'user_id,month,year' })
      .select()
      .single();

    if (error) {
      console.error('Error saving monthly summary:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Failed to calculate monthly summary:', err);
    return null;
  }
}

/**
 * Calculate and save yearly mood summary for a user
 */
export async function calculateYearlySummary(
  userId: string,
  year: number
): Promise<YearlyMoodSummary | null> {
  try {
    // Fetch all monthly summaries for the year
    const { data: monthlySummaries, error: fetchError } = await supabase
      .from('monthly_mood_summary')
      .select('*')
      .eq('user_id', userId)
      .eq('year', year);

    if (fetchError) {
      console.error('Error fetching monthly summaries for yearly:', fetchError);
      return null;
    }

    if (!monthlySummaries || monthlySummaries.length === 0) {
      return null;
    }

    // Calculate statistics
    const monthCount = monthlySummaries.length;
    const avgIntensity = monthlySummaries.reduce((sum, s) => sum + (s.avg_intensity || 0), 0) / monthCount;
    const avgMoodScore = Math.round(monthlySummaries.reduce((sum, s) => sum + (s.avg_mood_score || 0), 0) / monthCount);

    // Aggregate emotions breakdown
    const emotionsBreakdown: Record<string, number> = {};
    monthlySummaries.forEach((s) => {
      if (s.emotions_breakdown) {
        Object.entries(s.emotions_breakdown as Record<string, number>).forEach(([emotion, count]) => {
          emotionsBreakdown[emotion] = (emotionsBreakdown[emotion] || 0) + count;
        });
      }
    });

    const dominantEmotion = getDominantEmotion(emotionsBreakdown);

    const summary: YearlyMoodSummary = {
      user_id: userId,
      year,
      dominant_emotion: dominantEmotion,
      avg_intensity: Math.round(avgIntensity * 10) / 10,
      avg_mood_score: avgMoodScore,
      month_count: monthCount,
      emotions_breakdown: emotionsBreakdown,
    };

    // Upsert the yearly summary
    const { data, error } = await supabase
      .from('yearly_mood_summary')
      .upsert(summary, { onConflict: 'user_id,year' })
      .select()
      .single();

    if (error) {
      console.error('Error saving yearly summary:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Failed to calculate yearly summary:', err);
    return null;
  }
}

/**
 * Save a mood log and recalculate the daily summary
 * This should be called after the user logs their mood
 */
export async function saveMoodAndUpdateSummary(
  userId: string,
  primaryEmotion: string,
  secondaryEmotion: string,
  intensity: number,
  notes?: string
): Promise<{ moodLog: MoodLog | null; dailySummary: DailyMoodSummary | null }> {
  try {
    // Save the mood log
    const { data: moodLog, error: insertError } = await supabase
      .from('mood_logs')
      .insert({
        user_id: userId,
        primary_emotion: primaryEmotion,
        secondary_emotion: secondaryEmotion,
        intensity,
        notes,
        logged_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error saving mood log:', insertError);
      return { moodLog: null, dailySummary: null };
    }

    // Recalculate the daily summary for today
    const dailySummary = await calculateDailySummary(userId, new Date());

    return { moodLog, dailySummary };
  } catch (err) {
    console.error('Failed to save mood and update summary:', err);
    return { moodLog: null, dailySummary: null };
  }
}

/**
 * Trigger end-of-day processing
 * Should be called at midnight or when appropriate
 */
export async function processEndOfDay(userId: string, date: Date): Promise<void> {
  try {
    // Calculate daily summary
    await calculateDailySummary(userId, date);

    // Check if it's end of week (Sunday)
    if (date.getDay() === 0) {
      const weekStart = getWeekStart(date);
      await calculateWeeklySummary(userId, weekStart);

      // Check if it's end of month (last Sunday of month)
      const nextWeek = new Date(date);
      nextWeek.setDate(nextWeek.getDate() + 7);
      if (nextWeek.getMonth() !== date.getMonth()) {
        await calculateMonthlySummary(userId, date.getMonth() + 1, date.getFullYear());

        // Check if it's end of year (December)
        if (date.getMonth() === 11) {
          await calculateYearlySummary(userId, date.getFullYear());
        }
      }
    }
  } catch (err) {
    console.error('Failed to process end of day:', err);
  }
}

/**
 * Fetch mood summaries for display
 */
export async function fetchMoodSummaries(
  userId: string,
  period: 'daily' | 'weekly' | 'monthly' | 'yearly',
  limit: number = 30
): Promise<any[]> {
  try {
    let table: string;
    let orderBy: string;

    switch (period) {
      case 'daily':
        table = 'daily_mood_summary';
        orderBy = 'summary_date';
        break;
      case 'weekly':
        table = 'weekly_mood_summary';
        orderBy = 'week_start';
        break;
      case 'monthly':
        table = 'monthly_mood_summary';
        orderBy = 'year,month';
        break;
      case 'yearly':
        table = 'yearly_mood_summary';
        orderBy = 'year';
        break;
    }

    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order(orderBy.split(',')[0], { ascending: false })
      .limit(limit);

    if (error) {
      console.error(`Error fetching ${period} summaries:`, error);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error(`Failed to fetch ${period} summaries:`, err);
    return [];
  }
}

export default {
  calculateDailySummary,
  calculateWeeklySummary,
  calculateMonthlySummary,
  calculateYearlySummary,
  saveMoodAndUpdateSummary,
  processEndOfDay,
  fetchMoodSummaries,
  getWeekStart,
  formatDateForDB,
};
