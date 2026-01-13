import { Message } from "../types/message";

const threadMemory = new Map<string, Message[]>();

export const appendToThread = (threadId: string, message: Message) => {
    const existing = threadMemory.get(threadId) || [];
    existing.push(message);
    threadMemory.set(threadId, existing);
};

export const getThreadHistory = (threadId: string): Message[] => {
    return threadMemory.get(threadId) || [];
};

export const resetThread = (threadId: string) => {
    threadMemory.delete(threadId);
};
