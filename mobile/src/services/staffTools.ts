import { supabase } from './supabase';
import {
  DutyShift,
  RoundsEntry,
  RoundsStatus,
  MaintenanceRequest,
  MaintenanceStatus,
  Recognition,
  ResidentFlag,
  FlagSeverity,
} from '../types';

// ---------------------------------------------------------------------------
// Duty shifts (clock in/out + scheduling)
// ---------------------------------------------------------------------------
export async function fetchDutyShifts(staffId: string): Promise<DutyShift[]> {
  const { data, error } = await supabase
    .from('duty_shifts')
    .select('*')
    .eq('staff_id', staffId)
    .order('scheduled_start', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as DutyShift[]) ?? [];
}

export async function fetchActiveDutyShift(staffId: string): Promise<DutyShift | null> {
  const { data, error } = await supabase
    .from('duty_shifts')
    .select('*')
    .eq('staff_id', staffId)
    .eq('status', 'active')
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as DutyShift) ?? null;
}

export async function createDutyShift(
  shift: Partial<DutyShift> & { staff_id: string }
): Promise<DutyShift> {
  const { data, error } = await supabase
    .from('duty_shifts')
    .insert(shift)
    .select()
    .single();
  if (error) throw error;
  return data as DutyShift;
}

// Clock in: mark a shift active. If no shift id is passed, start an ad-hoc shift now.
export async function startDutyShift(
  staffId: string,
  shiftId?: string,
  residenceHallId?: string
): Promise<DutyShift> {
  const nowIso = new Date().toISOString();
  if (shiftId) {
    const { data, error } = await supabase
      .from('duty_shifts')
      .update({ status: 'active', started_at: nowIso })
      .eq('id', shiftId)
      .select()
      .single();
    if (error) throw error;
    return data as DutyShift;
  }
  return createDutyShift({
    staff_id: staffId,
    residence_hall_id: residenceHallId,
    status: 'active',
    started_at: nowIso,
  });
}

export async function endDutyShift(shiftId: string): Promise<DutyShift> {
  const { data, error } = await supabase
    .from('duty_shifts')
    .update({ status: 'completed', ended_at: new Date().toISOString() })
    .eq('id', shiftId)
    .select()
    .single();
  if (error) throw error;
  return data as DutyShift;
}

// ---------------------------------------------------------------------------
// Rounds log
// ---------------------------------------------------------------------------
export async function fetchRounds(staffId: string, dutyShiftId?: string): Promise<RoundsEntry[]> {
  let query = supabase
    .from('rounds_log')
    .select('*')
    .eq('staff_id', staffId)
    .order('created_at', { ascending: false });
  if (dutyShiftId) query = query.eq('duty_shift_id', dutyShiftId);
  const { data, error } = await query.limit(50);
  if (error) throw error;
  return (data as RoundsEntry[]) ?? [];
}

export async function createRoundsEntry(entry: {
  staff_id: string;
  duty_shift_id?: string;
  place_id?: string;
  location_text?: string;
  note?: string;
  status?: RoundsStatus;
}): Promise<RoundsEntry> {
  const { data, error } = await supabase
    .from('rounds_log')
    .insert({ status: 'ok', ...entry })
    .select()
    .single();
  if (error) throw error;
  return data as RoundsEntry;
}

// ---------------------------------------------------------------------------
// Maintenance / work orders
// ---------------------------------------------------------------------------
export async function fetchMaintenanceRequests(
  status?: MaintenanceStatus
): Promise<MaintenanceRequest[]> {
  let query = supabase
    .from('maintenance_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (status) query = query.eq('status', status);
  const { data, error } = await query;
  if (error) throw error;
  return (data as MaintenanceRequest[]) ?? [];
}

export async function createMaintenanceRequest(
  req: Partial<MaintenanceRequest> & { title: string; reported_by: string }
): Promise<MaintenanceRequest> {
  const { data, error } = await supabase
    .from('maintenance_requests')
    .insert(req)
    .select()
    .single();
  if (error) throw error;
  return data as MaintenanceRequest;
}

export async function updateMaintenanceStatus(
  id: string,
  status: MaintenanceStatus
): Promise<void> {
  const update: Record<string, unknown> = { status };
  if (status === 'resolved') update.resolved_at = new Date().toISOString();
  const { error } = await supabase.from('maintenance_requests').update(update).eq('id', id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Recognition / shout-outs
// ---------------------------------------------------------------------------
export async function fetchRecognitions(limit = 30): Promise<Recognition[]> {
  const { data, error } = await supabase
    .from('recognitions')
    .select('*, from:users!recognitions_from_user_fkey(id, name, role)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as Recognition[]) ?? [];
}

export async function createRecognition(
  rec: Partial<Recognition> & { message: string; from_user: string }
): Promise<Recognition> {
  const { data, error } = await supabase
    .from('recognitions')
    .insert(rec)
    .select()
    .single();
  if (error) throw error;
  return data as Recognition;
}

// ---------------------------------------------------------------------------
// Concern / incident quick-report (reuses resident_flags)
// ---------------------------------------------------------------------------
export async function createResidentFlag(flag: {
  resident_id: string;
  ra_id?: string;
  severity: FlagSeverity;
  note?: string;
}): Promise<ResidentFlag> {
  const { data, error } = await supabase
    .from('resident_flags')
    .insert({
      resident_id: flag.resident_id,
      ra_id: flag.ra_id,
      severity: flag.severity,
      note: flag.note,
      source: 'ra_observation',
      status: 'open',
    })
    .select()
    .single();
  if (error) throw error;
  return data as ResidentFlag;
}
