import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { created, noContent, ok } from '../../utils/response';
import { RecordsService } from './records.service';

export const RecordsController = {
  list: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    const result = await RecordsService.list(req.query as never, {
      id: req.user.id,
      role: req.user.role,
    });
    return ok(res, result.items, { page: result.page, limit: result.limit, total: result.total });
  }),

  getById: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    const record = await RecordsService.getById(req.params.id, {
      id: req.user.id,
      role: req.user.role,
    });
    return ok(res, record);
  }),

  create: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    const record = await RecordsService.create(req.body, { id: req.user.id, role: req.user.role });
    return created(res, record);
  }),

  update: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    const record = await RecordsService.update(req.params.id, req.body, {
      id: req.user.id,
      role: req.user.role,
    });
    return ok(res, record);
  }),

  remove: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    await RecordsService.remove(req.params.id, { id: req.user.id, role: req.user.role });
    return noContent(res);
  }),
};
