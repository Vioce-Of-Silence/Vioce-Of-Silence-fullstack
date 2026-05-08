import { Controller, Post, Get, Put, Body, Query, Param, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SendMessageDto } from './dto/chat.dto';

@ApiTags('Chat')
@Controller('chat')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('send')
  @ApiOperation({ summary: 'Send a chat message' })
  async send(@Req() req: any, @Body() dto: SendMessageDto) {
    const message = await this.chatService.sendMessage(
      req.user.id,
      dto.receiverId,
      dto.message,
      dto.messageType,
      dto.isGloveInput,
    );
    return { success: true, data: message };
  }

  @Get('messages')
  @ApiOperation({ summary: 'Get messages with a user' })
  async getMessages(@Req() req: any, @Query('userId') userId: string, @Query('limit') limit?: number) {
    const messages = await this.chatService.getMessages(req.user.id, userId, limit);
    return { success: true, data: messages };
  }

  @Get('conversations')
  @ApiOperation({ summary: 'List conversations' })
  async getConversations(@Req() req: any) {
    const conversations = await this.chatService.getConversations(req.user.id);
    return { success: true, data: { conversations } };
  }

  @Put('read/:id')
  @ApiOperation({ summary: 'Mark message as read' })
  async markRead(@Param('id') id: string) {
    await this.chatService.markAsRead(id);
    return { success: true, message: 'Message marked as read' };
  }
}
