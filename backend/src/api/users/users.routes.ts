import { Router } from 'express';

import { ROLES } from '../../config/constants';
import { requireAuth } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';
import { UsersController } from './users.controller';
import {
  createUserSchema,
  idParamSchema,
  listUsersQuery,
  updateUserSchema,
} from './users.validators';

const router = Router();

// All routes require authentication.
router.use(requireAuth);

// All users CRUD is admin-only.
router.use(requireRole(ROLES.ADMIN));

router.get('/', validate(listUsersQuery, 'query'), UsersController.list);
router.get('/:id', validate(idParamSchema, 'params'), UsersController.getById);
router.post('/', validate(createUserSchema), UsersController.create);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateUserSchema),
  UsersController.update,
);
router.delete('/:id', validate(idParamSchema, 'params'), UsersController.remove);

export { router as usersRouter };
