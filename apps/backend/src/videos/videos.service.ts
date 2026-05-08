import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Video, VideoDocument } from './schemas/video.schema';

@Injectable()
export class VideosService {
  private readonly logger = new Logger('Videos');

  constructor(@InjectModel(Video.name) private videoModel: Model<VideoDocument>) {}

  async create(data: Partial<Video>): Promise<VideoDocument> {
    return this.videoModel.create(data);
  }

  async findAll(category?: string, limit = 50): Promise<VideoDocument[]> {
    const filter: any = { isPublic: true };
    if (category) filter.category = category;
    return this.videoModel.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
  }

  async findById(id: string): Promise<VideoDocument> {
    const video = await this.videoModel.findById(id);
    if (!video) throw new NotFoundException('Video not found');
    return video;
  }

  async incrementViews(id: string): Promise<void> {
    await this.videoModel.findByIdAndUpdate(id, { $inc: { views: 1 } });
  }

  async delete(id: string, userId: string): Promise<void> {
    const video = await this.videoModel.findOne({ _id: id, uploadedBy: userId });
    if (!video) throw new NotFoundException('Video not found or unauthorized');
    await video.deleteOne();
  }
}
