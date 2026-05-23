import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { created, noContent, ok } from '../../utils/response';
import { UsersService } from './users.service';

export const UsersController = {
  list: asyncHandler(async (req, res) => {
    const result = await UsersService.list(req.query as never);
    return ok(res, result.items, { page: result.page, limit: result.limit, total: result.total });
  }),

  getById: asyncHandler(async (req, res) => {
    const user = await UsersService.getById(req.params.id);
    return ok(res, user);
  }),

  create: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    const user = await UsersService.create(req.body, req.user.id);
    return created(res, user);
  }),

  update: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    const user = await UsersService.update(req.params.id, req.body, req.user.id);
    return ok(res, user);
  }),

  remove: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    await UsersService.remove(req.params.id, req.user.id);
    return noContent(res);
  }),
};
