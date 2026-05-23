import { Router } from 'express';

import { requireAuth } from '../../middleware/auth.middleware';
import { authLimiter } from '../../middleware/rateLimit.middleware';
import { validate } from '../../middleware/validate.middleware';
import { AuthController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.validators';

const router = Router();

// Rate-limit auth endpoints separately — protects against credential stuffing.
router.use(authLimiter);

router.post('/register', validate(registerSchema), AuthController.register);
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/logout', AuthController.logout);
router.get('/me', requireAuth, AuthController.me);

export { router as authRouter };
