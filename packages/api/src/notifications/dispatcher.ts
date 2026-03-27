import { Response } from 'express';

export const connections = new Map<string, Response>();

export function registerConnection(contractorId: string, res: Response): void {
  connections.set(contractorId, res);
  res.on('close', () => {
    connections.delete(contractorId);
  });
}

export function push(contractorId: string, event: { type: string; data: unknown }): void {
  const res = connections.get(contractorId);
  if (res) {
    res.write(`event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`);
  }
}
