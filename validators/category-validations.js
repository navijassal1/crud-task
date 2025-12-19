// =============================================================
// Category Validations (Create, Update, Existence Checks)
// =============================================================

const { body, validationResult } = require("express-validator");
const {
  response,
  HTTPRESPONSE,
  generateUniqueSlug,
} = require("../helper/helper");
const {
  categoryModel,
  subCategoryModel,
  subCategoryImagesModel,
} = require("../model/index-model");
const { fn, col, literal, Op } = require("sequelize");

module.exports = {
  /* ============================================================
      📌 CREATE CATEGORY VALIDATION
      Validates category name & checks duplicate category per user
    ============================================================ */
  createCategoryValidation: [
    body("category_name")
      .trim()
      .notEmpty()
      .withMessage("Category is required")
      .bail()
      .matches(/^[\p{L}0-9 &.'-]+$/u)
      .withMessage("Category contains invalid characters")
      .bail()
      .custom(async (value, { req }) => {
        const user = req.user;
        const exists = await categoryModel.findOne({
          where: { user_id: user.id, category_name: value },
          raw: true,
        });
        if (exists) {
          throw {
            code: "CATEGORY_ALREADY_EXISTS",
            message: "Category Already Exists",
          }; // IMPORTANT
        }
        return true;
      }),
  ],

  /* ============================================================
      📌 UPDATE CATEGORY VALIDATION
      Validates category name only
    ============================================================ */
  updateCategoryValidation: [
    body("category_name")
      .trim()
      .notEmpty()
      .withMessage("Category is required")
      .bail()
      .matches(/^[\p{L}0-9 &.'-]+$/u)
      .withMessage("Category contains invalid characters")
      .bail()
      .custom(async (value, { req }) => {
        const categoryExist = req.categoryExist;

        req.currentCategorySlug = req.params.slug;
        // Check if category name changed and ensure uniqueness
        if (categoryExist.category_name !== value) {
          const categoryNameAlreadyUsed = await categoryModel.findOne({
            where: {
              user_id: categoryExist.user_id,
              category_name: value,
            },
            raw: true,
          });
          if (categoryNameAlreadyUsed) {
            throw {
              code: "CATEGORY_NAME_ALREADY_USED",
              message: "Category Name Already In Used",
            };
          }
          req.currentCategorySlug = await generateUniqueSlug(
            categoryModel,
            value
          );
        }
      }),
  ],

  /* ============================================================
      📌 VALIDATION ERROR HANDLER
      Converts express-validator errors into a unified response
    ============================================================ */
  validationResults: (req, res, next) => {
    const err = validationResult(req);

    if (!err.isEmpty()) {
      const firstError = err.array()[0];
      let status = HTTPRESPONSE.badRequest; // default 400
      let message = "Invalid Entries";

      // Check if error.msg has code
      if (typeof firstError.msg === "object" && firstError.msg !== null) {
        const code = firstError.msg.code;
        const msg = firstError.msg.message;

        // Map codes to HTTP status
        switch (code) {
          case "CATEGORY_ALREADY_EXISTS":
            status = HTTPRESPONSE.conflict; // 409
            // message = msg;
            break;
          case "CATEGORY_NAME_ALREADY_USED":
            status = HTTPRESPONSE.conflict; // 409
            // message = msg;
            break;
          case "CATEGORIES_NOT_EXISTS":
            status = HTTPRESPONSE.badRequest; // 400
            // message = msg;
            break;

          default:
            status = HTTPRESPONSE.badRequest; // 400
          // message = msg || "Invalid Entries";
        }
      }

      // Build detailed errors object for frontend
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
      📌 CHECK IF CATEGORY EXISTS (ACTIVE ONLY)
      Used for fetch, update, image operations
    ============================================================ */
  categoryExists: async (req, res, next) => {
    // Ensure Category Not Already Exists Of That User
    // Fetch Category Using Slug
    const user = req.user;
    const slug = req.params.slug;
    const categoryExist = await categoryModel.findOne({
      where: {
        user_id: user.id,
        slug: slug,
      },
      attributes: [
        "id",
        "user_id",
        "category_name",
        "slug",
        "file_src",
        "is_active",
        [
          literal(
            `IF(file_src IS NOT NULL AND file_src!='',
              CONCAT('${process.env.BASEURL}',file_src),
              '${process.env.BASEURL}/default/default.png'
              )`
          ),
          "category_image",
        ],
      ],
      raw: true,
    });
    if (!categoryExist) {
      return response(res, false, HTTPRESPONSE.notFound, "Category Not Exists");
    }
    req.categoryExist = categoryExist;
    next();
  },

  /* ============================================================
      📌 CHECK IF CATEGORY EXISTS (INCLUDING SOFT-DELETED)
      Used for restore & permanent delete operations
    ============================================================ */
  categortyExistsDeletedAllowed: async (req, res, next) => {
    const user = req.user;
    const slug = req.params.slug;

    const categoryExist = await categoryModel.findOne({
      where: {
        user_id: user.id,
        slug: slug,
      },
      paranoid: false,
      attributes: [
        "id",
        "user_id",
        "category_name",
        "slug",
        "file_src",
        "is_active",
        [
          fn(
            "CONCAT",
            `${process.env.BASEURL}`,
            col("file_src")
          ),
          "category_image",
        ],
      ],
      include: [
        {
          model: subCategoryModel,
          as: "subcategories",
          attributes: ["id"],
          paranoid: false,
          include: [
            {
              model: subCategoryImagesModel,
              as: "sub_category_images",
              attributes: ["id", "file_src"],
            },
          ],
        },
      ],
      nest: true,
    });
    if (!categoryExist) {
      return response(res, false, HTTPRESPONSE.notFound, "Category Not Exists");
    }

    req.categoryExistInstance = categoryExist; //Sequelize Instance For Restore

    const category = categoryExist.get({ plain: true }); // Plain JSON

    // Single-pass flattening
    const sub_category_ids = [];
    const sub_category_images_ids = [];
    const sub_category_images_to_delete = [];

    (category.subcategories || []).forEach((sub) => {
      sub_category_ids.push(sub.id);
      (sub.sub_category_images || []).forEach((img) => {
        sub_category_images_ids.push(img.id);
        sub_category_images_to_delete.push(img.file_src);
      });
    });

    req.categoryAndSubCategoryDetails = {
      category: category,
      sub_category_ids: sub_category_ids,
      sub_category_images_ids: sub_category_images_ids,
      sub_category_images_to_delete: sub_category_images_to_delete,
    };
    next();
  },

  bulkDeleteCategortyExistsDeletedAllowed: async (req, res, next) => {
    const user = req.user;
    const { delete_categories } = req.body;

    if (!Array.isArray(delete_categories)) {
      return response(
        res,
        false,
        HTTPRESPONSE.badRequest,
        "Invalid Format Of Data"
      );
    }
    if (!delete_categories.length > 0) {
      return response(
        res,
        false,
        HTTPRESPONSE.badRequest,
        "Empty Array Not Acceptable"
      );
    }

    const categoryExist = await categoryModel.findAll({
      where: {
        user_id: user.id,
        slug: {
          [Op.in]: delete_categories,
        },
      },
      paranoid: false,
      attributes: [
        "id",
        "user_id",
        "category_name",
        "slug",
        "file_src",
        "is_active",
        [
          fn(
            "CONCAT",
            `${process.env.BASEURL}`,
            col("categoryModel.file_src") // prevent ambiguity
          ),
          "category_image",
        ],
      ],
      include: [
        {
          model: subCategoryModel,
          as: "subcategories",
          attributes: ["id"],
          paranoid: false,
          include: [
            {
              model: subCategoryImagesModel,
              as: "sub_category_images",
              attributes: ["id", "file_src"],
            },
          ],
        },
      ],
      nest: true,
    });

    if (!categoryExist) {
      return response(res, false, HTTPRESPONSE.notFound, "Category Not Exists");
    }
    if (
      categoryExist.length == 0 ||
      categoryExist.length !== delete_categories.length
    ) {
      return response(
        res,
        false,
        HTTPRESPONSE.badRequest,
        "Categories Not Exists"
      );
    }
    // req.categoryExistInstance = categoryExist; //Sequelize Instance For Restore

    // Single-pass flattening
    const categoryIds = [];
    const categoryImagesToDelete = [];
    const subCategoryIds = [];
    const subCategoryImagesIds = [];
    const subCategoryImagesToDelete = [];

    categoryExist.forEach((cat) => {
      categoryIds.push(cat.id); // category IDs
      categoryImagesToDelete.push(cat.file_src); // category images

      (cat.subcategories || []).forEach((sub) => {
        subCategoryIds.push(sub.id);

        (sub.sub_category_images || []).forEach((img) => {
          subCategoryImagesIds.push(img.id);
          subCategoryImagesToDelete.push(img.file_src);
        });
      });
    });

    req.bulkCategoryAndSubCategoryDetails = {
      categoryExist,
      categoryIds,
      categoryImagesToDelete,
      subCategoryIds,
      subCategoryImagesIds,
      subCategoryImagesToDelete,
    };
    next();
  },
};
