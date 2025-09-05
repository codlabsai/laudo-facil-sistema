import { supabase } from "../../config/supabase";
const table = "export";

export async function list() {
  const { data, error } = await supabase.from(table).select("*").limit(50);
  if (error) throw error;
  return data;
}
export async function create(payload: any) {
  const { data, error } = await supabase.from(table).insert(payload).select("*").single();
  if (error) throw error;
  return data;
}
export async function read(id: string) {
  const { data, error } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}
export async function update(id: string, payload: any) {
  const { data, error } = await supabase.from(table).update(payload).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}
export async function remove(id: string) {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
  return true;
}
