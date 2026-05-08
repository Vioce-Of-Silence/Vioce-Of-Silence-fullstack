import { Controller, Get, Post, Put, Param, Req, UseGuards, Body, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { SessionsService } from './sessions.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Sessions')
@Controller('sessions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post('start')
  @ApiOperation({ summary: 'Start a new glove session' })
  async start(@Req() req: any) {
    const session = await this.sessionsService.startSession(req.user.id);
    return { success: true, data: { session } };
  }

  @Put(':id/end')
  @ApiOperation({ summary: 'End a session' })
  async end(@Param('id') id: string) {
    const session = await this.sessionsService.endSession(id);
    return { success: true, data: { session } };
  }

  @Get()
  @ApiOperation({ summary: 'Get user sessions' })
  async findAll(@Req() req: any, @Query('limit') limit?: number) {
    const sessions = await this.sessionsService.getUserSessions(req.user.id, limit);
    return { success: true, data: { sessions } };
  }
}
