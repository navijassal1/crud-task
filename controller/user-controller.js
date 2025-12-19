//internal module
const { response, HTTPRESPONSE } = require("../helper/helper");

const userServices = require("../services/user-services");
module.exports = {
  // SignUp Controller
  /**
   * Registers a new user
   * Handles optional profile image upload
   * Delegates actual creation logic to userSignupService
   */

  signUp: async (req, res, next) => {
    try {
      const result = await userServices.userSignupService(req.body, req.file);

      // Send response based on service result
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e); // Pass errors to Express error handler
    }
  },

  // USER LOGIN
  /**
   * Logs in a user
   * Uses userLoginService for authentication and token generation
   * req.loginUser is set from previous authentication middleware
   */

  login: async (req, res, next) => {
    try {
      const user = req.loginUser; // Fetched from middleware
      const result = await userServices.userLoginService(req.body, user);

      // Send response based on service result
      if (!result.success) {
        return response(res, false, result.status, result.message);
      }
      return response(
        res,
        result.success,
        result.status,
        result.message,
        result.data
      );
    } catch (e) {
      next(e);
    }
  },

  // GET USER DETAILS
  /**
   * Returns the authenticated user's details
   * req.userExists is set by middleware
   */

  userDetails: async (req, res, next) => {
    try {
      const user = req.userExists;
      return response(res, true, 200, "User Details", user);
    } catch (e) {
      next(e);
    }
  },

  // LIST ALL USERS
  /**
   * Fetches all non-deleted users
   * Uses listUsersService to get users from the database
   */

  listUsers: async (req, res, next) => {
    try {
      const result = await userServices.listUsersService(req.query);

      // Send response based on service result
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(
        res,
        result.success,
        result.status,
        result.message,
        {records:result.data,page_details:result.data_details}
      );
    } catch (e) {
      next(e);
    }
  },

  // UPDATE USER (ADMIN OR SELF)

  /**
   * Updates user details, including optional profile image
   * req.file is the target file of User fetched from middleware
   * req.userExists is the target user fetched from middleware
   */

  updateUserList: async (req, res, next) => {
    try {
      const result = await userServices.updateListUsersService(
        req.userExists,
        req.body,
        req.file
      );
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },

  // EDIT USER PROFILE (SELF)

  /**
   * Updates the currently authenticated user's profile
   * Handles optional image upload and deletion
   */
  editUserProfile: async (req, res, next) => {
    try {
      const result = await userServices.editUserProfileService(
        req.userExists,
        req.body,
        req.file
      );
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },

  // DELETE USER PROFILE
  /**
   * Deletes a user profile (soft delete)
   * Uses deleteUserProfileService for deletion logic
   */
  deleteUserProfile: async (req, res, next) => {
    try {
      const result = await userServices.deleteUserProfileService(
        req.userExists
      );
      
      // Send response based on service result
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },
  // BULK DELETE USERS
  bulkDeleteUserProfile: async (req, res, next) => {
    try {
      const result = await userServices.bulkDeleteUserProfileService(
        req.bulkUserIds
      );
      
      // Send response based on service result
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },
  // RESTORE USER PROFILE
  /**
   * Restores a soft-deleted user profile
   * Uses Sequelize's restore() method
   * req.user is the user instance fetched from middleware
   */
  restoreUserProfile: async (req, res, next) => {
    try {
      const user = req.user; //get from middleware
      const userRestored = await user.restore();
      if (userRestored.toJSON()) {
        return response(
          res,
          true,
          HTTPRESPONSE.success,
          "User Restored Successfully"
        );
      }
      return response(
        res,
        false,
        HTTPRESPONSE.badRequest,
        "User Not Restored Successfully"
      );
    } catch (e) {
      next(e);
    }
  },

  refreshAccessToken: async (req, res, next) => {
    try {
      const result = await userServices.refreshTokenService(req.body);
      // console.log(result,'result')
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(
        res,
        result.success,
        result.status,
        result.message,
        result.data
      );
    } catch (e) {
      next(e);
    }
  },
};
