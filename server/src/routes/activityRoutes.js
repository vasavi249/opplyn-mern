import { Router } from 'express';
import {
  listActivities,
  listApplicationActivities,
} from '../controllers/activityController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', listActivities);
router.get('/:applicationId', listApplicationActivities);

export default router;
