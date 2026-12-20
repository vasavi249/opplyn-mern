import { Router } from 'express';
import {
  createPreparation,
  deletePreparation,
  getPreparationById,
  listPreparations,
  updatePreparation,
} from '../controllers/preparationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.route('/').get(listPreparations).post(createPreparation);
router.route('/:id').get(getPreparationById).put(updatePreparation).delete(deletePreparation);

export default router;
