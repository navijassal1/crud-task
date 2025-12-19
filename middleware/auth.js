// =============================================================
// Auth & JWT Middleware / Helper
// =============================================================

// External modules
const jwt = require("jsonwebtoken");
const { unauthorized, response, HTTPRESPONSE } = require("../helper/helper");

// Internal modules
const { userModel, userDevicesModel } = require("../model/index-model");

// JWT secret key from environment
const jwtSecretKey = process.env.jwtSecretKey;

module.exports = {
  /**
   * Generate an access token for a user
   * @param {Object} user - User object
   * @returns {String} JWT access token
   */

  generateAccessToken: async (user) => {
    const payload = {
      id: user.id,
      email: user.email,
    };

    const accessToken = await jwt.sign(payload, jwtSecretKey, {
      expiresIn: process.env.accessTokenLife, // e.g., '15m'
    });
    // console.log(accessToken, "uuuuu");
    return accessToken;
  },

  /**
   * Generate a refresh token for a user
   * @param {Object} user - User object
   * @returns {String} JWT refresh token
   */
  generateRefreshToken: async (user) => {
    const payload = {
      id: user.id,
      email: user.email,
    };

    const refreshToken = await jwt.sign(payload, jwtSecretKey, {
      expiresIn: process.env.refreshTokenLife,
    });
    // console.log(refreshToken, "uuuuu");
    return refreshToken;
  },

  /**
   * Middleware to verify JWT access token for protected routes
   * Excludes soft-deleted users by default
   */
  verifyToken: async (req, res, next) => {
    // console.log("for other routes");
    try {
      const authorization = req.headers.authorization;
      // console.log(authorization.startsWith("Bearer"));
      if (!authorization || !authorization.startsWith("Bearer")) {
        return unauthorized(res);
      } else {
        // console.log(authorization.split(" "));
        const token = authorization.split(" ")[1];
        // console.log(token, "dddddddddddd");
        const payload = jwt.verify(token, jwtSecretKey);

        if (!payload) {
          return unauthorized(res);
        }

        // Check if token exists in user's devices table
        const exists = await userDevicesModel.findOne({
          where: { user_id: payload.id, access_token: token },
          raw: true,
          attributes: { exclude: ["created_at", "updated_at", "deleted_at"] },
        });
        if (!exists) {
          return unauthorized(res);
        }

        // Fetch user details excluding sensitive fields
        const userData = await userModel.findOne({
          where: { id: payload.id },
          raw: true,
          attributes: {
            exclude: ["password", "createdAt", "updatedAt", "deletedAt"],
          },
        });
        if (!userData) {
          return unauthorized(res);
          // return response(res,false,400,'User not exists',{})
        }
        req.user = userData; // attach user info to request object

        next();
      }
    } catch (e) {
      // Handle JWT errors
      if (e.name == "JsonWebTokenError") {
        return unauthorized(res);
      }
      if (e.name == "TokenExpiredError") {
        return unauthorized(res);
      }
      return unauthorized(res);
    }
  },

  /**
   * Middleware to verify JWT token and include soft-deleted users
   * Useful for restore routes
   */
  verifyTokenIncludedDeleted: async (req, res, next) => {
    // console.log("only for restore routes");
    try {
      const userSlug = req.params.slug;
      const authorization = req.headers.authorization;

      if (!authorization || !authorization.startsWith("Bearer")) {
        return unauthorized(res);
      } else {
        const token = authorization.split(" ")[1];
        const payload = jwt.verify(token, jwtSecretKey);
        if (!payload) {
          return unauthorized(res);
        }

        // Check if token exists in user's devices table
        const exists = await userDevicesModel.findOne({
          where: { user_id: payload.id, access_token: token },
          raw: true,
          attributes: { exclude: ["created_at", "updated_at", "deleted_at"] },
        });
        if (!exists) {
          return unauthorized(res);
        }

        // Fetch user including soft-deleted (paranoid: false)
        const userData = await userModel.findOne({
          where: { slug: userSlug },
          paranoid: false,
          attributes: {
            exclude: ["password", "createdAt", "updatedAt", "deletedAt"],
          },
        });
        if (!userData) {
          console.log("nai hega user");
          return response(res, false, HTTPRESPONSE.notFound, "User Not Exists");
          // return response(res,false,400,'User not exists',{})
        }
        req.user = userData;

        next();
      }
    } catch (e) {
      // console.log(e.name, "yy");
      // console.log(e.message);
      if (e.name == "JsonWebTokenError") {
        return unauthorized(res);
      }
      if (e.name == "TokenExpiredError") {
        return unauthorized(res);
      }
      return unauthorized(res);
    }
  },

  /**
   * Verify a refresh token
   * @param {String} refreshToken - Refresh token string
   * @returns {Object|Boolean} Decoded payload or false if invalid
   */
  verifyRefreshToken: async (refreshToken) => {
    try {
      const decode = jwt.verify(refreshToken, jwtSecretKey);

      return decode;
    } catch (e) {
      return false; // invalid or expired refresh token
    }
  },
};
