import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateNoteDto, UpdateNoteDto } from './dtos/note.dto';
import { NoteResponse, NoteService } from './note.service';

@Controller('notes')
@UseGuards(JwtAuthGuard)
export class NoteController {
  constructor(private readonly service: NoteService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string } | undefined,
    @Body() dto: CreateNoteDto,
  ): Promise<NoteResponse> {
    return this.service.create(user!.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<NoteResponse[]> {
    return this.service.findAll(user!.id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateNoteDto,
  ): Promise<NoteResponse> {
    return this.service.update(user!.id, id, dto);
  }

  @Delete(':id')
  delete(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
  ): Promise<{ status: 'ok' }> {
    return this.service.delete(user!.id, id);
  }
}
