import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Chat, ChatDocument } from './schemas/chat.schema';

@Injectable()
export class ChatService {
  private readonly logger = new Logger('Chat');

  constructor(@InjectModel(Chat.name) private chatModel: Model<ChatDocument>) {}

  /** Send a message */
  async sendMessage(senderId: string, receiverId: string, message: string, messageType = 'text', isGloveInput = false) {
    const chat = await this.chatModel.create({
      sender: senderId,
      receiver: receiverId,
      message,
      messageType,
      isGloveInput,
    });
    return chat.populate('sender receiver', 'name email');
  }

  /** Get messages between two users */
  async getMessages(userId1: string, userId2: string, limit = 50) {
    return this.chatModel
      .find({
        $or: [
          { sender: userId1, receiver: userId2 },
          { sender: userId2, receiver: userId1 },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('sender receiver', 'name email')
      .lean();
  }

  /** Get conversations list */
  async getConversations(userId: string) {
    const messages = await this.chatModel.aggregate([
      {
        $match: {
          $or: [
            { sender: { $eq: userId } },
            { receiver: { $eq: userId } },
          ],
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [{ $eq: ['$sender', userId] }, '$receiver', '$sender'],
          },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$receiver', userId] }, { $eq: ['$isRead', false] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    // Populate user details
    const populated = await this.chatModel.populate(messages, {
      path: '_id',
      model: 'User',
      select: 'name email',
    });

    return populated.map((conv: any) => ({
      user: conv._id,
      lastMessage: conv.lastMessage,
      unreadCount: conv.unreadCount,
    }));
  }

  /** Mark message as read */
  async markAsRead(messageId: string) {
    return this.chatModel.findByIdAndUpdate(messageId, { isRead: true }, { new: true });
  }
}
