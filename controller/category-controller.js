const { response, HTTPRESPONSE } = require("../helper/helper");
const categoryServices = require("../services/category-services");
module.exports = {
  // GET ALL CATEGORIES
  /**
   * Fetch all categories for the authenticated user
   * req.user is set by authentication middleware
   */

  getCategories: async (req, res, next) => {
    try {
      const result = await categoryServices.getCategoriesService(req.user,req.query);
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

/**
 *  GET all categories with at least one subcategory
 * @param {*} req 
 * @param {*} res 
 * @param {*} next 
 * @returns Response Object with Success, Message, Status, Data
 */
  getCategoriesWithSubcategories: async (req, res, next) => {
    try {
      
      const result = await categoryServices.getCategoriesWithSubcategoriesService(req.user,req.query);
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

  // GET CATEGORY BY SLUG
  /**
   * Fetch a single category by slug
   * req.categoryExist is set by middleware that validates category existence
   */
  getCategoryBySlug: async (req, res, next) => {
    try {
      const categoryExist = req.categoryExist;
      delete categoryExist.user_id;
      return response(
        res,
        true,
        HTTPRESPONSE.success,
        "Category Details",
        categoryExist
      );
    } catch (e) {
      next(e);
    }
  },

  // CREATE NEW CATEGORY
  /**
   * Creates a new category for the authenticated user
   * Supports optional image upload
   * req.user and req.file are set by middleware
   */
  createCategory: async (req, res, next) => {
    try {
      const result = await categoryServices.createCategoryService(
        req.body,
        req.file,
        req.user
      );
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

  // UPDATE CATEGORY
  /**
   * Updates an existing category
   * Handles optional image update or deletion
   * req.categoryExist is the existing category object
   * req.file get from middleware
   * req.currentSlug is get From middleware
   */
  updateCategory: async (req, res, next) => {
    try {
      const result = await categoryServices.updateCategoryService(
        req.body,
        req.file,
        req.categoryExist,
        req.currentCategorySlug
      );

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

  // DELETE CATEGORY
  // =============================================================
  /**
   * Deletes a category
   * Supports soft delete and permanent delete
   * req.categoryExist is the category object
   * req.body may contain permanent_delete flag
   */
  deleteCategory: async (req, res, next) => {
    try {
      const result = await categoryServices.deleteCategoryService(
        req.body,
        req.categoryAndSubCategoryDetails,
        req.user
      );
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },

  /**
   * 
   * @param {req.body,req.categoryAndSubCategoryDetails,req.user} req 
   * GET FROM MIDDLEWARE
   * @param {*} res 
   * @param {*} next 
   * @returns 
   */
  bulkDeleteCategory: async (req, res, next) => {
     try {
      const result = await categoryServices.bulkDeleteCategoryService(
        req.body,
        req.bulkCategoryAndSubCategoryDetails,
        req.user
      );
      if (!result.success) {
        return response(res, result.success, result.status, result.message);
      }
      return response(res, result.success, result.status, result.message);
    } catch (e) {
      next(e);
    }
  },

  // RESTORE CATEGORY
  /**
   * Restores a soft-deleted category
   * Uses Sequelize's restore() method
   * req.categoryExist is the soft-deleted category object
   */

  categoryRestore: async (req, res, next) => {
    try {
      const categoryExist = req.categoryExistInstance; //get from middleware
      const categoryRestored = await categoryExist.restore();
      if (categoryRestored.toJSON()) {
        return response(
          res,
          true,
          HTTPRESPONSE.success,
          "Category Restored Successfully"
        );
      }
      return response(
        res,
        false,
        HTTPRESPONSE.badRequest,
        "Category Not Restored Successfully"
      );
    } catch (e) {
      next(e);
    }
  },
};
