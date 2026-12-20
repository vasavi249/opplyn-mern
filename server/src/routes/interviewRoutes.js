import { Router } from 'express';
import {
  createInterview,
  deleteInterview,
  listInterviews,
  updateInterview,
} from '../controllers/interviewController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.route('/').get(listInterviews).post(createInterview);
router.route('/:id').put(updateInterview).delete(deleteInterview);

export default router;
