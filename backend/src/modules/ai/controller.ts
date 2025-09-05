import { FastifyReply, FastifyRequest } from "fastify";
import * as service from "./service";

export async function list(_req: FastifyRequest, reply: FastifyReply) {
  reply.send(await service.list());
}

export async function create(req: FastifyRequest, reply: FastifyReply) {
  reply.status(201).send(await service.create(req.body as any));
}

export async function read(req: FastifyRequest, reply: FastifyReply) {
  const id = (req.params as any).id;
  const data = await service.read(id);
  if (!data) return reply.status(404).send({ error: "not_found" });
  reply.send(data);
}

export async function update(req: FastifyRequest, reply: FastifyReply) {
  const id = (req.params as any).id;
  reply.send(await service.update(id, req.body as any));
}

export async function remove(req: FastifyRequest, reply: FastifyReply) {
  const id = (req.params as any).id;
  await service.remove(id);
  reply.status(204).send();
}
