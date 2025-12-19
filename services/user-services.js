// External Modules
const { v4: uuidV4 } = require("uuid");

// Internal Modules
const db = require("../config/config"); // Sequelize DB instance
const {
  verifyRefreshToken,
  generateAccessToken,
  generateRefreshToken,
} = require("../middleware/auth"); // JWT handling middleware

const { userDevicesModel, userModel } = require("../model/index-model"); // User and Device models

const {
  imageHandler,
  imageDeleteHandler,
  HTTPRESPONSE,
  errorResponse,
} = require("../helper/helper"); // Helper functions

module.exports = {
  // SignUp Service
  /**
   * Creates a new user with optional profile image.
   * Handles file upload, DB insert, and transaction rollback on error.
   * @param {Object} reqBodyData - User data from request body
   * @param {Object} reqFile - Uploaded file object (optional)
   * @returns {Object} Response object with status and message
   */
  userSignupService: async (reqBodyData, reqFile) => {
    const t = await db.sequelize.transaction(); // Start transaction
    try {
      const { first_name, last_name, username, email, password } = reqBodyData;
      const file = reqFile; //get from middleware

      //generate slug
      // const slug = await generateUniqueSlug(userModel,[first_name, last_name]);
      // console.log(slug,'usermodel slug')

      let uploadPath = null;
      // Handle profile image upload if file exists
      if (file) {
        //file handling
        const fileUpload = await imageHandler(
          file,
          process.env.UserImagesFolder
        );
        // console.log(fileUpload);

        if (!fileUpload.success) {
          t.rollback();
          return {
            success: fileUpload.success,
            status: HTTPRESPONSE.badRequest,
            message: fileUpload.message,
          };
        }
        uploadPath = fileUpload.fileName;
      }
      // Create new user record in DB
      await userModel.create(
        {
          first_name,
          last_name,

          slug: username,
          email,
          password,
          file_src: uploadPath,
        },
        { transaction: t }
      );
      t.commit(); // Commit transaction

      return {
        success: true,
        status: HTTPRESPONSE.created,
        message: "User registered successfully",
      };
    } catch (error) {
      t.rollback(); // Rollback transaction on error
    }
  },

  // User Login Service
  /**
   * Authenticates a user and manages device tokens.
   * If device exists, updates access/refresh tokens; otherwise, registers a new device.
   *
   * @param {Object} reqBodyData - Request body data including device info
   * @param {Object} user - User object fetched from req.loginUser
   * @returns {Object} Response object with access and refresh tokens
   */
  userLoginService: async (reqBodyData, user) => {
    const t = await db.sequelize.transaction();
    try {
      const { device_id, device_type } = reqBodyData;

      // Generate Tokens
      const accessToken = await generateAccessToken(user);
      const refreshToken = await generateRefreshToken(user);

      // Check if device already exists
      const deviceAlreadyLogin = await userDevicesModel.findOne({
        where: {
          user_id: user.id,
          device_id: device_id,
          device_type: device_type,
        },
        raw: true,
      });

      // console.log(deviceAlreadyLogin, "deviceAlreadyLogin");

      if (deviceAlreadyLogin) {
        // Update existing tokens
        const accessTokenUpdated = await userDevicesModel.update(
          {
            access_token: accessToken,
            refresh_token: refreshToken,
          },
          {
            where: {
              user_id: user.id,
              device_id: device_id,
              device_type: device_type,
            },
            transaction: t,
          }
        );
      } else {
        // Register new device
        const accessTokenGenerated = await userDevicesModel.create(
          {
            user_id: user.id,
            access_token: accessToken,
            refresh_token: refreshToken,
            device_id: uuidV4(),
            device_type: device_type,
          },
          { raw: true, transaction: t }
        );
        // console.log(accessTokenGenerated, "accessTokenGenerated");
      }
      t.commit();
      delete user.id;
      delete user.password;
      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "User logged in successfully",
        data: {
          ...user,
          accessToken: accessToken,
          refreshToken: refreshToken,
        },
      };
    } catch (error) {}
  },

  // List Users Service
  /**
   * Fetches all non-deleted users from the DB.
   * Returns default image URL if profile image is null.
   *
   * @returns {Object} List of users with image URLs
   */
  listUsersService: async (reqQuery) => {
    let { page, sort_by, sort_order } = reqQuery;
    const pageSize = 10;
    const offset = (page - 1) * pageSize;
    // Fetch All records From Db
    const { count: totalRecords, rows: userList } =
      await userModel.findAndCountAll({
        where: { deleted_at: null },
        raw: true,
        attributes: [
          "first_name",
          "last_name",
          "slug",
          "email",
          "file_src",
          [
            db.sequelize.fn(
              "CONCAT",
              db.sequelize.col("first_name"),
              " ",
              db.sequelize.col("last_name")
            ),
            "full_name",
          ],
          [
            db.sequelize.literal(
              `IF(file_src IS NOT NULL AND file_src!='',
            CONCAT('${process.env.BASEURL}',file_src),
            '${process.env.BASEURL}/default/default.png'
            )`
            ),
            "image_url",
          ],
        ],
        limit: pageSize,
        offset: offset,
        order: [[sort_by, sort_order.toUpperCase()]],
      });

    const message =
      userList.length > 0 ? "List of users" : "There are no users currently";
    if (!userList > 0) {
      return { success: false, status: HTTPRESPONSE.success, message: message };
    }
    return {
      success: true,
      status: HTTPRESPONSE.success,
      message: message,
      data: userList,
      data_details: {
        current: Number(page),
        total_data: totalRecords,
        from: offset + 1,
        to: offset + pageSize,
        total_pages: Math.ceil(totalRecords / pageSize),
        sort_by: sort_by,
        sort_order: sort_order.toUpperCase(),
      },
    };
  },

  // UPDATE USER PROFILE (ADMIN OR SELF)
  /**
   * Updates a user's profile (name, image) with optional image deletion.
   *
   * @param {Object} userExists - Existing user object from middleware
   * @param {Object} reqBodyData - Updated user data
   * @param {Object} reqFile - Uploaded file object
   * @returns {Object} Status and message
   */
  updateListUsersService: async (
    userExists, //get from middleware
    reqBodyData,
    reqFile
  ) => {
    const t = await db.sequelize.transaction();
    try {
      const { first_name, last_name, delete_Image } = reqBodyData; //get from user
      const file = reqFile; //get from middleware
      console.log(first_name, last_name, delete_Image);
      // store old stored path
      const oldFileSrc = userExists.file_src;

      let uploadPath;

      // If a new file is uploaded → always delete old image first
      if (file) {
        if (oldFileSrc) {
          // console.log(exist.file_src, "delete file");
          const deleted = await imageDeleteHandler(
            oldFileSrc,
            process.env.UserImagesFolder
          );
        }
        // console.log('heloo done')
        const fileUpload = await imageHandler(
          file,
          process.env.UserImagesFolder
        );

        if (!fileUpload.success) {
          t.rollback();
          return {
            success: false,
            status: HTTPRESPONSE.badRequest,
            message: fileUpload.message,
          };
        }

        uploadPath = fileUpload.fileName;
        // console.log(uploadPath,'uploadPath')
      }
      // If no new file AND delete is true -> delete the old image
      else if (delete_Image === "true") {
        // console.log(oldFileSrc, "old");
        if (oldFileSrc) {
          // console.log(exist.file_src, "delete file");
          const deleted = await imageDeleteHandler(
            oldFileSrc,
            process.env.UserImagesFolder
          );
          // console.log(deleted.success);
          if (!deleted.success) {
            uploadPath = null;
          }
          uploadPath = null;
        }
      }
      // If no new file AND delete is false -> keep old image
      else {
        uploadPath = oldFileSrc;
      }

      // RETURN 1 OR NULL
      const [affecttedRows] = await userModel.update(
        {
          first_name: first_name,
          last_name: last_name,
          file_src: uploadPath,
        },
        { where: { slug: userExists.slug }, transaction: t }
      );

      if (!affecttedRows > 0) {
        return {
          success: false,
          status: HTTPRESPONSE.badRequest,
          message: "User Not Updated",
        };
      }

      t.commit();
      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "Updated user list",
      };
    } catch (error) {
      t.rollback();
      console.log(error);
      return errorResponse(
        res,
        false,
        HTTPRESPONSE.serverError,
        "Internal Server Error",
        error
      );
    }
  },

  /**
   * Allows a user to update their own profile with image handling.
   *
   * @param {Object} userExists - Existing user object
   * @param {Object} reqBody - Request body data
   * @param {Object} reqFile - Uploaded file object from Middleware
   * @returns {Object} Status and message
   */

  editUserProfileService: async (userExists, reqBody, reqFile) => {
    const t = await db.sequelize.transaction();
    try {
      const { first_name, last_name, delete_Image } = reqBody; //Get from middleware
      const file = reqFile; //Get from middleware
      const oldFileSrc = userExists.file_src;
      let uploadPath;

      // If a new file is uploaded → always delete old image first
      if (file) {
        // console.log("3");
        if (oldFileSrc) {
          // console.log(exist.file_src, "delete file");
          await imageDeleteHandler(oldFileSrc, process.env.UserImagesFolder);
        }
        const fileUpload = await imageHandler(
          file,
          process.env.UserImagesFolder
        );
        if (!fileUpload.success) {
          t.rollback();
          return {
            success: false,
            status: HTTPRESPONSE.badRequest,
            message: fileUpload.message,
          };
        }

        uploadPath = fileUpload.fileName;
        // console.log(uploadPath,'uploadPath')
      }
      // If no new file AND delete is true -> delete the old image
      else if (delete_Image === "true") {
        if (oldFileSrc) {
          // console.log(exist.file_src, "delete file");
          const deleted = await imageDeleteHandler(
            oldFileSrc,
            process.env.UserImagesFolder
          );
          // console.log(deleted.success);
          if (!deleted.success) {
            uploadPath = null;
          }
          uploadPath = null;
        }
      }
      // If no new file AND delete is false -> keep old image
      else {
        // console.log("1");
        uploadPath = oldFileSrc;
      }

      const [affecttedRows] = await userModel.update(
        {
          first_name: first_name,
          last_name: last_name,
          file_src: uploadPath,
        },
        { where: { slug: userExists.slug } }
      );

      if (!affecttedRows > 0) {
        return {
          success: false,
          status: HTTPRESPONSE.badRequest,
          message: "User Not Updated",
        };
      }

      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "User updated successfully",
      };
    } catch (error) {
      t.rollback();
      console.log(error);
    }
  },

  // DELETE USER PROFILE
  /**
   * Deletes a user profile.
   * Automatically handles cascading deletions using model hooks.
   * @param {Object} userExists - User object to delete
   * @returns {Object} Status and message
   */
  deleteUserProfileService: async (userExists) => {
    try {
      // automatically calls category destroy before user Destroy using hook index-model.js
      const affecttedRows = await userModel.destroy({
        where: { slug: userExists.slug },
        // transaction: t,
        individualHooks: true,
      });

      if (affecttedRows === 0) {
        return {
          success: false,
          status: HTTPRESPONSE.badRequest,
          message: "User Not Deleted",
        };
      }

      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "User Soft Deleted Successfully",
      };
    } catch (error) {
      return errorResponse(
        res,
        false,
        HTTPRESPONSE.serverError,
        "Internal Server Error",
        error
      );
    }
  },

  bulkDeleteUserProfileService: async (bulkUserIds) => {
    const t = await db.sequelize.transaction();
    try {
      console.log(bulkUserIds, "ddddddd");
      // automatically calls category destroy before user Destroy using hook index-model.js
      const affecttedRows = await userModel.destroy({
        where: {
          id: {
            [db.op.in]: bulkUserIds,
          },
        },
        transaction: t,
        individualHooks: true,
      });
      console.log(affecttedRows, "kkkkkkkkk");
      if (affecttedRows === 0 || affecttedRows !== bulkUserIds.length) {
        return {
          success: false,
          status: HTTPRESPONSE.badRequest,
          message: "Users Not Deleted",
        };
      }
      t.commit();

      return {
        success: true,
        status: HTTPRESPONSE.success,
        message: "Users Soft Deleted Successfully",
      };
    } catch (e) {
      t.rollback();

      return {
        success: false,
        status: HTTPRESPONSE.badRequest,
        message: e.message,
      };
    }
  },

  // REFRESH JWT TOKEN

  /**
   * Refreshes a user's JWT tokens.
   * Validates the refresh token and updates the DB with new tokens.
   *
   * @param {Object} reqBody - Request body containing refreshToken
   * @returns {Object} Status and new tokens
   */
  refreshTokenService: async (reqBody) => {
    const { refreshToken } = reqBody;
    if (!refreshToken) {
      return {
        success: false,
        status: HTTPRESPONSE.unauthorized,
        message: "Unauthorized",
        userDevicesModel,
      };
    }
    if (refreshToken) {
      const payload = await verifyRefreshToken(refreshToken);
      // console.log(payload, "yyyyy");
      if (!payload) {
        return {
          success: false,
          status: HTTPRESPONSE.unauthorized,
          message: "Unauthorized",
        };
      }

      const dbToken = await userDevicesModel.findOne({
        where: {
          user_id: payload.id,
          refresh_token: refreshToken,
        },
        raw: true,
      });
      // console.log(dbToken,'db token')
      if (!dbToken) {
        return {
          success: false,
          status: HTTPRESPONSE.unauthorized,
          message: "Unauthorized",
        };
      }
      const newAccessToken = await generateAccessToken(payload);
      const newRefreshToken = await generateRefreshToken(payload);

      const [updateDbToken] = await userDevicesModel.update(
        {
          access_token: newAccessToken,
          refresh_token: newRefreshToken,
        },
        {
          where: {
            user_id: payload.id,
            device_id: dbToken.device_id,
          },
        }
      );

      if (!updateDbToken > 0) {
        return {
          success: false,
          status: HTTPRESPONSE.unauthorized,
          message: "Unauthorized",
        };
      }

      // console.log(newAccessToken, "ddddddd");
      return {
        success: true,
        status: HTTPRESPONSE.created,
        message: "New token created",
        data: {
          device_id: dbToken.device_id,
          device_type: dbToken.device_type,
          new_access_token: newAccessToken,
          new_refresh_token: newRefreshToken,
        },
      };
    }
  },
};
