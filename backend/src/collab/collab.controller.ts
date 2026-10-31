import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CollabService } from './collab.service';
import { AcceptInviteDto, ActivityQueryDto, CommentDto, InviteDto, MemberRoleDto } from './dto/collab.dto';

@ApiTags('Cộng tác nhóm (C1)')
@Controller()
@UseGuards(JwtAuthGuard)
export class CollabController {
  constructor(private readonly collab: CollabService) {}

  @Get('spaces/:id/members')
  members(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.collab.members(uid, id);
  }

  @Patch('spaces/:id/members/:userId')
  setRole(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string, @Param('userId', ParseUUIDPipe) target: string, @Body() dto: MemberRoleDto) {
    return this.collab.setRole(uid, id, target, dto.role);
  }

  @Delete('spaces/:id/members/:userId')
  removeMember(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string, @Param('userId', ParseUUIDPipe) target: string) {
    return this.collab.removeMember(uid, id, target);
  }

  @Post('spaces/:id/invites')
  invite(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: InviteDto) {
    return this.collab.invite(uid, id, dto.email, dto.role);
  }

  @Get('spaces/:id/invites')
  listInvites(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.collab.listInvites(uid, id);
  }

  @Delete('spaces/:id/invites/:inviteId')
  revokeInvite(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string, @Param('inviteId', ParseUUIDPipe) inviteId: string) {
    return this.collab.revokeInvite(uid, id, inviteId);
  }

  @Get('spaces/:id/activity')
  activity(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string, @Query() q: ActivityQueryDto) {
    return this.collab.activityFeed(uid, id, q.limit ?? 50, q.before);
  }

  @Get('invites/mine')
  myInvites(@CurrentUser('id') uid: string) {
    return this.collab.myInvites(uid);
  }

  @HttpCode(HttpStatus.OK)
  @Post('invites/accept')
  accept(@CurrentUser('id') uid: string, @Body() dto: AcceptInviteDto) {
    return this.collab.accept(uid, dto);
  }

  @Get('objects/:id/comments')
  listComments(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.collab.listComments(uid, id);
  }

  @Post('objects/:id/comments')
  addComment(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CommentDto) {
    return this.collab.addComment(uid, id, dto.content);
  }

  @Patch('comments/:id')
  editComment(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CommentDto) {
    return this.collab.editComment(uid, id, dto.content);
  }

  @Delete('comments/:id')
  deleteComment(@CurrentUser('id') uid: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.collab.deleteComment(uid, id);
  }
}
