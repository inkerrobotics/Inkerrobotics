import { Router } from 'express';
import { listBrandsPublic } from '../controllers/brandsController';
import { getCareersPublic } from '../controllers/careersController';

const router = Router();

router.get('/brands', listBrandsPublic);
router.get('/careers', getCareersPublic);

export default router;
