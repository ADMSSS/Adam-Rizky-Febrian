import type { ContactMessage, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '@/lib/db';
import {
  MESSAGE_STATUSES,
  type ContactMessageDTO,
  type MessageStatus,
} from '@/lib/types';
import {
  contactMessageSchema,
  type ContactMessageInput,
} from '@/lib/validation/schemas';

function toStatus(value: string): MessageStatus {
  return (MESSAGE_STATUSES as readonly string[]).includes(value)
    ? (value as MessageStatus)
    : 'unread';
}

function mapMessage(row: ContactMessage): ContactMessageDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    inquiryType: row.inquiryType,
    message: row.message,
    status: toStatus(row.status),
    createdAt: row.createdAt.toISOString(),
  };
}

export function createMessagesRepo(client: PrismaClient = defaultPrisma) {
  return {
    async listMessages(status?: MessageStatus): Promise<ContactMessageDTO[]> {
      const rows = await client.contactMessage.findMany({
        where: status ? { status } : {},
        orderBy: { createdAt: 'desc' },
      });
      return rows.map(mapMessage);
    },

    async createMessage(input: ContactMessageInput): Promise<ContactMessageDTO> {
      const data = contactMessageSchema.parse(input);
      const created = await client.contactMessage.create({
        data: {
          name: data.name,
          email: data.email,
          inquiryType: data.inquiryType,
          message: data.message,
          status: 'unread',
        },
      });
      return mapMessage(created);
    },

    async updateMessageStatus(
      id: string,
      status: MessageStatus
    ): Promise<ContactMessageDTO> {
      const updated = await client.contactMessage.update({
        where: { id },
        data: { status },
      });
      return mapMessage(updated);
    },

    async deleteMessage(id: string): Promise<void> {
      await client.contactMessage.delete({ where: { id } });
    },
  };
}

const defaultRepo = createMessagesRepo();

export const listMessages = defaultRepo.listMessages;
export const createMessage = defaultRepo.createMessage;
export const updateMessageStatus = defaultRepo.updateMessageStatus;
export const deleteMessage = defaultRepo.deleteMessage;
