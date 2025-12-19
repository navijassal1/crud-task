// =============================================================
// Sub-Category Controller
// =============================================================

// Internal modules
const { response, HTTPRESPONSE } = require("../helper/helper");
const subCategoryServices = require("../services/sub-category-services");

module.exports = {
  // GET ALL SUB-CATEGORIES FOR A CATEGORY
  /**
   * Fetch all sub-categories under a specific category
   * req.categoryExist is set by middleware that validates category existence
   */
  getSubCategories: async (req, res, next) => {
    try {
      try {
        const result = await subCategoryServices.getSubCategoriesService(
          req.categoryExist,req.query
        );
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
        next(e); // Pass errors to Express error handler
      }
    } catch (e) {
      next(e);
    }
  },

  // GET SUB-CATEGORY BY SLUG
  // =============================================================
  /**
   * Fetch a single sub-category by slug
   * req.subCategoryExist is set by middleware
   */
  getSubCategoryBySlug: async (req, res, next) => {
    try {
      const {subCategory} = req.subCategoryExistDetails;
      if (!subCategory) {
        return response(
          res,
          false,
          HTTPRESPONSE.notFound,
          "Sub Category Not Found"
        );
      }
      return response(
        res,
        true,
        HTTPRESPONSE.success,
        "Sub Category Details",
        subCategory
      );
    } catch (e) {
      next(e);
    }
  },

  // CREATE NEW SUB-CATEGORY
  /**
   * Creates a new sub-category under a specific category
   * req.body contains sub-category data
   * req.files contains optional uploaded images
   * req.category contains the parent category object
   */
  createSubCategory: async (req, res, next) => {
    try {
      const result = await subCategoryServices.createSubCategoryService(
        req.body,
        req.files,
        req.categoryExist
      );
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },

  // UPDATE SUB-CATEGORY
  /**
   * Updates an existing sub-category
   * Handles optional image updates or deletions
   * req.subCategoryExist is the existing sub-category object
   * req.currentSubcategorySlug is the old slug if name doesn't change
   * req.imagesToDelete & req.deleteIds contain info about images to remove
   */
  /**
   * 
   * @param {req.body} ,from user,
   * @param {req.files},from Files Middleware
   * @param {req.subCategoryExistDetails},
   * @param {req.currentSubcategorySlug}, from validation middle ware
   * @param {req.imagesInfo},req 
   * @param {*} res 
   * @param {*} next 
   * @returns 
   */
  updateSubCategory: async (req, res, next) => {
    try {
      const result = await subCategoryServices.updateSubCategoryService(
        req.body,
        req.files,
        req.subCategoryExistDetails,
        req.currentSubcategorySlug,
        req.imagesInfo
      );
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message, {
        updated_slug: result.updated_slug,
      });
    } catch (e) {
      next(e);
    }
  },

  // DELETE SUB-CATEGORY
  // =============================================================
  /**
   * Deletes a sub-category
   * Supports soft delete and permanent delete (handled in service)
   * req.subCategoryExist is the sub-category object
   * req.body may contain permanent_delete flag
   */
  deleteSubCategory: async (req, res, next) => {
    try {
      const result = await subCategoryServices.deleteSubCategoryService(
        req.body,
        req.subCategoryExistDetails
      );
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },

  // BULK DELETE SUB_CATEGORY
  bulkDeleteSubCategory: async (req, res, next) => {
    try {
      
      const result = await subCategoryServices.bulkDeleteSubCategoryService(
        req.body,
        req.subCategoryExistDetails
      );
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },

  // RESTORE SUB-CATEGORY
  // =============================================================
  /**
   * Restores a soft-deleted sub-category
   * req.subCategoryExistInstance is the soft-deleted Sequelize instance
   */
  subCategoryRestore: async (req, res, next) => {
    try {
      const {subCategoryExistInstance} = req.subCategoryExistDetails;
      const subCategoryRestored = await subCategoryExistInstance.restore();
      if (subCategoryRestored.toJSON()) {
        return response(
          res,
          true,
          HTTPRESPONSE.success,
          "Sub Category Restored"
        );
      }
      return response(
        res,
        false,
        HTTPRESPONSE.badRequest,
        "Sub Category Not Restored"
      );
    } catch (e) {
      next(e);
    }
  },
};
