import { Router } from 'express';
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  listApplications,
  updateApplication,
  updateTimelineEntryNote,
} from '../controllers/applicationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.route('/').get(listApplications).post(createApplication);
router.route('/:id').get(getApplicationById).put(updateApplication).delete(deleteApplication);
router.patch('/:id/timeline/:entryId', updateTimelineEntryNote);

export default router;
