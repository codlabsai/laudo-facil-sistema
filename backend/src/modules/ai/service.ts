import * as repo from "./repository";

export async function list() { return repo.list(); }
export async function create(input: any) { return repo.create(input); }
export async function read(id: string) { return repo.read(id); }
export async function update(id: string, input: any) { return repo.update(id, input); }
export async function remove(id: string) { return repo.remove(id); }
