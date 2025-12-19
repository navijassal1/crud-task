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

const { literal, Op, fn, col, INTEGER } = require("sequelize");

module.exports = {
  /**
   * =====================================================================
   * CREATE SUB CATEGORY VALIDATION
   * =====================================================================
   * Validates:
   *   - sub_category_name (required, valid characters, unique per category)
   *   - description (required, valid characters)
   * Uses express-validator to perform both synchronous & async checks.
   */
  createSubCategoryValidation: [
    // Validate Sub Category Name
    body("sub_category_name")
      .trim()
      .notEmpty()
      .withMessage("Sub Category is required")
      .bail()
      .matches(/^[\p{L}0-9 &.'-]+$/u)
      .withMessage("Sub Category contains invalid characters")
      .custom(async (value, { req }) => {
        const categoryExist = req.categoryExist; //Get From MiddleWare
        const { sub_category_name } = req.body; //Get From User

        // Check uniqueness of subcategory name within the same category
        const subCategory = await subCategoryModel.findOne({
          where: {
            category_id: categoryExist.id,
            sub_category_name,
          },
          raw: true,
        });

        if (subCategory) {
          // Throw custom error object (captured later in validationResults)
          throw {
            code: "SUB_CATEGORY_ALREADY_EXISTS",
            message: "Sub Category Already Exists",
          };
        }
        return true;
      }),

    // Validate description
    body("description")
      .trim()
      .notEmpty()
      .withMessage("Description is required")
      .bail()
      .matches(/^[\p{L}0-9 &.'-]+$/u)
      .withMessage("Description contains invalid characters"),
  ],

  /**
   * =====================================================================
   * UPDATE SUB CATEGORY VALIDATION
   * =====================================================================
   * Validates:
   *   - sub_category_name (required, unique if changed)
   *   - deleteImageIds (array of IDs; checks if images exist for deletion)
   */
  updateSubCategoryValidation: [
    // Validate updated subcategory name
    body("sub_category_name")
      .notEmpty()
      .withMessage("Sub Category is required")
      .bail()
      .matches(/^[\p{L}0-9 &.'-]+$/u)
      .withMessage("Sub Category contains invalid characters")
      .custom(async (value, { req }) => {
        const { subCategory } = req.subCategoryExistDetails;

        // Store original slug (used if name doesn't change)
        req.currentSubcategorySlug = subCategory.slug;

        // If name changed, ensure new name is not already used

        if (subCategory.sub_category_name !== value) {
          // console.log("iiii");
          const SubCategoryNameAlreadyUsed = await subCategoryModel.findOne({
            where: {
              category_id: subCategory.category_id,
              sub_category_name: value,
            },
            raw: true,
          });
          if (SubCategoryNameAlreadyUsed) {
            throw {
              code: "SUB_CATEGORY_ALREADY_IN_USE",
              message: "Sub Category Name Already In Use",
            };
          }
          // Generate a new unique slug based on updated name
          req.currentSubcategorySlug = await generateUniqueSlug(
            subCategoryModel,
            value
          );
        }
        // console.log(req.currentSubcategorySlug,'currentSubcategorySlug after name change')

        return true;
      }),
    // Validate images to delete
    body("deleteImageIds").custom(async (value, { req }) => {
      const { subCategory } = req.subCategoryExistDetails;
      let imagesIdsToDelete = [];

      try {
        const deleteIds = JSON.parse(value || "[]");
        const allInteger = deleteIds.every(Number.isInteger);
        if (allInteger) {
          imagesIdsToDelete = deleteIds;
        }
      } catch (error) {
        throw { code: "INVALID_DATA_FORMAT", message: "Invalid Data Format" };
      }

      req.imagesInfo = {
        pathsToDelete: [],
        idsToDelete: [],
      };
      if (imagesIdsToDelete.length > 0) {
        // console.log("yyyyy");

        // Find all images that match provided IDs
        const listOfImages = await subCategoryImagesModel.findAll({
          where: {
            id: {
              [Op.in]: imagesIdsToDelete,
            },
            sub_category_id: subCategory.id,
          },
          attributes: ["file_src"],
          raw: true,
        });

        // Validation: If none OR mismatch count → invalid
        if (
          listOfImages.length === 0 ||
          listOfImages.length !== imagesIdsToDelete.length
        ) {
          throw { code: "IMAGES_NOT_EXISTS", message: "Images Not Exists" };
        }
        console.log(listOfImages);
        // Extract file paths for deletion in controller
        const pathsToDelete = listOfImages.map((img) => img.file_src);
        req.imagesInfo = {
          pathsToDelete: pathsToDelete,
          idsToDelete: imagesIdsToDelete,
        };
      }

      return true; // Go to Controller Now
    }),
  ],

  /**
   * =====================================================================
   * VALIDATION RESULT HANDLER
   * =====================================================================
   * Centralized error handler for express-validator.
   * Features:
   *   - Captures first error for HTTP status mapping.
   *   - Returns all field errors to frontend.
   *   - Supports custom error objects (with code/message).
   */
  validationResults: (req, res, next) => {
    const err = validationResult(req);

    if (!err.isEmpty()) {
      const firstError = err.array()[0];

      // Default response
      let status = HTTPRESPONSE.badRequest; // default 400
      let message = "Invalid Entries";

      // If error contains custom code → map to proper HTTP status
      if (typeof firstError.msg === "object" && firstError.msg !== null) {
        const code = firstError.msg.code;
        const msg = firstError.msg.message;

        // Map codes to HTTP status
        switch (code) {
          case "CATEGORY_NOT_EXISTS":
            status = HTTPRESPONSE.notFound; // 404
            // message = msg;
            break;
          case "SUB_CATEGORY_ALREADY_EXISTS":
            status = HTTPRESPONSE.conflict; // 409
            // message = msg;
            break;
          case "SUB_CATEGORY_ALREADY_IN_USE":
            status = HTTPRESPONSE.conflict; // 409
            // message = msg;
            break;

          case "IMAGES_NOT_EXISTS":
            status = HTTPRESPONSE.badRequest; // 400
            // message = msg;
            break;

          case "INVALID_DATA_FORMAT":
            status = HTTPRESPONSE.badRequest; // 400
            // message = msg;
            break;

          default:
            status = HTTPRESPONSE.badRequest; // 400
          // message = msg || "Invalid Entries";
        }
      }

      // Build full error object for frontend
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

  /**
   * =====================================================================
   * CATEGORY + SUBCATEGORY EXISTENCE CHECK (ACTIVE RECORDS ONLY)
   * =====================================================================
   * Checks:
   *   - Category exists for logged-in user
   *   - Subcategory exists within that category (NOT deleted)
   *   - Joins subcategory images and generates image URLs
   *
   * Adds:
   *   req.subCategoryExist (plain object with images normalized)
   */
  categoryAndSubCategoryExists: async (req, res, next) => {
    const { slug, subCategorySlug } = req.params;
    const user = req.user;

    // Validate that user category exists
    const category = await categoryModel.findOne({
      where: {
        user_id: user.id,
        slug: slug,
      },
      raw: true,
    });

    if (!category) {
      return response(res, false, HTTPRESPONSE.notFound, "Category Not Exists");
    }

    // Load subcategory and associated images
    let subCategoryExist = await subCategoryModel.findOne({
      where: {
        category_id: category.id,
        slug: subCategorySlug,
      },
      include: [
        {
          model: subCategoryImagesModel,
          as: "sub_category_images",
          attributes: [
            "id",
            "file_Src",
            [
              fn("CONCAT", `${process.env.BASEURL}`, col("file_src")),

              "sub_category_image",
            ],
          ],
        },
      ],
      attributes: [
        "id",
        "category_id",
        "sub_category_name",
        "slug",
        "description",
        "is_active",
      ],
      raw: false,
      nest: true,
    });
    if (!subCategoryExist) {
      return response(
        res,
        false,
        HTTPRESPONSE.notFound,
        "Sub Category Not Exists"
      );
    }

    const plainSubcategory = subCategoryExist.get({ plain: true });
    const instance = subCategoryExist;

    req.subCategoryExistDetails = {
      subCategory: plainSubcategory,
      subcategoryInstance: instance,
    };
    next();
  },

  /**
   * =====================================================================
   * CATEGORY + SUBCATEGORY EXISTENCE CHECK (DELETED ALLOWED)
   * =====================================================================
   * Same as previous middleware, but:
   *   - Uses paranoid: false to include soft-deleted records
   *   - Attaches both plain object AND Sequelize instance
   *
   * Adds:
   *   req.subCategoryExist          (plain version)
   *   req.subCategoryExistInstance  (sequelize model instance)
   */

  categortyAndSubCategoryExistsDeletedAllowed: async (req, res, next) => {
    const { slug, subCategorySlug } = req.params;
    const user = req.user;

    // Validate category
    const category = await categoryModel.findOne({
      where: {
        user_id: user.id,
        slug: slug,
      },
      raw: true,
    });

    if (!category) {
      return response(res, false, HTTPRESPONSE.notFound, "Category Not Exists");
    }

    // Fetch subcategory including soft-deleted rows
    let subCategoryExist = await subCategoryModel.findOne({
      where: {
        category_id: category.id,
        slug: subCategorySlug,
      },
      paranoid: false,
      attributes: [
        "id",
        "category_id",
        "sub_category_name",
        "slug",
        "description",
        "is_active",
      ],
      include: [
        {
          model: subCategoryImagesModel,
          as: "sub_category_images",
          attributes: [
            "id",
            "file_src",
            [
              fn("CONCAT", `${process.env.BASEURL}`, col("file_src")),
              "sub_category_image",
            ],
          ],
        },
      ],
      raw: false,
      nest: true,
    });
    if (!subCategoryExist) {
      return response(
        res,
        false,
        HTTPRESPONSE.notFound,
        "Sub Category Not Exists"
      );
    }

    // Normalize Data
    const plainSubcategory = subCategoryExist.get({ plain: true });

    const pathsToDelete = plainSubcategory.sub_category_images.map(
      (img) => img.file_src
    );

    // Attach both plain & instance
    req.subCategoryExistDetails = {
      subCategory: plainSubcategory,
      subCategoryExistInstance: subCategoryExist,
      imagesToDelete: pathsToDelete,
    };

    next();
  },

  bulkCategortyAndSubCategoryExistsDeletedAllowed: async (req, res, next) => {
    const { slug } = req.params;
    const user = req.user;
    const { sub_category_slugs } = req.body;

    console.log(slug, "category", sub_category_slugs, "dddddddd");
    // Validate category
    const category = await categoryModel.findOne({
      where: {
        user_id: user.id,
        slug: slug,
      },
      raw: true,
    });

    if (!category) {
      return response(res, false, HTTPRESPONSE.notFound, "Category Not Exists");
    }

    // Fetch subcategory including soft-deleted rows
    const subCategoryExist = await subCategoryModel.findAll({
      where: {
        category_id: category.id,
        slug: {
          [Op.in]: sub_category_slugs,
        },
      },
      paranoid: false,
      attributes: [
        "id",
        "category_id",
        "sub_category_name",
        "slug",
        "description",
        "is_active",
      ],
      include: [
        {
          model: subCategoryImagesModel,
          as: "sub_category_images",
          attributes: [
            "id",
            "file_src",
            [
              fn("CONCAT", `${process.env.BASEURL}`, col("file_src")),
              "sub_category_image",
            ],
          ],
        },
      ],
      raw: false,
      nest: true,
    });
    if (!subCategoryExist) {
      return response(
        res,
        false,
        HTTPRESPONSE.notFound,
        "Sub Category Not Exists"
      );
    }

    // Normalize Data
    if (
      subCategoryExist.length === 0 ||
      subCategoryExist.length !== sub_category_slugs.length
    ) {
      return response(
        res,
        false,
        HTTPRESPONSE.badRequest,
        "Sub Categories Not Exists"
      );
    }

    const subCategoriesIds = [];
    const subCategoryImages = [];
    const subCategoryImagesIds = [];

    (subCategoryExist || []).forEach((sub) => {
      subCategoriesIds.push(sub.id),
        (sub.sub_category_images || []).forEach((img) => {
          subCategoryImagesIds.push(img.id),
            subCategoryImages.push(img.file_src);
        });
    });

    // Attach both plain & instance
    req.subCategoryExistDetails = {
      subCategoriesIds: subCategoriesIds,
      subCategoryExistInstance: subCategoryExist,
      subCategoryImagesIds: subCategoryImagesIds,
      subCategoryImages: subCategoryImages,
    };

    next();
  },
};
