import { Module } from '@nestjs/common';
import { AppealsModule } from '../appeals/appeals.module';
import { UsersModule } from '../users/users.module';
import { AdminService } from './admin.service';
import { AppealFlowService } from './appeal-flow.service';
import { AppealUpdate } from './appeal.update';
import { BotSetupService } from './bot.setup.service';
import { BotUpdate } from './bot.update';
import { NotifyService } from './notify.service';
import { ReplyService } from './reply.service';

@Module({
  imports: [UsersModule, AppealsModule],
  providers: [
    // servislar
    NotifyService,
    AppealFlowService,
    ReplyService,
    AdminService,
    BotSetupService,
    // handlerlar (@Update)
    BotUpdate,
    AppealUpdate,
  ],
})
export class BotModule {}
