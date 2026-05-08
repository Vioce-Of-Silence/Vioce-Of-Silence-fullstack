import { Controller, Get, Post, Delete, Param, Query, Body, Req, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { VideosService } from './videos.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { diskStorage } from 'multer';
import { extname } from 'path';

@ApiTags('Videos')
@Controller('videos')
export class VideosController {
  constructor(private readonly videosService: VideosService) {}

  @Get()
  @ApiOperation({ summary: 'List all public videos' })
  async findAll(@Query('category') category?: string, @Query('limit') limit?: number) {
    const videos = await this.videosService.findAll(category, limit);
    return { success: true, data: { videos } };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get video by ID' })
  async findOne(@Param('id') id: string) {
    const video = await this.videosService.findById(id);
    await this.videosService.incrementViews(id);
    return { success: true, data: { video } };
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a video' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('video', {
      storage: diskStorage({
        destination: './uploads/videos',
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `${unique}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
    }),
  )
  async upload(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { title: string; description: string; category?: string },
  ) {
    const video = await this.videosService.create({
      title: body.title,
      description: body.description,
      category: body.category,
      videoUrl: `/uploads/videos/${file.filename}`,
      uploadedBy: req.user.id,
    });
    return { success: true, data: { video }, message: 'Video uploaded' };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a video' })
  async delete(@Param('id') id: string, @Req() req: any) {
    await this.videosService.delete(id, req.user.id);
    return { success: true, message: 'Video deleted' };
  }
}
