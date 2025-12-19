// Handles all Category CRUD routes

// External module
const categoryRouter = require("express").Router();

// Internal modules
const { verifyToken } = require("../middleware/auth");
const categoryController = require("../controller/category-controller");

const {
  createCategoryValidation,
  updateCategoryValidation,

  categoryExists,
  categortyExistsDeletedAllowed,
  bulkDeleteCategortyExistsDeletedAllowed,
  validationResults,
} = require("../validators/category-validations");

const { validateFileIsNotArray } = require("../utils/utils");

// 🔐 Apply authentication to all category routes
categoryRouter.use(verifyToken);

//  📌 CATEGORY ROUTES (Create, Read, Update, Delete)

// 📍 Get List of all categories of logged-in user
categoryRouter.get("/categories", categoryController.getCategories);

// GET all categories with at least one subcategory
categoryRouter.get("/categories/with-subcategories", categoryController.getCategoriesWithSubcategories);


// 📍 Get single category by slug
//  (Checks if category exists first)
categoryRouter.get(
  "/categories/:slug",  
  categoryExists,
  categoryController.getCategoryBySlug
);

// 🆕 Create a new category
//     - Validates input
//     - Validates image (single file only)
categoryRouter.post(
  "/categories",
  createCategoryValidation,
  validationResults,
  validateFileIsNotArray,
  categoryController.createCategory
);

// ✏️ Update an existing category
//     - Checks if category exists
//     - Validates input & optional image
categoryRouter.put(
  "/categories/:slug",
  categoryExists,
  updateCategoryValidation,
  validationResults,
  validateFileIsNotArray,
  categoryController.updateCategory
);

// 🗑️Bulk Delete category
//     - Supports soft delete & permanent delete
categoryRouter.delete(
  "/categories/bulk",
  bulkDeleteCategortyExistsDeletedAllowed,
  categoryController.bulkDeleteCategory
);

// 🗑️ Delete category
//     - Supports soft delete & permanent delete
categoryRouter.delete(
  "/categories/:slug",
  categortyExistsDeletedAllowed,
  categoryController.deleteCategory
);

// ♻️ Restore a soft-deleted category
categoryRouter.get(
  "/categories/:slug/restore",
  categortyExistsDeletedAllowed,
  categoryController.categoryRestore
);

module.exports = categoryRouter;
