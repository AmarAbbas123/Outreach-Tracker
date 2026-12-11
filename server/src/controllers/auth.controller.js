import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import {
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} from '../utils/cookies.js';

const generateTokens = (userId) => {
  const accessToken = jwt.sign({ sub: userId }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_TTL || '15m',
  });
  const refreshToken = jwt.sign({ sub: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_TTL || '7d',
  });
  return { accessToken, refreshToken };
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user initially without workspace
    const user = new User({
      name,
      email,
      passwordHash,
    });

    // Create personal workspace for user
    const workspace = new Workspace({
      name: `${name}'s Workspace`,
      owner: user._id,
    });
    await workspace.save();

    user.workspace = workspace._id;
    await user.save();

    const { accessToken, refreshToken } = generateTokens(user._id);
    setRefreshTokenCookie(res, refreshToken);

    return res.status(201).json({
      success: true,
      data: {
        token: accessToken,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          workspace: user.workspace,
          timezone: user.timezone,
          signature: user.signature,
          followUpDays: user.followUpDays,
        },
      },
      message: 'Account created successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const { accessToken, refreshToken } = generateTokens(user._id);
    setRefreshTokenCookie(res, refreshToken);

    return res.json({
      success: true,
      data: {
        token: accessToken,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          workspace: user.workspace,
          timezone: user.timezone,
          signature: user.signature,
          followUpDays: user.followUpDays,
        },
      },
      message: 'Logged in successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token missing' });
    }

    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id);
    setRefreshTokenCookie(res, newRefreshToken);

    return res.json({
      success: true,
      data: {
        token: accessToken,
      },
      message: 'Token refreshed',
    });
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
};

export const logout = async (req, res) => {
  clearRefreshTokenCookie(res);
  return res.json({ success: true, message: 'Logged out successfully' });
};

export const forgotPassword = async (req, res, next) => {
  try {
    const normalizedEmail = req.body.email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    let devResetUrl;

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            resetPasswordTokenHash: tokenHash,
            resetPasswordExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
          },
        }
      );

      const requestOrigin = req.headers.origin;
      let isLocalOrigin = false;
      if (typeof requestOrigin === 'string') {
        try {
          const originUrl = new URL(requestOrigin);
          const host = originUrl.hostname.toLowerCase();
          const octets = host.split('.').map(Number);
          isLocalOrigin =
            ['http:', 'https:'].includes(originUrl.protocol) &&
            (host === 'localhost' || host === '127.0.0.1' ||
              (octets.length === 4 && octets.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) &&
                (octets[0] === 10 ||
                  (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
                  (octets[0] === 192 && octets[1] === 168))));
        } catch {
          isLocalOrigin = false;
        }
      }

      const clientUrl = (
        (process.env.NODE_ENV !== 'production' && isLocalOrigin ? requestOrigin : null) ||
        process.env.CLIENT_URL ||
        'http://localhost:5173'
      ).replace(/\/$/, '');
      const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

      console.log(`[Password Reset] Reset link for ${normalizedEmail}: ${resetUrl}`);

      if (process.env.NODE_ENV !== 'production') {
        devResetUrl = resetUrl;
      }
    }

    return res.json({
      success: true,
      message: 'If an account exists with that email, a password reset link has been sent.',
      ...(devResetUrl ? { data: { devResetUrl } } : {}),
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link is invalid or has expired. Please request a new one.',
      });
    }

    const salt = await bcrypt.genSalt(12);
    user.passwordHash = await bcrypt.hash(password, salt);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save();

    clearRefreshTokenCookie(res);

    return res.json({
      success: true,
      message: 'Password has been reset successfully. You can now sign in.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DEV ONLY: Reset or create any user's password directly.
 * POST /api/v1/auth/dev-reset  { email, newPassword, secret: "dev-reset-2024" }
 * Disabled automatically in production (NODE_ENV !== 'development').
 */
export const devResetPassword = async (req, res, next) => {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(404).json({ success: false, message: 'Not found' });
  }
  try {
    const { email, newPassword, secret } = req.body;
    if (secret !== 'dev-reset-2024') {
      return res.status(403).json({ success: false, message: 'Invalid secret' });
    }
    if (!email || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'email and newPassword (min 6 chars) required',
      });
    }

    // Show all existing users in response for convenience
    const allUsers = await User.find({}, 'email name').lean();

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (!existing) {
      // Create user first to get _id, then workspace
      const newUser = new User({
        name: email.split('@')[0],
        email: email.toLowerCase().trim(),
        passwordHash,
        role: 'owner',
        timezone: 'UTC',
        signature: '',
        followUpDays: 3,
      });
      const workspace = new Workspace({ name: `${newUser.name}'s Workspace`, owner: newUser._id });
      await workspace.save();
      newUser.workspace = workspace._id;
      await newUser.save();
      return res.json({
        success: true,
        action: 'created',
        message: `New user created: ${email}`,
        allUsers: allUsers.map((u) => u.email),
      });
    }

    existing.passwordHash = passwordHash;
    await existing.save();
    return res.json({
      success: true,
      action: 'reset',
      message: `Password reset for: ${email}`,
      allUsers: allUsers.map((u) => u.email),
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  return res.json({
    success: true,
    data: req.user,
  });
};

export const updateMe = async (req, res, next) => {
  try {
    const { name, timezone, signature, followUpDays, password } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (timezone) user.timezone = timezone;
    if (signature !== undefined) user.signature = signature;
    if (followUpDays) user.followUpDays = followUpDays;
    if (password) {
      const salt = await bcrypt.genSalt(12);
      user.passwordHash = await bcrypt.hash(password, salt);
    }

    await user.save();

    return res.json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        workspace: user.workspace,
        timezone: user.timezone,
        signature: user.signature,
        followUpDays: user.followUpDays,
      },
      message: 'Profile updated',
    });
  } catch (error) {
    next(error);
  }
};

