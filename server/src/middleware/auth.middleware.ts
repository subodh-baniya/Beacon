import jwt from 'jsonwebtoken';
import {apiResponse} from '../utils/apiResponse.js';
import{ asyncHandler }from '../utils/asynchandler.js';


const authenticate = asyncHandler(async (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return apiResponse(res, 401, 'Authorization header missing or malformed', {});
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    req.user = decoded;
    next();
  } catch (err:any) {
    return apiResponse(res, 401, 'Invalid or expired token', {error: err.message});
  }
});

export default authenticate;
