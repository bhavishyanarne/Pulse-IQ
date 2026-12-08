import { Router } from 'express';
import {
  createReading,
  listReadings,
  removeReading,
} from '../controllers/readingsController.ts';

const router = Router();

router.get('/readings', listReadings);
router.post('/readings', createReading);
router.delete('/readings/:id', removeReading);

export default router;
