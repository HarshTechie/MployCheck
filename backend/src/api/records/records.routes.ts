import { Router } from 'express';

import { requireAuth } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { RecordsController } from './records.controller';
import {
  createRecordSchema,
  idParamSchema,
  listRecordsQuery,
  updateRecordSchema,
} from './records.validators';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listRecordsQuery, 'query'), RecordsController.list);
router.get('/:id', validate(idParamSchema, 'params'), RecordsController.getById);
router.post('/', validate(createRecordSchema), RecordsController.create);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateRecordSchema),
  RecordsController.update,
);
router.delete('/:id', validate(idParamSchema, 'params'), RecordsController.remove);

export { router as recordsRouter };
