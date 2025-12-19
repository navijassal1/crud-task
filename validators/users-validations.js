// =============================================================
// User Validations (Register, Login, Edit, User Existence Check)
// =============================================================

const bcrypt = require("bcrypt");
const { body, validationResult } = require("express-validator");
const { response, HTTPRESPONSE } = require("../helper/helper");
const { userModel } = require("../model/index-model");
const { literal, Op, fn, col } = require("sequelize");

// Reserved usernames that cannot be used
const RESERVED = [
  "admin",
  "root",
  "system",
  "support",
  "contact",
  "help",
  "security",
  "api",
  "null",
  "owner",
  "test",
  "me",
];

module.exports = {
  /* ============================================================
     📌 REGISTER VALIDATION
     Validates: first name, last name, username, email, password,
     confirm password, and checks duplicates.
  ============================================================ */
  registerValidation: [
    // First name
    body("first_name")
      .notEmpty()
      .withMessage("First name is required")
      .bail()

      .isLength({ min: 3, max: 25 })
      .withMessage("invalid length of First Name")

      .matches(/^[a-zA-Z][a-zA-Z\s.'-]*$/)
      .withMessage(
        "First name must start with a letter and contain only letters, spaces, hyphens"
      )
      .bail(),

    // Last Name
      body("last_name")
        .notEmpty()
        .withMessage("Last name is required")
        .bail()

        .isLength({ min: 3, max: 25 })
        .withMessage("invalid length of Last Name")
        .bail()

        .matches(/^[a-zA-Z][a-zA-Z\s.'-]*$/)
        .withMessage(
          "Last name must start with a letter and contain only letters, spaces, hyphens"
        )
        .bail(),
      ,
    // Username
    body("username")
      .notEmpty()
      .withMessage("Username Must Required")
      .bail()
      .isLength({ min: 3, max: 20 })
      .withMessage("Username must be 3–20 characters long")
      .matches(/^[a-z0-9]+([._-]?[a-z0-9]+)*$/)
      .withMessage(
        "Only letters, numbers, and (._-) without consecutive or trailing special characters"
      )
      .bail()
      .custom((value) => {
        if (RESERVED.includes(value)) {
          return false;
        } else {
          return true;
        }
      })
      .withMessage("Username Invalid")
      .bail()

      .custom(async (value) => {
        const exists = await userModel.findOne({
          where: { slug: value },
          raw: true,
        });
        if (exists) {
          throw {
            code: "USERNAME_ALREADY_EXISTS",
            message: "UserName Already Exists",
          }; // IMPORTANT
        } else {
          return true;
        }
      }),
    ,
    // Email
    body("email")
      .notEmpty()
      .withMessage("Email is required")
      .bail()

      .isLength({ min: 6, max: 320 })
      .withMessage("Email must be between 6 and 254 characters")
      .bail()

      .isEmail()
      .withMessage("Please enter a valid Email address")
      .bail()

      .custom(async (value) => {
        const user = await userModel.findOne({
          where: { email: value },
          raw: true,
        });
        if (user) {
          throw {
            code: "EMAIL_ALREADY_EXISTS",
            message: "Email Already Exists",
          }; // IMPORTANT
        } else {
          return true;
        }
      }),
    // Password
    body("password")
      .notEmpty()
      .withMessage("password is required")
      .bail()

      .isLength({ min: 8, max: 32 })
      .withMessage("password length minimum 8 characters")
      .bail()

      .isStrongPassword({
        minLength: 8,
        minUppercase: 1,
        minLowercase: 1,
        minNumbers: 1,
        minSymbols: 1,
      })
      .withMessage(
        "Password must be at least 8 characters long and include lowercase, uppercase, number, and special character"
      )
      .bail()

      .trim()
      // .custom((value) => {
      //   if (value.startsWith(" ") || value.endsWith(" ")) {
      //     return false;
      //   } else {
      //     return true;
      //   }
      // })
      // .withMessage("Password cannot start or end with a space")
      // .bail(),
    ,
    // Confirm Password
    body("confirm_password")
      .notEmpty()
      .withMessage("confirm_password is required")
      .bail()
      .trim()
      .bail()
      .custom((value, { req }) => {
        if (value !== req.body.password) {
          throw {
            code: "INVALID_PASSWORD",
            message: "Confirm Password Mismatch",
          };
        } else {
          return true;
        }
      })
      .bail(),
    ,
  ],

  /* ============================================================
     📌 LOGIN VALIDATION
     Validates Email, Password, Device ID, and Device Type
     Also checks actual password using bcrypt
  ============================================================ */
  loginValidation: [
    // Email
    body("email")
      .notEmpty()
      .withMessage("Email is required")
      .bail()

      .isLength({ min: 6, max: 320 })
      .withMessage("Email must be between 6 and 254 characters")
      .bail()

      .isEmail()
      .withMessage("Please enter a valid email address")
      .bail()
      .custom(async (value, { req }) => {
        
        const { password } = req.body;

        const user = await userModel.findOne({
          where: { email: value },
          attributes: {
            exclude: ["createdAt", "updatedAt", "deletedAt"],
          },
          raw: true,
        });
        if (!user) {
          throw { code: "USER_NOT_FOUND", message: "User Not Exists" };
        }
        const correctPassword = await bcrypt.compare(password, user.password);
        // console.log(correctPassword, "correct password");
        if (!correctPassword) {
          throw { code: "INVALID_PASSWORD", message: "Invalid Password" };
        }
        req.loginUser = user;
        return true;
      }),
    // Password
    body("password")
      .notEmpty()
      .withMessage("Password is required")
      .bail()

      .isLength({ min: 8, max: 32 })
      .withMessage("Password length minimum 8 characters")
      .bail()

      .trim(),
    // Device_ID
    body("device_id")
      .notEmpty()
      .withMessage("Device ID required")
      .bail()
      .isString()
      .withMessage("Enter device ID in String")
      .bail()
      .trim(),
    // Device_Type
    body("device_type")
      .notEmpty()
      .withMessage("Device Type required")
      .bail()
      .isString()
      .withMessage("Enter device Type in String")
      .bail()
      .trim(),
  ],

  /* ============================================================
     📌 EDIT PROFILE VALIDATION
     Validates first name and last name only
  ============================================================ */
  editValidation: [
    // First Name
    body("first_name")
      .notEmpty()
      .withMessage("First name is required")
      .bail()

      .isLength({ min: 3, max: 25 })
      .withMessage("invalid length of First Name")

      .matches(/^[a-zA-Z][a-zA-Z\s.'-]*$/)
      .withMessage(
        "First name must start with a letter and contain only letters, spaces, hyphens"
      )
      .bail(),

    // Last Name
    body("last_name")
      .notEmpty()
      .withMessage("Last name is required")
      .bail()

      .isLength({ min: 3, max: 25 })
      .withMessage("invalid length of Last Name")
      .bail()

      .matches(/^[a-zA-Z][a-zA-Z\s.'-]*$/)
      .withMessage(
        "Last name must start with a letter and contain only letters, spaces, hyphens"
      )
      .bail(),
    ,
  ],

  /* ============================================================
     📌 ERROR HANDLER FOR VALIDATIONS
     Converts express-validator errors into unified API response
  ============================================================ */
  validationResults: (req, res, next) => {
    const err = validationResult(req);

    if (!err.isEmpty()) {
      const firstError = err.array()[0];
      let status = HTTPRESPONSE.badRequest; // default 400
      let message = "Invalid Entries";

      // Map custom error codes to HTTP statuses
      if (typeof firstError.msg === "object" && firstError.msg !== null) {
        const code = firstError.msg.code;
        const msg = firstError.msg.message;

        // Map codes to HTTP status
        switch (code) {
          case "USER_NOT_FOUND":
            status = HTTPRESPONSE.notFound; // 404
            // message = msg;
            break;

          case "USERNAME_ALREADY_EXISTS":
            status = HTTPRESPONSE.conflict; // 409
            // message = msg;
            break;

          case "EMAIL_ALREADY_EXISTS":
            status = HTTPRESPONSE.conflict; // 409
            // message = msg;
            break;

          case "INVALID_PASSWORD":
            status = HTTPRESPONSE.unauthorized; // 401
            // message = msg;
            break;

          default:
            status = HTTPRESPONSE.badRequest; // 400
          // message = msg || "Invalid Entries";
        }
      }

      // Build error response object
      const errors = {};

      err.array().forEach((error) => {
        if (typeof error.msg === "object" && error.msg !== null) {
          errors[error.path] = error.msg.message;
        } else {
          errors[error.path] = error.msg;
        }
      });

      return res.status(status).json({
        success: false,
        message,
        errors,
      });
    }
    next();
  },

  /* ============================================================
     📌 CHECK IF USER EXISTS (by slug)
     Used in profile, update, delete operations
  ============================================================ */
  userExistsValidation: async (req, res, next) => {
    try {
      const slug = req.params.slug;
      // console.log(slug,'sluggggggggg')
      const userExists = await userModel.findOne({
        attributes: [
          "first_name",
          "last_name",
          [
            fn(
              "CONCAT",
              col("first_name"),
              " ",
              col("last_name")
            ),
            "full_name",
          ],
          "slug",
          "email",
          "file_src",

          [
            literal(
              `IF(file_src IS NOT NULL AND file_src!='',
              CONCAT('${process.env.BASEURL}',file_src),
              '${process.env.BASEURL}/default/default.png'
              )`
            ),
            "image_url",
          ],
        ],

        where: { slug: slug },
      });

      if (!userExists) {
        return response(res, false, HTTPRESPONSE.notFound, "User Not Exists");
      }

      req.userExists = userExists.get({ plain: true });

      next();
    } catch (e) {
      next(e);
    }
  },

  bulkDeleteUserExistsValidation: async (req, res, next) => {
    const { delete_users } = req.body;

    try {
      if (!Array.isArray(delete_users)) {
        return response(
          res,
          false,
          HTTPRESPONSE.badRequest,
          "Invalid Format Of Data"
        );
      }
      if (!delete_users.length > 0) {
        return response(
          res,
          false,
          HTTPRESPONSE.badRequest,
          "Empty Array Not Acceptable"
        );
      }
      // console.log(slug,'sluggggggggg')
      const userExists = await userModel.findAll({
        attributes: [
          "id",
          "first_name",
          "last_name",
          "slug",
          "email",
          "file_src",

          [
            literal(
              `IF(file_src IS NOT NULL AND file_src!='',
              CONCAT('${process.env.BASEURL}/user-images/',file_src),
              '${process.env.BASEURL}/default/default.png'
              )`
            ),
            "image_url",
          ],
        ],

        where: {
          slug: {
            [Op.in]: delete_users,
          },
        },
      });

      if (userExists.length == 0 || userExists.length !== delete_users.length) {
        return response(res, false, HTTPRESPONSE.notFound, "Users Not Exists");
      }

      const userIds = [];
      userExists.forEach((user) => userIds.push(user.id));

      req.bulkUserIds = userIds;

      next();
    } catch (e) {
      next(e);
    }
  },
};
