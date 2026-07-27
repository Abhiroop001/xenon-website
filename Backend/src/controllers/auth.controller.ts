import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User.model.js';
import { JudgeModel } from '../models/Judge.model.js';
import { AppError } from '../middleware/error.middleware.js';
import type { ApiResponse } from '../types/api.types.js';

function signToken(payload: object, expiresIn: string = '7d'): string {
  return jwt.sign(payload, process.env['JWT_SECRET']!, { expiresIn } as jwt.SignOptions);
}

export const registerUser = async (req: Request, res: Response) => {
  const { fullName, email, password, confirmPassword, age, phone, address } = req.body as {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
    age: number;
    phone: string;
    address: string;
  };

  if (password !== confirmPassword) {
    throw new AppError('Passwords do not match.', 400);
  }

  const existing = await UserModel.findOne({ email: email.toLowerCase() });
  if (existing) throw new AppError('An account with that email already exists.', 409);

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await UserModel.create({
    fullName,
    email,
    passwordHash,
    authProvider: 'local',
    age,
    phone,
    address,
  });

  const token = signToken({ sub: user._id.toString(), role: 'user', email: user.email });

  res.status(201).json({
    success: true,
    data: { token, user: { id: user._id, fullName: user.fullName, email: user.email } },
    message: 'Account created successfully.',
  } satisfies ApiResponse);
};

export const loginUser = async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };

  const user = await UserModel.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) throw new AppError('Invalid email or password.', 401);

  const token = signToken({ sub: user._id.toString(), role: 'user', email: user.email });

  res.json({
    success: true,
    data: { token, user: { id: user._id, fullName: user.fullName, email: user.email } },
  } satisfies ApiResponse);
};

export const loginJudge = async (req: Request, res: Response) => {
  const { judgeId, password } = req.body as { judgeId: string; password: string };

  const judge = await JudgeModel.findOne({ judgeId, isActive: true });
  if (!judge) throw new AppError('Invalid Judge ID or password.', 401);

  const isMatch = await bcrypt.compare(password, judge.passwordHash);
  if (!isMatch) throw new AppError('Invalid Judge ID or password.', 401);

  const token = signToken({
    sub:        judge._id.toString(),
    judgeId:    judge.judgeId,
    role:       'judge',
    department: judge.department,
  });

  res.json({
    success: true,
    data: {
      token,
      judge: {
        id:         judge._id,
        judgeId:    judge.judgeId,
        fullName:   judge.fullName,
        department: judge.department,
      },
    },
  } satisfies ApiResponse);
};

export const getJudgeMe = async (req: Request, res: Response) => {
  const judgeId = req.judge?.sub;
  
  const judge = await JudgeModel.findById(judgeId).populate('assignedEvents');
  if (!judge) throw new AppError('Judge not found.', 404);

  res.json({
    success: true,
    data: {
      judge: {
        id:         judge._id,
        judgeId:    judge.judgeId,
        fullName:   judge.fullName,
        department: judge.department,
      },
      assignedEvents: judge.assignedEvents,
    },
  } satisfies ApiResponse);
};

export const loginAdmin = async (req: Request, res: Response) => {
  const { username, password } = req.body as { username: string; password: string };

  const adminUsername     = process.env['ADMIN_USERNAME'];
  const adminPasswordHash = process.env['ADMIN_PASSWORD_HASH'];

  if (!adminUsername || !adminPasswordHash) {
    throw new AppError('Admin credentials are not configured on the server.', 500);
  }

  if (username !== adminUsername) {
    throw new AppError('Invalid admin credentials.', 401);
  }

  const isMatch = await bcrypt.compare(password, adminPasswordHash);
  if (!isMatch) throw new AppError('Invalid admin credentials.', 401);

  const token = signToken({ sub: 'admin', role: 'admin' }, '12h');

  res.json({
    success: true,
    data: { token },
  } satisfies ApiResponse);
};

export const googleAuthCallbackResponse = (req: Request, res: Response) => {
  let frontendUrl = process.env['CORS_ORIGIN_USER'] || 'https://xenon-user-frontend.vercel.app';
  if (req.query['state']) {
    try {
      const decoded = Buffer.from(req.query['state'] as string, 'base64').toString('utf-8');
      if (decoded.startsWith('http')) {
        frontendUrl = new URL(decoded).origin;
      }
    } catch {}
  }

  const user = req.user as any;
  if (!user) {
    return res.redirect(`${frontendUrl}/login?error=auth_failed`);
  }

  const token = signToken({ sub: user._id.toString(), role: 'user', email: user.email });
  const userPayload = encodeURIComponent(JSON.stringify({
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
  }));

  res.redirect(`${frontendUrl}/oauth/callback?token=${token}&user=${userPayload}`);
};
