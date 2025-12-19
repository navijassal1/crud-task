//external module
const subCategoryRouter = require("express").Router();

// internal module
const { verifyToken } = require("../middleware/auth");
const subCategoryController = require("../controller/sub-category-controller");

const {
  createSubCategoryValidation,
  updateSubCategoryValidation,
  validationResults,
  categoryAndSubCategoryExists,
  categortyAndSubCategoryExistsDeletedAllowed,
  bulkCategortyAndSubCategoryExistsDeletedAllowed,
} = require("../validators/sub-category-validations");

const { categoryExists } = require("../validators/category-validations");
const { validateMultipleFiles } = require("../utils/utils");

// 🛡️ Apply global authentication middleware for all routes
subCategoryRouter.use(verifyToken);

// Get all sub-categories under a category
subCategoryRouter.get(
  "/categories/:slug/sub-categories",
  categoryExists,
  subCategoryController.getSubCategories
);

// Get a single sub-category by slug
subCategoryRouter.get(
  "/categories/:slug/sub-categories/:subCategorySlug",
  categoryAndSubCategoryExists,
  subCategoryController.getSubCategoryBySlug
);

// Create sub-category
subCategoryRouter.post(
  "/categories/:slug/sub-categories",
  categoryExists,
  createSubCategoryValidation,
  validationResults,
  validateMultipleFiles,
  subCategoryController.createSubCategory
);

// Update sub-category
subCategoryRouter.put(
  "/categories/:slug/sub-categories/:subCategorySlug",
  categoryAndSubCategoryExists,
  validateMultipleFiles,
  updateSubCategoryValidation,
  validationResults,
  subCategoryController.updateSubCategory
);

// BULK Soft & Permanent delete sub-category
subCategoryRouter.delete(
  "/categories/:slug/sub-categories/bulk",
  bulkCategortyAndSubCategoryExistsDeletedAllowed,
  subCategoryController.bulkDeleteSubCategory
);

// Soft & Permanent delete sub-category
subCategoryRouter.delete(
  "/categories/:slug/sub-categories/:subCategorySlug",
  categortyAndSubCategoryExistsDeletedAllowed,
  subCategoryController.deleteSubCategory
);


// Restore soft-deleted sub-category
subCategoryRouter.get(
  "/categories/:slug/sub-categories/:subCategorySlug/restore",
  categortyAndSubCategoryExistsDeletedAllowed,
  subCategoryController.subCategoryRestore
);

module.exports = subCategoryRouter;
