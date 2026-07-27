import type { Request, Response } from 'express';
import { UserModel } from '../models/User.model.js';
import { AppError } from '../middleware/error.middleware.js';
import { getOrSet, invalidateCache } from '../utils/cache.util.js';
import { CacheKeys, CacheTTL } from '../config/redis.config.js';
import type { ApiResponse } from '../types/api.types.js';

export const getUserDashboard = async (req: Request, res: Response) => {
  const userId = req.user!.sub as string;

  const profile = await getOrSet(
    CacheKeys.USER_DASHBOARD(userId),
    CacheTTL.USER_DASHBOARD,
    () =>
      UserModel.findById(userId)
        .select('-passwordHash')
        .populate({
          path:   'eventHistory.eventId',
          select: 'name status startDate endDate allowedFileTypes programId',
        })
        .populate({
          path:   'eventHistory.programId',
          select: 'name imageUrl',
        })
        .lean()
  );

  if (!profile) throw new AppError('User not found.', 404);

  res.json({ success: true, data: profile } satisfies ApiResponse);
};

export const updateUserProfile = async (req: Request, res: Response) => {
  const userId = req.user!.sub as string;
  const { fullName, phone, address, avatarUrl } = req.body as {
    fullName?: string;
    phone?: string;
    address?: string;
    avatarUrl?: string;
  };

  const updates: Record<string, any> = {};
  if (fullName !== undefined) updates.fullName = fullName;
  if (phone !== undefined) updates.phone = phone;
  if (address !== undefined) updates.address = address;
  if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;

  const user = await UserModel.findByIdAndUpdate(
    userId,
    updates,
    { new: true, runValidators: true }
  ).select('-passwordHash');

  if (!user) throw new AppError('User not found.', 404);

  await invalidateCache(CacheKeys.USER_PROFILE(userId), CacheKeys.USER_DASHBOARD(userId));

  res.json({ success: true, data: user } satisfies ApiResponse);
};
