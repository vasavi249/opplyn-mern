import { Router } from 'express';
import {
  getConversionInsights,
  getMonthlyInsights,
  getOverviewInsights,
} from '../controllers/insightsController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/overview', getOverviewInsights);
router.get('/monthly', getMonthlyInsights);
router.get('/conversion', getConversionInsights);

export default router;
