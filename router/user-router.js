// external module
const userRouter = require("express").Router();

//internal module
const userController = require("../controller/user-controller");
const {
  verifyToken,
  verifyTokenIncludedDeleted,
} = require("../middleware/auth");

const {
  registerValidation,
  loginValidation,
  editValidation,
  userExistsValidation,
  bulkDeleteUserExistsValidation,
  validationResults,
} = require("../validators/users-validations");

const { validateFileIsNotArray } = require("../utils/utils");

/**
 * @desc    Register new user (with optional single image upload)
 * @access  Public
 */

userRouter.post(
  "/signup",
  registerValidation,
  validationResults,
  validateFileIsNotArray,
  userController.signUp
);
/**
 * @desc    Login user and issue access/refresh token
 * @access  Public
 */
userRouter.post(
  "/login",
  loginValidation,
  validationResults,
  userController.login
);

/** @desc    Issue new access token from refresh token */
userRouter.get("/refresh-token", userController.refreshAccessToken);

/** @desc    Restore soft-deleted user profile */

userRouter.get(
  "/profile/:slug/restore",
  verifyTokenIncludedDeleted,
  userController.restoreUserProfile
);

/*  PROTECTED ROUTES (Require valid token) */

// Apply Global token middleware to all routes below
userRouter.use(verifyToken);

/**  @desc    Get user details by slug */
userRouter.get(
  "/user-details/:slug",
  userExistsValidation,
  userController.userDetails
);

/** @desc    List all users for the logged-in account */
userRouter.get("/list-users", userController.listUsers);

/** @desc    Edit user profile (partial update) */
userRouter.patch(
  "/profile/:slug",
  userExistsValidation,
  editValidation,
  validationResults,
  validateFileIsNotArray,
  userController.editUserProfile
);

/** @desc   Update entire user record (full update)*/
userRouter.put(
  "/user-lists/:slug",
  userExistsValidation,
  editValidation,
  validationResults,
  validateFileIsNotArray,
  userController.updateUserList
);

/**  @desc Soft delete user profile  **/
userRouter.delete(
  "/delete-user/bulk",
  bulkDeleteUserExistsValidation,
  userController.bulkDeleteUserProfile
);

/**  @desc Soft delete user profile  **/
userRouter.delete(
  "/delete-user/:slug",
  userExistsValidation,
  userController.deleteUserProfile
);

module.exports = userRouter;

/** 
 * MAIN FEATURES SUPPORTED BY THIS ROUTER
 * ✔ Register  
 * ✔ Login  
 * ✔ Refresh token  
 * ✔ Restore deleted user  
 * ✔ Get user details  
 * ✔ List users  
 * ✔ Edit user profile (PATCH)  
 * ✔ Update user (PUT)  
 * ✔ Delete user  
 */
