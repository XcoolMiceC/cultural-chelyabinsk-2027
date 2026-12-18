import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { refreshTokenDb, userDb } from './database.js';

const JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET ||
  process.env.JWT_SECRET ||
  'cultural-chelyabinsk-access-secret-2027';

const JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET ||
  `${JWT_ACCESS_SECRET}-refresh`;

export const ACCESS_COOKIE_NAME = 'access_token';
export const REFRESH_COOKIE_NAME = 'refresh_token';
export const LEGACY_COOKIE_NAME = 'auth_token';
export const CSRF_COOKIE_NAME = 'csrf_token';

export const ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_TTL_SECONDS = 14 * 24 * 60 * 60; // 14 days

const IS_PROD = process.env.NODE_ENV === 'production';

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateAccessToken(user) {
  const userId = typeof user === 'object' ? user.id : user;
  const role = typeof user === 'object' ? user.role || 'user' : 'user';
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { userId, role, type: 'access', jti },
    JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TTL_SECONDS, subject: String(userId) }
  );
  return { token, jti, expiresIn: ACCESS_TTL_SECONDS };
}

export function generateRefreshToken(user) {
  const userId = typeof user === 'object' ? user.id : user;
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { userId, type: 'refresh', jti },
    JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TTL_SECONDS, subject: String(userId) }
  );
  const expiresAt = new Date(Date.now() + REFRESH_TTL_SECONDS * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
  return { token, jti, expiresAt };
}

// Backward-compatible alias
export function generateToken(user) {
  return generateAccessToken(user).token;
}

export function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_ACCESS_SECRET);
    if (decoded && decoded.type && decoded.type !== 'access') return null;
    return decoded;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET);
    if (!decoded || decoded.type !== 'refresh') return null;
    return decoded;
  } catch {
    return null;
  }
}

function cookieBaseOptions(req) {
  const secure =
    IS_PROD || req?.secure || req?.headers?.['x-forwarded-proto'] === 'https';
  return {
    sameSite: 'lax',
    secure: Boolean(secure),
    path: '/',
  };
}

export function issueAuthSession(req, res, user) {
  const { token: accessToken, expiresIn } = generateAccessToken(user);
  const { token: refreshToken, jti, expiresAt } = generateRefreshToken(user);
  const csrfToken = crypto.randomBytes(24).toString('hex');

  refreshTokenDb.create({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    jti,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 240),
    ipAddress: req.ip || req.socket?.remoteAddress || null,
    expiresAt,
  });

  const base = cookieBaseOptions(req);

  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...base,
    httpOnly: true,
    maxAge: ACCESS_TTL_SECONDS * 1000,
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...base,
    httpOnly: true,
    path: '/api/auth',
    maxAge: REFRESH_TTL_SECONDS * 1000,
  });

  // Readable by frontend JS for Double-Submit CSRF protection header (X-CSRF-Token)
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...base,
    httpOnly: false,
    maxAge: REFRESH_TTL_SECONDS * 1000,
  });

  // Remove legacy cookie if present
  res.clearCookie(LEGACY_COOKIE_NAME, { path: '/' });

  return { accessToken, csrfToken, expiresIn };
}

export function clearAuthCookies(req, res) {
  const base = cookieBaseOptions(req);
  res.clearCookie(ACCESS_COOKIE_NAME, { ...base, httpOnly: true });
  res.clearCookie(REFRESH_COOKIE_NAME, { ...base, httpOnly: true, path: '/api/auth' });
  res.clearCookie(CSRF_COOKIE_NAME, { ...base, httpOnly: false });
  res.clearCookie(LEGACY_COOKIE_NAME, { path: '/' });
}

export function extractAccessToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, source: 'bearer' };
  }
  if (req.cookies?.[ACCESS_COOKIE_NAME]) {
    return { token: req.cookies[ACCESS_COOKIE_NAME], source: 'cookie' };
  }
  if (req.cookies?.[LEGACY_COOKIE_NAME]) {
    return { token: req.cookies[LEGACY_COOKIE_NAME], source: 'cookie' };
  }
  return { token: null, source: null };
}

/**
 * Double-submit CSRF guard for state-changing requests authenticated via cookies.
 * Requests authenticated via Authorization: Bearer are exempt from CSRF checks.
 */
export function verifyCsrfIfCookie(req, res) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
  const { source } = extractAccessToken(req);
  if (source !== 'cookie') return true;
  const cookieCsrf = req.cookies?.[CSRF_COOKIE_NAME];
  const headerCsrf = req.headers['x-csrf-token'];
  // Enforce strictly whenever CSRF cookie has been issued
  if (cookieCsrf && headerCsrf !== cookieCsrf) {
    res.status(403).json({
      error: 'Ошибка проверки CSRF-токена. Обновите страницу и повторите действие.',
      code: 'CSRF_INVALID',
    });
    return false;
  }
  return true;
}

export function authMiddleware(req, res, next) {
  const { token, source } = extractAccessToken(req);

  if (!token) {
    return res.status(401).json({
      error: 'Необходима авторизация',
      code: 'TOKEN_MISSING',
    });
  }

  const decoded = verifyAccessToken(token);
  if (!decoded) {
    return res.status(401).json({
      error: 'Срок действия токена истёк или токен недействителен',
      code: 'TOKEN_EXPIRED',
    });
  }

  if (source === 'cookie' && !verifyCsrfIfCookie(req, res)) {
    return;
  }

  req.userId = Number(decoded.userId ?? decoded.sub);
  req.authToken = decoded;
  next();
}

export function optionalAuth(req, _res, next) {
  const { token } = extractAccessToken(req);
  if (token) {
    const decoded = verifyAccessToken(token);
    if (decoded) {
      req.userId = Number(decoded.userId ?? decoded.sub);
      req.authToken = decoded;
    }
  }
  next();
}

export function moderatorMiddleware(req, res, next) {
  authMiddleware(req, res, () => {
    if (!userDb.isModerator(req.userId)) {
      return res.status(403).json({
        error: 'Недостаточно прав. Требуется роль модератора или администратора',
      });
    }
    next();
  });
}

export function adminMiddleware(req, res, next) {
  authMiddleware(req, res, () => {
    if (!userDb.isAdmin(req.userId)) {
      return res.status(403).json({
        error: 'Недостаточно прав. Требуется роль администратора',
      });
    }
    next();
  });
}
