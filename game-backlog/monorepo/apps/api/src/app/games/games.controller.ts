import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  createGameSchema,
  gameIdParamSchema,
  listGamesQuerySchema,
  logHoursSchema,
  updateGameSchema,
  type CreateGame,
  type Game,
  type GameIdParam,
  type GameListResponse,
  type ListGamesQuery,
  type LogHours,
  type UpdateGame,
} from '@org/contracts';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { GamesService } from './games.service';

@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

  /** GET /api/games — paginated, filterable, sortable list of the backlog. */
  @Get()
  list(
    @Query(new ZodValidationPipe(listGamesQuerySchema)) query: ListGamesQuery,
  ): Promise<GameListResponse> {
    return this.games.list(query);
  }

  /**
   * GET /api/games/:id — one game. 400 (`issues.id`) for a non-uuid id,
   * 404 when no game has it. The whole params object is validated, so the
   * error names the field; `id` is then pulled out of it.
   */
  @Get(':id')
  async findById(
    @Param(new ZodValidationPipe(gameIdParamSchema)) { id }: GameIdParam,
  ): Promise<Game> {
    const game = await this.games.findById(id);
    if (!game) {
      throw new NotFoundException({ message: 'Game not found', id });
    }
    return game;
  }

  /**
   * PATCH /api/games/:id — change any subset of a game's fields and get the
   * updated game back. 400 for a non-uuid id or an invalid/empty body, 404
   * when no game has the id (there is nothing to update, unlike DELETE).
   */
  @Patch(':id')
  async update(
    @Param(new ZodValidationPipe(gameIdParamSchema)) { id }: GameIdParam,
    @Body(new ZodValidationPipe(updateGameSchema)) body: UpdateGame,
  ): Promise<Game> {
    const game = await this.games.update(id, body);
    if (!game) {
      throw new NotFoundException({ message: 'Game not found', id });
    }
    return game;
  }

  /**
   * POST /api/games/:id/hours — add `hours` to the game's total (an untracked
   * game starts from 0) and get the updated game back. 400 for a non-uuid id
   * or a non-positive amount, 404 when no game has the id.
   */
  @Post(':id/hours')
  @HttpCode(200)
  async logHours(
    @Param(new ZodValidationPipe(gameIdParamSchema)) { id }: GameIdParam,
    @Body(new ZodValidationPipe(logHoursSchema)) body: LogHours,
  ): Promise<Game> {
    const game = await this.games.logHours(id, body);
    if (!game) {
      throw new NotFoundException({ message: 'Game not found', id });
    }
    return game;
  }

  /**
   * DELETE /api/games/:id — 204 whether or not the game existed, so a retry or
   * a second tab gets the same answer. 400 (`issues.id`) for a non-uuid id.
   */
  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param(new ZodValidationPipe(gameIdParamSchema)) { id }: GameIdParam,
  ): Promise<void> {
    return this.games.remove(id);
  }

  /** POST /api/games — add a game to the backlog. Responds 201 with the created game. */
  @Post()
  create(
    @Body(new ZodValidationPipe(createGameSchema)) body: CreateGame,
  ): Promise<Game> {
    return this.games.create(body);
  }
}
