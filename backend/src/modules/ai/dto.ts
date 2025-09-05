import { z } from "zod";

export const CreateDTO = z.object({});
export const UpdateDTO = z.object({});

export type CreateInput = z.infer<typeof CreateDTO>;
export type UpdateInput = z.infer<typeof UpdateDTO>;
