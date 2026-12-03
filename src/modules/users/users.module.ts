import {
  BadRequestException,
  Body,
  Controller,
  Inject,
  Module,
  Post,
} from '@nestjs/common';

import CreateUserUseCase = require('../../application/use-cases/user/CreateUserUseCase');
import InMemoryUserRepository = require('../../infrastructure/repositories/in-memory/UserRepository');
import serializeUser = require('../../presentation/serializers/user.serializer');

const USER_REPOSITORY = Symbol('USER_REPOSITORY');

@Controller('users')
class UsersController {
  constructor(
    @Inject(CreateUserUseCase)
    private readonly createUser: CreateUserUseCase,
  ) {}

  @Post()
  async create(@Body() body: { username?: unknown; email?: unknown } | null) {
    const username = body?.username;
    const email = body?.email;

    if (typeof username !== 'string' || !username.trim()) {
      throw new BadRequestException('username is required');
    }

    if (typeof email !== 'string' || !email.trim()) {
      throw new BadRequestException('email is required');
    }

    const user = await this.createUser.execute({ username, email });
    return serializeUser(user);
  }
}

@Module({
  controllers: [UsersController],
  providers: [
    {
      provide: USER_REPOSITORY,
      useFactory: () => new InMemoryUserRepository(),
    },
    {
      provide: CreateUserUseCase,
      inject: [USER_REPOSITORY],
      useFactory: (repository: InMemoryUserRepository) =>
        new CreateUserUseCase(repository),
    },
  ],
})
export class UsersModule {}